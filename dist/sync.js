// The authenticated server is the only durable source of the synchronized workspace.
export function createSync(client,{onStatus=()=>{},onConflict=()=>{}}={}){
 let user=null,version=null,queued=null,timer=null,inflight=null,blocked=false,generation=0;
 const copy=v=>JSON.parse(JSON.stringify(v)),table=()=>client.from('daybook_state');
 function close(){generation++;clearTimeout(timer);timer=null;user=null;version=null;queued=null;inflight=null;blocked=false;}
 async function open(uid,initial){close();const g=generation;user=uid;onStatus('Loading your workspace…');const {data,error}=await table().select('payload,version').eq('user_id',uid).maybeSingle();if(error||g!==generation)throw Error('Cannot read workspace');if(data){version=data.version;onStatus('Saved to cloud');return data.payload;}const result=await table().insert({user_id:uid,payload:copy(initial),version:0}).select('payload,version').single();if(result.error||g!==generation)throw Error('Cannot create workspace');version=result.data.version;onStatus('Saved to cloud');return result.data.payload;}
 function queue(payload){if(!user)throw Error('Sign in first');queued=copy(payload);onStatus(blocked?'Conflict — export a backup':'Saving…');clearTimeout(timer);if(!blocked)timer=setTimeout(()=>flush(),650);}
 // A failed write keeps the newest unsaved snapshot in memory; retry never bypasses the version check.
 async function flush(){
  clearTimeout(timer);timer=null;
  if(!user||blocked)return false;
  const g=generation;
  if(inflight){const ok=await inflight;if(g!==generation||!ok)return false;return queued?flush():!blocked;}
  if(!queued)return true;
  const payload=queued,uid=user,prev=version;queued=null;onStatus('Saving…');
  const request=(async()=>{try{
   const {data,error}=await table().update({payload,version:prev+1}).eq('user_id',uid).eq('version',prev).select('version');
   if(g!==generation)return false;
   if(error)throw error;
   if(data?.length!==1){queued??=payload;blocked=true;onStatus('Sync conflict — backup then reload');onConflict();return false;}
   version=data[0].version;onStatus(queued?'Saving…':'Saved to cloud');return true;
  }catch{if(g===generation){queued??=payload;onStatus('Save failed — retry or export backup');}return false;}})();
  inflight=request;const success=await request;
  if(g!==generation)return false;
  if(inflight===request)inflight=null;
  if(success&&queued)return flush();
  return !!success;
 }
 async function refresh(){if(!user||queued||inflight||blocked)return null;const uid=user,g=generation;const {data,error}=await table().select('payload,version').eq('user_id',uid).single();if(error||g!==generation||queued||inflight)return null;if(data.version!==version){version=data.version;onStatus('Synced from another device');return data.payload}return null;}
 return {open,queue,flush,refresh,close,pending:()=>!!(queued||inflight||blocked),retryable:()=>!!(queued&&!inflight&&!blocked),conflicted:()=>blocked};
}
