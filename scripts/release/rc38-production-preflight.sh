#!/usr/bin/env bash
# Read-only RC38 production preflight. No configuration, service, database or pointer writes.
set -Eeuo pipefail
EXPECTED_HOST=metrabyte
[[ "$(hostname -s)" == "$EXPECTED_HOST" ]] || { echo 'RC38_PREFLIGHT=BLOCKED_UNEXPECTED_HOST'; exit 78; }
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)"
python3 - "$REPO/docs/qa/rc38-release/source-verification.json" <<'PY'
import hashlib,json,os,pathlib,re,subprocess,sys
old=pathlib.Path('/var/www/rycoopweb/production-releases/prod-rc37-board-headings-13c8a9e2')
target=pathlib.Path('/var/www/rycoopweb/production-releases/prod-rc38-board-heading-chair-b8a9b595')
manifest=json.loads(pathlib.Path(sys.argv[1]).read_text())
config=pathlib.Path('/etc/nginx/sites-enabled/rycoopweb-main-ssl')
if config.is_file() and os.access(config,os.R_OK):text=config.read_text()
else:
    result=subprocess.run(['sudo','-n','cat',str(config)],capture_output=True,text=True)
    if result.returncode:raise SystemExit('RC38_PREFLIGHT=BLOCKED_NGINX_CONFIG_UNREADABLE')
    text=result.stdout
if not re.search(r'^\s*server_name\s+[^;]*\bwww\.rayongcoop\.org\b',text,re.M):raise SystemExit('RC38_PREFLIGHT=BLOCKED_PRODUCTION_HOST_NOT_CONFIRMED')
roots=sorted(set(x.strip().strip('"\'') for x in re.findall(r'^\s*root\s+([^;]+);',text,re.M)))
active=[str(pathlib.Path(p).resolve()) for p in roots if p.startswith('/var/www/rycoopweb/')]
expected=str((old/'public').resolve())
if expected not in active:raise SystemExit('RC38_PREFLIGHT=BLOCKED_ACTIVE_RELEASE_NOT_RC37')
if target.exists():raise SystemExit('RC38_PREFLIGHT=BLOCKED_TARGET_ALREADY_EXISTS')
checks={}
for relative,expected_sha in manifest['baseline_source_sha256'].items():
    file=old/relative
    actual=hashlib.sha256(file.read_bytes()).hexdigest() if file.is_file() else None
    checks[relative]={'expected':expected_sha,'actual':actual,'match':actual==expected_sha}
scripts=[]
for base in [pathlib.Path('/home/coopadmin'),pathlib.Path('/var/tmp'),old/'scripts']:
    if not base.is_dir():continue
    for directory,children,files in os.walk(base,followlinks=False):
        children[:]=[c for c in children if c not in ['vendor','node_modules','storage','.git'] and len(pathlib.Path(directory).relative_to(base).parts)<4]
        for name in files:
            if 'rc37' in name.lower() and name.endswith('.sh'):
                p=pathlib.Path(directory)/name
                try:scripts.append({'path':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
                except OSError:pass
report={'host':'metrabyte','active_roots':active,'expected_baseline':str(old),'target':str(target),'baseline_source':checks,'rc37_script_candidates':scripts,'rc37_deployment_script_reviewed':False,'cutover_permitted':False,'database_access':False,'production_writes':False}
print(json.dumps(report,indent=2))
if not all(c['match'] for c in checks.values()):raise SystemExit('RC38_PREFLIGHT=BLOCKED_BASELINE_SOURCE_MISMATCH')
print('RC38_PREFLIGHT=BASELINE_READONLY_CHECKS_COMPLETE')
print('RC38_DEPLOYMENT=STILL_BLOCKED_PENDING_ORIGINAL_RC37_SCRIPT_REVIEW')
PY
