// SEC1-B: actual pinned SDK, shared scripts, AuthGate callbacks and worker.
// Synthetic transport only. No real token, user, project, network, or SQL.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {MessageChannel}=require('node:worker_threads');
const {createClient}=require('@supabase/supabase-js');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manifest=JSON.parse(read('.github/fixtures/sec1/manifest.json'));
const helper=read('js/cost-reminder-session.js'),app=read('js/app.jsx'),html=read('index.html');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const URL_BASE='https://cost-fixture.supabase.co',KEY='sb_publishable_fixture_only';
const token=(owner,rev)=>['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',Buffer.from(JSON.stringify({sub:owner,role:'authenticated',exp:4102444800,rev})).toString('base64url'),'fixture-signature'].join('.');
const session=(owner,rev=1)=>owner?{user:{id:owner},access_token:token(owner,rev)}:null;
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(predicate,label){for(let i=0;i<300;i++){const v=predicate();if(v)return v;await sleep(10);}assert.fail('Timed out: '+label);}
const panel=w=>w.document.querySelector('[data-akatsuki-broadcast-panel]')?.shadowRoot;
const feed=w=>w.document.querySelector('[data-akatsuki-broadcast]')?.shadowRoot;
const button=(r,name)=>[...(r?.querySelectorAll('button')||[])].find(b=>b.textContent===name);
const row=(owner,id,name)=>({user_id:owner,id,name,frequency:'monthly'});
const due=(owner,id,title)=>({user_id:owner,id,title,category:'general',state:'scheduled',show_at:new Date(Date.now()-5000).toISOString(),due_at:new Date(Date.now()-5000).toISOString()});
const itemA=row(A,7,'Cached A label'),itemB=row(B,8,'Cached B label');

async function fixture(){
  const {Window}=await import('happy-dom'),w=new Window({url:'https://cost-fixture.test/'});
  const calls=[],clients=[],holds=[],logs=[];
  const rows={[A]:[row(A,7,'Fresh A subscription')],[B]:[row(B,8,'Fresh B subscription')]};
  const alarms={[A]:[],[B]:[]};
  let online=true,worker=null,hold=null,foreignRead=null;
  Object.defineProperty(w.navigator,'onLine',{configurable:true,get:()=>online});
  Object.defineProperty(w.navigator,'serviceWorker',{configurable:true,get:()=>({controller:worker})});
  w.MessageChannel=MessageChannel;
  w.console={...console,warn:(...args)=>logs.push(args.map(String).join(' '))};
  w.fetch=async(input,init)=>{
    // The actual SDK supplies Authorization from its accessToken callback.
    const req=new Request(input,init),url=new URL(req.url),name=url.pathname.split('/').at(-1);
    assert.equal(url.origin,URL_BASE,'no external/live transport');
    const bearer=req.headers.get('authorization');
    assert(bearer?.startsWith('Bearer '),'explicit account token');
    const jwt=bearer.slice(7),claims=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url').toString());
    assert([A,B].includes(claims.sub),'no anonymous/public-key fallback');
    const owner=claims.sub,call={owner,rev:claims.rev,name,method:req.method,url:req.url,cache:req.cache,app:req.headers.get('x-akatsuki-app')};
    if(req.method!=='GET'&&req.method!=='HEAD')call.args=await req.json();
    calls.push(call);
    assert.equal(req.cache,'no-store');assert.equal(call.app,'cost');
    let data;
    if(name==='akatsuki_broadcast_feed')data=alarms[owner]||[];
    else if(name==='akatsuki_broadcast_shown')data=null;
    else if(name==='akatsuki_broadcast_done'){alarms[owner]=(alarms[owner]||[]).filter(r=>r.id!==call.args.p_id);data=null;}
    else if(name==='akatsuki_app_task_save')data='synthetic-occurrence';
    else if(name==='cost_management_recurring'){
      assert.equal(req.method,'GET','native recurring table must be read only');
      assert.equal(url.searchParams.get('user_id'),'eq.'+owner);
      const id=url.searchParams.get('id')?.slice(3);
      data=foreignRead||rows[owner].filter(r=>String(r.id)===id);
    }else if(['akatsuki_task_status','akatsuki_broadcasts','akatsuki_task_conditions','akatsuki_places','akatsuki_areas'].includes(name))data=[];
    else throw Error('Unexpected route '+name);
    const response=new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}});
    if(hold?.name===name){const h=hold;hold=null;h.seen.resolve(call);await h.release.promise;}
    return response;
  };
  for(const f of manifest.files){
    const bytes=fs.readFileSync(path.join(root,'.github/fixtures/sec1',f.path));
    assert.equal(bytes.length,f.bytes);
    assert.equal(crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),f.gitBlobSha);
    w.eval(bytes.toString('utf8'));
  }
  w.eval(helper);
  const ctl=w.CostReminderSession.create({url:URL_BASE,key:KEY,createClient:(url,key,options)=>{
    const client=createClient(url,key,options);clients.push({client,options});return client;
  }});
  function arm(name){assert.equal(hold,null);const h={name,seen:deferred(),release:deferred()};holds.push(h);hold=h;return h;}
  return {w,ctl,calls,clients,rows,alarms,logs,arm,setOnline:v=>{online=v;},setWorker:v=>{worker=v;},setForeign:v=>{foreignRead=v;},
    async close(){ctl.dispose();for(const h of holds)h.release.resolve();await w.happyDOM.abort();}};
}
const saves=f=>f.calls.filter(c=>c.name==='akatsuki_app_task_save');
const wire=f=>f.calls.map(c=>[c.owner,c.name]);

