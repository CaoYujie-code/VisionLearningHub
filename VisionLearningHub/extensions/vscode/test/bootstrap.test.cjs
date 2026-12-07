'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {zipSync}=require('fflate');
const {UV,extractPython,bootstrap,readManaged,downloadUv,cleanEnvironment,runProcess,supported,workspaceKey}=require('../src/bootstrap.cjs');
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
async function fixture(t){
  const storage=await fs.mkdtemp(path.join(os.tmpdir(),'vision-bootstrap-'));
  t.after(()=>fs.rm(storage,{recursive:true,force:true}));
  const workspace=path.join(storage,'学习 工程'),requirements=path.join(storage,'requirements.lock.txt');
  await fs.mkdir(workspace);await fs.writeFile(path.join(workspace,'learner.py'),'# keep my source');
  await fs.writeFile(requirements,'numpy==2.3.5\n');
  const root=path.join(storage,'managed'),tools=path.join(root,'tools');await fs.mkdir(tools,{recursive:true});
  // Offline unit fixture: bootstrap must still verify this receipt on every use.
  const executable=path.join(tools,'uv-'+UV.version+'.exe'),bytes=Buffer.from('fake uv test fixture');
  await fs.writeFile(executable,bytes);await fs.writeFile(executable+'.json',JSON.stringify({archive:UV.sha256,executable:sha(bytes)}));
  const calls=[];
  const options={storage,workspace,requirements,platform:'win32',arch:'x64',fetcher:()=>{throw new Error('unexpected download');},probe:async()=>({ok:true,python:'3.13.17',checks:[]}),prepare:async({directory})=>{await fs.writeFile(path.join(directory,'python.exe'),'test python');},run:async(file,args,settings)=>{
    calls.push({file,args,settings});
  }};
  return {options,storage,root,workspace,requirements,executable,calls};
}
test('clean Windows setup creates a private environment and pins binary-only packages',async t=>{
  const f=await fixture(t),result=await bootstrap(f.options);
  assert.equal(f.calls.length,1);assert.ok(f.calls[0].args.includes('--only-binary'));assert.equal(f.calls[0].args[f.calls[0].args.indexOf('--python')+1],result.python);
  assert.ok(result.python.startsWith(path.join(f.root,'environments')+path.sep));
  assert.equal((await readManaged(f.options)).python,result.python);assert.equal((await readManaged(f.options)).stale,false);
  assert.equal(await fs.readFile(path.join(f.workspace,'learner.py'),'utf8'),'# keep my source');
  await assert.rejects(fs.access(path.join(f.root,'install.lock')));
});
test('healthy saved environment is reused without downloading or reinstalling',async t=>{
  const f=await fixture(t),first=await bootstrap(f.options);f.calls.length=0;
  const reused=await bootstrap(f.options);assert.equal(reused.python,first.python);assert.equal(f.calls.length,0);
});
test('dependency changes build a new environment and preserve the previous one',async t=>{
  const f=await fixture(t),first=await bootstrap(f.options);await fs.appendFile(f.requirements,'httpx==0.28.1\n');
  assert.equal((await readManaged(f.options)).stale,true);
  const next=await bootstrap(f.options);assert.notEqual(next.python,first.python);await fs.access(first.python);assert.equal(next.stale,false);
});
test('installation failure retains active environment, removes only this attempt, and can retry',async t=>{
  const f=await fixture(t),first=await bootstrap(f.options);await fs.appendFile(f.requirements,'httpx==0.28.1\n');
  const runner=f.options.run;
  await assert.rejects(bootstrap({...f.options,run:async(...args)=>{await runner(...args);if(args[1][0]==='pip')throw new Error('network unavailable');}}),/network unavailable/);
  assert.equal((await readManaged(f.options)).python,first.python);assert.equal((await fs.readdir(path.join(f.root,'environments'))).length,1);
  assert.equal(await fs.readFile(path.join(f.workspace,'learner.py'),'utf8'),'# keep my source');
  assert.notEqual((await bootstrap(f.options)).python,first.python);
});
test('cancel after environment creation cleans incomplete files and never writes readiness',async t=>{
  const f=await fixture(t),controller=new AbortController(),runner=f.options.run;
  await assert.rejects(bootstrap({...f.options,signal:controller.signal,run:async(...args)=>{await runner(...args);controller.abort();}}),/取消/);
  assert.equal(await readManaged(f.options),null);assert.deepEqual(await fs.readdir(path.join(f.root,'environments')),[]);
  assert.ok((await bootstrap(f.options)).python);
});
test('post-install diagnosis failure does not activate the incomplete interpreter',async t=>{
  const f=await fixture(t);
  await assert.rejects(bootstrap({...f.options,probe:async()=>({ok:false,checks:[{ok:false,label:'OpenCV',error:'DLL missing'}]})}),/OpenCV: DLL missing/);
  assert.equal(await readManaged(f.options),null);
});
test('another live setup holds the install lock; a cancelled caller cannot delete it',async t=>{
  const f=await fixture(t),lock=path.join(f.root,'install.lock'),record=JSON.stringify({pid:process.pid,owner:'another-window'});
  await fs.writeFile(lock,record);await assert.rejects(bootstrap(f.options),/另一个窗口/);assert.equal(await fs.readFile(lock,'utf8'),record);assert.equal(f.calls.length,0);
});
test('tampered cached tool must download and pass archive checksum before executing',async t=>{
  const f=await fixture(t);await fs.writeFile(f.executable,'tampered');
  await assert.rejects(bootstrap({...f.options,fetcher:async()=>new Response('untrusted zip')}),/SHA256/);assert.equal(f.calls.length,0);
});
test('download rejects non-HTTPS redirects, HTTP failures and oversized payloads',async()=>{
  await assert.rejects(downloadUv({fetcher:async()=>new Response(null,{status:302,headers:{location:'http://example.org/file'}})}),/非官方地址/);
  await assert.rejects(downloadUv({fetcher:async()=>new Response(null,{status:503})}),/503/);
  await assert.rejects(downloadUv({fetcher:async()=>new Response(new Uint8Array(65*1024*1024))}),/大小异常/);
});
test('unsupported systems and pre-cancelled setup do not download or mutate files',async t=>{
  const f=await fixture(t);assert.ok(supported('win32','x64'));assert.ok(!supported('win32','arm64'));
  await assert.rejects(bootstrap({...f.options,platform:'linux'}),/Windows x64/);
  const controller=new AbortController();controller.abort();await assert.rejects(bootstrap({...f.options,signal:controller.signal}),/取消/);assert.equal(f.calls.length,0);
});
test('saved environment paths cannot escape managed storage or select another workspace',async t=>{
  const f=await fixture(t);await bootstrap(f.options);
  const filename=path.join(f.root,'records',workspaceKey(f.workspace)+'.json'),record=JSON.parse(await fs.readFile(filename,'utf8'));
  await fs.writeFile(filename,JSON.stringify({...record,environment:'../../learner'}));assert.equal(await readManaged(f.options),null);
  await fs.writeFile(filename,JSON.stringify({...record,workspace:'other'}));assert.equal(await readManaged(f.options),null);
});
test('inherited Python and uv settings cannot redirect installation into user environments',()=>{
  const previous=process.env.UV_PROJECT_ENVIRONMENT;process.env.UV_PROJECT_ENVIRONMENT='do-not-modify';
  try{const env=cleanEnvironment('storage');assert.equal(env.UV_PROJECT_ENVIRONMENT,undefined);assert.equal(env.PYTHONPATH,undefined);assert.equal(env.UV_PYTHON_DOWNLOADS,'never');assert.equal(env.UV_NO_CONFIG,'1');}
  finally{if(previous===undefined)delete process.env.UV_PROJECT_ENVIRONMENT;else process.env.UV_PROJECT_ENVIRONMENT=previous;}
});
test('process cancellation and timeout wait for termination; nonzero exits report diagnostics',async()=>{
  const controller=new AbortController();setTimeout(()=>controller.abort(),100);
  await assert.rejects(runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{signal:controller.signal}),/取消/);
  await assert.rejects(runProcess(process.execPath,['-e','setInterval(()=>{},1000)'],{timeout:100}),/超时/);
  await assert.rejects(runProcess(process.execPath,['-e','process.stderr.write("missing DLL");process.exit(7)']),/missing DLL/);
});

