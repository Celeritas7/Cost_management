// Run with Node and the same Playwright Babel bundle used by return-fare-calculator.cjs.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), path = require('node:path');
const babel = require(require.resolve('playwright').replace(/index.js$/, 'lib/transform/babelBundle.js'));
const src = fs.readFileSync(path.join(__dirname, '../js/app.jsx'), 'utf8');
let state = [], cursor = 0, currency = 'JPY', segment = 'fare', attempts = [];
let saveResult = async () => ({ok:true});
const theme = new Proxy({}, {get:() => '#888888'});
const makeNode = (type, props) => ({type, props});
const ctx = {
  console, Date, Number,
  require: () => ({jsx:makeNode, jsxs:makeNode}),
  useState(initial) {
    const i = cursor++;
    if (!(i in state)) state[i] = typeof initial === 'function' ? initial() : initial;
    return [state[i], v => {state[i] = typeof v === 'function' ? v(state[i]) : v;}];
  },
  useRef(initial) {const i = cursor++; return state[i] || (state[i] = {current:initial});},
  useTheme: () => ({theme, inputStyle:{}, labelStyle:{}, fetchData(){}, currency}),
  useExpenseMutations: () => ({insertExpense: async rows => {attempts.push(JSON.parse(JSON.stringify(rows))); return saveResult();}, modals:null}),
  ymdToday: () => '2026-11-30',
  yen: n => '¥' + Number(n).toLocaleString('ja-JP'),
  localStorage: {getItem: () => segment, setItem: (key,v) => {assert.equal(key,'cm_smart_seg'); segment = v;}},
  Icon: () => null, FrequentTransactionsPanel: () => null, FareCalcView: () => null,
  ShopCaptureView: () => null, QuickRecurringPanel: () => null
};
vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('function journeyFormError('), src.indexOf('function journeyFields(')), ctx);
vm.runInContext(babel.babelTransform(src.slice(src.indexOf('function SmartEntryView('), src.indexOf('// Station selection is separate from fare routing')), 'cycling.jsx', false, [], []).code, ctx);
const nodes = n => !n || typeof n !== 'object' ? [] : Array.isArray(n) ? n.flatMap(nodes) : [n, ...nodes(n.props?.children)];
const text = n => n == null ? '' : typeof n === 'object' ? Array.isArray(n) ? n.map(text).join('') : text(n.props?.children) : String(n);
const render = () => {cursor=0; return ctx.HelloCyclingView();};
const find = fn => {const n=nodes(render()).find(fn); assert.ok(n,'control exists'); return n;};
const field = name => find(n => n.type === 'input' && n.props['aria-label'] === name);
const change = (name,value) => field(name).props.onChange({target:{value}});
const submit = () => find(n => n.type === 'button' && n.props.type === 'submit');
const form = () => find(n => n.type === 'form');
const event = {preventDefault(){}};
(async () => {
  // Existing Smart destinations stay available; the new tile uses the same persisted selection.
  cursor=0;
  const smart=ctx.SmartEntryView({allExpenses:[], dueAdd(){}, userId:'test-user'});
  const tabs=nodes(smart).filter(n=>n.type==='button');
  assert.deepEqual(Array.from(tabs,t=>text(t)),['Favourites','Fare','Capture','Recurring','HELLO CYCLING']);
  tabs[4].props.onClick();
  assert.equal(segment,'cycling');
  cursor=0;
  assert.ok(nodes(ctx.SmartEntryView({allExpenses:[], dueAdd(){}, userId:'test-user'})).some(n=>n.type===ctx.HelloCyclingView));
  state=[];
  assert.equal(field('Cycling expense date').props.value,'2026-11-30');
  assert.equal(field('Cycling start time').props.type,'time');
  assert.equal(field('Cycling end time').props.type,'time');
  assert.equal(field('Cycling start time').props.value,'');
  assert.equal(field('Cycling end time').props.value,'');
  assert.equal(submit().props.disabled,true);
  assert.ok(!nodes(render()).some(n=>n.props?.['aria-label']==='Cycling from'));
  for(const value of ['0','-1','1.5','1e3','abc','2147483648']){
    change('Cycling amount paid',value);
    assert.equal(submit().props.disabled,true);
    await form().props.onSubmit(event);
  }
  assert.equal(attempts.length,0);
  change('Cycling amount paid','300');
  change('Cycling expense date','2026-02-30');
  assert.equal(submit().props.disabled,true);
  change('Cycling expense date','2026-11-29');
  assert.equal(submit().props.disabled,false);
  assert.match(text(submit()),/¥300/);
  await form().props.onSubmit(event);
  assert.deepEqual(attempts[0],[{region:'JPY', date:'2026-11-29', category:'Transportation', shop:'HELLO CYCLING', amount:300, notes:'', expense_type:'normal', tags:'', return_date:null, return_amount:null}]);
  assert.equal(field('Cycling amount paid').props.value,'');
  assert.equal(field('Cycling expense date').props.value,'2026-11-30');
  assert.match(text(render()),/¥300 saved/);
  change('Cycling amount paid','1800');
  const toggle=()=>find(n=>n.type==='button' && text(n).startsWith('Travel details (optional)'));
  toggle().props.onClick();
  change('Cycling from','  Station A ');
  change('Cycling to',' Park B  ');
  change('Cycling rental duration',' 12 hours ');
  toggle().props.onClick();
  assert.match(text(toggle()),/entered/);
  saveResult=async()=>({ok:false,error:'Device storage is full'});
  await form().props.onSubmit(event);
  assert.match(text(render()),/Device storage is full/);
  assert.equal(field('Cycling amount paid').props.value,'1800');
  toggle().props.onClick();
  assert.equal(field('Cycling from').props.value,'  Station A ');
  saveResult=async()=>{await Promise.resolve(); return {ok:true,queued:true};};
  const onSubmit=form().props.onSubmit;
  const before=attempts.length;
  await Promise.all([onSubmit(event),onSubmit(event)]);
  assert.equal(attempts.length,before+1,'double tap submits once');
  const saved=attempts.at(-1)[0];
  assert.equal(saved.shop,'HELLO CYCLING');
  assert.equal(saved.amount,1800);
  assert.equal(saved.notes,'From: Station A · To: Park B · Duration: 12 hours');
  assert.equal(saved.return_date,null);
  // Exercise the actual fare screen's recent-station memo with both expense types.
  const start=src.indexOf('  const recentStations = useMemo(',src.indexOf('function FareCalcView('));
  const end=src.indexOf('  const [legs, setLegs]',start);
  assert.ok(start>=0 && end>start);
  const getRecent=vm.runInNewContext('(allExpenses)=>{'+src.slice(start,end)+'\nreturn recentStations;}',{
    useMemo:fn=>fn(),
    journeyStops:shop=>String(shop||'').split('→').map(s=>s.trim()).filter(Boolean),
    stnKey:s=>s.toLowerCase()
  });
  assert.deepEqual(Array.from(getRecent([saved,{category:'Transportation',shop:'Station A → Station B',date:'2026-11-28'}])),['Station A','Station B']);
  assert.match(text(render()),/will sync/);
  assert.equal(field('Cycling amount paid').props.value,'');
  assert.ok(!nodes(render()).some(n=>n.props?.['aria-label']==='Cycling from'));
  const partial=ctx.helloCyclingRecord({date:'2026-11-30',amount:'130',to:'Library'});
  assert.equal(partial.notes,'To: Library');
  const timed=ctx.helloCyclingRecord({date:'2026-11-30',amount:'130',startTime:'14:00',endTime:'17:30'});
  assert.equal(timed.notes,'Start time: 14:00 · End time: 17:30 · Duration: 3 hr 30 min');
  assert.equal(ctx.helloCyclingRecord({date:'2026-11-30',amount:'130',startTime:'14:00'}).notes,'Start time: 14:00');
  assert.equal(ctx.helloCyclingRecord({date:'2026-11-30',amount:'130',endTime:'15:00'}).notes,'End time: 15:00');
  assert.equal(ctx.cyclingRentalTiming('08:00','08:05').duration,'5 min');
  assert.equal(ctx.cyclingRentalTiming('08:00','09:00').duration,'1 hr');
  assert.equal(ctx.cyclingRentalTiming('23:45','00:15',true).duration,'30 min');
  assert.equal(ctx.cyclingRentalTiming('08:00','08:00',true).duration,'24 hr');
  assert.ok(ctx.cyclingRentalTiming('24:00','02:00',true).error);
  assert.ok(ctx.cyclingRentalTiming('09:00','09:00').error);
  assert.equal(ctx.helloCyclingRecord({date:'2026-11-30',amount:'130',startTime:'23:00',endTime:'01:30'}),null);
  change('Cycling amount paid','130');
  change('Cycling start time','23:00');
  change('Cycling end time','01:30');
  assert.equal(submit().props.disabled,true);
  assert.match(text(render()),/End time must be after start time/);
  field('Cycling ends next day').props.onChange({target:{checked:true}});
  assert.equal(submit().props.disabled,false);
  assert.match(text(render()),/2 hr 30 min/);
  saveResult=async()=>({ok:false,error:'Device storage is full'});
  await form().props.onSubmit(event);
  assert.equal(field('Cycling start time').props.value,'23:00');
  assert.equal(field('Cycling end time').props.value,'01:30');
  assert.equal(field('Cycling ends next day').props.checked,true);
  saveResult=async()=>({ok:true,queued:true});
  await form().props.onSubmit(event);
  assert.equal(attempts.at(-1)[0].notes,'Start time: 23:00 · End time: 01:30 (next day) · Duration: 2 hr 30 min');
  assert.equal(attempts.at(-1)[0].amount,130);
  assert.equal(field('Cycling start time').props.value,'');
  assert.equal(field('Cycling end time').props.value,'');
  change('Cycling start time','14:00');
  change('Cycling end time','17:30');
  find(n=>n.type==='button'&&text(n)==='Clear times').props.onClick();
  assert.equal(field('Cycling start time').props.value,'');
  assert.equal(field('Cycling end time').props.value,'');
  change('Cycling amount paid','130');
  saveResult=async()=>{throw Error('unexpected');};
  await form().props.onSubmit(event);
  assert.match(text(render()),/Check History before trying again/);
  assert.equal(field('Cycling amount paid').props.value,'130');
  currency='INR'; state=[];
  assert.ok(!nodes(render()).some(n=>n.type==='form'));
  assert.match(text(render()),/Switch the currency profile to JPY/);
  console.log('PASS: Smart navigation, amount-only expense, optional route and manual duration, visible time pickers, same-day/overnight calculation, reset, validation, failed save retention, double-submit guard, queued confirmation and JPY isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