test('SEC1-B exact SDK: scoped feed, fresh recurring owner read, same-owner token refresh and native no-write',async()=>{
  const f=await fixture();
  try{
    assert.equal(f.ctl.accept(null),null);assert.equal(f.clients.length,0);
    assert.equal(f.ctl.accept({...session(A),access_token:null}),null);
    assert.equal(f.ctl.accept({...session(A),user:{id:A,is_anonymous:true}}),null);
    const scope=f.ctl.accept(session(A));await until(()=>f.calls.some(c=>c.name==='akatsuki_broadcast_feed'),'admitted feed');
    assert.equal(f.clients.length,1);assert.equal(f.clients[0].options.auth.persistSession,false);
    assert.equal(f.clients[0].options.auth.autoRefreshToken,false);
    const e=scope.createEditor();await e.open(itemA);
    const p=panel(f.w),save=await until(()=>button(p,'Add task'),'fresh source editor');
    const title=p.querySelector('input[placeholder="What needs doing"]');
    assert.equal(title.value,'Review expense: Fresh A subscription');
    assert.equal(p.querySelector('select[aria-label="Repeat"]').value,'0');
    title.value='Unsaved expense reminder';
    assert.equal(f.ctl.accept(session(A,2)),scope);
    assert.equal(f.clients.length,1);assert.equal(panel(f.w),p);
    assert.equal(title.value,'Unsaved expense reminder');
    save.click();const request=await until(()=>saves(f)[0],'save under refreshed token');
    assert.equal(request.owner,A);assert.equal(request.rev,2);
    assert.equal(request.args.p_source_app,'cost');assert.equal(request.args.p_source_task_id,'recurring:7');
    assert.equal(request.args.p_title,'Unsaved expense reminder');assert.equal(request.args.p_repeat_days,0);
    assert.equal(request.args.p_expected_id,null);
    assert.equal(f.calls.filter(c=>c.name==='cost_management_recurring'&&c.method!=='GET').length,0);
    assert.equal(f.calls.some(c=>c.name==='cost_management_expenses'),false);
    assert.equal(f.calls.filter(c=>c.name==='akatsuki_broadcast_feed').length,1);
    e.dispose();
  }finally{await f.close();}
});

