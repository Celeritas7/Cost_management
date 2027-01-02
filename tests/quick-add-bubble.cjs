const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const babel=require(require.resolve('playwright').replace(/index.js$/,'lib/transform/babelBundle.js'));
const src=fs.readFileSync(path.join(__dirname,'../js/app.jsx'),'utf8');
let state=[],cursor=0,effects=[],writes=[],resolveSave,geoSuccess,hidden=false,view='';
const store=new Map(),areas=[{id:'a',name:'Office',lat:35,lng:139}],windowMock={cm:{pos:null},addEventListener(){},removeEventListener(){}};
const ctx={console,Date,window:windowMock,navigator:{geolocation:{getCurrentPosition(ok){geoSuccess=ok;}}},
setInterval:()=>1,clearInterval(){},expenseRecord:r=>r,hasReturnJourney:()=>false,regionOf:()=> 'JPY',expenseShopLabel:r=>r.shop,fmt:n=>'¥'+n,ymdToday:()=> '2026-11-19',Modal:()=>null,
distanceMeters:(a,b)=>Math.hypot(a.lat-b.lat,a.lng-b.lng)*111000,
localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
require:()=>({jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})}),
useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];},
useRef(v){const i=cursor++;return state[i]||(state[i]={current:v});},useMemo:fn=>fn(),useEffect:fn=>effects.push(fn),useKeyboardUp:()=>hidden,
getPlaceMatches: () => ({ same: [], diff: [], addr: {} }), getBranches: () => [], buildPlaces: () => ({ groups: [] }), joinNearbyRows: rows => rows, usePlaces: () => ({ groups: [], ofKey: () => null, of: () => null }), PlaceHint: () => null, placeLeafKey: () => '', rememberPlaceAddress() {}, useHubs:()=>({hubs:[],ofArea:{}}),useTheme:()=>({theme:{},inputStyle:{},labelStyle:{},categories:[{name:'Food'}],fetchData(){},currency:'JPY',favouriteAreas:areas,stopPins:[],shops:[{name:'FamilyMart'}],setView:v=>view=v}),
useExpenseMutations:()=>({modals:null,insertExpense:r=>{writes.push(r);return new Promise(resolve=>resolveSave=resolve);}})};
// The ⚡ sheet's shop search: the real Capture helpers and the shared useShopFinder hook.
const lookups=[],branches=[];let hubAnswer={res:{status:'fetched',calls:3,candidates:[{name:'FamilyMart Office East',place_id:'fm-east',types:['convenience_store'],lat:35.0002,lng:139,distance_m:22}]}};
Object.assign(ctx,{Number,Set,Map,Math,JSON,Array,Object,String,RegExp,Promise,
 hubPlacesNearby:async body=>{lookups.push(body);return hubAnswer;},inferCategory:()=>({category:'Food',step:1}),CASCADE_LABELS:{1:'history'},CUR:{symbol:'¥'},
 saveBranch:b=>{branches.push(b);return b;},branchPos:p=>({lat:p.lat==null?NaN:Number(p.lat),lng:p.lng==null?NaN:Number(p.lng)})});
