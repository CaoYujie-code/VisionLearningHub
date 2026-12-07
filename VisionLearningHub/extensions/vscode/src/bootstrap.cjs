'use strict';
// Runs without Python: the VS Code extension host downloads a checked uv binary.
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {unzipSync}=require('fflate');
const {probePython}=require('./environment.cjs');
const UV=Object.freeze({version:'0.13.13',url:'https://github.com/astral-sh/uv/releases/download/0.13.13/uv-x86_64-pc-windows-msvc.zip',sha256:'b656d0fee47bfac6d2656743c74131b248aaadcfa7359fa0b0c05b07d8ed576a'});
const PYTHON=Object.freeze({version:'3.13.17',url:'https://api.nuget.org/v3-flatcontainer/python/3.13.17/python.3.13.17.nupkg',sha256:'dce409744b088f94c6e37ba41f8100c384c27e029e843237364c602d30d475e5'});
const INDEXES=Object.freeze({pypi:'https://pypi.org/simple',tsinghua:'https://mirrors.tuna.tsinghua.edu.cn/pypi/web/simple'});
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const workspaceKey=workspace=>digest(process.platform==='win32'?path.resolve(workspace).toLowerCase():path.resolve(workspace));
const pythonIn=directory=>path.join(directory,'python.exe');
const rootOf=storage=>path.join(storage,'managed');
function supported(platform=process.platform,arch=process.arch){return platform==='win32'&&arch==='x64';}
function cancelled(signal){if(signal?.aborted)throw new Error('已取消环境配置；可以再次点击一键配置重试。');}
async function regularDirectory(directory){
  await fs.mkdir(directory,{recursive:true});
  const info=await fs.lstat(directory);
  if(!info.isDirectory()||info.isSymbolicLink())throw new Error('环境目录不能是符号链接：'+directory);
}
async function readManaged({storage,workspace,requirements}){
  try{
    const root=rootOf(storage),record=JSON.parse(await fs.readFile(path.join(root,'records',workspaceKey(workspace)+'.json'),'utf8'));
    if(!record||record.schema!==2||record.workspace!==workspaceKey(workspace)||!/^env-[a-f0-9]{32}$/.test(record.environment))return null;
    const directory=path.join(root,'environments',record.environment);
    if((await fs.lstat(directory)).isSymbolicLink())return null;
    const python=pythonIn(directory);await fs.access(python);
    return {...record,python,directory,stale:record.requirements!==digest(await fs.readFile(requirements))||record.runtime!==PYTHON.sha256};
  }catch(error){if(error.code==='ENOENT'||error instanceof SyntaxError)return null;throw error;}
}
function cleanEnvironment(root){
  const env={...process.env};
  for(const key of Object.keys(env))if(/^(UV_|PIP_|PYTHON|VIRTUAL_ENV|CONDA)/i.test(key))delete env[key];
  return {...env,PYTHONUTF8:'1',PYTHONNOUSERSITE:'1',UV_NO_CONFIG:'1',UV_PYTHON_DOWNLOADS:'never',UV_CACHE_DIR:path.join(root,'cache'),UV_LINK_MODE:'copy',UV_HTTP_TIMEOUT:'60',UV_HTTP_RETRIES:'2'};
}
function runProcess(executable,args,{cwd,env,signal,onOutput=()=>{},timeout=15*60*1000}={}){
  cancelled(signal);
  return new Promise((resolve,reject)=>{
    const child=spawn(executable,args,{cwd,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
    let tail='',reason,spawnError;
    const capture=data=>{const value=data.toString();tail=(tail+value).slice(-4000);onOutput(value);};
    child.stdout.on('data',capture);child.stderr.on('data',capture);
    const stop=message=>{reason=message;if(process.platform==='win32'&&child.pid){const killer=spawn(path.join(process.env.SystemRoot,'System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});killer.on('error',()=>child.kill());}else child.kill();};
    const abort=()=>stop('已取消环境配置；可以重试。');
    signal?.addEventListener('abort',abort,{once:true});
    if(signal?.aborted)abort();
    const timer=setTimeout(()=>stop('环境配置超时，请检查网络后重试。'),timeout);
    child.on('error',error=>{spawnError=error;});
    // Wait for close, not error/exit, before cleaning an incomplete directory.
    child.on('close',code=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);
      if(reason||spawnError||code!==0)reject(new Error(reason||spawnError?.message||'环境配置命令失败（'+code+'）：\n'+tail));else resolve();});
  });
}
async function downloadArchive({spec=UV,signal,fetcher=fetch,onProgress=()=>{}}){
  const hosts=new Set(['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','api.nuget.org','globalcdn.nuget.org']);
  let url=spec.url,response;
  const combined=AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(600000)]);
  for(let i=0;i<6;i++){
    const target=new URL(url);if(target.protocol!=='https:'||!hosts.has(target.hostname))throw new Error('下载重定向到了非官方地址。');
    response=await fetcher(url,{signal:combined,redirect:'manual'});
    if([301,302,303,307,308].includes(response.status)){
      const location=response.headers.get('location');await response.body?.cancel();
      if(!location)throw new Error('下载地址缺失。');url=new URL(location,url).href;response=null;continue;
    }break;
  }
  if(!response?.ok)throw new Error('无法下载环境工具，请检查 GitHub / NuGet 连接（HTTP '+(response?.status||'重定向过多')+'）。');
  const limit=64*1024*1024,reader=response.body.getReader(),chunks=[];let size=0;
  try{while(true){cancelled(signal);const {done,value}=await reader.read();if(done)break;size+=value.length;
    if(size>limit)throw new Error('环境工具下载大小异常。');chunks.push(value);onProgress('下载 '+(spec===UV?'环境工具':'Python')+'：'+(size/1024/1024).toFixed(1)+' MB');}}
  finally{await reader.cancel().catch(()=>{});}
  const archive=Buffer.concat(chunks);if(digest(archive)!==spec.sha256)throw new Error('环境工具 SHA256 校验失败，未执行下载文件。请重试。');
  return archive;
}
async function downloadUv(options){
  const archive=await downloadArchive(options);
  const files=unzipSync(archive,{filter:file=>file.name==='uv.exe'&&file.originalSize<100*1024*1024});
  if(!files['uv.exe'])throw new Error('官方环境工具压缩包结构不符合预期。');
  return Buffer.from(files['uv.exe']);
}
async function extractPython(archive,directory,signal){
  let total=0;
  const files=unzipSync(archive,{filter:file=>{
    if(!file.name.startsWith('tools/'))return false;
    const name=file.name.slice(6);
    if(name.includes('\\')||name.includes(':')||name.split('/').some(part=>part==='..'||part==='.')||name.startsWith('/'))throw new Error('Python 压缩包包含非法路径。');
    total+=file.originalSize;if(total>200*1024*1024)throw new Error('Python 解压大小异常。');return true;
  }});
  if(!files['tools/python.exe']||!files['tools/Lib/os.py'])throw new Error('Python 发行包结构不符合预期。');
  for(const [name,bytes]of Object.entries(files)){
    cancelled(signal);const target=path.resolve(directory,name.slice(6)),relative=path.relative(path.resolve(directory),target);
    if(relative.startsWith('..')||path.isAbsolute(relative))throw new Error('Python 解压路径超出环境目录。');
    if(name.endsWith('/'))await fs.mkdir(target,{recursive:true});
    else{await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);}
  }
}
async function preparePython({directory,root,signal,fetcher,onProgress}){
  const filename=path.join(root,'tools','python-'+PYTHON.version+'.nupkg');let archive;
  try{archive=await fs.readFile(filename);if(digest(archive)!==PYTHON.sha256)archive=null;}catch{}
  if(!archive){archive=await downloadArchive({spec:PYTHON,signal,fetcher,onProgress});cancelled(signal);await fs.writeFile(filename,archive);}
  await extractPython(archive,directory,signal);
}
async function acquireLock(root){
  const filename=path.join(root,'install.lock'),owner=crypto.randomUUID();
  for(let attempt=0;attempt<2;attempt++){
    try{
      const file=await fs.open(filename,'wx');try{await file.writeFile(JSON.stringify({pid:process.pid,owner}));}finally{await file.close();}
      return async()=>{try{const record=JSON.parse(await fs.readFile(filename,'utf8'));if(record.owner===owner)await fs.unlink(filename);}catch(error){if(error.code!=='ENOENT')throw error;}};
    }catch(error){
      if(error.code!=='EEXIST')throw error;
      let record;try{record=JSON.parse(await fs.readFile(filename,'utf8'));}catch{throw new Error('上次配置锁未完成，请关闭其他配置窗口后重试。');}
      let alive=true;if(record&&Number.isInteger(record.pid)&&record.pid>0){try{process.kill(record.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;}}
      if(alive)throw new Error('另一个窗口正在配置环境，请等它完成后重试。');
      await fs.unlink(filename);
    }
  }throw new Error('无法获得环境配置锁，请重试。');
}
async function bootstrap({storage,workspace,requirements,signal,onProgress=()=>{},onOutput=()=>{},fetcher=fetch,run=runProcess,probe=probePython,prepare=preparePython,platform=process.platform,arch=process.arch,force=false,packageIndex='pypi'}){
  if(!supported(platform,arch))throw new Error('一键配置目前支持 Windows x64；此系统请在环境菜单选择已有 Python 3.12 环境。');
  if(!Object.hasOwn(INDEXES,packageIndex))throw new Error('不支持的依赖下载源。');
  cancelled(signal);
  const root=rootOf(storage);await regularDirectory(root);
  const release=await acquireLock(root);let directory,committed=false;
  try{
    const existing=await readManaged({storage,workspace,requirements});
    if(!force&&existing&&!existing.stale&&(await probe(existing.python,{signal,isolated:true})).ok){onProgress('已有独立环境检查通过，直接复用。');return existing;}
    for(const name of ['environments','records','tools'])await regularDirectory(path.join(root,name));
    onProgress('1/4 下载并校验环境工具');cancelled(signal);
    // Reuse only a binary whose digest matches the manifest from a verified archive.
    const executable=path.join(root,'tools','uv-'+UV.version+'.exe'),receipt=executable+'.json';let verified=false;
    try{const saved=JSON.parse(await fs.readFile(receipt,'utf8'));verified=saved.archive===UV.sha256&&saved.executable===digest(await fs.readFile(executable));}catch{}
    if(!verified){const bytes=await downloadUv({signal,fetcher,onProgress});cancelled(signal);await fs.writeFile(executable,bytes);await fs.writeFile(receipt,JSON.stringify({archive:UV.sha256,executable:digest(bytes)}));}
    const environment='env-'+crypto.randomBytes(16).toString('hex');directory=path.join(root,'environments',environment);
    const content=await fs.readFile(requirements),hash=digest(content);
    const options={cwd:root,env:cleanEnvironment(root),signal,onOutput};
    onProgress('2/4 下载并解压官方 Python '+PYTHON.version);
    await fs.mkdir(directory);await prepare({directory,root,signal,fetcher,onProgress});
    cancelled(signal);const python=pythonIn(directory);
    // Freeze this attempt's input even if the extension is updated during setup.
    const pinned=path.join(directory,'vision-requirements.txt');await fs.writeFile(pinned,content);
    onProgress('3/4 安装基础依赖（'+(packageIndex==='pypi'?'PyPI 官方源':'清华镜像')+'）');
    // --system refers only to this private complete runtime, never an external interpreter.
    if(path.dirname(path.resolve(python))!==path.resolve(directory))throw new Error('安装目标不是本次独立 Python。');
    await run(executable,['pip','install','--python',python,'--system','--no-config','--no-progress','--only-binary',':all:','--default-index',INDEXES[packageIndex],'pip==26.3','-r',pinned],options);
    cancelled(signal);onProgress('4/4 检查解释器与依赖');
    const report=await probe(python,{signal,isolated:true});cancelled(signal);
    if(!report.ok)throw new Error('安装完成但环境自检未通过：'+(report.error||report.checks.filter(c=>!c.ok).map(c=>c.label+': '+c.error).join('；')));
    const record={schema:2,runtime:PYTHON.sha256,workspace:workspaceKey(workspace),environment,requirements:hash,pythonVersion:report.python,createdAt:new Date().toISOString()};
    const filename=path.join(root,'records',workspaceKey(workspace)+'.json'),temporary=filename+'.tmp';
    await fs.writeFile(temporary,JSON.stringify(record,null,2));await fs.rename(temporary,filename);committed=true;
    return {...record,python,directory,stale:false};
  }finally{
    // directory is generated by this attempt, never a workspace or user-selected path.
    if(directory&&!committed){
      const parent=path.resolve(root,'environments'),target=path.resolve(directory);
      if(path.dirname(target)!==parent||!/^env-[a-f0-9]{32}$/.test(path.basename(target)))throw new Error('拒绝清理自动环境目录之外的路径。');
      await fs.rm(target,{recursive:true,force:true}).catch(error=>onOutput('未完成环境可稍后清理：'+error.message+'\n'));
    }
    await release();
  }
}
module.exports={UV,PYTHON,INDEXES,extractPython,preparePython,supported,workspaceKey,readManaged,cleanEnvironment,runProcess,downloadUv,bootstrap};
