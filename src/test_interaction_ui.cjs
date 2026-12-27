// Regression checks execute the actual range-change handler embedded in the page.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../web/index.html'),'utf8');
const start=html.indexOf('      chart.timeScale().subscribeVisibleTimeRangeChange(r => {');
const end=html.indexOf('\n      chart.subscribeCrosshairMove',start);
assert.ok(start>0&&end>start);
const handlerSource=html.slice(start,end);
const ctx=vm.createContext({});
vm.runInContext(`
let syncOn=false, groupSyncOn=false, currentRange={from:'2021-01-01',to:'2026-01-01'},handler;
const panel={id:'source'},box={dataset:{}},stored=new Map(),linkedIds=new Set();
const pendingPlots=new Map([[{}, {panel:{id:'deferred'}}]]);
const isoFrom=t=>t;
const rememberRange=(p,r)=>stored.set(p.id,{...r});
const chart={timeScale:()=>({subscribeVisibleTimeRangeChange:fn=>handler=fn})};
let rangeOwner=chart;
const calls=[];
const charts=[{chart,panel},...['a','b'].map(id=>({panel:{id},chart:{timeScale:()=>({setVisibleRange:r=>calls.push({id,...r})})}}))];
${handlerSource}
`,ctx);
const read=code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',ctx));
vm.runInContext("handler({from:'2023-01-01',to:'2025-01-01'})",ctx);
assert.deepEqual(read('calls'),[],'Wheel must not broadcast in independent mode');
assert.equal(read("stored.get('source').from"),'2023-01-01');
assert.equal(read('currentRange.from'),'2021-01-01','Local wheel must not overwrite the global preset');
vm.runInContext("syncOn=true;handler({from:'2024-01-01',to:'2025-01-01'})",ctx);
assert.equal(read('calls.length'),2,'Explicitly linked charts must follow the source');
assert.equal(read("stored.get('deferred').from"),'2024-01-01','Offscreen charts receive linked windows too');
assert.equal(read('currentRange.from'),'2024-01-01');
vm.runInContext("handler({from:'2024-02-01',to:'2025-01-01'})",ctx);
assert.equal(read('calls.length'),4,'A burst of wheel events must deliver the last range');
assert.equal(read("stored.get('b').from"),'2024-02-01');
vm.runInContext("calls.length=0;rangeOwner=charts[1].chart;handler({from:'2020-01-01',to:'2025-01-01'})",ctx);
assert.deepEqual(read('calls'),[],'Programmatic range events must not cause a feedback loop');
vm.runInContext("syncOn=false;groupSyncOn=true;rangeOwner=chart;linkedIds.add('source');linkedIds.add('a');handler({from:'2024-01-01',to:'2025-01-01'})",ctx);
assert.equal(read('calls.length'),1,'Only marked peers may follow a selected group');
assert.equal(read("stored.get('deferred').from"),'2024-02-01','Unmarked offscreen charts keep their previous window');
assert.equal(read('currentRange.from'),'2024-02-01','Group changes must not override default range for new charts');
vm.runInContext("rangeOwner=null;handler({from:'2025-01-01',to:'2026-01-02'})",ctx);
assert.equal(read('calls.length'),1,'Mounting a chart must not reset its peers');
assert.equal(read('calls[0].id'),'a');
assert.match(html,/let syncOn = false/);
assert.doesNotMatch(html,/localStorage.getItem\("md_sync"\)/,'A saved old preference must not restore the reported bug');
console.log('OK: independent scroll, explicit linking, global preset isolation, feedback suppression');

// Exercise the real market analysis renderer without a browser or a data download.
const webSource=file=>fs.readFileSync(require('node:path').join(__dirname,'../web',file),'utf8');
const terminal=webSource('terminal.js');
const lab=vm.createContext({});
vm.runInContext(webSource('research.js'),lab);
const samples=Array.from({length:24},(_,i)=>({time:new Date(Date.UTC(2023,i,1)).toISOString().slice(0,10),value:100+i%7}));
const controls=[],labels=[],rendered=[];
Object.assign(lab,{
  R:lab.MacroResearch,
  panelIndex:new Map(['today-spx','finra-m2'].map(id=>[id,{id,title:id,series:[{name:id,data:samples}]}])),
  seriesKey:(p,s)=>p.id+'::'+s.name,availableForComparison:s=>s.data.length>1,pointValue:p=>p.value,
  fmtNum:String,rangeFor:()=>({from:'2023-01-01',to:'2024-12-31'}),specialChart:null,
  LC:{createChart:()=>({timeScale:()=>({fitContent(){}}),remove(){}})},baseOptions:()=>({}),
  addSeries:(chart,series,panel,big,data)=>rendered.push(data),
  el:(parent,tag,text)=>{if(text)labels.push(text);return {replaceChildren(){}};},
  pick:(bar,title,choices,value,change)=>{
    assert.ok(choices.some(pair=>pair[0]===value));const select={value,change};
    controls.push(select);return select;
  }
});
const sourcePart=(from,to)=>{
  const start=terminal.indexOf(from),end=terminal.indexOf(to,start);
  assert.ok(start>=0&&end>start);return terminal.slice(start,end);
};
vm.runInContext(sourcePart('  const catalogue=', '  const initialKeys=')+
                sourcePart('  function renderLab(card){','\n  }')+'\n  }\nrenderLab({});',lab);
assert.equal(controls.length,3);
assert.equal(rendered[0].length,samples.length);
assert.equal(labels.filter(t=>/^\+\d+ мес\./.test(t)).length,7);
controls[2].change();
assert.equal(rendered.length,2);
console.log('OK: market analysis series, price drawdown, lag table and period selection');
