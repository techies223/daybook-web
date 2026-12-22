import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
const restore=app.slice(app.indexOf("$('import-file').onchange="),app.indexOf("window.addEventListener('hashchange'"));
function restoreFixture({demo=false,pending=false,confirm=false,ok=true}={}){
 const nodes={'import-file':{},dialog:{open:true,close(){this.open=false}}},messages=[],prompts=[];let saves=0,flushes=0;
 const state={tasks:['current']};
 const run=new Function('$','demoMode','syncReady','validBackup','sync','normalize','confirm','persist','render','toast','state',restore+';return {handler:$(\'import-file\').onchange,getState:()=>state};')(
  k=>nodes[k],demo,true,()=>true,{pending:()=>pending,flush:async()=>{flushes++;return ok}},x=>x,p=>{prompts.push(p);return confirm},()=>{saves++},()=>{},m=>messages.push(m),state);
 return {...run,state,messages,prompts,getSaves:()=>saves,getFlushes:()=>flushes,run:()=>run.handler({target:{files:[{text:async()=>JSON.stringify({tasks:['old']})}],value:'x'}})};
}
test('cancelled restore leaves current state unchanged',async()=>{const f=restoreFixture();await f.run();assert.deepEqual(f.getState().tasks,['current']);assert.equal(f.getSaves(),0);assert.match(f.prompts[0],/every device/);assert.match(f.prompts[0],/not a merge/);});
test('restore with pending edits is blocked and demo cannot write',async()=>{for(const opts of [{pending:true,confirm:true},{demo:true,confirm:true}]){const f=restoreFixture(opts);await f.run();assert.deepEqual(f.getState().tasks,['current']);assert.equal(f.getSaves(),0);assert.equal(f.getFlushes(),0)}});
test('confirmed restore reports cloud result, not premature success',async()=>{const f=restoreFixture({confirm:true,ok:false});await f.run();assert.equal(f.getSaves(),1);assert.equal(f.getFlushes(),1);assert.match(f.messages.at(-1),/not saved to cloud/);});
const recovery=app.slice(app.indexOf('async function recoverOrRefresh(){'),app.indexOf("window.addEventListener('beforeunload'"));
test('online and focus retry a non-conflicted pending write, not a demo or conflict',async()=>{for(const mode of ['retry','blocked','demo','clean']){let handlers={},flush=0,refresh=0;const run=new Function('sync','demoMode','syncReady','$','window','normalize','render','status',recovery+';')({retryable:()=>mode==='retry'||mode==='demo',pending:()=>mode==='blocked'||mode==='retry',flush:async()=>{flush++},refresh:async()=>{refresh++;return null}},mode==='demo',true,()=>({open:false}),{addEventListener:(n,fn)=>{handlers[n]=fn}},x=>x,()=>{},()=>{});await handlers.online();await handlers.focus();assert.equal(flush,mode==='retry'?2:0);assert.equal(refresh,mode==='clean'?2:0)}});
