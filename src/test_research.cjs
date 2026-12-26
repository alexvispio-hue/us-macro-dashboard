const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../web/research.js'),'utf8'),ctx);const R=ctx.MacroResearch;
const plain=x=>JSON.parse(JSON.stringify(x));
let saved='';const storage={getItem:()=>saved,setItem:(_,v)=>saved=v};
saved='{bad';assert.deepEqual(plain(R.load(storage,['a']).favorites),[]);
saved=JSON.stringify({favorites:['a','a','gone'],sizes:{a:999999},ranges:{a:{from:'2025-12-31',to:'2020-01-01'}},timeframe:'H'});
let state=R.load(storage,['a']);assert.deepEqual(plain(state.favorites),['a']);assert.deepEqual(plain(state.sizes),{});assert.deepEqual(plain(state.ranges),{});assert.equal(state.timeframe,'D');assert.equal(R.save(storage,state),true);assert.equal(R.save({setItem:()=>{throw Error('full')}},state),false);
assert.deepEqual(plain(R.move(['a','b','c'],'b',-1)),['b','a','c']);assert.deepEqual(plain(R.move(['a','b'],'a',-1)),['a','b']);
const specs=[{name:'A',data:[{time:'2025-01-01',value:10},{time:'2025-01-02',value:15},{time:'2025-01-03',value:20}]},{name:'B',data:[{time:'2025-01-01',value:100},{time:'2025-01-03',value:90}]}];
const original=JSON.stringify(specs),all=['2025-01-01','2025-01-03'];
let result=R.comparison(specs,'100',...all);assert.equal(result.dates,2);assert.deepEqual(plain(result.series.map(s=>s.data.map(p=>p.value))),[[100,200],[100,90]]);assert.equal(JSON.stringify(specs),original);
result=R.comparison(specs,'pct',...all);assert.deepEqual(plain(result.series.map(s=>s.data.map(p=>Math.round(p.value)))),[[0,100],[0,-10]]);
result=R.comparison(specs,'z',...all);for(const s of result.series)assert.ok(Math.abs(s.data.reduce((a,p)=>a+p.value,0))<1e-10);
assert.ok(R.comparison([{name:'zero',data:specs[0].data.map(p=>({...p,value:0}))}],'100',...all).error);
assert.ok(R.comparison([{name:'flat',data:specs[0].data.map(p=>({...p,value:2}))}],'z',...all).error);
assert.ok(R.comparison(specs,'100','2025-01-02','2025-01-02').error);
const csv=R.csv({series:[{name:'a,"quoted"',data:specs[0].data}]},{from:'2025-01-02',to:'2025-01-03'});assert.equal(csv.split('\r\n').length,3);assert.ok(csv.includes('"a,""quoted"""'));assert.ok(!csv.includes('2025-01-01'));
console.log('OK: preferences, validation, order, common-date comparison, base100, percent, z-score, zero bases, CSV escaping');

const market=[
  ['2025-01-30',5950],['2025-01-31',6010],['2025-02-28',5955],
  ['2025-03-31',5580],['2025-04-30',5570],['2025-06-30',6200],['2025-07-15',6220],
].map(([time,value])=>({time,value}));
const monthly={
  name:'MoM',cadence:'month',unit:'%',
  data:[['2025-01-01',0.3],['2025-03-01',0.2],['2025-07-01',0.4]].map(([time,value])=>({time,value})),
};
const quarterly={
  name:'GDP',cadence:'quarter',
  data:[{time:'2025-01-01',value:-0.5},{time:'2025-04-01',value:3.8},{time:'2025-07-01',value:4.4}],
};
const marketSpec={name:'S&P 500',cadence:'exact',data:market};
const windowDates=['2025-01-01','2025-07-15'];
result=R.comparison([marketSpec,monthly],'level',...windowDates,'auto');
assert.equal(result.period,'month');
assert.deepEqual(plain(result.series[0].data.map(p=>[p.time,p.value])),[['2025-01-31',6010],['2025-03-31',5580]]);
assert.equal(result.series[1].data[0].observation,'2025-01-01');
assert.ok(R.csv({series:result.series},null,true).includes('"observation_date","unit"'));
result=R.comparison([marketSpec,quarterly],'level',...windowDates,'auto');
assert.equal(result.period,'quarter');
assert.deepEqual(plain(result.series[1].data.map(p=>[p.time,p.value,p.observation])),[
  ['2025-03-31',-0.5,'2025-01-01'],['2025-06-30',3.8,'2025-04-01'],
]);
assert.ok(R.comparison([marketSpec,quarterly],'level',...windowDates,'month').error);
assert.equal(R.validRange({from:'2025-02-29',to:'2025-03-01'}),false);
saved=JSON.stringify({compareRange:{from:'2025-01-01',to:'2025-07-15'},compareCadence:'quarter'});
assert.equal(R.load(storage,[]).compareCadence,'quarter');
assert.equal(R.load(storage,[]).compareRange.to,'2025-07-15');
console.log('OK: monthly and quarterly macro alignment, missing and partial periods, original observation dates');

