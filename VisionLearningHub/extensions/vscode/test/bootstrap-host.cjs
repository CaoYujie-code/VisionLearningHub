'use strict';
const vscode=require('vscode');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
exports.run=async()=>{
  let hub;const passed=[];
  try{
    const extension=vscode.extensions.all.find(e=>e.id.toLowerCase()==='caoyujie-code.vision-learning-hub');assert.ok(extension);hub=await extension.activate();
    await assert.rejects(hub.ensure(),error=>error.code==='ENVIRONMENT_MISSING');
    assert.equal(await hub.python(),'');passed.push('fresh VS Code profile has no configured or discoverable Python');
    const items=await hub.getChildren();assert.ok(items.some(item=>hub.getTreeItem(item).command.command==='visionLearning.setupEnvironment'));passed.push('missing environment exposes one-click setup in learning sidebar');
    const root=hub.context.globalStorageUri.fsPath,cache=process.env.VLH_BOOTSTRAP_CACHE;
    assert.ok(cache,'isolated acceptance requires verified cached downloads');
    await fs.mkdir(path.join(root,'managed'),{recursive:true});
    for(const name of ['tools','cache'])await fs.cp(path.join(cache,'managed',name),path.join(root,'managed',name),{recursive:true});
    // Cache contains only official archives, the verified tool and downloaded wheels.
    // No ready record or Python environment is copied: the extension builds both.
    await vscode.workspace.getConfiguration('visionLearning').update('packageIndex','tsinghua',vscode.ConfigurationTarget.Global);
    const workspace=vscode.workspace.workspaceFolders[0].uri.fsPath;
    await fs.writeFile(path.join(workspace,'my-first-code.py'),'# keep my own code');
    await vscode.commands.executeCommand('visionLearning.setupEnvironment');
    assert.ok(hub.service);assert.ok(hub.pythonExe.startsWith(root+path.sep));
    passed.push('one-click command prepares private Python and starts packaged learning service');
    const report=await require('../src/environment.cjs').probePython(hub.pythonExe);assert.ok(report.ok);assert.equal(report.python,'3.13.17');passed.push('official Python 3.13.17 imports all required packages in native VS Code');
    const boot=await hub.request('/bootstrap');assert.equal(boot.lessons.length,53);passed.push('all 53 lessons load in automatically configured environment');
    await hub.openExercise('V01');const source=(await hub.request('/lesson/V01/reference')).code;await fs.writeFile(hub.file('V01'),source,'utf8');
    const result=await hub.run('V01',true);assert.ok(result.result?.passed,JSON.stringify(result));assert.equal(result.result.reports.length,5);passed.push('native V01 source passes five real OpenCV acceptance cases');
    await hub.request('/settings/bookmarks','PUT',{value:['R01']});const original=hub.pythonExe;
    await hub.restart();assert.equal(hub.pythonExe,original);assert.deepEqual((await hub.request('/bootstrap')).settings['hub.bookmarks'],['R01']);passed.push('service restart reuses interpreter and preserves learning data');
    assert.equal(await fs.readFile(path.join(workspace,'my-first-code.py'),'utf8'),'# keep my own code');
    await assert.rejects(fs.access(path.join(workspace,'.vscode','settings.json')));passed.push('setup preserves learner files without writing machine-specific project settings');
    await fs.writeFile(process.env.VLH_TEST_REPORT,JSON.stringify({passed,python:hub.pythonExe},null,2));
  }catch(error){await fs.writeFile(process.env.VLH_TEST_REPORT,JSON.stringify({passed,error:error.stack},null,2));throw error;}
  finally{if(hub){hub.panel?.dispose();await hub.stop();}}
};
