// R1A: execute actual production outbox, stop logger and seed logic with an
// isolated localStorage and Supabase double. No hosted services or credentials.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync(require('node:path').join(__dirname,'../js/app.jsx'),'utf8');
const between = (a,b) => {
  const i=src.indexOf(a),j=src.indexOf(b,i+a.length);
  assert.ok(i>=0&&j>i,'production source anchors');
  return src.slice(i,j);
};
const T='cost_management_expenses';
const KEY='cm_outbox';
const row={shop:'HELLO CYCLING',amount:160,date:'2026-11-30',category:'Transportation',notes:'From Ageo to Urawa'};
const add={table:T,op:'insert',row};
const update={table:T,op:'update',match:{id:42},row:{amount:320}};
const del={table:T,op:'delete',match:{id:42}};
const stop={table:'cost_management_stops',op:'upsert',row:{id:'s1'}};
function fixture(store=new Map()){
  let failWrite=false,failRead=false,error=null,authWait=null,afterWrite=null;
  const calls=[],events=[],nav={onLine:false},timers=[];
  const ls={getItem(k){if(failRead)throw Error('read denied');return store.get(k)??null;},
    setItem(k,v){if(failWrite)throw Error('quota');store.set(k,v);}};
  const send=async (table,op,payload,match)=>{
    calls.push({table,op,payload,match});if(afterWrite)await afterWrite();
    return {error,data:error?null:{id:42}};
  };
  const sb={auth:{async getSession(){if(authWait)await authWait;return {data:{session:{user:{id:'fixture'}}}};}},
    from:table=>({insert:payload=>({select:()=>({single:()=>send(table,'insert',payload)}),
      then(resolve,reject){return send(table,'insert',payload).then(resolve,reject);}}),
      update:payload=>({match:match=>send(table,'update',payload,match)}),
      delete:()=>({match:match=>send(table,'delete',null,match)}),
      upsert:payload=>send(table,'upsert',payload)})};
  const deps={localStorage:ls,navigator:nav,window:{dispatchEvent:e=>events.push(e)},Event:function(n){this.type=n;},
    setTimeout:fn=>timers.push(fn),supabase:sb,console,reqServerOff:false,
    SYNC_SEEDED_KEY:'seed',getStops:()=>[{id:'stop'}],getStopBlocks:()=>[],getStopCfg:()=>({}),stopToRow:x=>x,
    syncPull:async()=>{calls.push({op:'pull'});}};
  const source=between('const OUTBOX_KEY','const idOrd')+
    between('async function insertExpenseWithId(','window.addEventListener(OUTBOX_EVT, () => {')+
    between('let seedTried = false;','const useOutbox = () => {');
  const api=new Function(...Object.keys(deps),source+
    '\nreturn {writeThrough,enqueue,appendOutbox,drainOutbox,getOutbox,readOutbox,overlayExpenses,insertExpenseWithId,seedSyncFromLocal,syncNow,OUTBOX_CAP,TEMP_IDS,problem:()=>outboxProblem};')(...Object.values(deps));
  return {...api,store,nav,calls,events,ls,timers,writeFail:v=>failWrite=v,readFail:v=>failRead=v,
    reject:v=>error=v,authHold:v=>authWait=v,after:v=>afterWrite=v};
}
async function main(){
  // All save paths must acknowledge persistence; no event or mutation on failure.
  let f=fixture();f.writeFail(true);
  for(const w of [add,update,del])assert.equal((await f.writeThrough(w)).ok,false);
  assert.equal(f.enqueue(stop),null);assert.equal((await f.insertExpenseWithId(row)).ok,false);
  assert.equal(f.events.length,0);assert.equal(f.getOutbox().length,0);
  f.writeFail(false);
  assert.equal((await f.writeThrough(add)).queued,true);
  assert.equal((await f.writeThrough(update)).queued,true);
  assert.equal((await f.writeThrough(del)).queued,true);
  assert.equal(f.getOutbox().length,3);
  assert.equal(f.overlayExpenses([{id:42,amount:100}])[0].notes,row.notes);
  f.nav.onLine=true;f.reject({message:'Failed to fetch'});f.writeFail(true);
  // Another table's failed direct request falls back to the same checked queue.
  assert.equal((await f.writeThrough(stop)).ok,false);
  // Full queue: every caller, even a non-expense write/seed, must preserve it byte for byte.
  f=fixture();const full=Array.from({length:f.OUTBOX_CAP},(_,i)=>({qid:'q'+i,...add,tempId:'tmp_'+i}));
  f.store.set(KEY,JSON.stringify(full));const before=f.store.get(KEY);
  for(const w of [add,update,del,stop,{...add,row:[row,row]}])assert.equal((await f.writeThrough(w)).ok,false);
  assert.equal(f.enqueue(stop),null);assert.equal((await f.insertExpenseWithId(row)).ok,false);
  assert.equal(f.seedSyncFromLocal(),false);assert.equal(f.store.get(KEY),before);
  // Damaged or inaccessible local storage is not permission to replace the queue.
  f=fixture();f.store.set(KEY,'{broken');
  assert.equal((await f.writeThrough(add)).ok,false);assert.equal(f.enqueue(stop),null);
  assert.equal(f.store.get(KEY),'{broken');
  f.store.set(KEY,'[null]');assert.equal((await f.writeThrough(add)).ok,false);
  assert.equal(f.store.get(KEY),'[null]');f.nav.onLine=true;
  assert.equal((await f.writeThrough(add)).ok,false);await f.syncNow();assert.equal(f.calls.length,0);
  f=fixture();f.readFail(true);assert.equal((await f.writeThrough(update)).ok,false);
  assert.equal((await f.insertExpenseWithId(row)).ok,false);
  // Explicit server rejection is retained through reloads and repeated attempts;
  // dependent edits/deletes must not be sent using an unresolved temporary id.
  f=fixture();const id=(await f.insertExpenseWithId(row)).id;
  await f.writeThrough({...update,match:{id}});
  f.nav.onLine=true;f.reject({message:'invalid amount'});await f.drainOutbox();
  assert.equal(f.calls.length,1);assert.equal(f.getOutbox().length,2);
  assert.equal(f.getOutbox()[0].blocked,true);assert.equal(f.getOutbox()[0].err,'invalid amount');
  assert.deepEqual(f.getOutbox()[0].row,row);
  const reload=fixture(f.store);reload.nav.onLine=true;reload.reject({message:'invalid amount'});
  await reload.drainOutbox();assert.equal(reload.calls.length,0);
  for(let i=0;i<3;i++)await reload.drainOutbox(true);
  assert.equal(reload.getOutbox().length,2);assert.equal(reload.getOutbox()[0].tries,4);
  assert.equal(reload.calls.length,3);assert.equal(reload.getOutbox()[1].match.id,id);
  const newest={...update,match:{id},row:{amount:510}};
  reload.writeFail(true);
  assert.equal((await reload.writeThrough(newest)).ok,false);
  assert.equal(reload.getOutbox()[0].row.amount,row.amount);
  reload.writeFail(false);
  assert.equal((await reload.writeThrough(newest)).queued,true);
  assert.equal(reload.getOutbox()[0].row.amount,510);assert.equal(reload.getOutbox()[0].tempId,id);
  assert.equal(reload.getOutbox().length,3);
  assert.equal(reload.overlayExpenses([])[0].amount,510);
  assert.equal(reload.getOutbox()[1].row.amount,320);
  assert.equal(reload.getOutbox()[2].row.amount,510);
  await reload.writeThrough({...del,match:{id}});
  assert.equal((await reload.writeThrough(newest)).ok,false);
  assert.equal(reload.getOutbox().length,4);
  reload.reject(null);await reload.drainOutbox(true);
  assert.deepEqual(reload.calls.slice(-4).map(x=>x.op),['insert','update','update','delete']);
  assert.equal(reload.calls.at(-2).payload.amount,510);
  assert.equal(reload.calls.at(-1).match.id,42);assert.equal(reload.calls.at(-2).match.id,42);
  assert.equal(reload.getOutbox().length,0);
  // Network failure retains original order and has no permanent rejection flag.
  f=fixture();await f.writeThrough(add);const raw=f.store.get(KEY);
  f.nav.onLine=true;f.reject({message:'Failed to fetch'});await f.drainOutbox();
  assert.equal(f.store.get(KEY),raw);f.reject(null);await f.drainOutbox();assert.equal(f.getOutbox().length,0);
  // Concurrent drain calls and a failed local acknowledgement cannot replay an
  // already accepted insert within the active page. Later enqueues survive.
  f=fixture();await f.writeThrough(add);f.nav.onLine=true;
  let release;f.authHold(new Promise(r=>release=r));
  const first=f.drainOutbox(),second=f.drainOutbox();await second;
  f.after(()=>f.writeFail(true));release();await first;
  assert.equal(f.calls.length,1);assert.equal(f.getOutbox().length,1);assert.match(f.problem(),/Server accepted/);
  await f.drainOutbox();assert.equal(f.calls.length,1);
  f.writeFail(false);f.after(null);await f.writeThrough(update);
  await f.drainOutbox(true);assert.equal(f.calls.length,2);
  assert.equal(f.calls[1].op,'update');assert.equal(f.getOutbox().length,0);
  // Seed is all-or-none. It must not authorize a pull after a failed local write.
  f=fixture();f.nav.onLine=true;f.writeFail(true);await f.syncNow();
  assert.equal(f.store.has('seed'),false);assert.equal(f.calls.length,0);
  f.writeFail(false);await f.syncNow();assert.equal(f.store.has('seed'),true);
  assert.deepEqual(f.calls.map(x=>x.op),['upsert','upsert','pull']);
  // Stop logging uses the same checked path and only marks the stop on success.
  let status=0,flashes=0,fetches=0,result={ok:false,error:'quota'};
  const logStop=new Function('writeThrough','updateStop','flashDue','fetchData','ymdLocal','currency',
    between('  const logStop = async','  const dismissStop =')+'\nreturn logStop;')(
    async()=>result,()=>status++,()=>flashes++,async()=>fetches++,()=>row.date,'JPY');
  const fields={shop:'Shop',category:'Food',amount:100};
  assert.deepEqual(await logStop({id:'s',startedAt:0},fields),{ok:false,msg:'quota'});
  assert.equal(status,0);assert.equal(flashes,0);result={ok:true,queued:true};
  assert.equal((await logStop({id:'s',startedAt:0},fields)).ok,true);
  assert.equal(status,1);assert.equal(flashes,1);assert.equal(fetches,0);
  console.log('PASS R1A: checked insert/edit/delete/stop saves, bounded atomic queue, corrupt storage, retained rejections, explicit retry/repair, FIFO temp-id remap, concurrent drain and failed acknowledgement, atomic seed');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
