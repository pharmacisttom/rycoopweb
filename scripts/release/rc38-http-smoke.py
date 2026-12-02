"""Read-only HTTP smoke checks; no login, visitor tracking or mutation endpoints are used."""
import argparse,hashlib,json,re,urllib.parse,urllib.request
from pathlib import Path

SHA='b8a9b59575a88371cc0f384ca0c3bf213dcf5509'
parser=argparse.ArgumentParser()
parser.add_argument('--origin',required=True)
parser.add_argument('--out',required=True)
parser.add_argument('--local-qa',action='store_true',help='Permit a loopback HTTP replay; never report it as production smoke.')
args=parser.parse_args()
origin=args.origin.rstrip('/');parsed=urllib.parse.urlparse(origin)
if args.local_qa:
    if parsed.scheme!='http' or parsed.hostname!='127.0.0.1':raise SystemExit('Local mode requires loopback HTTP')
elif origin!='https://www.rayongcoop.org':raise SystemExit('Production smoke requires the exact approved HTTPS hostname')
checks=[]
def get(relative):
    url=urllib.parse.urljoin(origin,relative)
    if urllib.parse.urlparse(url).netloc!=parsed.netloc:raise RuntimeError('Cross-origin redirect/reference refused')
    with urllib.request.urlopen(urllib.request.Request(url,headers={'Accept':'application/json,text/html,*/*','User-Agent':'RYCOOP-RC38-readonly-smoke'}),timeout=30) as response:
        if urllib.parse.urlparse(response.url).netloc!=parsed.netloc:raise RuntimeError('Unexpected redirected origin')
        body=response.read(25*1024*1024+1)
        if response.status!=200 or len(body)>25*1024*1024:raise RuntimeError('Invalid response')
        checks.append({'url':relative,'http':response.status,'sha256':hashlib.sha256(body).hexdigest(),'mime':response.headers.get('Content-Type')})
        return body
failure=None
try:
    metadata=json.loads(get('/app/rc38-build.json'))
    if metadata.get('source_sha')!=SHA:raise RuntimeError('Served RC38 artifact does not declare pinned SHA')
    for route in ['/app/board','/app/board_committee','/app/board_officer']:
        html=get(route).decode('utf-8')
        for url in re.findall(r'(?:src|href)="(/app/assets/[^"?]+)',html):
            data=get(url)
            if data.lstrip().lower().startswith(b'<!doctype'):raise RuntimeError('Asset incorrectly returned SPA HTML')
            expected=metadata.get('file_sha256',{}).get('public'+url)
            if expected and hashlib.sha256(data).hexdigest()!=expected:raise RuntimeError('Built asset checksum mismatch')
    payload=json.loads(get('/api/public/content'))
    if not payload.get('success'):raise RuntimeError('Public content unavailable')
    members=[m for m in payload['data']['boardMembers'] if m.get('term')=='ชุดที่ 39' and m.get('status')!='former']
    if len(members)!=15:raise RuntimeError('Expected exactly 15 term-39 directors')
    for person in members:get(person['image'])
except Exception as error:
    failure=str(error)
report={'source_sha':SHA,'origin':origin,'mode':'LOCAL_READONLY_REPLAY' if args.local_qa else 'PRODUCTION_READONLY','pass':failure is None,'failure':failure,'checks':checks,'production_mutations':False}
Path(args.out).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(('RC38_LOCAL_HTTP_SMOKE=' if args.local_qa else 'RC38_PRODUCTION_SMOKE=')+('PASS' if failure is None else 'FAIL'))
if failure:raise SystemExit(failure)
