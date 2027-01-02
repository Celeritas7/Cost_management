// Smart > Places: hubs shared between devices, the four parts in one place, and "Find shops here" with one lookup.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const babel=require(require.resolve('playwright').replace(/index.js$/,'lib/transform/babelBundle.js'));
const src=fs.readFileSync(path.join(__dirname,'../js/app.jsx'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return src.slice(i,j);};
const jsx=code=>babel.babelTransform(code,'x.jsx',false,[],[]).code;
const J=x=>JSON.parse(JSON.stringify(x)),tick=()=>new Promise(r=>setTimeout(r,0));
const OUTBOX=cut('const OUTBOX_KEY','// Queued expense writes laid over'),HUBS=cut('// ── HUBS (migrations/023)','// ── SHARED PATTERNS SETTINGS');

// One fake server, any number of devices.
function makeServer(){return {rows:new Map(),missing:false,refuse:'',calls:[],onRead:null};}
function device(server,{online=true,uid='me'}={}){
  const store=new Map(),handlers={};
  const fail=()=>server.missing?{error:{message:'Could not find the table in the schema cache'}}:server.refuse?{error:{message:server.refuse}}:null;
  const table=name=>({
    async select(){const snap=J([...server.rows.values()]);if(server.onRead)await server.onRead();return fail()||{data:snap,error:null};},
    async upsert(row){server.calls.push([name,'upsert',J(row)]);if(name==='cost_management_hubs'){const f=fail();if(f)return f;server.rows.set(row.id,J(row));}return {error:null};},
    delete:()=>({async match(m){server.calls.push([name,'delete',J(m)]);const f=fail();if(f)return f;server.rows.delete(m.id);return {error:null};}}),
  });
  const ctx={console:{...console,warn(){}},Date,Math,JSON,setTimeout,clearTimeout,Event:class{constructor(t){this.type=t;}},navigator:{onLine:online},crypto:require('node:crypto').webcrypto,
    localStorage:{get length(){return store.size;},key:i=>[...store.keys()][i]??null,getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    document:{visibilityState:'visible',addEventListener(){},removeEventListener(){}},
    supabase:{from:table,auth:{getSession:async()=>({data:{session:{user:{id:uid}}}})}},
    newReqId:()=>require('node:crypto').randomUUID(),
    branchPos:p=>p?{lat:p.lat==null?NaN:Number(p.lat),lng:p.lng==null?NaN:Number(p.lng)}:null,captureCoordinates:p=>!!p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng),
    distanceMeters:(a,b)=>Math.hypot(a.lat-b.lat,(a.lng-b.lng)*Math.cos(a.lat*Math.PI/180))*111195,
    useTheme:()=>ctx.themeNow,useMemo:f=>f(),useEffect:()=>{},useRef:v=>({current:v}),useState:v=>{const i=ctx.cursor++;if(!(i in ctx.state))ctx.state[i]=typeof v==='function'?v():v;return [ctx.state[i],x=>{ctx.state[i]=x;}];},
    themeNow:{theme:{},inputStyle:{},currency:'JPY',favouriteAreas:[],stopPins:[]},state:[],cursor:0,confirm:()=>true,
    require:()=>({jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}),
    ShopAreasPanel(){},StopSettings(){},LocationTriggersView(){}};
  ctx.window={crypto:ctx.crypto,addEventListener:(t,f)=>(handlers[t]=handlers[t]||new Set()).add(f),removeEventListener:(t,f)=>handlers[t]?.delete(f),dispatchEvent:e=>[...(handlers[e.type]||[])].forEach(f=>f(e))};
  vm.createContext(ctx);
  vm.runInContext(jsx(OUTBOX+HUBS+'\nglobalThis.T={readHubs,saveHub,deleteHub,syncHubs,drainOutbox,getOutbox,enqueue,copyOldHubNames,searchPlaces,nearSearch,useHubs,HubsCard,SmartPlacesView,writeThrough,setUser:u=>{hubUser=u;}};'),ctx);
  ctx.T.setUser(uid);
  return Object.assign(ctx.T,{ctx,store,start:async()=>{ctx.T.copyOldHubNames();await ctx.T.syncHubs();await tick();},
    hubs:()=>J(ctx.T.readHubs()).list.map(h=>[h.name,h.areaIds]).sort(),
    old:(hubs,region='JPY')=>store.set(`cm_favourites_v1:${uid}:${region}:locations`,JSON.stringify({assignments:{k:'a'},hubs,times:{}}))});
}
const names=s=>[...s.rows.values()].map(r=>[r.name,r.area_ids]).sort();
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const text=n=>n==null||typeof n==='boolean'?'':typeof n!=='object'?String(n):Array.isArray(n)?n.map(text).join(''):text(n.props?.children);

(async()=>{
  // 1 · The names typed in Favourites are copied once, areas with the same name together, and the old copy stays.
  {
    const s=makeServer(),a=device(s);a.old({a1:'Minami-Urawa',a2:' Minami-Urawa ',a3:'Work',a4:''});const before=a.store.get('cm_favourites_v1:me:JPY:locations');
    await a.start();
    assert.deepEqual(names(s),[['Minami-Urawa',['a1','a2']],['Work',['a3']]]);
    assert.ok(s.calls.every(([t])=>t==='cost_management_hubs'));
    assert.ok([...s.rows.values()].every(r=>r.region==='JPY'&&!('user_id' in r)),'the database fills in whose it is');
    assert.equal(a.store.get('cm_favourites_v1:me:JPY:locations'),before);
    assert.deepEqual(Object.keys(a.readHubs().unsent),[]);
    const n=s.calls.length;await a.start();assert.equal(s.calls.length,n,'copied once');
    // A second device typed some of the same names: joined by name, nothing twice, an area stays in one hub.
    const b=device(s);b.old({a1:'Somewhere else',a5:'minami-urawa',a6:'Gym'});await b.start();
    assert.deepEqual(names(s),[['Gym',['a6']],['Minami-Urawa',['a1','a2','a5']],['Somewhere else',[]],['Work',['a3']]]);
    await a.syncHubs();assert.deepEqual(a.hubs(),b.hubs());
    // Another sign-in on the same phone sees neither.
    const c=device(makeServer(),{uid:'other'});c.store.set('cm_favourites_v1:me:JPY:locations',before);await c.start();assert.deepEqual(c.hubs(),[]);
  }
  // 2 · Before the SQL is run: hubs work on this device, other saves are not held up, and nothing is lost after.
  {
    const s=makeServer();s.missing=true;const a=device(s);a.old({a1:'Home'});await a.start();
    assert.deepEqual(a.hubs(),[['Home',['a1']]]);assert.equal(a.saveHub({region:'JPY',name:'Work',areaIds:['a2']}),'');await tick();
    assert.deepEqual(a.hubs(),[['Home',['a1']],['Work',['a2']]]);assert.equal(a.getOutbox().length,0);
    s.missing=false;const again=device(s);a.store.forEach((v,k)=>again.store.set(k,v));await again.start();
    assert.deepEqual(names(s),[['Home',['a1']],['Work',['a2']]]);
  }
  // 3 · Offline: kept and queued, then sent. A refused hub never holds up the entries behind it.
  {
    const s=makeServer(),a=device(s,{online:false});
    assert.equal(a.saveHub({region:'JPY',name:'Home',areaIds:['a1']}),'');await tick();
    assert.equal(a.getOutbox().length,1);assert.equal(s.calls.length,0);
    a.ctx.navigator.onLine=true;await a.drainOutbox();await a.syncHubs();await tick();
    assert.deepEqual(names(s),[['Home',['a1']]]);assert.deepEqual(a.hubs(),[['Home',['a1']]]);
    for(const how of ['missing','refuse']){
      a.ctx.navigator.onLine=false;a.saveHub({region:'JPY',name:'Trip '+how,areaIds:[]});await tick();
      a.enqueue({table:'cost_management_expenses',op:'upsert',row:{id:how}});
      s[how]=how==='missing'?true:'permission denied';a.ctx.navigator.onLine=true;await a.drainOutbox();
      assert.ok(s.calls.some(([t,,r])=>t==='cost_management_expenses'&&r.id===how),'the entry went out');
      assert.equal(a.getOutbox().length,0);assert.ok(a.hubs().some(([n])=>n==='Trip '+how),'the hub is still here');
      s[how]=how==='missing'?false:'';
    }
  }
  // 4 · Edits: an area moves between hubs, delete reaches the other device, a slow read never undoes a new edit.
  {
    const s=makeServer(),a=device(s),b=device(s);
    a.saveHub({region:'JPY',name:'Home',areaIds:['a1','a2']});a.saveHub({region:'JPY',name:'Work',areaIds:['a2']});await tick();await tick();
    assert.deepEqual(names(s),[['Home',['a1']],['Work',['a2']]]);
    assert.match(a.saveHub({region:'JPY',name:'home',areaIds:[]}),/already have/);assert.match(a.saveHub({region:'JPY',name:' ',areaIds:[]}),/name/);
    await b.syncHubs();const work=b.readHubs().list.find(h=>h.name==='Work');
    b.saveHub({id:work.id,region:'JPY',name:'Office',areaIds:['a2']});await tick();await a.syncHubs();assert.deepEqual(a.hubs(),[['Home',['a1']],['Office',['a2']]]);
    b.deleteHub(work.id);await tick();await a.syncHubs();assert.deepEqual(a.hubs(),[['Home',['a1']]]);
    let first=true;s.onRead=async()=>{if(!first)return;first=false;a.saveHub({region:'JPY',name:'New',areaIds:['a9']});await tick();await tick();};
    await a.syncHubs();assert.deepEqual(a.hubs(),[['Home',['a1']],['New',['a9']]]);
    const gone=a.readHubs().list.find(h=>h.name==='New').id;a.ctx.navigator.onLine=false;a.deleteHub(gone);await tick();a.ctx.navigator.onLine=true;await a.drainOutbox();await a.syncHubs();
    assert.deepEqual(names(s),[['Home',['a1']]]);assert.deepEqual(Object.keys(a.readHubs().gone),[]);
  }
  // 5 · Places holds the four parts in order; each hub and area has its own Find shops here.
  const areas=[{id:'a1',name:'Station',lat:35.84,lng:139.66},{id:'a2',name:'Mall',lat:35.85,lng:139.66},{id:'a3',name:'No position',lat:null,lng:null},{id:'a4',name:'From spots',lat:null,lng:null}];
  const pins=[{areaId:'a4',lat:35,lng:139},{areaId:'a4',lat:35.002,lng:139}];
  const d=device(makeServer());d.ctx.themeNow={theme:{},inputStyle:{},currency:'JPY',favouriteAreas:areas,stopPins:pins};
  d.saveHub({region:'JPY',name:'Minami-Urawa',areaIds:['a1','a2']});d.saveHub({region:'JPY',name:'Empty',areaIds:[]});await tick();
  {
    const found=[],fresh=()=>{d.ctx.cursor=0;d.ctx.state=[];};fresh();
    const view=d.SmartPlacesView({allExpenses:[],onFind:k=>found.push(k)}),all=nodes(view);
    const parts=[d.HubsCard,d.ctx.ShopAreasPanel,d.ctx.StopSettings,d.ctx.LocationTriggersView];
    assert.deepEqual(all.filter(n=>parts.includes(n.type)).map(n=>parts.indexOf(n.type)),[0,1,2,3]);
    const ap=all.find(n=>n.type===d.ctx.ShopAreasPanel).props;assert.equal(ap.canFind('a1'),true);assert.equal(ap.canFind('a3'),false);ap.onFind('a1');
    fresh();const card=()=>{d.ctx.cursor=0;delete d.ctx.state[0];delete d.ctx.state[1];return nodes(d.HubsCard({onFind:k=>found.push(k)}));};
    const by=l=>card().find(n=>n.props?.['aria-label']===l),btn=t=>card().find(n=>n.type==='button'&&text(n)===t);
    by('Find shops near Minami-Urawa').props.onClick();assert.equal(by('Find shops near Empty').props.disabled,true);
    assert.deepEqual(found,['area:a1','hub:'+d.readHubs().list[0].id]);
    btn('+ Add hub').props.onClick();by('Hub name').props.onChange({target:{value:'Musashi-Urawa'}});
    card().filter(n=>n.type==='input'&&n.props.type==='checkbox')[1].props.onChange();btn('Save hub').props.onClick();await tick();
    assert.deepEqual(d.hubs(),[['Empty',[]],['Minami-Urawa',['a1']],['Musashi-Urawa',['a2']]]);
    by('Edit hub Musashi-Urawa').props.onClick();d.ctx.confirm=()=>false;btn('Delete hub').props.onClick();assert.equal(d.hubs().length,3,'asks first');
    d.ctx.confirm=()=>true;btn('Delete hub').props.onClick();assert.equal(d.hubs().length,2);
  }
  // 6 · Where a search looks: an area's own position, a hub's middle; the smallest search that covers the hub.
  {
    const at=(hubs)=>J(d.searchPlaces(hubs,areas,pins));const [hub]=at([{id:'h',name:'H',areaIds:['a1','a2','a3']}]);
    assert.ok(Math.abs(hub.lat-35.845)<1e-9&&Math.abs(hub.lng-139.66)<1e-9);assert.ok(hub.reach>550&&hub.reach<760);
    const list=at([]);assert.deepEqual(list.map(p=>p.key),['area:a1','area:a2','area:a4']);
    assert.deepEqual([list[0].lat,list[0].lng,list[0].reach],[35.84,139.66,0]);assert.ok(Math.abs(list[2].lat-35.001)<1e-9);
    const ask=(reach,...a)=>{const [q,w,o]=J(d.nearSearch({reach},...a));return [q,w,!!o.all];};
    assert.deepEqual(ask(0),['',false,false]);assert.deepEqual(ask(300),['',false,false]);assert.deepEqual(ask(600),['shops',false,true]);
    assert.deepEqual(ask(900),['shops',true,true]);assert.deepEqual(ask(9000),['shops',true,true]);
    assert.deepEqual(ask(0,'cafe',false,'cafés'),['cafe',false,false]);assert.deepEqual(ask(900,'cafe',false,'cafés'),['cafe',true,false]);
  }
  // 7 · One lookup at that point, and the phone's location is never asked for. My location now still uses it.
  {
    const looked=[];let gps=0,hookState=[],cur=0;
    const ctx={console,Date,Math,JSON,Promise,Error,window:{cm:{pos:{lat:1,lng:1,t:Date.now(),acc:10}}},navigator:{onLine:true,geolocation:{getCurrentPosition(ok){gps++;ok({coords:{latitude:10,longitude:20}});}}},
      useTheme:()=>({shops:[],stopPins:pins,branchPins:[],currency:'JPY'}),useMemo:f=>f(),useRef:v=>{const i=cur++;return hookState[i]||(hookState[i]={current:v});},useState:v=>{const i=cur++;if(!(i in hookState))hookState[i]=v;return [hookState[i],x=>{hookState[i]=x;}];},
      captureCatalogue:()=>({}),captureCoordinates:p=>Number.isFinite(p.lat),distanceMeters:d.ctx.distanceMeters,getPlaceMatches:()=>({same:[],diff:[]}),getBranches:()=>[],buildPlaces:()=>({}),joinNearbyRows:r=>r,capturePlace:()=>({}),
      capturePinCandidates:p=>p.map(x=>({...x,name:'Saved'})),captureQueryMatches:(n,q)=>n.includes(q),rankCaptureShops:(rows)=>rows.map(r=>({...r,known:true})),
      hubPlacesNearby:async q=>{looked.push(J(q));return {res:ctx.answer};},answer:{candidates:[{name:'Cafe'}],calls:5}};
    vm.createContext(ctx);vm.runInContext(jsx(cut('const SHOP_FINDER_REUSE_MS','// Plain render helpers'))+'\n;globalThis.T={useShopFinder,nearStatus};',ctx);
    const use=()=>{cur=0;return ctx.T.useShopFinder([]);},near={name:'Minami-Urawa',lat:35.845,lng:139.66,reach:600};
    await use().locate(...d.nearSearch(near));
    assert.deepEqual(looked,[{lat:35.845,lng:139.66,mode:'cost_shops',query:'shops',wider:false}]);assert.equal(gps,0);
    assert.deepEqual(J(use().cands).map(c=>c.name),['Cafe','Saved','Saved'],'saved pins are listed, whatever they are called');
    assert.equal(ctx.T.nearStatus(near,use()),'Near Minami-Urawa · 1 search from your monthly limit');
    await use().locate(...d.nearSearch(near));assert.equal(looked.length,1,'the same place again is free');assert.match(ctx.T.nearStatus(near,use()),/free/);
    ctx.answer={status:'capped'};const far={name:'Far',lat:30,lng:130,reach:0};await use().locate(...d.nearSearch(far));
    assert.equal(looked.length,2);assert.match(ctx.T.nearStatus(far,use()),/limit reached/);assert.match(use().locErr,/limit/);
    ctx.answer={candidates:[]};await use().locate();assert.equal(gps,1);assert.deepEqual([looked[2].lat,looked[2].lng,looked[2].query],[10,20,'']);
  }
  // 8 · What moved: Settings has no Triggers or Areas, Capture searches once by itself, no new GPS watch.
  {
    const settings=cut('function SettingsView(','\n}\n'),smart=cut('function SmartEntryView(','\n}\n'),cap=cut('function ShopCaptureView(','\n}\n'),fav=cut('function FrequentTransactionsPanel(','\n}\n');
    assert.ok(!/Triggers|ShopAreasPanel|StopSettings|>Areas<|"areas"|pendingSpots/.test(settings));
    for(const t of ['Categories','Shops','Tags','Rules','Fare book'])assert.ok(settings.includes('/>'+t+'</span>'),t);
    assert.ok(/\["recurring", "repeat", "Recurring"\], \["places", "pin", "Places"\], \["cycling"/.test(smart));
    assert.ok(/id === "places" && pendingSpots > 0/.test(smart)&&/pick\("capture", \{ key/.test(smart));
    assert.ok(/started\.current = true; locate\(\)/.test(cap));assert.ok(!/Organise|hubDrafts/.test(fav));
    assert.equal((src.match(/watchPosition\(/g)||[]).length,1);
    assert.ok(!/Settings → (Triggers|Stop)/.test(src));
    const sql=fs.readFileSync(path.join(__dirname,'../migrations/023_hubs.sql'),'utf8').replace(/--.*$/gm,'');
    assert.ok(/enable row level security/.test(sql));assert.equal((sql.match(/create policy/g)||[]).length,4);assert.ok(!/akatsuki/.test(sql));
  }
  console.log('PASS: old hub names copied once and joined across devices, hubs kept offline and before the SQL runs, nothing else held up, four parts in Places, Settings trimmed, one search at the area or hub middle without GPS');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