test('official Python archive extraction rejects traversal and keeps native file layout',async t=>{
  const f=await fixture(t),destination=path.join(f.storage,'extracted');
  const valid={'tools/python.exe':Buffer.from('test'),'tools/Lib/os.py':Buffer.from('# standard library')};
  await extractPython(zipSync(valid),destination);assert.equal(await fs.readFile(path.join(destination,'Lib','os.py'),'utf8'),'# standard library');
  await assert.rejects(extractPython(zipSync({...valid,'tools/../escaped.txt':Buffer.from('no')}),destination),/非法路径/);
  await assert.rejects(fs.access(path.join(f.storage,'escaped.txt')));
});

test('automatic Python discovery skips Windows Store aliases and relative PATH entries',async t=>{
  const {findSystemPython,probePython}=require('../src/environment.cjs');const f=await fixture(t);
  const aliases=path.join(f.storage,'WindowsApps'),real=path.join(f.storage,'real');await fs.mkdir(aliases);await fs.mkdir(real);
  await fs.writeFile(path.join(aliases,'python.exe'),'store alias');await fs.writeFile(path.join(real,'python.exe'),'real interpreter');
  assert.equal(await findSystemPython({platform:'win32',pathValue:['.',aliases,real].join(path.delimiter)}),path.join(real,'python.exe'));
  assert.equal(await findSystemPython({platform:'win32',pathValue:aliases}),'');assert.equal((await probePython('')).ok,false);
});

test('a stale install lock from an exited process is reclaimed before retry',async t=>{
  const f=await fixture(t);await fs.writeFile(path.join(f.root,'install.lock'),JSON.stringify({pid:2147483647,owner:'exited-host'}));
  assert.ok((await bootstrap(f.options)).python);await assert.rejects(fs.access(path.join(f.root,'install.lock')));
});
test('corrupt empty readiness is ignored and never becomes an external interpreter',async t=>{
  const f=await fixture(t);await bootstrap(f.options);await fs.writeFile(path.join(f.root,'records',workspaceKey(f.workspace)+'.json'),'null');
  assert.equal(await readManaged(f.options),null);assert.ok((await bootstrap(f.options)).python);
});

test('selected package mirror is scoped to the installation command and unknown sources are rejected',async t=>{
  const f=await fixture(t);await bootstrap({...f.options,packageIndex:'tsinghua'});
  const args=f.calls[0].args;assert.equal(args[args.indexOf('--default-index')+1],'https://mirrors.tuna.tsinghua.edu.cn/pypi/web/simple');
  await assert.rejects(bootstrap({...f.options,packageIndex:'http://unknown.example'}),/下载源/);
});

test('native module diagnostic output cannot hide the actual environment check report',()=>{
  const {parseProbe}=require('../src/environment.cjs');
  const value={checks:[{module:'cv2',ok:false,error:'DLL load failed'}],python:'3.13.17'};
  assert.deepEqual(parseProbe('OpenCV bindings warning\n__VISION_ENV_REPORT__'+JSON.stringify(value)+'\n'),value);
  assert.throws(()=>parseProbe('DLL failed without a report'),/未返回/);
});
