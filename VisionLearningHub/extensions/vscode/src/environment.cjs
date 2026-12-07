'use strict';
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises');
const path=require('node:path');
const execute=promisify(execFile);
const probe=`import importlib, importlib.metadata, json, sys
packages = {'cv2': 'OpenCV', 'numpy': 'NumPy', 'fastapi': 'FastAPI', 'uvicorn': 'Uvicorn', 'multipart': 'python-multipart', 'httpx': 'httpx'}
checks = []
for module, label in packages.items():
    try:
        value = importlib.import_module(module)
        checks.append({'module': module, 'label': label, 'ok': True, 'version': getattr(value, '__version__', 'available')})
    except Exception as error:
        checks.append({'module': module, 'label': label, 'ok': False, 'error': type(error).__name__ + ': ' + str(error)})
opencv_packages = []
for name in ('opencv-python', 'opencv-python-headless', 'opencv-contrib-python', 'opencv-contrib-python-headless'):
    try: opencv_packages.append({'name': name, 'version': importlib.metadata.version(name)})
    except importlib.metadata.PackageNotFoundError: pass
print('__VISION_ENV_REPORT__' + json.dumps({'executable': sys.executable, 'python': sys.version.split()[0], 'checks': checks, 'opencvPackages': opencv_packages}))`;
async function findSystemPython({platform=process.platform,pathValue=process.env.PATH||''}={}){
  for(const directory of pathValue.split(path.delimiter)){
    if(!path.isAbsolute(directory)||/[/\\]WindowsApps(?:[/\\]|$)/i.test(directory))continue;
    const candidate=path.join(directory,platform==='win32'?'python.exe':'python3');
    try{if((await fs.stat(candidate)).isFile())return candidate;}catch{}
  }return '';
}
function parseProbe(stdout){
  const line=stdout.split(/\r?\n/).findLast(value=>value.startsWith('__VISION_ENV_REPORT__'));
  if(!line)throw new Error('解释器未返回环境检查结果：'+stdout.slice(-1500));
  return JSON.parse(line.slice('__VISION_ENV_REPORT__'.length));
}
async function probePython(python,{signal,isolated=false}={}){
  if(!python)return {ok:false,executable:'未选择',checks:[],error:'未找到可用 Python；可以一键配置独立学习环境。'};
  try {
    const {stdout}=await execute(python,[...(isolated?['-I']:[]),'-c',probe],{signal,windowsHide:true,timeout:20000,maxBuffer:1024*1024,env:{...process.env,PYTHONUTF8:'1'}});
    const report=parseProbe(stdout);
    report.ok=report.checks.every(check=>check.ok)&&report.opencvPackages.length<=1;
    return report;
  }catch(error){return {ok:false,executable:python,checks:[],error:(error.stderr||error.message).trim()};}
}
function describeReport(report){
  return [`Python: ${report.python||'无法启动'}`,`解释器: ${report.executable}`,
    ...report.checks.map(c=>`${c.ok?'✓':'×'} ${c.label}: ${c.ok?c.version:c.error}`),
    ...(report.opencvPackages?.length>1?['× 同一环境安装了多个 OpenCV 包，请保留一种。']:[]),
    ...(report.error?[report.error]:[]),
    report.ok?'环境检查通过。':'可执行 Vision: 一键配置学习环境，或在环境菜单选择已有 Python 并安装依赖。'].join('\n');
}
module.exports={probePython,describeReport,findSystemPython,parseProbe};