test('SEC1-B delayed feed and saved intent cannot cross direct A→B→A; detached old controls are inert',async()=>{
  const f=await fixture();
  try{
    f.alarms[A]=[due(A,'a-alarm','Owner A private')];f.alarms[B]=[due(B,'b-alarm','Owner B private')];
    const oldRead=f.arm('akatsuki_broadcast_feed'),a=f.ctl.accept(session(A));await oldRead.seen.promise;
    const oldEditor=a.createEditor();await oldEditor.open(itemA);
    const p=panel(f.w),save=await until(()=>button(p,'Add task'),'old editor');
    const oldClient=f.clients[0].client,ack=f.arm('akatsuki_app_task_save');save.click();
    const dispatched=await ack.seen.promise;assert.equal(dispatched.owner,A);
    const b=f.ctl.accept(session(B));assert.equal(a.current(),false);assert.equal(oldEditor.current(),false);assert.equal(panel(f.w),undefined);
    await until(()=>feed(f.w)?.textContent.includes('Owner B private'),'new owner feed');
    oldRead.release.resolve();ack.release.resolve();await sleep(50);
    assert(!feed(f.w).textContent.includes('Owner A private'));assert.equal(panel(f.w),undefined);
    const n=f.calls.length;save.click();await oldEditor.open(itemA);
    await oldClient.rpc('akatsuki_broadcast_done',{p_id:'a-alarm',p_app:'cost'});
    assert.equal(f.calls.length,n,'retired SDK callback never reaches the network');
    assert.equal(saves(f).length,1);
    const bEditor=b.createEditor();
    await assert.rejects(bEditor.open(itemA),/not verified/);
    const before=f.calls.length;
    await assert.rejects(bEditor.open({...itemA,user_id:B}),/not verified/);
    assert.equal(f.calls.length,before+1,'live owner/id lookup rejects a forged stale source');
    f.setForeign([row(A,8,'Wrong owner')]);
    await assert.rejects(bEditor.open(itemB),/not verified/);
    f.setForeign(null);await bEditor.open(itemB);
    await until(()=>button(panel(f.w),'Add task'),'B editor');
    assert.equal(panel(f.w).querySelector('input[placeholder="What needs doing"]').value,'Review expense: Fresh B subscription');
    const returned=f.ctl.accept(session(A,3));
    assert.notEqual(returned,a);assert(!a.current());assert(!b.current());
    assert.equal(panel(f.w),undefined);
    await until(()=>feed(f.w)?.textContent.includes('Owner A private'),'new A epoch');
    const oldDone=button(feed(f.w),'Done');
    f.ctl.accept(null);assert.equal(feed(f.w),undefined);assert.equal(panel(f.w),undefined);
    const count=f.calls.length;oldDone.click();await sleep(30);assert.equal(f.calls.length,count);
    assert.equal(f.alarms[A][0].id,'a-alarm');
  }finally{await f.close();}
});

test('SEC1-B delayed native identity and status reads are dropped on view/account change',async()=>{
  const f=await fixture();
  try{
    const a=f.ctl.accept(session(A));await until(()=>f.calls.length>0,'feed');
    const editor=a.createEditor(),source=f.arm('cost_management_recurring');
    const opening=editor.open(itemA);await source.seen.promise;
    editor.dispose();source.release.resolve();await opening;assert.equal(panel(f.w),undefined);
    const second=a.createEditor(),status=f.arm('akatsuki_task_status');
    const pending=second.open(itemA);await status.seen.promise;
    f.ctl.accept(session(B));status.release.resolve();await pending;
    assert.equal(panel(f.w),undefined);assert.equal(saves(f).length,0);
    assert(!second.current());
  }finally{await f.close();}
});

test('SEC1-B offline and old worker fail closed; supported worker allows live-only requests; switch before dispatch fenced',async()=>{
  const f=await fixture();
  try{
    // First prove offline rejects before dispatch (including a source lookup).
    f.setOnline(false);const a=f.ctl.accept(session(A)),e=a.createEditor();
    await assert.rejects(e.open(itemA),/live connection/i);assert.equal(f.calls.length,0);
    f.setOnline(true);
    let asks=0;
    f.setWorker({postMessage(_data,ports){asks++;ports[0].postMessage({type:'old-worker',release:'94'});}});
    await assert.rejects(e.open(itemA),/updated Cost app/i);assert.equal(f.calls.length,0);assert(asks>=1);
    const gate=deferred(),portsReady=deferred();
    const supported={postMessage(data,ports){assert.equal(data.type,'cm-reminder-network-v1');portsReady.resolve(ports[0]);gate.promise.then(()=>ports[0].postMessage({type:'cm-reminder-network-v1',release:'95'}));}};
    f.setWorker(supported);
    const opening=e.open(itemA);await portsReady.promise;
    f.ctl.accept(session(B));gate.resolve();await opening;
    await until(()=>f.calls.some(c=>c.owner===B&&c.name==='akatsuki_broadcast_feed'),'new B feed');
    assert(f.calls.every(c=>c.owner===B),'old A request never dispatched after worker handshake');
    const b=f.ctl.accept(session(B)),editor=b.createEditor();
    await editor.open(itemB);await until(()=>button(panel(f.w),'Add task'),'live worker editor');
    f.setOnline(false);const n=f.calls.length;
    button(panel(f.w),'Add task').click();await until(()=>panel(f.w)?.textContent.includes('live connection'),'offline save error');
    assert.equal(f.calls.length,n);assert.equal(saves(f).length,0);
    assert.equal(panel(f.w).querySelector('input[placeholder="What needs doing"]').value,'Review expense: Fresh B subscription');
    f.setOnline(true);button(panel(f.w),'Add task').click();await until(()=>saves(f).length===1,'explicit online retry');
    assert.equal(saves(f)[0].owner,B);
  }finally{await f.close();}
});

