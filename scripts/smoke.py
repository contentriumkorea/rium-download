import json,struct,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
pkg=next(p for p in (root/'dist').iterdir() if p.is_dir())
cfg=json.loads((pkg/'native/config.json').read_text('utf-8-sig'))
exe=pkg/'native'/('rium-download-host.exe' if sys.platform=='win32' else 'rium-download-host')
proc=subprocess.Popen([str(exe),cfg['allowed_origins'][0]],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
b=json.dumps({'type':'ping'}).encode()
out,_=proc.communicate(struct.pack('<I',len(b))+b,timeout=30)
assert proc.returncode==0 and len(out)>=4
n=struct.unpack('<I',out[:4])[0];assert json.loads(out[4:4+n])=={'type':'pong','version':1}
proc=subprocess.Popen([str(exe),cfg['allowed_origins'][0]],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
b=json.dumps({'type':'update'}).encode()
out,_=proc.communicate(struct.pack('<I',len(b))+b,timeout=30)
assert proc.returncode==0 and len(out)>=4
n=struct.unpack('<I',out[:4])[0];update_result=json.loads(out[4:4+n])
assert update_result.get('type')=='error' and '표준 설치 위치' in update_result.get('error','')
print('Bundled updater present; nonstandard location rejected safely PASS')
mcp=subprocess.run([str(exe),'--mcp',str(root/'build/missing-mcp.json')],input=json.dumps({'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2025-11-25'}})+'\n',capture_output=True,text=True,encoding='utf-8',timeout=30,check=True)
assert json.loads(mcp.stdout)['result']['capabilities']=={'tools':{}}
print('Bundled MCP stdio initialization PASS')
cli=subprocess.run([str(exe),'--cli','--help'],capture_output=True,text=True,encoding='utf-8',timeout=30,check=True)
assert 'inspect' in cli.stdout and (pkg/'skills/rium-download/SKILL.md').is_file()
print('Bundled CLI entry point and skill included PASS')
for tool in ('node','ffmpeg'):
 subprocess.run([str(pkg/'native'/cfg[tool]),'--version' if tool=='node' else '-version'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
version=subprocess.run([str(exe),'--yt-dlp','--version'],capture_output=True,text=True,check=True).stdout.strip()
assert version=='2026.11.23', f'Unexpected bundled yt-dlp version: {version}'
print('Packaged native host and bundled tools PASS')

import importlib.util
spec=importlib.util.spec_from_file_location("installer",root/"native/installer.py");installer=importlib.util.module_from_spec(spec);spec.loader.exec_module(installer)
installed=installer.install(pkg,root/"build/install-smoke",register=False,open_guide=False)
registered=json.loads(Path(installed["nativeManifest"]).read_text("utf-8"))
assert Path(registered["path"]).is_file()
assert registered["allowed_origins"]==cfg["allowed_origins"]
print("Installer filesystem and registration manifest PASS")
