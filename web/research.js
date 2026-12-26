/* Pure research helpers shared by the offline page and regression tests. */
(function(root){
  'use strict';
  const KEY='macroview.research.v1';
  function load(storage,known){
    let input={};try{input=JSON.parse(storage.getItem(KEY)||'{}')||{};}catch(e){}
    const ids=new Set(known), unique=arr=>[...new Set(Array.isArray(arr)?arr:[])];
    const state={favorites:unique(input.favorites).filter(id=>ids.has(id)).slice(0,100),
      sizes:{},ranges:{},groups:{},page:typeof input.page==='string'?input.page:'terminal',
      timeframe:input.timeframe==='W'?'W':'D',rangeDays:[0,1,7,31,365,1095,1825].includes(input.rangeDays)?input.rangeDays:1825,
      compare:unique(input.compare).filter(v=>typeof v==='string').slice(0,4),compareMode:['level','100','pct','z'].includes(input.compareMode)?input.compareMode:'100',
      compareCadence:['auto','exact','week','month','quarter'].includes(input.compareCadence)?input.compareCadence:'auto',
      compareRange:validRange(input.compareRange)?{from:input.compareRange.from,to:input.compareRange.to}:null,
      linked:unique(input.linked).filter(id=>ids.has(id)).slice(0,100),
      todayPanel:ids.has(input.todayPanel)?input.todayPanel:null,profiles:{}};
    for(const id of ids){if([256,420].includes(input.sizes?.[id]))state.sizes[id]=input.sizes[id];
      const r=input.ranges?.[id];if(r&&/^\d{4}-\d{2}-\d{2}$/.test(r.from)&&/^\d{4}-\d{2}-\d{2}$/.test(r.to)&&r.from<r.to)state.ranges[id]={from:r.from,to:r.to};}
    for(const id of ids){
      const r=input.profiles?.[id];
      if(r&&/^\d{4}-\d{2}-\d{2}$/.test(r.from)&&/^\d{4}-\d{2}-\d{2}$/.test(r.to)&&r.from<=r.to)state.profiles[id]={from:r.from,to:r.to};
    }
    for(const [key,value] of Object.entries(input.groups||{}))if(typeof value==='boolean')state.groups[key]=value;
    return state;
  }
  function save(storage,state){try{storage.setItem(KEY,JSON.stringify(state));return true;}catch(e){return false;}}
  function validRange(range){
    const isDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)
      && Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
    return !!range&&isDate(range.from)&&isDate(range.to)&&range.from<=range.to;
  }
  const FREQUENCIES=['exact','week','month','quarter'];
  function cadenceOf(spec){
    if(FREQUENCIES.includes(spec.cadence))return spec.cadence;
    const dates=spec.data.slice(-32).map(p=>Date.parse(p.time));
    const gaps=dates.slice(1).map((date,i)=>(date-dates[i])/86400000).sort((a,b)=>a-b);
    const typical=gaps[Math.floor(gaps.length/2)]||0;
    return typical>=60?'quarter':typical>=20?'month':typical>=5?'week':'exact';
  }
  function periodEnd(time,frequency){
    if(frequency==='exact')return time;
    const date=new Date(time+'T00:00:00Z');
    if(frequency==='week')date.setUTCDate(date.getUTCDate()+(7-date.getUTCDay())%7);
    else{
      const month=date.getUTCMonth();
      const endMonth=frequency==='quarter'?Math.floor(month/3)*3+3:month+1;
      date.setUTCMonth(endMonth,0);
    }
    return date.toISOString().slice(0,10);
  }
  function comparison(specs,mode,from,to,frequency='exact'){
    const natural=FREQUENCIES[Math.max(0,...specs.map(s=>FREQUENCIES.indexOf(cadenceOf(s))))];
    const period=frequency==='auto'?natural:frequency;
    if(!validRange({from,to}))return {series:[],dates:0,error:'Укажите корректный период сравнения.'};
    if(period!=='exact'&&FREQUENCIES.indexOf(period)<FREQUENCIES.indexOf(natural)){
      return {series:[],dates:0,error:'Выберите автоматическую или более редкую частоту. Один из рядов публикуется реже.'};
    }
    const clean=specs.map(spec=>{
      const periods=new Map();
      for(const point of spec.data){
        const value=point.value??point.close;
        if(point.time<from||point.time>to||!Number.isFinite(value))continue;
        const time=periodEnd(point.time,period);
        if(time<=to)periods.set(time,{time,value,observation:point.time});
      }
      return {...spec,data:[...periods.values()]};
    });
    if(!clean.length)return {series:[],dates:0,error:'Выберите от двух до четырёх рядов.'};
    const sets=clean.map(s=>new Set(s.data.map(p=>p.time)));
    const dates=clean[0].data.map(p=>p.time).filter(t=>sets.every(set=>set.has(t)));
    if(dates.length<2)return {series:[],dates:dates.length,error:'Недостаточно общих дат. Увеличьте период или выберите ряды с совместимой частотой.'};
    const series=[];
    for(const s of clean){const map=new Map(s.data.map(p=>[p.time,p]));const values=dates.map(t=>map.get(t).value);const mean=values.reduce((a,b)=>a+b,0)/values.length;
      const sd=Math.sqrt(values.reduce((a,v)=>a+(v-mean)**2,0)/(values.length-1));
      if((mode==='100'||mode==='pct')&&values[0]===0)return {series:[],dates:dates.length,error:'База одного из рядов равна нулю. Выберите исходные значения или z-score.'};
      if(mode==='z'&&sd===0)return {series:[],dates:dates.length,error:'У одного из рядов нет изменений за выбранный период; z-score не определён.'};
      const convert=v=>mode==='100'?100*v/values[0]:mode==='pct'?100*(v/values[0]-1):mode==='z'?(v-mean)/sd:v;
      series.push({name:s.name,color:s.color,unit:s.unit||'',key:s.key,
        data:dates.map((time,i)=>({time,value:convert(values[i]),observation:map.get(time).observation}))});
    }
    return {series,dates:dates.length,from:dates[0],to:dates.at(-1),period};
  }
  function csv(panel,range,includeObservation=false){
    const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const rows=[['date','series','value','open','high','low','close','volume']];
    if(includeObservation)rows[0].push('observation_date','unit');
    for(const s of panel.series)for(const p of s.data||[]){
      if(range&&(p.time<range.from||p.time>range.to))continue;
      const values=[p.time,s.name,p.value,p.open,p.high,p.low,p.close,p.volume];
      if(includeObservation)values.push(p.observation,s.suffix);
      rows.push(values);
    }
    return '\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n');
  }
  function move(list,id,delta){const out=[...list],i=out.indexOf(id),j=i+delta;if(i>=0&&j>=0&&j<out.length)[out[i],out[j]]=[out[j],out[i]];return out;}
  function volumeProfile(data,from,to){
    const bars=data.filter(d=>d.time>=from&&d.time<=to&&d.volume>0);
    if(!bars.length)return null;
    const low=Math.min(...bars.map(d=>d.low)),high=Math.max(...bars.map(d=>d.high));
    const n=high===low?1:64,step=(high-low)/n;
    const bins=Array.from({length:n},()=>({up:0,down:0}));
    const binFor=price=>step?Math.max(0,Math.min(n-1,Math.floor((price-low)/step))):0;
    for(const bar of bars){
      for(let i=binFor(bar.low);i<=binFor(bar.high);i++){
        const overlap=Math.min(bar.high,low+(i+1)*step)-Math.max(bar.low,low+i*step);
        const fraction=bar.high===bar.low?1:Math.max(0,overlap)/(bar.high-bar.low);
        bins[i][bar.close>=bar.open?'up':'down']+=bar.volume*fraction;
      }
    }
    const totals=bins.map(b=>b.up+b.down),max=Math.max(...totals),poc=totals.indexOf(max);
    const target=totals.reduce((a,b)=>a+b,0)*.7;
    let total=totals[poc],left=poc,right=poc;
    while(total<target&&(left>0||right<n-1)){
      if(right<n-1&&(left===0||totals[right+1]>=totals[left-1]))total+=totals[++right];
      else total+=totals[--left];
    }
    return {from:bars[0].time,to:bars.at(-1).time,low,step,bins,totals,max,poc,left,right,binFor,
      pocPrice:low+(poc+.5)*step,valueLow:low+left*step,valueHigh:low+(right+1)*step};
  }
  function eventReaction(data,event){
    const first=data.findIndex(p=>event.afterClose?p.time>event.date:p.time>=event.date);
    if(first<1)return null;
    const value=p=>p.value??p.close;
    const prior=data[first-1],earlier=data[first-6],reaction=data[first],fifth=data[first+4];
    if(reaction.time>new Date(Date.parse(event.date)+7*86400000).toISOString().slice(0,10))return null;
    const base=value(prior);
    if(!Number.isFinite(base)||base<=0)return null;
    const before=earlier&&value(earlier)>0?(base/value(earlier)-1)*100:null;
    return {first:reaction.time,before,prior:prior.time,day:(value(reaction)/base-1)*100,
      week:fifth?(value(fifth)/base-1)*100:null,
      ten:data[first+9]?(value(data[first+9])/base-1)*100:null,
      twenty:data[first+19]?(value(data[first+19])/base-1)*100:null};
  }
  function summarize(values){
    const a=values.filter(Number.isFinite).sort((a,b)=>a-b),n=a.length;
    if(!n)return {n:0};
    return {n,mean:a.reduce((s,v)=>s+v,0)/n,median:(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2,
      positive:100*a.filter(v=>v>0).length/n,min:a[0],max:a[n-1]};
  }
  function study({spx,vix},mode,threshold,from,spacing,horizons){
    const volatility=new Map(vix.map(p=>[p.time,p.value]));
    const events=[];
    let last=-Infinity,previous=volatility.get(spx[0]?.time);
    for(let i=1;i<spx.length;i++){
      const {time,value}=spx[i],level=volatility.get(time);
      const move=100*(value/spx[i-1].value-1);
      const trigger=mode==='loss'?move<=-threshold+1e-9:
        mode==='gain'?move>=threshold-1e-9:previous<threshold&&level>=threshold;
      previous=level;
      if(!trigger||time<from||i-last<spacing||value<=0)continue;
      last=i;
      const results=horizons.map(h=>{
        if(i+h>=spx.length)return null;
        let peak=value,drawdown=0;
        for(let j=i+1;j<=i+h;j++){
          peak=Math.max(peak,spx[j].value);
          drawdown=Math.min(drawdown,100*(spx[j].value/peak-1));
        }
        return {gain:100*(spx[i+h].value/value-1),drawdown};
      });
      events.push({time,move,level,results});
    }
    return {events,summary:horizons.map((h,j)=>{
      const rows=events.map(e=>e.results[j]).filter(Boolean);
      return {h,...summarize(rows.map(r=>r.gain)),worst:summarize(rows.map(r=>r.drawdown)).min};
    })};
  }
  function regimes({output,prices,spx},lag){
    const month=t=>Number(t.slice(0,4))*12+Number(t.slice(5,7));
    const levels=rows=>new Map(rows.map(p=>[month(p.time),p.value]));
    const a=levels(output),b=levels(prices),closes=levels(spx);
    const growth=(m,t)=>m.get(t-12)>0?100*(m.get(t)/m.get(t-12)-1):NaN;
    const phases=[];
    for(const p of output){
      const t=month(p.time),g=growth(a,t),c=growth(b,t);
      const dg=g-growth(a,t-lag),dc=c-growth(b,t-lag);
      if(!Number.isFinite(dg)||!Number.isFinite(dc))continue;
      const gain=closes.get(t-1)>0&&closes.has(t)&&t<month(spx.at(-1).time)
        ?100*(closes.get(t)/closes.get(t-1)-1):null;
      phases.push({time:p.time.slice(0,7),g,c,dg,dc,phase:(dg>0?0:2)+(dc>0?0:1),gain});
    }
    return phases;
  }
  function percentile(values,sign=1){
    const now=values.at(-1);
    if(!Number.isFinite(now)||!values.length)return null;
    const sample=values.filter(Number.isFinite);
    return 100*sample.reduce((s,x)=>s+(x===now?0.5:Number(sign*x<sign*now)),0)/sample.length;
  }
  function alignedMoves(calendar,points,steps){
    const quotes=new Map(points.map(p=>[p.time,p.value??p.close]));
    const last=quotes.get(calendar.at(-1)?.time);
    return steps.map(n=>{
      const base=quotes.get(calendar.at(-1-n)?.time);
      return base>0&&Number.isFinite(last)?100*(last/base-1):null;
    });
  }
  function averageLine(data,method,length){
    if(!['SMA','EMA'].includes(method)||!Number.isInteger(length)||length<2)return [];
    const result=[],values=data.map(p=>p.value??p.close);
    let total=0,avg=0;
    for(let i=0;i<values.length;i++){
      total+=values[i];
      if(i>=length)total-=values[i-length];
      if(i<length-1)continue;
      avg=method==='SMA'||i===length-1?total/length:avg+2*(values[i]-avg)/(length+1);
      result.push({time:data[i].time,value:avg});
    }
    return result;
  }
  // Use the last observed date per bucket, even in an unfinished week/month.
  function chartInterval(points,interval,volume=false){
    if(interval!=='W'&&interval!=='M')return points;
    const groups=new Map();
    for(const pt of points){
      const period=interval==='W'?periodEnd(pt.time,'week'):pt.time.slice(0,7);
      const bar=groups.get(period);
      if(!bar)groups.set(period,{...pt});
      else if(pt.open!=null){
        bar.high=Math.max(bar.high,pt.high);
        bar.low=Math.min(bar.low,pt.low);
        bar.close=pt.close;
        bar.volume=(bar.volume??0)+(pt.volume??0);
        bar.time=pt.time;
      }else if(volume){bar.value+=pt.value;bar.time=pt.time;}
      else groups.set(period,{...pt});
    }
    return [...groups.values()];
  }
  function chartWindow(points,period){
    if(!points.length)return null;
    const end=points.at(-1).time,day=new Date(end+'T00:00:00Z');
    let from=points[0].time;
    if(period==='YTD')from=end.slice(0,4)+'-01-01';
    else if(Number(period)>0){
      const month=day.getUTCMonth()-Number(period),date=day.getUTCDate();
      day.setUTCMonth(month+1,0);
      day.setUTCDate(Math.min(day.getUTCDate(),date));
      from=day.toISOString().slice(0,10);
    }
    return {from:from<points[0].time?points[0].time:from,to:end};
  }
  root.MacroResearch={KEY,load,save,validRange,comparison,csv,move,volumeProfile,eventReaction,averageLine,chartInterval,chartWindow,
    summarize,study,regimes,percentile,alignedMoves};
})(typeof window!=='undefined'?window:globalThis);
