"""Prepare a checksummed frontend artifact from the exact pinned checkout; never deploy it."""
import argparse,gzip,hashlib,io,json,subprocess,tarfile
from pathlib import Path

SHA='b8a9b59575a88371cc0f384ca0c3bf213dcf5509'
BASE='13c8a9e2ed026e5221d5073c4f901948e856e302'
parser=argparse.ArgumentParser();parser.add_argument('--source',required=True);parser.add_argument('--out',required=True);args=parser.parse_args()
source=Path(args.source).resolve();out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=True)
actual=subprocess.check_output(['git','rev-parse','HEAD'],cwd=source,text=True).strip()
if actual!=SHA:raise SystemExit('Source is not pinned RC38')
subprocess.run(['git','diff','--exit-code',SHA,'--','.'],cwd=source,check=True,stdout=subprocess.DEVNULL)
files=sorted(p for p in (source/'public/app').rglob('*') if p.is_file() and p.name!='rc38-build.json')
if not files or not (source/'public/app/index.html').is_file():raise SystemExit('Build missing')
file_hashes={p.relative_to(source).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
metadata={'source_sha':SHA,'baseline_sha':BASE,'file_sha256':file_hashes,'production_environment_parity_verified':False,'deployment_permitted':False,'original_photos_included':False,'database_or_api_files_included':False}
meta=json.dumps(metadata,indent=2).encode();(source/'public/app/rc38-build.json').write_bytes(meta)
archive=out/'RC38-frontend-b8a9b595.tar.gz'
if archive.exists():raise SystemExit('Refusing to overwrite an artifact')
with archive.open('wb') as raw,gzip.GzipFile(fileobj=raw,mode='wb',mtime=0) as compressed,tarfile.open(fileobj=compressed,mode='w') as tar:
    for p in files+[source/'src/pages/BoardPage.jsx',source/'src/pages/BoardPage.css',source/'public/app/rc38-build.json']:
        if p.is_symlink():raise RuntimeError('Artifact must not follow symlinks')
        data=p.read_bytes();info=tarfile.TarInfo(p.relative_to(source).as_posix());info.size=len(data);info.mode=0o644;info.mtime=0;tar.addfile(info,io.BytesIO(data))
digest=hashlib.sha256(archive.read_bytes()).hexdigest();(out/'SHA256SUMS').write_text(digest+'  '+archive.name+'\n',encoding='ascii');(out/'artifact-manifest.json').write_bytes(json.dumps({**metadata,'archive':archive.name,'archive_sha256':digest},indent=2).encode())
print('RC38_ARTIFACT_SHA256='+digest)
print('RC38_DEPLOYMENT_PERMITTED=NO; verify RC37 script, active release and production build flags first')