const trades=[
  {time:'2026-11-17',low:100,high:164,open:110,close:140,volume:6400},
  {time:'2026-11-18',low:120,high:120,open:120,close:120,volume:900},
  {time:'2026-11-19',low:120,high:120,open:120,close:120,volume:10000},
];
const profile=R.volumeProfile(trades,'2026-11-17','2026-11-18');
assert.equal(profile.pocPrice,120.5);
assert.equal(profile.totals.reduce((sum,value)=>sum+value,0),7300);
assert.ok(profile.totals.slice(profile.left,profile.right+1).reduce((sum,value)=>sum+value,0)>=7300*.7);
const flat=R.volumeProfile(trades,'2026-11-19','2026-11-19');
assert.equal(flat.pocPrice,120);
assert.equal(flat.valueHigh,120);
assert.equal(R.volumeProfile(trades,'2026-11-20','2026-11-20'),null);
const closes=[{time:'2026-11-16',close:100},{time:'2026-11-17',close:90},{time:'2026-11-18',close:99}];
const after=R.eventReaction(closes,{date:'2026-11-17',afterClose:true});
assert.equal(after.first,'2026-11-18');
assert.equal(after.prior,'2026-11-17');
assert.ok(Math.abs(after.day-10)<1e-9);
assert.equal(R.eventReaction(closes,{date:'2026-11-19',afterClose:false}),null);
console.log('OK: anchored profile volume, POC and value area, after-close event reaction');
{
  const rows=list=>list.map((value,i)=>({time:'2020-01-0'+(i+1),value}));
  const spx=rows([100,95,90,120,96,98]),vix=rows([22,31,34,29,30,31]);
  const s=R.study({spx,vix},'loss',5,'2020',3,[1,3,5]);
  assert.deepEqual(plain(s.events.map(e=>e.time)),['2020-01-02','2020-01-05']);
  assert.deepEqual(plain(s.summary.map(x=>x.n)),[2,1,0]);
  assert.ok(Math.abs(s.summary[1].worst+20)<1e-8);
  assert.ok(Math.abs(s.summary[1].mean-100/95)<1e-8);
  assert.equal(s.summary[1].positive,100);
  assert.equal(R.study({spx,vix},'vix',30,'2020',1,[1]).events.length,2);
  assert.equal(R.study({spx,vix},'gain',25,'2020',1,[1]).events.length,1);
  assert.equal(R.percentile([1,1]),50);
  assert.equal(R.percentile([1,2],-1),25);
  assert.equal(R.summarize([null,1,2,3,4]).median,2.5);
  assert.deepEqual(plain(R.alignedMoves(spx,spx.slice(0,5),[1])),[null]);
  assert.deepEqual(plain(R.alignedMoves(spx,[spx[0],spx[5]],[1])),[null]);
  const months=Array.from({length:18},(_,i)=>({time:new Date(Date.UTC(2020,i,1)).toISOString().slice(0,10),value:100+i}));
  const result=R.regimes({output:months,prices:months,spx:months},3);
  assert.equal(result.length,3);
  assert.equal(result[0].phase,3);
  assert.equal(result[2].gain,null);
  assert.equal(R.regimes({output:months,prices:months.filter((_,i)=>i!==12),spx:months},3).length,2);
}
console.log('OK: forward windows, drawdowns, crossings, gaps, ranks and cycle dates');
{
  const bars=[
    {time:'2024-02-28',open:18,high:24,low:14,close:22,volume:11},
    {time:'2024-02-29',open:22,high:29,low:20,close:25,volume:12},
    {time:'2024-03-01',open:25,high:26,low:23,close:24,volume:9}
  ];
  assert.deepEqual(plain(R.chartInterval(bars,'W')),[{time:'2024-03-01',open:18,high:29,low:14,close:24,volume:32}]);
  assert.equal(R.chartInterval(bars,'M')[0].volume,23);
  assert.equal(bars[0].volume,11);
  const series=[{time:'2022-01-01',value:1},{time:'2024-03-27',value:7},{time:'2024-03-31',value:8}];
  assert.equal(R.chartInterval(series,'M')[1].value,8);
  assert.equal(R.chartInterval(series,'M',true)[1].value,15);
  assert.equal(R.chartWindow(series,1).from,'2024-02-29');
  assert.equal(R.chartWindow(series,'YTD').from,'2024-01-01');
  assert.equal(R.chartWindow(series,60).from,'2022-01-01');
  assert.equal(R.chartWindow([],1),null);
}
console.log('OK: terminal intervals, real observation dates and calendar windows');
{
  const prices=[10,20,30,20,10].map((close,i)=>({time:i,close}));
  assert.deepEqual(plain(R.averageLine(prices,'EMA',3)),[{time:2,value:20},{time:3,value:20},{time:4,value:15}]);
  assert.equal(R.averageLine(prices,'SMA',3).at(-1).value,20);
  assert.equal(R.averageLine(prices,'EMA',6).length,0);
}