test('SEC1-B worker explicitly bypasses native cache for no-store; legacy native offline cache remains intact',async()=>{
  const handlers={},calls=[],cacheData=new Map();
  let online=true;
  const self={registration:{scope:'https://cost-fixture.test/'},location:new URL('https://cost-fixture.test/'),addEventListener:(type,cb)=>{handlers[type]=cb;}};
  const cache={put:async(req,res)=>cacheData.set(req.url,res.clone()),match:async req=>cacheData.get(req.url)?.clone()};
  const caches={open:async name=>{calls.push(['open',name]);return cache;}};
  const fetch=async req=>{calls.push(['network',req.cache]);if(!online)throw Error('fixture offline');return new Response('fresh');};
  vm.runInNewContext(read('sw.js'),{self,caches,URL,Request,fetch});
  const send=req=>new Promise((resolve,reject)=>handlers.fetch({request:req,respondWith:p=>Promise.resolve(p).then(resolve,reject)}));
  const url=URL_BASE+'/rest/v1/akatsuki_task_status?select=*';
  cacheData.set(url,new Response('previous cached row'));
  online=false;
  await assert.rejects(send(new Request(url,{cache:'no-store'})),/fixture offline/);
  assert.deepEqual(calls,[['network','no-store']]);
  calls.length=0;assert.equal(await (await send(new Request(url))).text(),'previous cached row');
  assert(calls.some(c=>c[0]==='open'&&c[1]==='cm-data-v1'));
  online=true;calls.length=0;
  assert.equal(await (await send(new Request(url,{cache:'no-store'}))).text(),'fresh');
  assert.deepEqual(calls,[['network','no-store']]);assert.equal(await cacheData.get(url).text(),'previous cached row');
  let reply;
  handlers.message({data:{type:'cm-reminder-network-v1'},ports:[{postMessage:r=>{reply=r;}}]});
  assert.equal(reply.type,'cm-reminder-network-v1');assert.equal(reply.release,'104');
  assert.match(html,/js\/cost-reminder-session\.js\?v=104/);
});

// Evaluate the actual AuthGate's pre-JSX hooks and callbacks with a minimal
// hook harness, preserving asynchronous event ordering and session transitions.
function gateFixture({initial=session(A),search='',storedAt=0,exchange,logout}={}){
  const start=app.indexOf('function AuthGate() {'),end=app.indexOf('  if (!ready) return <AuthSplash/>;',start);
  assert(start>=0&&end>start);
  let effects=[],state=[],refs=[],stateCursor=0,refCursor=0,listener=null,cleanups=[],unsubscribed=false;
  const values=new Map(storedAt?[['cm_signed_in_at',String(storedAt)]]:[]),accepted=[],notes=[],urls=[];
  let disposed=0,stopped=0,signouts=0,exchanges=0,current=initial;
  const initialRead=deferred();
  const auth={getSession:()=>initialRead.promise,onAuthStateChange(cb){listener=cb;return {data:{subscription:{unsubscribe(){unsubscribed=true;listener=null;}}}};},
    async exchangeCodeForSession(code){exchanges++;assert.equal(code,'fixture-code');return exchange?exchange():{error:{message:'failed'}};},
    async signOut(){signouts++;return logout?logout():{error:null};}};
  const window={location:{search},history:{replaceState:(_a,_b,url)=>urls.push(url)},cm:{hubLoc:{stop(){stopped++;}}},
    CostReminderSession:{create:()=>({accept(s){accepted.push(s?.user?.id||null);return s?{owner:s.user.id}:null;},dispose(){disposed++;}})}};
  const env={window,supabase:{auth},SUPABASE_URL:URL_BASE,SUPABASE_KEY:KEY,createCostClient:()=>{},SIGNED_IN_AT:'cm_signed_in_at',SESSION_MAX_DAYS:30,
    authRedirect:()=> 'https://fixture.test/',URLSearchParams,Date,setTimeout,clearTimeout,
    localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},
    useState(value){const i=stateCursor++;if(!(i in state))state[i]=value;return [state[i],v=>{state[i]=v;if(i===2)notes.push(v);}];},
    useRef(value){const i=refCursor++;return refs[i]||(refs[i]={current:value});},
    useEffect(fn){effects.push(fn);}};
  const context=vm.createContext(env);
  const Gate=vm.runInContext(app.slice(start,end)+'\nreturn {session,ready,authNote,reminderScope,signOut};}\nAuthGate;',context);
  const render=()=>{stateCursor=refCursor=0;return Gate();};
  const view=render();cleanups=effects.map(fn=>fn());effects=[];
  return {view,accepted,notes,urls,values,initialRead,resolve(s=initial){initialRead.resolve({data:{session:s},error:null});},
    event(event,s){current=s;listener?.(event,s);},state:()=>state.slice(),get signouts(){return signouts;},get exchanges(){return exchanges;},get stopped(){return stopped;},
    get disposed(){return disposed;},get unsubscribed(){return unsubscribed;},close(){for(const c of cleanups)c();}};
}

