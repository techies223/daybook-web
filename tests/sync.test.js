import {test} from 'node:test';import assert from 'node:assert/strict';import {createSync} from '../dist/sync.js';
function backend(){let row=null,offline=false;const table=()=>{let uid,version,op,payload;const q={select(){return q},eq(k,v){if(k==='user_id')uid=v;if(k==='version')version=v;return q},insert(v){op='insert';payload=v;return q},update(v){op='update';payload=v;return q},maybeSingle(){return Promise.resolve({data:row&&row.user_id===uid?row:null,error:null})},single(){if(op==='insert'){row=structuredClone(payload);return Promise.resolve({data:row,error:null})}return Promise.resolve({data:row,error:null})},then(resolve){if(op==='update'){if(offline)return resolve({data:null,error:Error('offline')});if(!row||row.user_id!==uid||row.version!==version)return resolve({data:[],error:null});row={...row,...structuredClone(payload)};return resolve({data:[{version:row.version}],error:null})}}};return q};return {from:table,current:()=>row,setOffline:v=>offline=v};}
test('save and reopen in a second device',async()=>{let server=backend(),a=createSync(server),b=createSync(server);await a.open('owner',{tasks:[]});a.queue({tasks:[{title:'Test'}]});assert.ok(await a.flush());assert.deepEqual(await b.open('owner',{}),{tasks:[{title:'Test'}]});a.close();b.close()});
test('concurrent device does not overwrite newer cloud state',async()=>{let server=backend(),a=createSync(server),conflict=false,b=createSync(server,{onConflict:()=>conflict=true});await a.open('owner',{tasks:[]});await b.open('owner',{});a.queue({tasks:['newer']});assert.ok(await a.flush());b.queue({tasks:['stale']});assert.equal(await b.flush(),false);assert.ok(conflict);assert.deepEqual(server.current().payload.tasks,['newer']);a.close();b.close()});

test('failed write can be retried after reconnect without a new edit',async()=>{
 const server=backend(),statuses=[],a=createSync(server,{onStatus:s=>statuses.push(s)});
 await a.open('owner',{tasks:[]});server.setOffline(true);
 a.queue({tasks:['unsaved']});assert.equal(await a.flush(),false);
 assert.ok(a.pending());assert.ok(a.retryable());assert.deepEqual(server.current().payload.tasks,[]);
 server.setOffline(false);assert.equal(await a.flush(),true);assert.equal(a.pending(),false);
 assert.deepEqual(server.current().payload.tasks,['unsaved']);assert.equal(statuses.at(-1),'Saved to cloud');a.close();
});
test('retry after connection failure still blocks stale writes',async()=>{
 const server=backend(),a=createSync(server),b=createSync(server);await a.open('owner',{tasks:[]});await b.open('owner',{});
 server.setOffline(true);b.queue({tasks:['unsaved phone']});assert.equal(await b.flush(),false);
 server.setOffline(false);a.queue({tasks:['newer PC']});assert.equal(await a.flush(),true);
 assert.equal(await b.flush(),false);assert.ok(b.conflicted());assert.equal(b.retryable(),false);
 assert.equal(await b.flush(),false);assert.deepEqual(server.current().payload.tasks,['newer PC']);a.close();b.close();
});
test('newer queued edits replace the failed snapshot',async()=>{
 const server=backend(),a=createSync(server);await a.open('owner',{tasks:[]});server.setOffline(true);
 a.queue({tasks:['draft 1']});assert.equal(await a.flush(),false);
 a.queue({tasks:['draft 2']});server.setOffline(false);assert.equal(await a.flush(),true);
 assert.deepEqual(server.current().payload.tasks,['draft 2']);a.close();
});
