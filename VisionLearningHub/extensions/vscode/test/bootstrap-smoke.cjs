'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {bootstrap,readManaged,runProcess}=require('../src/bootstrap.cjs');
const {probePython}=require('../src/environment.cjs');
const assert=require('node:assert/strict');
async function main(){
  const project=path.resolve(__dirname,'../../..');
  await fs.mkdir(path.join(project,'.test-data'),{recursive:true});
  const storage=process.env.VLH_BOOTSTRAP_STORAGE||await fs.mkdtemp(path.join(project,'.test-data','no-python-'));
  const workspace=path.join(storage,'新手 学习');await fs.mkdir(workspace,{recursive:true});await fs.writeFile(path.join(workspace,'my-code.py'),'# learner code');
  // Explicitly remove system Python, pip, uv and project environments from discovery.
  process.env.PATH=path.join(process.env.SystemRoot,'System32');delete process.env.PYTHONPATH;delete process.env.VIRTUAL_ENV;
  let last=0;const progress=message=>{if(!message.startsWith('下载 ')||Date.now()-last>2000){console.log(message);last=Date.now();}};
  const options={storage,workspace,packageIndex:process.env.VLH_PACKAGE_INDEX||'pypi',requirements:path.join(project,'requirements.lock.txt'),onProgress:progress,onOutput:text=>process.stdout.write(text)};
  // Optional verified archive obtained separately, to avoid redownloading during local acceptance.
  if(process.env.VLH_UV_TEST_ARCHIVE){const bytes=await fs.readFile(process.env.VLH_UV_TEST_ARCHIVE),python=await fs.readFile(process.env.VLH_PYTHON_TEST_ARCHIVE);options.fetcher=async url=>new Response(url.includes('nuget.org')?python:bytes);}
  const report={passed:[],storage,packageIndex:options.packageIndex};
  try{
    assert.equal((await probePython('python')).ok,false);report.passed.push('system Python is unavailable on PATH');
    const result=await bootstrap(options);assert.ok(result.python.startsWith(storage+path.sep));report.python=result.python;report.pythonVersion=result.pythonVersion;
    report.passed.push('downloaded managed Python and installed pinned binary dependencies without system Python');
    const checked=await probePython(result.python);assert.ok(checked.ok);report.packages=checked.checks;
    report.passed.push('real OpenCV, NumPy and backend dependencies import successfully');
    const reused=await bootstrap({...options,fetcher:()=>{throw new Error('should not download');}});assert.equal(reused.python,result.python);report.passed.push('second start reuses environment without network');
    assert.equal((await readManaged(options)).stale,false);
    await runProcess(result.python,['-m','pip','--version'],{cwd:workspace,onOutput:options.onOutput});report.passed.push('managed Python supports normal pip commands');
    const code=`from learning.curriculum import BY_ID\nfrom learning.engine import execute\nitem=BY_ID['V01']\nprint(type(item))\nimport cv2, numpy as np\nimage=np.zeros((8,8,3),dtype=np.uint8)\nassert cv2.cvtColor(image,cv2.COLOR_BGR2GRAY).shape==(8,8)\nprint('OpenCV real operation passed')`;
    await runProcess(result.python,['-c',code],{cwd:project,onOutput:options.onOutput});report.passed.push('real OpenCV image operation and curriculum import');
    assert.equal(await fs.readFile(path.join(workspace,'my-code.py'),'utf8'),'# learner code');report.passed.push('user source preserved');
  }catch(error){report.error=error.stack;throw error;}
  finally{await fs.mkdir(path.join(project,'validation'),{recursive:true});await fs.writeFile(path.join(project,'validation/bootstrap-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