test('SEC1-B actual AuthGate ignores delayed initial session, handles refresh/replacement/sign-out and cleans subscription',async()=>{
  const f=gateFixture();try{
    f.event('SIGNED_IN',session(B));f.resolve(session(A));await sleep(20);
    assert.deepEqual(f.accepted,[B]);assert.equal(f.state()[0].user.id,B);
    f.event('TOKEN_REFRESHED',session(B,2));assert.equal(f.state()[0].access_token,token(B,2));
    f.event('SIGNED_IN',session(A,3));assert.equal(f.state()[0].user.id,A);
    f.event('SIGNED_OUT',null);assert.equal(f.state()[0],null);assert.equal(f.stopped,1);
  }finally{f.close();}assert.equal(f.disposed,1);assert(f.unsubscribed);
});
test('SEC1-B actual AuthGate handles PKCE fallback without stale exchange resurrecting an account',async()=>{
  const exchange=deferred(),f=gateFixture({initial:null,search:'?code=fixture-code',exchange:()=>exchange.promise});
  try{
    f.event('INITIAL_SESSION',null);f.resolve(null);await until(()=>f.exchanges===1,'explicit exchange');
    f.event('SIGNED_IN',session(B));exchange.resolve({error:null});await sleep(20);
    assert.deepEqual(f.accepted,[B]);assert.equal(f.state()[0].user.id,B);assert(f.urls.length>=1);
  }finally{f.close();}
});
test('SEC1-B actual AuthGate retires before explicit sign-out; uncertain logout and local expiry stay closed',async()=>{
  const logout=deferred(),f=gateFixture({logout:()=>logout.promise});
  try{
    f.resolve();await until(()=>f.accepted.length===1,'initial admitted session');
    const closing=f.view.signOut();assert.equal(f.state()[0],null);assert.equal(f.accepted.at(-1),null);
    f.event('TOKEN_REFRESHED',session(A,2));assert.equal(f.state()[0],null);
    logout.resolve({error:{message:'fixture failure'}});await closing;
    assert.match(f.notes.at(-1),/could not be confirmed/);
    f.event('SIGNED_IN',session(A,3));assert.equal(f.state()[0],null);
    f.event('SIGNED_OUT',null);f.event('SIGNED_IN',session(B));assert.equal(f.state()[0].user.id,B);
  }finally{f.close();}
  const expired=gateFixture({storedAt:Date.now()-31*86400000});try{
    expired.resolve();await until(()=>expired.signouts===1,'local expiry');
    assert(expired.accepted.every(s=>s===null));assert.equal(expired.state()[0],null);
  }finally{expired.close();}
});
test('SEC1-B wiring keeps native workflows and binds recurring view to captured scope',()=>{
  assert.doesNotMatch(app,/AkatsukiBroadcast\s*\(\s*supabase/);
  assert.match(app,/function App\(\{ session, onSignOut, reminderScope \}\)/);
  assert.match(app,/ThemeContext\.Provider value=\{\{[^}]+supabase, reminderScope, fetchData,/);
  assert.match(app,/const reminderEditor=useMemo\(\(\)=>reminderScope\?\.createEditor\(\)\|\|null,\[reminderScope\]\)/);
  assert.match(app,/useEffect\(\(\)=>\(\)=>\{reminderEditor\?\.dispose\(\);\},\[reminderEditor\]\)/);
  assert.match(app,/if\(!reminderEditor\.current\(\)\)return;/);
  assert.match(html,/@supabase\/supabase-js@2\.118\.0/);
  console.log('PASS SEC1-B Cost: actual SDK and shared scripts, authenticated view/transport lifetimes, verified recurring identity, offline and worker boundary, AuthGate event sequencing');
});
