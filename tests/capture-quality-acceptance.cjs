// Node-only acceptance for Smart Capture. No live Places calls or Supabase writes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../js/app.jsx'),'utf8');
const between=(a,b)=>{
  const start=src.indexOf(a), end=src.indexOf(b,start+a.length);
  assert.ok(start>=0 && end>start,'production source anchors exist');
  return src.slice(start,end);
};
const helperSource=between('function distanceMeters(','// is the local clock within')+between('const CAPTURE_BRANDS','function enrichRow(');
const H=new Function(helperSource+'\nreturn {captureCatalogue,captureIdentity,capturePlace,captureQueryMatches,captureEligible,captureCoordinates,capturePinCandidates,rankCaptureShops,distanceMeters};')();
const pos={lat:35,lng:139}, point=m=>({lat:35+m/111194.9266,lng:139});
const place=(id,name,type,m,extra={})=>({place_id:id,name,types:[type],source:'google',...point(m),distance_m:m,...extra});
const pin=(name,category,m,areaName)=>({shop:name,category,areaName,...point(m)});
const cat=H.captureCatalogue([
  {shop:'Daiso',place_id:'visited',place_name:'Ageo branch'},
  {shop:'Yaoko',place_name:'East branch'},
  {shop:'FamilyMart West branch'}
],[{name:'Kaldi'}]);
const rank=(rows,q='',r=300)=>H.rankCaptureShops(rows,cat,q,pos,r);
const ids=rows=>rows.map(x=>x.place_id);
const saved=place('visited','Daiso Ageo branch','store',250);
const chain=place('chain','ダイソー 北店','discount_store',10);
const yaoko=place('yaoko','ヤオコー East branch','supermarket',180);
const fm=place('family','ファミリーマート 南店','convenience_store',20);
const cafe=place('cafe','Cafe nearby','cafe',2);
const taxi=place('taxi','Taxi stand','taxi_stand',1,{types:['taxi_stand','store']});
const lib=place('library','Library','library',1);
const office=place('office','Office','corporate_office',3);
const generic=place('generic','Generic POI','establishment',4);
const far=place('far','Daiso far','store',310,{distance_m:1});
const unknown={name:'Unknown distance',types:['store'],place_id:'unknown'};
async function main(){
  const ranked=rank([taxi,lib,office,generic,far,unknown,null,{name:123,types:['store']},chain,cafe,saved,yaoko,fm]);
  assert.deepEqual(ids(ranked),['visited','yaoko','chain','family','cafe']);
  assert.deepEqual(ranked.map(x=>x.priority),[3,2,1,1,0]);
  assert.equal(ranked[3].known,true,'recognize a chain even when history contains a specific branch');
  assert.equal(ranked[4].known,false);
  assert.equal(H.captureEligible({...taxi,primary_type:'taxi_stand'}),false);
  assert.equal(H.captureEligible({...generic,types:['store'],primary_type:'library'}),false);
  assert.equal(H.captureEligible(place('shop','Japanese food shop','japanese_restaurant',5)),true);
  assert.equal(rank([taxi,lib,office,generic]).length,0,'no irrelevant filler');
  assert.deepEqual(ids(rank([far],'Daiso',750)),['far']);
  assert.deepEqual(ids(rank([place('wider','Daiso distant','store',1800)],'Daiso',750)),[]);
  assert.deepEqual(ids(rank([place('wider','Daiso distant','store',1800)],'Daiso',3000)),['wider']);
  assert.deepEqual(ids(rank([chain],'ダイソー')),['chain']);
  assert.deepEqual(ids(rank([place('named','Daiso','store',15,{address:'Ageo East Exit'})],'Daiso Ageo')),['named']);
  assert.equal(H.captureQueryMatches('Daisonia','Daiso'),false);
  assert.equal(H.capturePlace(saved,[],cat).shop,'Daiso');
  assert.equal(H.capturePlace(saved,[],cat).place_name,'Ageo branch');
  const savedPins=H.capturePinCandidates([pin('Daiso','Shopping',12,'Nearby'),pin('Taxi','Transportation',1),
    pin('Library','Education',1),pin('Bakery','Bakery',30),pin('Bad coordinate','Shopping',NaN)]);
  assert.deepEqual(savedPins.map(x=>x.name),['Daiso','Bakery']);
  const dedup=rank([...savedPins,chain,chain,cafe]);
  assert.equal(dedup.length,3,'same provider ID and one unambiguous nearby saved pin occupy one slot');
  assert.equal(dedup[0].place_id,'chain','preserve provider branch identity');
  assert.equal(dedup[0].priority,3,'retain saved-location ranking after reconciliation');
  const distinct=rank([...savedPins.slice(0,1),chain,place('other','Daiso South branch','store',14)]);
  assert.equal(distinct.length,3,'ambiguous pin is not guessed; two distinct branches never collapse');
  const distantPins=H.capturePinCandidates([pin('Daiso','Shopping',500),pin('Daiso','Shopping',40)]);
  assert.equal(rank(distantPins).length,1);
  assert.equal(rank([cafe,...Array.from({length:9},(_,i)=>place('new'+i,'Merchant '+i,'store',20+i))]).length,5);
  // Compatibility with previous merchant/alias fixture.
  const old=H.captureCatalogue([{shop:'Daiso'}],[{name:'Yaoko'}]);
  const oldRows=[place('book','Suharaya','book_store',12),...Array.from({length:6},(_,i)=>place('c'+i,'Cafe '+i,'cafe',20+i)),
    place('daiso','ダイソー ライブタワー武蔵浦和店','discount_store',70),
    place('yaoko-old','ヤオコーロッテスクエア武蔵浦和店','supermarket',100)];
  assert.deepEqual(ids(H.rankCaptureShops(oldRows,old)),['daiso','yaoko-old','book','c0','c1']);
  console.log('PASS: saved branches before chains, client merchant guard, radius, aliases, duplicate reconciliation and five-result limit');

  // Exercise the production Capture locate handler (the JSX below it is not executed).
  let state=[], cursor=0, calls=[], response={res:{candidates:[taxi,chain,cafe]}};
  let reject=false, denied=false;
  const navigator={onLine:true,geolocation:{getCurrentPosition(ok,fail){
    if(denied)fail();else ok({coords:{latitude:35,longitude:139}});
  }}};
  const deps={
    ...H,navigator,console,
    useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;}];},
    useRef(initial){const i=cursor++;return state[i]||(state[i]={current:initial});},
    getPlaceMatches: () => ({ same: [], diff: [], addr: {} }), getBranches: () => [], buildPlaces: () => ({ groups: [] }), joinNearbyRows: rows => rows, 
    useMemo:fn=>fn(),
    useTheme:()=>({theme:{},inputStyle:{},labelStyle:{},currency:'JPY',categories:[],stopPins:[pin('Daiso','Shopping',12,'Nearby'),pin('Taxi','Transportation',1)],shops:[{name:'Daiso'}]}),
    useExpenseMutations:()=>({insertExpense:async()=>({ok:true}),modals:null}),
    hubPlacesNearby:async body=>{calls.push(body);if(reject)throw Object.assign(Error('unavailable'),{blocked:true});return response;}
  };
  // Capture's search lives in the shared useShopFinder hook (also used by the ⚡ Quick add sheet).
  const win={cm:{pos:null}}; deps.window=win;
  const capture=new Function(...Object.keys(deps),between('const SHOP_FINDER_REUSE_MS','// Plain render helpers')+
    '\nreturn function(props){const f=useShopFinder(props.allExpenses);return {...f,locState:f.searching?"locating":"idle",form:null};};')(...Object.values(deps));
  const render=()=>{cursor=0;return capture({allExpenses:[]});};
  const H2=new Function('distanceMeters','window',between('const SHOP_FINDER_REUSE_MS','function shopFinderStatus')+'\nreturn {shopFinderReusable,freshKeptPosition};')(H.distanceMeters,win);
  navigator.onLine=false;await render().locate();
  assert.equal(calls.length,0,'offline does not spend a lookup');
  assert.deepEqual(render().cands.map(x=>x.name),['Daiso']);
  assert.equal(render().locState,'idle');
  navigator.onLine=true;await render().locate();
  assert.equal(calls.length,1);
  assert.equal(calls[0].mode,'cost_shops');
  assert.deepEqual(ids(render().cands),['chain','cafe']);
  assert.equal(render().form,null,'no automatic selection or expense');
  response={res:{status:'capped'}};
  await render().locate();
  assert.equal(render().capped,true);
  assert.match(render().locErr,/Monthly lookup limit/);
  assert.deepEqual(render().cands.map(x=>x.name),['Daiso']);
  reject=true;await render().locate();
  assert.equal(render().capped,false,'previous cap state cannot mask a new error');
  assert.deepEqual(render().cands.map(x=>x.name),['Daiso']);
  assert.match(render().locErr,/manually/);
  denied=true;const before=calls.length;
  await render().locate();
  assert.equal(calls.length,before,'denied GPS does not trigger a lookup');
  assert.match(render().locErr,/enter the shop manually/);
  denied=false;reject=false;response={res:{cached:true,candidates:[chain]}};
  await render().locate('Daiso',true);
  assert.equal(calls.at(-1).query,'Daiso');
  assert.equal(calls.at(-1).wider,true);
  assert.equal(render().candSource,'cache');
  assert.deepEqual(ids(render().cands),['chain']);
  // Quick add reuse: the kept position (no new GPS fix), one lookup, and the same answer again
  // within 2 minutes and 50 m. Capture itself never reuses.
  let gpsAsks=0; const realGet=navigator.geolocation.getCurrentPosition;
  navigator.geolocation.getCurrentPosition=(ok,fail,o)=>{gpsAsks++;return realGet(ok,fail,o);};
  win.cm.pos={lat:35,lng:139,acc:12,t:Date.now()}; response={res:{candidates:[chain,cafe],calls:7}};
  const n0=calls.length;
  await render().locate('',false,{reuse:true});
  assert.equal(calls.length,n0+1,'first quick tap is one lookup'); assert.equal(gpsAsks,0,'kept position, no new GPS fix');
  assert.equal(render().candSource,'google'); assert.equal(render().hubCalls,7);
  win.cm.pos={lat:35+20/111194.9266,lng:139,acc:12,t:Date.now()};
  await render().locate('',false,{reuse:true});
  assert.equal(calls.length,n0+1,'reopen within 2 minutes and 50 m reuses'); assert.equal(render().candSource,'reused');
  assert.deepEqual(ids(render().cands),['chain','cafe']);
  win.cm.pos={lat:35+80/111194.9266,lng:139,acc:12,t:Date.now()};
  await render().locate('',false,{reuse:true});
  assert.equal(calls.length,n0+2,'moved more than 50 m: a new lookup');
  await render().locate('Daiso',false,{reuse:true});
  assert.equal(calls.length,n0+3,'a different search is not reused');
  await render().locate('',false);
  assert.equal(calls.length,n0+4,'Capture without reuse always asks'); assert.equal(gpsAsks,1,'Capture takes its own single fix');
  win.cm.pos={lat:35,lng:139,acc:12,t:Date.now()-5*60000};
  await render().locate('',false,{reuse:true});
  assert.equal(gpsAsks,2,'stale kept position: one GPS fix on the tap');
  // Capped answer is remembered too, so reopening does not spend another unit.
  win.cm.pos={lat:36,lng:139,acc:12,t:Date.now()}; response={res:{status:'capped'}};
  const n1=calls.length; await render().locate('',false,{reuse:true}); await render().locate('',false,{reuse:true});
  assert.equal(calls.length,n1+1,'capped: no retry on reopen'); assert.equal(render().capped,true); assert.match(render().locErr,/Monthly lookup limit/);
  // reuse rule boundaries
  const last={pos:{lat:35,lng:139},at:1000,query:'',wider:false};
  assert.equal(H2.shopFinderReusable(last,{lat:35,lng:139},'',false,1000+119999),true);
  assert.equal(H2.shopFinderReusable(last,{lat:35,lng:139},'',false,1000+120000),false);
  assert.equal(H2.shopFinderReusable(last,{lat:35,lng:139},'',true,2000),false);
  assert.equal(H2.shopFinderReusable(null,{lat:35,lng:139},'',false,2000),false);
  console.log('PASS: offline, merchant-only request, local fallback, cap, denied location, named search, no automatic selection, quick-add reuse (2 min / 50 m), kept position and capped no-retry');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