ctx.navigator.onLine=true;
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,'source anchors exist');return src.slice(i,j);};
vm.createContext(ctx);
vm.runInContext(cut('function distanceMeters(','// is the local clock within')+cut('const CAPTURE_BRANDS','function enrichRow('),ctx);
vm.runInContext(babel.babelTransform(cut('const SHOP_FINDER_REUSE_MS','// ═══'),'finder.jsx',false,[],[]).code,ctx);
vm.runInContext(babel.babelTransform(src.slice(src.indexOf('// Frequent transaction shortcuts'),src.indexOf('function SmartEntryView')),'quick.jsx',false,[],[]).code,ctx);
for(const [slot,start,end] of [['morning',5,11],['lunch',11,15],['evening',17,23]]) {
 assert.equal(ctx.quickTimeMatch(slot,start),true);assert.equal(ctx.quickTimeMatch(slot,end),false);assert.equal(ctx.quickTimeMatch(slot,start-1),false);
}
const rows=Array.from({length:7},(_,i)=>({id:i,shop:'Shop '+i,category:'Food',place_name:'Office',amount:100+i,date:'2026-11-18'}));
const opts=ctx.frequentTransactionOptions(rows,'JPY'),keys=opts.map(x=>x.key),locations={hubs:{},assignments:{},times:{}};
store.set('cm_favourites_v1:u:JPY',JSON.stringify(keys));
const noon=new Date(2026,10,19,12); locations.times[keys[0]]='morning';locations.times[keys[1]]='lunch';
const list=ctx.quickEntrySuggestions(opts,keys,locations,areas,[],{lat:35,lng:139},'',noon);
assert.equal(list.length,5);assert.equal(list[0].key,keys[1]);assert.ok(!list.some(x=>x.key===keys[0]));
assert.equal(ctx.quickEntrySuggestions(opts,keys,locations,areas,[],{lat:36,lng:139},'',noon).length,0);
const render=()=>{cursor=0;return ctx.FrequentTransactionsPanel({userId:'u',allExpenses:rows,compact:true});};
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const find=fn=>{const n=nodes(render()).find(fn);assert.ok(n);return n;};
(async()=>{
render();const mount=effects[0];mount();
assert.ok(!nodes(render()).some(n=>n.props?.['data-quick-ready']),'no location means no ready dot');
windowMock.cm.pos={lat:35,lng:139,acc:10,t:Date.now()};mount();
assert.ok(nodes(render()).some(n=>n.props?.['data-quick-ready']));
hidden=true;assert.ok(!nodes(render()).some(n=>n.props?.['aria-haspopup']==='dialog'));hidden=false;
find(n=>n.props?.['aria-haspopup']==='dialog').props.onClick();
assert.ok(nodes(render()).some(n=>n.props?.role==='dialog'&&n.props['aria-label']==='Quick add'));
const cards=nodes(render()).filter(n=>n.type==='button'&&n.props.style.minHeight===66);assert.equal(cards.length,5);assert.equal(writes.length,0);
cards[0].props.onClick();
assert.ok(!nodes(render()).some(n=>n.props?.role==='dialog'&&n.props['aria-label']==='Quick add'));
assert.equal(find(n=>n.props?.['aria-label']==='Favourite entry date').props.value,'2026-11-19');
const save=find(n=>n.type==='button'&&n.props.children==='Save entry').props.onClick;const pending=save();save();assert.equal(writes.length,1);resolveSave({ok:true});await pending;
windowMock.cm.pos={lat:35,lng:139,acc:10,t:Date.now()-180000};mount();assert.ok(!nodes(render()).some(n=>n.props?.['data-quick-ready']));
find(n=>n.props?.['aria-haspopup']==='dialog').props.onClick();
find(n=>n.type==='button'&&n.props.children==='Manage').props.onClick();assert.equal(view,'smart');assert.equal(store.get('cm_smart_seg'),'favourites');
// ⚡ finds shops: the first tap above was exactly one lookup, at the kept position, and re-renders never search.
const tick=()=>new Promise(r=>setImmediate(r));
assert.equal(typeof geoSuccess,'function','stale kept position: the tap asked for one fix');geoSuccess({coords:{latitude:35,longitude:139,accuracy:10}});await tick();
assert.equal(lookups.length,1,'one ⚡ tap is one lookup');assert.deepEqual([lookups[0].mode,lookups[0].query,lookups[0].wider],['cost_shops','',false]);
for(let i=0;i<5;i++)render();assert.equal(lookups.length,1,'no search on re-render');
const sheetClose=()=>find(n=>n.props?.['aria-label']==='Close quick add').props.onClick();
const sheetOpen=async()=>{find(n=>n.props?.['aria-haspopup']==='dialog').props.onClick();await tick();};
sheetClose();windowMock.cm.pos={lat:35+20/111194.9266,lng:139,acc:10,t:Date.now()};mount();
await sheetOpen();assert.equal(lookups.length,1,'reopen within 2 minutes and 50 m reuses the results');
const tree=nodes(render()),texts=tree.map(n=>n.props?.children).flat();
assert.ok(texts.includes('Shops near you')&&texts.includes('Favourites'),'shops on top, favourites underneath');
const headings=tree.filter(n=>n.type==='h4').map(n=>n.props.children);assert.deepEqual(headings,['Shops near you','Favourites']);
assert.equal(nodes(render()).filter(n=>n.type==='button'&&n.props.style.minHeight===66).length,5,'favourites still listed');
const shop=find(n=>n.type==='button'&&nodes(n).some(c=>c.props?.children?.[0]==='FamilyMart Office East'));
assert.ok(nodes(shop).some(c=>Array.isArray(c.props?.children)&&c.props.children.join('')==='22 m'),'distance shown');
// Don't know the name: pick a kind. Names come back even when they don't contain the word "cafe"; one tap is one lookup.
const label=n=>[n.props?.children].flat().join(''),shopNames=()=>nodes(render()).filter(n=>n.type==='span').map(n=>[n.props.children].flat()[0]).filter(x=>typeof x==='string');
const kinds=()=>nodes(render()).filter(n=>n.type==='button'&&typeof n.props['aria-pressed']==='boolean');
assert.deepEqual(kinds().map(label),['Café','Restaurant','Bakery','Convenience','Supermarket','Pharmacy','Clothes']);
const savedAnswer=hubAnswer,cafes=Array.from({length:8},(_,i)=>({name:'Komorebi '+i,place_id:'k'+i,types:['coffee_shop'],lat:35+(i+1)*0.0002,lng:139}));
hubAnswer={res:{status:'fetched',calls:4,candidates:[...cafes,{name:'FamilyMart Office East',place_id:'fm-east',types:['convenience_store'],lat:35.0001,lng:139}]}};
kinds()[0].props.onClick();await tick();
assert.equal(lookups.length,2);assert.deepEqual([lookups[1].mode,lookups[1].query,lookups[1].wider],['cost_shops','cafe',false]);assert.equal(kinds()[0].props['aria-pressed'],true);
assert.deepEqual(shopNames().filter(x=>/^Komorebi/.test(x)),['Komorebi 0','Komorebi 1','Komorebi 2','Komorebi 3','Komorebi 4'],'five new shops, although one of your own is listed too');
assert.ok(shopNames().includes('FamilyMart Office East'));
find(n=>n.type==='button'&&label(n)==='Show 3 more').props.onClick();assert.equal(shopNames().filter(x=>/^Komorebi/.test(x)).length,8);assert.equal(lookups.length,2,'show more is free');
kinds()[0].props.onClick();await tick();assert.equal(lookups.length,2,'the same kind again is free');
find(n=>n.props?.['aria-label']==='Quick add shop name').props.onChange({target:{value:'cafe'}});find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick();
assert.equal(lookups.length,3,'a typed name is its own search');assert.equal(shopNames().filter(x=>/^Komorebi/.test(x)).length,0,'and still has to match');
hubAnswer={res:{status:'empty',calls:5,candidates:[]}};kinds()[2].props.onClick();await tick();assert.ok(nodes(render()).some(n=>/^No bakeries found within 750 m\./.test(label(n))));
find(n=>n.type==='button'&&label(n)==='Search farther · 3 km').props.onClick();await tick();assert.deepEqual([lookups[4].query,lookups[4].wider],['bakery',true]);assert.ok(nodes(render()).some(n=>/^No bakeries found within 3 km\./.test(label(n))));
hubAnswer={res:{status:'capped'}};kinds()[1].props.onClick();await tick();assert.equal(lookups.length,6);assert.ok(nodes(render()).some(n=>/^Monthly lookup limit reached/.test(label(n))),'plain message, no retry');
lookups.length=1;hubAnswer=savedAnswer;
const before=writes.length;shop.props.onClick();
assert.ok(!nodes(render()).some(n=>n.props?.role==='dialog'&&n.props['aria-label']==='Quick add'),'picking a shop closes the sheet');
assert.ok(nodes(render()).some(n=>n.props?.['aria-label']==='Add expense at this shop'),'same add form as Capture');
assert.equal(find(n=>n.props?.['aria-label']==='Place / branch').props.value,'Office East');
assert.equal(find(n=>n.type==='select').props.value,'Food','category guess');
assert.equal(find(n=>n.type==='input'&&n.props.type==='date').props.value,'2026-11-19');
assert.ok(!nodes(render()).some(n=>n.props?.['aria-haspopup']==='dialog'),'⚡ hidden while the form is open');
find(n=>n.type==='input'&&n.props.type==='number').props.onChange({target:{value:'230'}});
assert.equal(branches.length,0,'nothing saved before Add expense');
const add=find(n=>n.type==='button'&&n.props.children==='Add expense').props.onClick;const p2=add();add();
assert.equal(writes.length,before+1,'double tap writes once');assert.equal(branches.length,0,'branch waits for the expense');
resolveSave({ok:true});await p2;
assert.deepEqual([writes.at(-1).shop,writes.at(-1).place_name,writes.at(-1).place_id,writes.at(-1).amount,writes.at(-1).category],['FamilyMart','Office East','fm-east',230,'Food']);
assert.equal(branches.length,1);assert.deepEqual([branches[0].shop,branches[0].branch,branches[0].source],['FamilyMart','Office East','capture']);
assert.ok(!nodes(render()).some(n=>n.props?.['aria-label']==='Add expense at this shop'),'form closes after saving');
// Search nearby box (750 m) and the wider 3 km option.
await sheetOpen();assert.equal(lookups.length,1);
find(n=>n.props?.['aria-label']==='Quick add shop name').props.onChange({target:{value:'Daiso'}});
find(n=>n.type==='form').props.onSubmit({preventDefault(){}});await tick();
assert.deepEqual([lookups.length,lookups.at(-1).query,lookups.at(-1).wider],[2,'Daiso',false]);
find(n=>n.type==='button'&&n.props.children==='Search farther · 3 km').props.onClick();await tick();
assert.deepEqual([lookups.length,lookups.at(-1).query,lookups.at(-1).wider],[3,'Daiso',true]);
// Capped: a plain message and no retry when the sheet reopens.
sheetClose();windowMock.cm.pos={lat:35.5,lng:139,acc:10,t:Date.now()};mount();hubAnswer={res:{status:'capped'}};
await sheetOpen();assert.equal(lookups.length,4);
assert.ok(nodes(render()).some(n=>n.props?.role==='status'&&/Monthly lookup limit reached/.test(n.props.children)));
sheetClose();await sheetOpen();assert.equal(lookups.length,4,'capped answer is not retried');
// Offline: saved shops only, no lookup.
sheetClose();windowMock.cm.pos={lat:34,lng:139,acc:10,t:Date.now()};mount();ctx.navigator.onLine=false;
await sheetOpen();assert.equal(lookups.length,4,'offline spends nothing');ctx.navigator.onLine=true;
console.log('PASS: time boundaries/ranking, five-item limit, nearby exclusion, fresh/stale ready dot, keyboard hiding, open/review/save flow, duplicate clicks, Manage navigation; ⚡ shop search: one lookup per tap, none on re-render, 2 min/50 m reuse, shops above favourites, distance, Capture add form, branch saved only after the expense, 750 m/3 km search, capped without retry, offline');
})().catch(e=>{console.error(e);process.exitCode=1});
