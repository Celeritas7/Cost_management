// Node-only acceptance of production calendar, fare and outbox logic.
// No browser, database, network or Playwright installation required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../js/app.jsx'),'utf8');
const between = (from,to) => {
  const start=src.indexOf(from), end=src.indexOf(to,start+from.length);
  assert.ok(start>=0 && end>start, 'production source anchors exist');
  return src.slice(start,end);
};
function hooks(){
  let state=[],cursor=0;
  return {
    useState(initial){const i=cursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;}];},
    useRef(initial){const i=cursor++;return state[i]||(state[i]={current:initial});},
    useMemo(fn){return fn();},
    render(fn){cursor=0;return fn();},
    clear(){state=[];cursor=0;}
  };
}
async function main(){
  // Exercise the actual shared picker handlers, before its JSX rendering.
  const calHooks=hooks();
  const calSource=between('function AddCalSheet(','  return (\n    <div style={{ background: C.card');
  const calendar=new Function('useState',calSource+'\nreturn {choose,confirm,counts,total,isoOf,setView};\n}\nreturn AddCalSheet;')(calHooks.useState);
  const props={dates:['2026-12-30'],today:new Date(2026,11,30),yest:new Date(2026,11,29),C:{},chip(){},theme:{},uniqueDays:true};
  let confirmed=null,selected=null,closed=0;
  Object.assign(props,{setDates:d=>{selected=d;},onClose:()=>closed++,onConfirm:c=>{confirmed=c;}});
  const renderCal=()=>calHooks.render(()=>calendar(props));
  renderCal().choose('2026-12-30');
  renderCal().choose('2026-12-30');
  assert.equal(renderCal().total,0,'tap twice deselects, not duplicates');
  renderCal().choose('2026-12-28');
  renderCal().setView({y:2027,m:0});
  assert.equal(renderCal().isoOf(3),'2027-01-03');
  renderCal().choose('2027-01-03');
  renderCal().confirm();
  assert.deepEqual(Object.keys(confirmed).sort(),['2026-12-28','2027-01-03']);
  calHooks.clear();props.uniqueDays=false;
  renderCal().choose('2026-12-30');renderCal().choose('2026-12-30');
  assert.equal(renderCal().counts['2026-12-30'],2,'ordinary Add still supports repeated entries');
  calHooks.clear();props.single=true;renderCal().choose('2027-01-03');
  assert.deepEqual(selected,['2027-01-03']);
  assert.equal(closed,2);

  // Exercise the actual fare component's state and save logic, omitting only JSX.
  const fareHooks=hooks();
  let writes=[], result={ok:true}, bookWrites=0;
  const journey=between('const expenseRecord =','function expenseLegs(')+between('function journeyFormError(','function journeyFields(');
  const fareSource=between('function FareCalcView(','  if (card) return (');
  const expose='\nreturn {dates,returnDates,calendarMode,card,canSave,total,tripError,setCalendarMode,selectDates,setReturnDates,setStops,setRound,setPaidFareInput,setReturnFareInput,setPurpose,save,startNew};\n}\nreturn FareCalcView;';
  const deps={...fareHooks,useTheme:()=>({theme:{},inputStyle:{},labelStyle:{},supabase:{},fetchData(){},currency:'JPY'}),
    useExpenseMutations:()=>({insertExpense:async row=>{writes.push(JSON.parse(JSON.stringify(row)));await Promise.resolve();return result;},modals:null}),
    ymdToday:()=> '2026-12-30',SEED_STATIONS:[],canonStation:s=>s.trim(),stnKey:s=>s.toLowerCase(),jrRoutes:()=>[],
    fmt:n=>'¥'+n,fareBookSave:async()=>{bookWrites++;return {status:'ok'};}};
  const fare=new Function(...Object.keys(deps),journey+fareSource+expose)(...Object.values(deps));
  const render=()=>fareHooks.render(()=>fare({allExpenses:[],dueAdd(){}}));
  assert.deepEqual(render().dates,['2026-12-30']);
  render().setStops(['A','B']);render().setPaidFareInput('199');
  assert.equal(render().canSave,true);
  render().setCalendarMode('multiple');
  assert.equal(render().canSave,false);
  await render().save();assert.equal(writes.length,0);
  const days=['2026-12-28','2026-12-30','2027-01-03'];
  render().selectDates(days);render().setCalendarMode(null);
  render().setRound(true);render().setPurpose('Commute');
  render().setReturnFareInput('202');
  render().setReturnDates({'2026-12-30':'2026-12-29'});
  assert.equal(render().canSave,false);
  render().setReturnDates({'2026-12-30':'2027-01-02'});
  assert.equal(render().canSave,true);
  assert.equal(render().total*render().dates.length,1203);
  result={ok:false,error:'storage full'};await render().save();
  assert.equal(render().card,null);
  assert.deepEqual(render().dates,days);
  assert.equal(render().returnDates['2026-12-30'],'2027-01-02');
  result={ok:true,queued:true};const save=render().save;const before=writes.length;
  await Promise.all([save(),save()]);
  assert.equal(writes.length,before+1);
  const batch=writes.at(-1);
  assert.deepEqual(batch.map(r=>r.date),days);
  assert.deepEqual(batch.map(r=>r.return_date),[days[0],'2027-01-02',days[2]]);
  assert.ok(batch.every(r=>r.amount===401 && r.return_amount===202 && r.region==='JPY' && r.notes.includes('Commute')));
  assert.equal(render().card.total,1203);
  assert.equal(render().card.queued,true);
  assert.equal(bookWrites,0);
  render().startNew();
  assert.deepEqual(render().dates,['2026-12-30']);
  assert.deepEqual(render().returnDates,{});
  assert.equal(render().card,null);
  render().setStops(['A','B']);render().setPaidFareInput('199');
  result={ok:true,queued:false};await render().save();
  const single=writes.at(-1);
  assert.equal(single.date,'2026-12-30');
  assert.equal(single.amount,199);
  assert.equal(single.return_date,null);
  assert.equal(render().card.queued,false);

  // Exercise the actual shared writeThrough path with a simulated device and server.
  const store=new Map(), navigator={onLine:false};
  let diskFull=false, writeCount=0, onlineRows=[], serverError=null;
  const localStorage={getItem:k=>store.get(k),setItem(k,v){if(diskFull)throw Error('quota');writeCount++;store.set(k,v);}};
  const supabase={from:()=>({insert:async row=>{onlineRows.push(row);return {error:serverError};}})};
  const outboxFactory=new Function('localStorage','navigator','window','Event','setTimeout','supabase','console',
    between('const OUTBOX_KEY','const idOrd')+'\nreturn {writeThrough,getOutbox,overlayExpenses,OUTBOX_KEY,OUTBOX_CAP};');
  const outbox=outboxFactory(localStorage,navigator,{dispatchEvent(){}},function(){},()=>{},supabase,console);
  const write=row=>outbox.writeThrough({table:'cost_management_expenses',op:'insert',row});
  diskFull=true;
  assert.equal((await write(single)).ok,false,'single must not claim save when local storage rejects it');
  assert.equal((await write(batch)).ok,false,'batch must not claim save when local storage rejects it');
  assert.equal(outbox.getOutbox().length,0);
  diskFull=false;
  assert.equal((await write(single)).queued,true);
  assert.equal((await write(batch)).queued,true);
  assert.equal(writeCount,2,'one local storage commit for each action');
  assert.equal(outbox.getOutbox().length,4);
  assert.deepEqual(outbox.overlayExpenses([]).map(r=>r.date),[single.date,...days]);
  const pending=outbox.getOutbox()[0], full=Array.from({length:outbox.OUTBOX_CAP},(_,i)=>({...pending,qid:'q'+i,tempId:'tmp_'+i}));
  store.set(outbox.OUTBOX_KEY,JSON.stringify(full));
  const original=store.get(outbox.OUTBOX_KEY);
  assert.equal((await write(single)).ok,false);
  assert.equal((await write(batch)).ok,false);
  assert.equal(store.get(outbox.OUTBOX_KEY),original,'full queue keeps every unsent entry');
  store.clear();navigator.onLine=true;
  assert.equal((await write(single)).ok,true);
  assert.equal(onlineRows.at(-1),single,'single online insert retains object shape');
  assert.equal((await write(batch)).ok,true);
  assert.equal(onlineRows.at(-1),batch,'online batch remains one insert');
  serverError={message:'network failed'};
  diskFull=true;assert.equal((await write(single)).ok,false,'network fallback also detects storage failure');
  diskFull=false;assert.equal((await write(single)).queued,true);
  assert.equal(outbox.getOutbox().length,1);
  console.log('PASS: shared calendar selection, unique dates, year boundary and ordinary Add counts');
  console.log('PASS: fare dates, independent returns, combined total, failed-save retention, double submit and pending-sync state');
  console.log('PASS: single and batch outbox storage/capacity guards, history overlay, online shape and network fallback');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
