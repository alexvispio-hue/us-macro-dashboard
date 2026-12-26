  const terminalPages=['terminal','institutions','lab','signals','monitor','positions'];
  let terminalRange=null;
  const deskKey='macroview.desk.v2';
  let savedDesk={};
  try{savedDesk=JSON.parse(storage.getItem(deskKey))||{};}catch{}
  const catalogue=[...panelIndex.values()].flatMap(panel=>panel.series.filter(availableForComparison).map(spec=>({
    panel,spec,key:seriesKey(panel,spec),title:panel.title+(panel.series.length>1?' · '+spec.name:'')
  })));
  const lookup=new Map(catalogue.map(item=>[item.key,item]));
  const firstKey=id=>catalogue.find(o=>o.panel.id===id)?.key;
  const initialKeys=['today-spx','vix','finra-m2','stress','us-QQQ','move'].map(firstKey).filter(Boolean);
  const deskState={
    count:[1,2,4,6].includes(savedDesk.count)?savedDesk.count:2,
    keys:initialKeys.map((key,i)=>lookup.has(savedDesk.keys?.[i])?savedDesk.keys[i]:key),
    sync:savedDesk.sync!==false,watch:savedDesk.watch!==false,
    views:savedDesk.views||{},marks:savedDesk.marks||{},rail:savedDesk.rail,
    folded:!!savedDesk.folded,stack:savedDesk.stack!==false,split:savedDesk.split||0.62,
    drawings:savedDesk.drawings||{},indicators:savedDesk.indicators||{},logs:savedDesk.logs||{}
  };
  function saveDesk(){
    try{storage.setItem(deskKey,JSON.stringify(deskState));}catch{notice('Не удалось сохранить раскладку');}
  }
  function el(parent,tag,text='',cls=''){
    const node=document.createElement(tag);node.className=cls;node.textContent=text;parent.appendChild(node);return node;
  }
  function btn(parent,text,action,active=false){
    const button=el(parent,'button',text,active?'active':'');button.type='button';button.onclick=action;return button;
  }
  function pick(parent,label,choices,value,change){
    const select=el(parent,'select');select.setAttribute('aria-label',label);
    for(const [key,title] of choices)select.add(new Option(title,key));
    select.value=value;select.onchange=()=>change(select.value);return select;
  }
  function external(parent,title,url){
    const a=el(parent,'a',title+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }
  const sidebar=document.querySelector('.sidebar');
  document.body.classList.toggle('folded',deskState.folded);
  document.getElementById('nav-toggle').onclick=()=>{
    deskState.folded=document.body.classList.toggle('folded');saveDesk();
  };
  const grip=el(sidebar,'div','','grip');
  function resizeRail(width){
    deskState.rail=Math.max(185,Math.min(390,width));
    document.body.style.setProperty('--rail',deskState.rail+'px');
  }
  if(Number.isFinite(deskState.rail))resizeRail(deskState.rail);
  grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId);
  grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))resizeRail(e.clientX);};
  grip.onlostpointercapture=saveDesk;
  const pointValue=p=>p?.value??p?.close;
  const choices=catalogue.map(o=>[o.key,o.title]);
  const quick=el(document.body,'dialog','','quick');
  quick.setAttribute('aria-label','Быстрый переход');
  const quickInput=el(quick,'input');
  quickInput.type='search';quickInput.placeholder='Раздел или график · FINRA, VIX, инфляция…';
  quickInput.setAttribute('aria-label','Поиск по всем графикам');
  const results=el(quick,'div','','results');
  el(quick,'small','↑ ↓ Выбор    ·    Enter Открыть    ·    Esc Закрыть');
  let selected=0, quickChoose=null;
  function searchAll(){
    const query=quickInput.value.toLowerCase().trim().split(/\s+/);
    const matches=s=>query.every(q=>s.toLowerCase().includes(q));
    const pages=PAGES.map((v,i)=>({title:v.title,type:'Раздел',go:()=>navigate(i)})).filter(p=>matches(p.title));
    const series=catalogue.filter(o=>matches([o.title,o.panel.id,o.spec.name,...(o.panel.source_ids||[])].join(' ')))
      .map(o=>({title:o.title,type:'График',go:()=>quickChoose?quickChoose(o.key):viewMarket(o.panel.id,o.key)}));
    const items=query[0]?[...pages,...series]:[...series.filter(s=>settings.favorites.some(id=>s.title.startsWith(panelIndex.get(id)?.title))),...pages,...series];
    results.replaceChildren();selected=0;
    for(const entry of items.slice(0,75)){
      const b=btn(results,'',()=>{quick.close();entry.go();},!results.children.length);
      el(b,'span',entry.title);el(b,'small',entry.type);
    }
    if(!items.length)el(results,'p','Совпадений нет');
    results.scrollTop=0;
  }
  function openQuick(){
    if(document.querySelector('dialog[open]')||document.getElementById('modal').classList.contains('open'))return;
    quickInput.value='';searchAll();quick.showModal();quickInput.focus();
  }
  quickInput.oninput=searchAll;
  quickInput.onkeydown=e=>{
    const buttons=results.querySelectorAll('button');
    if(!buttons.length)return;
    if(e.key==='Enter'){e.preventDefault();buttons[selected].click();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();buttons[selected].classList.remove('active');
    selected=(selected+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
    buttons[selected].classList.add('active');buttons[selected].scrollIntoView({block:'nearest'});
  };
  document.getElementById('quick-search').onclick=openQuick;
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();openQuick();}
  });
  function renderTerminal(card){
    card.className='research-card station';
    if(!catalogue.length){el(card,'p','Нет загруженных рядов');return;}
    const tools=el(card,'div','','bar');
    const desk=el(card,'div','','desk');
    const board=el(desk,'div','','board');
    const watch=el(desk,'div','','watch');
    let active=0,charts=[],range=currentRange,busy=false;
    const state=deskState;
    const getItem=i=>lookup.get(state.keys[i])||catalogue[0];
    function dispose(){
      for(const item of charts){item.cleanup?.();item.chart.remove();}
      charts=[];
    }
    function choose(key){
      state.keys[active]=key;draw();
    }
    quickChoose=choose;
    function controls(){
      tools.replaceChildren();
      el(tools,'strong','Графики');
      for(const n of [1,2,4,6])btn(tools,String(n),()=>{state.count=n;active=0;draw();},state.count===n);
      if(state.count===2)btn(tools,state.stack?'⇆ Рядом':'⇅ Друг под другом',()=>{state.stack=!state.stack;draw();});
      btn(tools,'Перекрестие',()=>{state.sync=!state.sync;saveDesk();controls();},state.sync);
      btn(tools,'＋ Сравнить',()=>{
        const keys=[...new Set(state.keys.slice(0,state.count))];
        settings.compare=keys.slice(0,4);settings.compareMode=keys.length>2?'z':'level';settings.compareCadence='auto';
        settings.compareRange=range;navigate(PAGES.findIndex(p=>p.kind==='compare'));
      });
      pick(tools,'Сохранённые раскладки',[['','Мои раскладки'],...Object.keys(state.views).map(k=>[k,k])],'',name=>{
        if(!name)return;
        const view=state.views[name];state.keys=view.keys.slice();state.count=view.count;state.stack=view.stack;
        state.split=view.split||0.62;active=0;draw();
      });
      btn(tools,'Сохранить',()=>{
        const name=prompt('Название раскладки')?.trim();
        if(!name)return;
        state.views[name]={keys:state.keys.slice(),count:state.count,stack:state.stack,split:state.split};saveDesk();controls();
      });
      btn(tools,'Список',()=>{state.watch=!state.watch;draw();},state.watch);
    }
    const search=el(watch,'input');search.type='search';search.placeholder='Поиск · SPX, ВВП, CPI…';
    search.setAttribute('aria-label','Поиск графиков');
    const quotes=el(watch,'div');
    function list(){
      quotes.replaceChildren();
      const query=search.value.toLowerCase().trim();
      const ids=[...settings.favorites,'today-spx','us-QQQ','us-IWM','vix','move','dxy','gold','finra-m2','stress','today-hy-oas','corepce-mom','gdp-growth'];
      const items=query?catalogue.filter(o=>(o.title+' '+o.spec.name+' '+o.panel.id).toLowerCase().includes(query)):
        [...new Set(ids.map(firstKey))].map(k=>lookup.get(k)).filter(Boolean);
      el(quotes,'h3',query?'Поиск · '+items.length:'Список наблюдения');
      for(const o of items){
        const b=btn(quotes,'',()=>choose(o.key),getItem(active)===o);b.classList.add('quote');b.title=o.title;
        const last=o.spec.data.at(-1),delta=pointValue(last)-pointValue(o.spec.data.at(-2));
        el(b,'span',o.title);el(b,'b',fmtNum(pointValue(last)));
        el(b,'small',last.time);el(b,'small',(delta>0?'+':'')+fmtNum(delta),delta<0?'red':'green');
      }
      el(quotes,'small','Δ к предыдущему наблюдению, в единицах ряда');
      if(!query){
        el(quotes,'h3','Календарь');
        for(const e of (DASH.calendar?.events||[]).filter(e=>e.date>=DASH.generated.slice(0,10)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5))
          external(quotes,e.date+' · '+e.title,e.url);
      }
    }
    search.oninput=list;
    function focus(i){
      active=i;charts.forEach((v,j)=>v.tile.classList.toggle('chosen',i===j));list();
    }
    function setRange(item,r){
      const data=item.o.spec.data;
      if(r.from>data.at(-1).time||r.to<data[0].time){item.output.textContent='Нет данных за период';return;}
      item.chart.timeScale().setVisibleRange(r);
    }
    function syncCursor(item,e){
      if(busy)return;
      busy=true;
      try{
        const time=e.time?isoFrom(e.time):null;
        for(const target of charts){
          if(target!==item&&!state.sync)continue;
          const data=target.o.spec.data;
          const p=time?data.findLast(d=>d.time<=time):data.at(-1);
          target.show(p);
          if(target!==item){
            if(time&&p&&time<=data.at(-1).time)target.chart.setCrosshairPosition(pointValue(p),p.time,target.api);
            else target.chart.clearCrosshairPosition();
          }
        }
      }finally{busy=false;}
    }
    function resizeRows(){
      board.style.gridTemplateRows=state.count===2&&state.stack?
        'minmax(210px,'+state.split+'fr) minmax(210px,'+(1-state.split)+'fr)':
        'repeat('+Math.ceil(state.count/(state.count===1?1:2))+',minmax(225px,1fr))';
    }
    function draw(){
      dispose();controls();saveDesk();board.replaceChildren();desk.classList.toggle('solo',!state.watch);
      const cols=state.count===1||state.count===2&&state.stack?1:2;
      board.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
      resizeRows();
      for(let i=0;i<state.count;i++){
        const o=getItem(i),tile=el(board,'div','','tile'),bar=el(tile,'div','','bar');
        tile.onpointerdown=()=>{if(i!==active)focus(i);};
        pick(bar,'График '+(i+1),choices,o.key,key=>{active=i;choose(key);});
        const output=el(bar,'output');
        const show=p=>{output.textContent=p?fmtNum(pointValue(p))+(o.spec.suffix||'')+' · '+p.time:'—';};
        show(o.spec.data.at(-1));
        btn(bar,'★',()=>{
          const id=o.panel.id;
          settings.favorites=settings.favorites.includes(id)?settings.favorites.filter(k=>k!==id):[...settings.favorites,id];
          persist();draw();
        },settings.favorites.includes(o.panel.id));
        btn(bar,'i',()=>openSource(o.panel));
        const plot=el(tile,'div','','plot');
        const chart=LC.createChart(plot,baseOptions(true,{series:[]},true));
        const api=addSeries(chart,{...o.spec,scale:'right',type:o.spec.data[0].close!=null?'candles':'line'},o.panel,true,o.spec.data);
        const item={chart,api,tile,o,output,show};charts.push(item);
        const averages=['SMA 20','SMA 50','SMA 200','EMA 20','EMA 50','EMA 200'].filter(name=>Number(name.split(' ')[1])<=o.spec.data.length);
        let overlay=null;
        function setOverlay(name){
          if(overlay){chart.removeSeries(overlay);overlay=null;}
          if(!averages.includes(name))return;
          const [method,period]=name.split(' ');
          overlay=chart.addSeries(LC.LineSeries,{priceScaleId:'right',priceLineVisible:false,
            lineWidth:1,color:'#f7bc53',title:name});
          overlay.setData(R.averageLine(o.spec.data,method,Number(period)));
        }
        const average=state.indicators[o.key];
        if(averages.length){
          pick(bar,'Средняя на графике '+(i+1),[['','Без средней'],...averages.map(name=>[name,name])],
            averages.includes(average)?average:'',name=>{state.indicators[o.key]=name;setOverlay(name);saveDesk();});
          setOverlay(average);
        }
        if(o.spec.data.every(p=>(p.low??pointValue(p))>0)){
          const logarithm=()=>chart.priceScale('right').applyOptions({mode:state.logs[o.key]?LC.PriceScaleMode.Logarithmic:LC.PriceScaleMode.Normal});
          const toggle=btn(bar,'Лог',()=>{
            state.logs[o.key]=!state.logs[o.key];toggle.classList.toggle('active',state.logs[o.key]);
            logarithm();saveDesk();repaint();
          },state.logs[o.key]);
          toggle.title='Логарифмическая шкала';logarithm();
        }
        if(i===0&&state.count===2&&state.stack){
          const splitter=el(tile,'div','','splitter');
          splitter.onpointerdown=e=>splitter.setPointerCapture(e.pointerId);
          splitter.onpointermove=e=>{
            if(!splitter.hasPointerCapture(e.pointerId))return;
            const rect=board.getBoundingClientRect();
            state.split=Math.max(.22,Math.min(.78,(e.clientY-rect.top)/rect.height));resizeRows();
          };
          splitter.onlostpointercapture=saveDesk;
        }
        const drawings=state.drawings[o.key]??=[];
        const canvas=el(plot,'canvas','','sketch');
        const drawShapes=()=>{
          const scale=chart.timeScale();
          canvas.width=scale.width();canvas.height=chart.priceScale('right').height?.()||plot.clientHeight;
          const ctx=canvas.getContext('2d');ctx.strokeStyle='#ffcb6b';ctx.fillStyle='#ffcb6b18';ctx.lineWidth=1.5;
          for(const shape of drawings){
            const x=scale.timeToCoordinate(shape.start),right=scale.timeToCoordinate(shape.end);
            const y=api.priceToCoordinate(shape.from),bottom=api.priceToCoordinate(shape.to);
            if([x,right,y,bottom].some(v=>v==null))continue;
            if(shape.type==='box'){ctx.fillRect(x,y,right-x,bottom-y);ctx.strokeRect(x,y,right-x,bottom-y);}
            else{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(right,bottom);ctx.stroke();}
          }
        };
        let frame;
        const repaint=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(drawShapes);};
        const observer=new ResizeObserver(repaint);observer.observe(plot);
        chart.timeScale().subscribeVisibleLogicalRangeChange(repaint);
        plot.addEventListener('pointermove',e=>{if(e.buttons)repaint();});
        plot.addEventListener('pointerup',repaint);
        item.cleanup=()=>{observer.disconnect();cancelAnimationFrame(frame);};
        let start=null;
        const tool=pick(bar,'Рисование '+(i+1),[['','Курсор'],['line','Линия'],['box','Область']],'',type=>{
          start=null;if(type)notice('Выберите две точки на графике');
        });
        chart.subscribeClick(e=>{
          if(!tool.value||!e.time||!e.point)return;
          const price=api.coordinateToPrice(e.point.y);
          if(!Number.isFinite(price))return;
          if(!start){start={start:isoFrom(e.time),from:price};notice('Выберите вторую точку');return;}
          drawings.push({...start,end:isoFrom(e.time),to:price,type:tool.value});
          tool.value='';start=null;saveDesk();repaint();
        });
        btn(bar,'⌫',()=>{drawings.pop();start=null;saveDesk();repaint();}).title='Удалить последний рисунок';
        function mark(m){api.createPriceLine({price:m.price,color:'#e6b958',lineWidth:1,lineStyle:2,title:m.title});}
        for(const m of state.marks[o.key]||[])mark(m);
        btn(bar,'＋ Уровень',()=>{
          const raw=prompt('Значение горизонтальной линии',String(pointValue(o.spec.data.at(-1))));
          if(!raw?.trim())return;
          const price=Number(raw.replace(',','.'));
          if(!Number.isFinite(price)){notice('Введите число');return;}
          const m={price,title:prompt('Заметка к уровню')||''};
          (state.marks[o.key]??=[]).push(m);mark(m);saveDesk();draw();
        });
        if(state.marks[o.key]?.length)btn(bar,'↶',()=>{state.marks[o.key].pop();draw();}).title='Убрать последний уровень';
        chart.subscribeCrosshairMove(e=>syncCursor(item,e));
        setRange(item,range);
      }
      focus(active);
    }
    terminalRange=r=>{range=r;charts.forEach(item=>{item.show(item.o.spec.data.at(-1));setRange(item,r);});};
    function keydown(e){
      if(!['ArrowUp','ArrowDown'].includes(e.key)||e.target.closest('input,select,dialog')||document.querySelector('dialog[open]'))return;
      e.preventDefault();
      const index=catalogue.indexOf(getItem(active));
      choose(catalogue[(index+(e.key==='ArrowUp'?-1:1)+catalogue.length)%catalogue.length].key);
    }
    draw();document.addEventListener('keydown',keydown);
    return ()=>{quickChoose=null;terminalRange=null;document.removeEventListener('keydown',keydown);dispose();};
  }

  const rowsFor=id=>panelIndex.get(id)?.series[0]?.data||[];
  const percentText=n=>Number.isFinite(n)?(n>0?'+':'')+n.toFixed(2)+'%':'—';
  function dataTable(parent,headers){
    const table=el(el(parent,'div','','research-table-wrap'),'table','','research-table');
    const head=el(el(table,'thead'),'tr');
    headers.forEach(label=>el(head,'th',label));
    const body=el(table,'tbody');
    return cells=>{
      const tr=el(body,'tr');
      return cells.map(v=>el(tr,'td',v??'—'));
    };
  }
  function renderForecasts(card){
    const estimates=[
      ['Goldman Sachs','2026-11-19','Декабрь 2027',8700,'https://www.goldmansachs.com/insights/articles/us-stocks-predicted-to-extend-historic-rally-as-gains-moderate/'],
      ['UBS','2026-12-03','Декабрь 2027',8200,'https://www.ubs.com/global/en/wealthmanagement/insights/marketnews/article.4091247.html'],
      ['UBS','2026-12-21','Декабрь 2027',7700,'https://www.ubs.com/global/en/wealthmanagement/chief-investment-office/articles-adp/global/en/wealthmanagement/insights/chief-investment-office/house-view/2026/weekly-key-messages.html'],
      ['UBS','2026-12-03','Июнь 2027',8000,'https://www.ubs.com/global/en/wealthmanagement/insights/marketnews/article.4091247.html'],
      ['Morgan Stanley','2026-11-18','12 месяцев с ноября 2026',8700,'https://www.morganstanley.com/insights/articles/stock-market-investment-outlook-2027']
    ];
    const spx=(DASH.study?.spx||rowsFor('today-spx')).at(-1);
    const controls=el(card,'div','','bar');
    el(controls,'strong','Цели S&P 500');
    const horizons=[...new Set(estimates.map(r=>r[2]))];
    const horizon=pick(controls,'Горизонт прогноза',horizons.map(h=>[h,h]),horizons[0],update);
    const summary=el(card,'div','','readout');
    const table=el(card,'div');
    el(card,'p','Цели внесены вручную по открытым публикациям. Одна строка на организацию и срок. Медиана учитывает последние внесённые оценки. Изменение цели указано в пунктах, разница с закрытием индекса в процентах.','note');
    function update(){
      const rows=estimates.filter(r=>r[2]===horizon.value).sort((a,b)=>a[1].localeCompare(b[1]));
      const latest=[...new Map(rows.map(r=>[r[0],r[3]])).values()].sort((a,b)=>a-b);
      const mid=Math.floor(latest.length/2);
      summary.replaceChildren();table.replaceChildren();
      el(summary,'b',spx?'S&P 500 · '+fmtNum(spx.value)+' · '+spx.time:'Нет закрытия S&P 500');
      el(summary,'span','Оценок · '+latest.length);
      if(latest.length>1)el(summary,'span','Медиана · '+fmtNum((latest[mid]+latest[Math.floor((latest.length-1)/2)])/2));
      const add=dataTable(table,['Организация','Публикация','Горизонт','Цель, п.','Пересмотр','К закрытию','Источник']);
      const current=new Map(rows.map(row=>[row[0],row]));
      for(const [house,date,h,target,url] of current.values()){
        const diff=spx?.value>0?100*(target/spx.value-1):null;
        const prior=rows.filter(r=>r[0]===house&&r[1]<date).at(-1);
        const change=prior?target-prior[3]:null;
        const cells=add([house,date,h,target,change>0?'+'+change:change,percentText(diff),'']);
        if(change)cells[4].className=change>0?'green':'red';
        if(diff)cells[5].className=diff>0?'green':'red';
        external(cells[6],'Оригинал',url);
      }
      if(rows.length>current.size){
        const history=el(table,'details');el(history,'summary','История пересмотров');
        const row=dataTable(history,['Организация','Дата','Цель, п.','Источник']);
        for(const [house,date,,target,url] of rows.reverse()){
          if(rows.filter(r=>r[0]===house).length>1)external(row([house,date,target,''])[3],'Оригинал',url);
        }
      }
    }
    update();
  }
  function renderInstitutions(card){
    card.className='research-card station';
    const tabs=el(card,'div','','bar');
    el(tabs,'strong','Аналитика инвестдомов');
    const feed=el(card,'div'),targets=el(card,'div'),reviews=el(card,'div');
    const sections=[['Выпуски',feed],['Прогнозы S&P 500',targets],['Обзоры',reviews]];
    const buttons=sections.map(([title],i)=>btn(tabs,title,()=>show(i)));
    function show(i){
      sections.forEach(([,node],j)=>{node.hidden=i!==j;buttons[j].classList.toggle('active',i===j);});
    }
    const releases=DASH.briefings||[];
    const pendingFeeds=(DASH.diagnostics||[]).filter(d=>d.kind==='RSS'&&d.status==='warning').map(d=>d.name);
    if(pendingFeeds.length)el(feed,'p','Не удалось обновить '+pendingFeeds.join(', ')+'. Показаны сохранённые выпуски с прежними датами.','note');
    const filters=el(feed,'div','','bar');
    const house=pick(filters,'Источник выпусков',[['','Все организации'],...[...new Set(releases.map(x=>x.house))].map(x=>[x,x])],'',drawFeed);
    const gridFeed=el(feed,'div','','briefs');
    function drawFeed(){
      gridFeed.replaceChildren();
      for(const item of releases.filter(x=>!house.value||house.value===x.house)){
        const row=el(gridFeed,'article');
        el(row,'small',item.house+' · '+item.date);
        el(row,'h3',item.title);
        external(row,'Страница подкаста',item.url);
      }
      if(!gridFeed.children.length)el(gridFeed,'p','Пока нет доступных выпусков.');
    }
    drawFeed();renderForecasts(targets);show(releases.length?0:1);
    card=reviews;
    const reports=[
      ['Goldman Sachs','15.12.2026','Акции','2027','Прибыли растут медленнее','Аналитики ожидают замедления роста прибыли. Снижение оценок акций оставляет возможности для инвесторов, хотя темпы роста доходов компаний уже близки к пику.','https://www.goldmansachs.com/insights/goldman-sachs-exchanges/finding-balance-and-opportunity-in-a-more-demanding-market'],
      ['BlackRock Investment Institute','Обзор на 2027 год','Акции','2027','От расходов на ИИ к результатам','В фокусе компании, которые превращают внедрение ИИ в рост выручки и производительности. Институт отдаёт предпочтение акциям США относительно базового веса в портфеле.','https://www.blackrock.com/us/individual/insights/blackrock-investment-institute/outlook'],
      ['Morgan Stanley Research','18.11.2026','Акции','12 месяцев','S&P 500 · 8 700 пунктов','Базовый сценарий опирается на устойчивость экономики и рост корпоративной прибыли. Горизонт оценки отсчитывается от середины ноября 2026 года.','https://www.morganstanley.com/insights/articles/stock-market-investment-outlook-2027'],
      ['J.P. Morgan Asset Management','19.10.2026','Портфель','10–15 лет','Портфель 60/40 · 7% годовых','Долгосрочная оценка средней годовой доходности портфеля из 60% акций и 40% облигаций в долларах США. Горизонт оценки охватывает несколько рыночных циклов.','https://am.jpmorgan.com/us/en/asset-management/institutional/about-us/media/press-releases/jp-morgan-releases-2027-long-term-capital-market-assumptions/']
    ];
    const bar=el(card,'div','','bar');
    const filter=pick(bar,'Инвестдом',[['','Все организации'],...reports.map(r=>[r[0],r[0]])],'',refresh);
    const topic=pick(bar,'Тема',[['','Все темы'],['Акции','Акции'],['Портфель','Портфель']],'',refresh);
    el(card,'p','Подборка открытых публикаций · декабрь 2026. Краткие пересказы на русском. Мнения относятся к дате обзора. Подборка обновляется вручную.','note');
    const grid=el(card,'div','','briefs');
    function refresh(){
      grid.replaceChildren();
      for(const [house,date,category,horizon,title,body,url] of reports){
        if(filter.value&&house!==filter.value||topic.value&&category!==topic.value)continue;
        const article=el(grid,'article');el(article,'small',house+' · '+date);
        el(article,'h3',title);el(article,'small',category+'  /  Горизонт · '+horizon);
        el(article,'p',body);external(article,'Открыть оригинал',url);
      }
      if(!grid.children.length)el(grid,'p','Для этой темы выберите другую организацию.');
    }
    refresh();
  }

  function switchTools(card,options){
    card.className='research-card station';
    const tabs=el(card,'div','','bar'),body=el(card,'div');
    const buttons=options.map(([title],i)=>btn(tabs,title,()=>show(i)));
    function show(i){
      specialChart?.remove();specialChart=null;
      buttons.forEach((b,j)=>b.classList.toggle('active',i===j));
      body.replaceChildren();options[i][1](body);
    }
    show(0);
  }
  function renderSignals(card){
    switchTools(card,[['Что было после',renderStudy],['Фазы цикла США',renderPhases]]);
  }
  function renderStudy(card){
    const sample=DASH.study;
    if(!sample?.spx.length){el(card,'p','Не хватает данных S&P 500','note');return;}
    const tools=el(card,'div','','bar');
    const mode=pick(tools,'Событие',[['loss','S&P 500 · падение за день ≥ %'],['gain','S&P 500 · рост за день ≥ %'],['vix','VIX пересёк снизу, пунктов']],'loss',()=>{
      limit.value=mode.value==='vix'?30:3;update();
    });
    const limit=el(tools,'input');limit.type='number';limit.min=0.1;limit.max=200;limit.step=0.1;
    limit.value=3;limit.setAttribute('aria-label','Порог события');limit.oninput=update;
    const years=pick(tools,'Начало истории',[['1998','Вся история'],['2008','С 2008'],['2018','С 2018'],['2020','С 2020']],'1998',update);
    const gap=pick(tools,'Интервал между событиями',[[1,'Все случаи'],[5,'Интервал ≥ 5 сессий'],[21,'Интервал ≥ 21 сессии'],[63,'Интервал ≥ 63 сессий'],[252,'Интервал ≥ 252 сессий']],'21',update);
    const body=el(card,'div');
    function update(){
      body.replaceChildren();
      if(!limit.value||!limit.validity.valid){el(body,'p','Введите порог от 0,1 до 200.','note');return;}
      const horizons=[5,21,63,126,252];
      const result=R.study(sample,mode.value,Number(limit.value),years.value+'-01-01',Number(gap.value),horizons);
      const info=el(body,'div','','readout');
      el(info,'b','S&P 500 · '+Math.max(Number(years.value),Number(sample.spx[0].time.slice(0,4)))+' — '+sample.spx.at(-1).time);
      el(info,'span','Событий · '+result.events.length);
      if(!result.events.length){el(body,'p','Нет событий для выбранного условия.','note');return;}
      const add=dataTable(body,['Сессий','Завершено','Средняя','Медиана','Доля роста','Худшая','Лучшая','Макс. просадка']);
      result.summary.forEach(r=>{
        const cells=add([r.h,r.n,percentText(r.mean),percentText(r.median),r.n?r.positive.toFixed(1)+'%':'—',percentText(r.min),percentText(r.max),percentText(r.worst)]);
        if(r.n)cells[2].className=r.mean>=0?'green':'red';
      });
      el(body,'p','Доходность от закрытия в день события без дивидендов. Просадка считается от локального максимума до последующего минимума внутри окна. Для каждого срока учтены только полные окна. При коротком интервале окна могут пересекаться.','note');
      const history=el(body,'div','','history');
      const rows=dataTable(history,['Дата','S&P за день','VIX',...horizons.map(h=>'+'+h+' дн.')]);
      for(const row of result.events.reverse())rows([row.time,percentText(row.move),row.level?.toFixed(2),...row.results.map(r=>percentText(r?.gain))]);
    }
    update();
  }
  function renderPhases(card){
    const controls=el(card,'div','','bar');el(controls,'strong','Темпы роста промышленности и цен');
    const lag=pick(controls,'Шаг изменения',[[1,'За месяц'],[3,'За 3 месяца'],[6,'За 6 месяцев'],[12,'За год']],'3',update);
    const names=['Рост ↑  /  CPI ↑','Рост ↑  /  CPI ↓','Рост ↓  /  CPI ↑','Рост ↓  /  CPI ↓'];
    const colors=['#68aeff','#28bb9b','#f2a765','#c294fc'];
    const body=el(card,'div');
    function update(){
      body.replaceChildren();
      const list=DASH.study?R.regimes(DASH.study,Number(lag.value)):[];
      const now=list.at(-1);
      if(!now){el(body,'p','Нет общей истории.','note');return;}
      const info=el(body,'div','','readout');
      el(info,'b',now.time+' · '+names[now.phase]).style.color=colors[now.phase];
      el(info,'span','Промпроизводство г/г · '+percentText(now.g));
      el(info,'span','CPI г/г · '+percentText(now.c));
      const buckets=el(body,'div','','buckets');
      names.forEach((name,i)=>{
        const stats=R.summarize(list.filter(row=>row.phase===i).map(row=>row.gain));
        const cell=el(buckets,'article');cell.style.setProperty('--tint',colors[i]);
        el(cell,'small',name+' · '+stats.n+' мес.');
        el(cell,'h3','S&P 500 · '+percentText(stats.mean));
        el(cell,'small','Медиана · '+percentText(stats.median));
      });
      const bands=el(body,'div','','bands');
      for(const row of list){
        const cell=el(bands,'i');cell.style.background=colors[row.phase];
        cell.title=row.time+' · '+names[row.phase]+' · S&P 500 '+percentText(row.gain);
      }
      el(body,'p',list[0].time+' — '+now.time+' · Стрелки показывают ускорение годового темпа ↑ или его замедление и отсутствие изменений ↓. Использованы текущие версии INDPRO и CPIAUCSL. Показаны средняя и медианная доходности индекса в том же месяце. Показатели публикуются позже и пересматриваются, поэтому это описание истории, а не торговый сигнал.','note');
      const add=dataTable(el(body,'div','','history'),['Месяц','Фаза','Пром-во г/г','Изм., п.п.','CPI г/г','Изм., п.п.','S&P 500']);
      for(const row of list.reverse())add([row.time,names[row.phase],percentText(row.g),row.dg.toFixed(2),percentText(row.c),row.dc.toFixed(2),percentText(row.gain)])[1].style.color=colors[row.phase];
    }
    update();
  }

  function viewMarket(id,key=firstKey(id)){
    if(!key){notice('Нет истории для графика');return;}
    deskState.keys[0]=key;saveDesk();navigate(PAGES.findIndex(p=>p.kind==='terminal'));
  }
  function renderMonitor(card){
    switchTools(card,[['Карта рисков',renderRisk],['Тепловая карта',renderHeat]]);
  }
  function renderRisk(card){
    const controls=el(card,'div','','bar');
    const period=pick(controls,'Окно ранга',[[1,'1 год'],[3,'3 года'],[5,'5 лет']],'3',update);
    el(controls,'span','Чем выше ранг, тем сильнее напряжение относительно истории ряда.');
    const body=el(card,'div');
    function update(){
      body.replaceChildren();
      const groups=[
        ['Волатильность',['vix','move','vix-term']],
        ['Кредит',['today-hy-oas','today-ig-oas','-pair-HYG-LQD']],
        ['Финансовые условия',['nfci','today-stlfsi','sofr-iorb']],
        ['Ширина рынка',['-sectors-20','-sectors-200','-spx-dd']],
        ['Долговая нагрузка',['finra-m2','margin-gdp','tdsp']]
      ];
      const color=n=>n==null?'#7689a4':n>=90?'#ff7184':n>=70?'#f2b15d':'#55c8be';
      const buckets=el(body,'div','','buckets');
      const add=dataTable(body,['Группа','Открыть в терминале','Значение','Дата','Риск растёт при','Ранг','Наблюдений']);
      for(const [name,ids] of groups){
        const scores=[];
        for(const tag of ids){
          const sign=tag.startsWith('-')?-1:1;
          const id=tag.replace(/^-/,'');
          const series=rowsFor(id),end=series.at(-1),panel=panelIndex.get(id);
          const from=end?String(Number(end.time.slice(0,4))-Number(period.value))+end.time.slice(4):'';
          const sample=series.filter(p=>p.time>from).map(pointValue);
          const rank=sample.length>=4?R.percentile(sample,sign):null;
          const stale=panel?.series[0]?.stale;
          const cells=add([name,'',end?fmtNum(pointValue(end))+(panel.series[0].suffix||''):null,
            end?end.time+(stale?' · проверить':''):null,sign===1?'росте':'снижении',rank==null?'—':rank.toFixed(1),sample.length]);
          btn(cells[1],panel?.title||id,()=>viewMarket(id)).disabled=!end;
          cells[5].style.color=color(rank);
          if(rank!=null&&!stale)scores.push(rank);
        }
        const score=scores.length>=2?R.summarize(scores).mean:null;
        const box=el(buckets,'article');box.style.setProperty('--tint',color(score));
        el(box,'small',name+' · '+scores.length+'/'+ids.length);
        el(box,'h3',score==null?'Недостаточно данных':score.toFixed(1)+' / 100').style.color=color(score);
      }
      el(body,'p','Ранг от 0 до 100 показывает долю менее напряжённых наблюдений, включая половину равных. Окно отсчитывается от даты каждого ряда. Группа — среднее минимум двух актуальных рангов. Пороги выделения 70 и 90 условны. Ранг не оценивает вероятность падения.','note');
    }
    update();
  }
  function renderHeat(card){
    const controls=el(card,'div','','bar');
    const groups=[
      ['Секторы США','XLK XLF XLE XLV XLI XLP XLY XLU XLB XLRE XLC'.split(' ').map(s=>'sector-'+s)],
      ['Активы',['today-spx','us-QQQ','us-IWM','us-DIA','sector-SOXX','world-VT','world-EEM','tlt','gold','energy-WTI','metals-COPPER','btc','eth','dxy']],
      ['Коэффициенты',[...panelIndex.keys()].filter(id=>id.startsWith('pair-'))]
    ];
    const steps=[1,5,21,63,126,252];
    const group=pick(controls,'Группа инструментов',groups.map(([name],i)=>[i,name]),'0',update);
    const sort=pick(controls,'Сортировка по периоду',steps.map(n=>[n,'По изменению за '+n+' дн.']),'1',update);
    const relative=pick(controls,'База доходности',[['price','Изменение, %'],['vs','Минус S&P 500, п.п.']],'price',update);
    const body=el(card,'div');
    function update(){
      body.replaceChildren();
      const calendar=DASH.study?.spx||rowsFor('today-spx');
      if(!calendar.length){el(body,'p','Нет календаря S&P 500.','note');return;}
      const bench=R.alignedMoves(calendar,calendar,steps);
      const vs=relative.value==='vs',j=steps.indexOf(Number(sort.value));
      const data=groups[Number(group.value)][1].map(id=>({
        id,moves:R.alignedMoves(calendar,rowsFor(id),steps).map((v,i)=>vs&&v!=null&&bench[i]!=null?v-bench[i]:v)
      })).sort((a,b)=>(b.moves[j]??-Infinity)-(a.moves[j]??-Infinity));
      const max=steps.map((_,i)=>Math.max(.001,...data.map(r=>Math.abs(r.moves[i]??0))));
      el(body,'p','На '+calendar.at(-1).time+' · сессии S&P 500, без дивидендов. Насыщенность цвета рассчитана отдельно для каждого столбца. Пропуски цен на границах периода отмечены прочерком. Нажмите название для открытия графика.','note');
      const add=dataTable(body,['Инструмент',...steps.map((n,i)=>n+' дн.'+(i===j?' ↓':''))]);
      for(const {id,moves} of data){
        const cells=add(['',...moves.map(x=>vs?percentText(x).replace('%',''):percentText(x))]);
        btn(cells[0],panelIndex.get(id)?.title||id,()=>viewMarket(id)).disabled=!rowsFor(id).length;
        moves.forEach((v,i)=>{
          const c=cells[i+1];c.className='heat-value';
          if(v==null)return;
          c.style.background='rgba('+(v>=0?'15,149,123':'197,52,80')+','+(.09+.65*Math.abs(v)/max[i])+')';
          c.title=calendar.at(-steps[i]-1).time+' — '+calendar.at(-1).time;
        });
      }
    }
    update();
  }

  function renderPositions(card){
    card.className='research-card station';
    const list=(DASH.positioning||[]).filter(o=>o.rows.length);
    if(!list.length){el(card,'p','Нет доступных отчётов CFTC.','note');return;}
    const tools=el(card,'div','','bar');
    el(tools,'strong','CFTC · Futures Only');
    const contract=pick(tools,'Контракт CFTC',list.map(o=>[o.code,o.name]),list[0].code,()=>loadContract(0));
    const traders=pick(tools,'Категория CFTC',[],'',draw);
    const mode=pick(tools,'Тип позиций',[['net','Нетто'],['both','Лонг и шорт'],['oi','Открытый интерес'],['share','Нетто / OI, %']],'net',draw);
    const period=pick(tools,'Глубина истории CFTC',[1,3,5,10].map(n=>[n,n+' г.']),'3',draw);
    const info=el(card,'div','','readout');
    const plot=el(card,'div','','labplot');
    const description=el(card,'p','','note');
    const summary=el(card,'div');
    const help=el(card,'p','Позиции и открытый интерес (OI) даны в контрактах без опционов. Лонг и шорт относятся к выбранной группе, OI охватывает весь рынок. Нетто = лонг − шорт. Ранг рассчитан по нетто за выбранный период. Дата показывает срез позиций, отчёт публикуется позднее. ','note');
    external(help,'Методика CFTC','https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm');
    if(list.length!==DASH.positioning.length)el(card,'p','Без отчётов · '+DASH.positioning.filter(o=>!o.rows.length).map(o=>o.name).join(', '),'note');
    const current=()=>list.find(o=>o.code===contract.value);
    const fmt=v=>v==null?'—':v.toLocaleString('ru-RU',{maximumFractionDigits:0});
    function loadContract(index){
      traders.replaceChildren(...current().groups.map((label,i)=>new Option(label,i)));
      traders.value=String(index);draw();
    }
    function historyFor(asset,index){
      const offset=2+2*index;
      const end=asset.rows.at(-1)[0],from=(Number(end.slice(0,4))-Number(period.value))+end.slice(4);
      return asset.rows.filter(r=>r[0]>from).map(r=>{
        const long=r[offset],short=r[offset+1],net=long-short;
        return {time:r[0],oi:r[1],long,short,net,share:100*net/r[1]};
      });
    }
    function draw(){
      specialChart?.remove();info.replaceChildren();summary.replaceChildren();
      const asset=current(),rows=historyFor(asset,Number(traders.value)),now=rows.at(-1);
      const both=mode.value==='both';
      el(info,'b',asset.name+' · '+now.time);
      el(info,'span','Лонг · '+fmt(now.long),'green');
      el(info,'span','Шорт · '+fmt(now.short),'red');
      el(info,'span','Нетто · '+fmt(now.net));
      el(info,'span','OI · '+fmt(now.oi));
      el(info,'span','Нетто / OI · '+percentText(now.share));
      specialChart=LC.createChart(plot,baseOptions(true,{series:[]},true));
      for(const field of both?['long','short']:[mode.value]){
        const color=field==='long'?'#31c8a3':field==='short'?'#f06482':'#739ffe';
        addSeries(specialChart,{type:both?'line':'area',color},{},true,rows.map(r=>({time:r.time,value:r[field]})));
      }
      specialChart.timeScale().fitContent();
      description.textContent=rows[0].time+' — '+now.time+' · '+rows.length+' отчётов · '+asset.groups[Number(traders.value)]+' · ';
      external(description,'CFTC '+asset.code,'https://publicreporting.cftc.gov/d/'+asset.report);
      const add=dataTable(summary,['Контракт','Группа','Отчёт','Лонг','Шорт','Нетто','Δ за отчёт','OI','Ранг нетто']);
      for(const item of list)item.groups.forEach((group,i)=>{
        const series=historyFor(item,i),last=series.at(-1),prev=series.at(-2);
        const rank=R.percentile(series.map(p=>p.net));
        const cells=add(['',group,last.time,fmt(last.long),fmt(last.short),fmt(last.net),prev?fmt(last.net-prev.net):'—',fmt(last.oi),rank.toFixed(1)]);
        btn(cells[0],item.name,()=>{contract.value=item.code;loadContract(i);tools.scrollIntoView({block:'center'});},asset===item&&i===Number(traders.value));
        cells[5].className=last.net>=0?'green':'red';
      });
    }
    loadContract(0);
  }

  function renderLab(card){
    card.className='research-card station';
    const bar=el(card,'div','','bar');el(bar,'strong','Анализ рынка');
    const primary=pick(bar,'Основной инструмент',choices,firstKey('today-spx'),redraw);
    const macro=pick(bar,'Опережающий ряд',choices,firstKey('finra-m2'),redraw);
    const period=pick(bar,'История',[[3,'3 года'],[5,'5 лет'],[0,'Вся история']],5,redraw);
    const info=el(card,'div','','readout');
    const plot=el(card,'div','','labplot');
    const note=el(card,'p','','note');
    const table=el(card,'div','','bar');
    function redraw(){
      specialChart?.remove();specialChart=null;info.replaceChildren();table.replaceChildren();note.textContent='';
      const a=lookup.get(primary.value),b=lookup.get(macro.value);
      if(!a||!b)return;
      const range=rangeFor(Number(period.value)*365);
      const points=a.spec.data.filter(p=>p.time>=range.from).map(p=>({time:p.time,value:pointValue(p)}));
      if(points.length<2){note.textContent='Недостаточно данных';return;}
      const last=points.at(-1).value;
      const rank=points.filter(p=>p.value<=last).length/points.length;
      el(info,'b','Последнее · '+fmtNum(last)+' '+(a.spec.suffix||''));
      el(info,'span','Доля значений ≤ текущего · '+(100*rank).toFixed(1)+'%');
      const positive=points.every(p=>p.value>0);
      let peak=-Infinity;
      const data=points.map(p=>{
        peak=Math.max(peak,p.value);
        return {time:p.time,value:positive?100*(p.value/peak-1):p.value};
      });
      if(positive){
        el(info,'span','Просадка от максимума периода · '+fmtNum(data.at(-1).value)+'%');
        const worst=data.reduce((x,y)=>x.value<y.value?x:y);
        el(info,'span','Худшая · '+fmtNum(worst.value)+'% · '+worst.time,'red');
      }else el(info,'span','График в исходных единицах · есть нулевые или отрицательные значения');
      specialChart=LC.createChart(plot,baseOptions(true,{series:[]},true));
      addSeries(specialChart,{type:'area',color:positive?'#ee617c':'#719cff'}, {},true,data);
      specialChart.timeScale().fitContent();
      const cadence=[a,b].some(o=>o.panel.cadence==='quarter'||o.panel.sources?.some(s=>/квартал/i.test(s.frequency)))?'quarter':'month';
      const result=R.comparison([a.spec,b.spec],'level',range.from,range.to,cadence);
      if(result.error){note.textContent=result.error;return;}
      const [price,indicator]=result.series;
      note.textContent='Корреляция Пирсона · изменение «'+b.title+'» в исходных единицах опережает доходность «'+a.title+'». Шаг — '+(cadence==='month'?'месяц':'квартал')+'. Используются периоды наблюдения с учётом пересмотров. Минимум 12 пар.';
      const stamp=p=>Number(p.time.slice(0,4))*12+Number(p.time.slice(5,7));
      const step=cadence==='month'?1:3;
      const changes=new Map(),returns=new Map();
      for(let i=1;i<price.data.length;i++){
        const t=stamp(price.data[i]),prev=price.data[i-1];
        if(t-stamp(prev)!==step)continue;
        changes.set(t,indicator.data[i].value-indicator.data[i-1].value);
        if(prev.value>0)returns.set(t,price.data[i].value/prev.value-1);
      }
      for(let lag=0;lag<=6;lag++){
        const pairs=[...changes].map(([t,x])=>[x,returns.get(t+lag*step)]).filter(p=>Number.isFinite(p[1]));
        const mean=j=>pairs.reduce((sum,p)=>sum+p[j],0)/pairs.length;
        const mx=mean(0),my=mean(1);
        let xx=0,yy=0,xy=0;
        for(const [x,y] of pairs){xx+=(x-mx)**2;yy+=(y-my)**2;xy+=(x-mx)*(y-my);}
        const corr=pairs.length>=12&&xx*yy>0?(xy/Math.sqrt(xx*yy)).toFixed(2):'—';
        el(table,'span','+'+lag*step+' мес.  '+corr+'  (n='+pairs.length+')','readout');
      }
    }
    redraw();
  }
