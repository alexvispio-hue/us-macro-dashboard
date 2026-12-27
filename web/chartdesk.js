  // Standalone chart workspace. Its toolbar acts on the selected pane only.
  const glyphs={
    menu:'M3 5h18M3 12h18M3 19h18',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
    add:'M12 3v18M3 12h18',compare:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 8v8M8 12h8',
    down:'m6 9 6 6 6-6',candles:'M7 2v4m-3 0h6v10H4zM7 16v4M17 5v5m-3 0h6v8h-6zM17 18v4',
    line:'M2 17l6-8 5 5 9-11',area:'M2 20V16l6-8 5 5 9-10v17z',
    indicator:'M3 20V4m0 16h18M6 14l4-6 4 3 6-8M7 18v-1m5 1v-5m5 5v-3',
    one:'M3 4h18v16H3z',stack:'M3 4h18v16H3zM3 13h18',side:'M3 4h18v16H3zM12 4v16',
    four:'M3 4h18v16H3zM12 4v16M3 12h18',six:'M3 3h18v18H3zM12 3v18M3 9h18M3 15h18',
    cloud:'M6 18a4.5 4.5 0 0 1 0-9 6.5 6.5 0 0 1 12.5 1A4 4 0 0 1 18 18M12 21V10m-4 4 4-4 4 4',
    camera:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',restore:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
    cursor:'M12 2v8m0 4v8M2 12h8m4 0h8M12 12h.01',
    trend:'M6 17 18 5M6 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M22 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    level:'M2 12h8m4 0h8M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    box:'M6 5h12m2 2v10m-2 2H6m-2-2V7M2 3h4v4H2zm16 0h4v4h-4zM2 17h4v4H2zm16 0h4v4h-4z',
    measure:'m2 16 14-14 6 6L8 22zM6 12l3 3m0-6 2 2m1-5 3 3',
    eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    hidden:'M2 2l20 20M3 8l-1 4q6 8 13 6M8 6q8-3 14 6l-2 3',
    undo:'m9 5-6 6 6 6M3 11h11q7 0 7 8',redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8',
    trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    star:'m12 2 3.2 6.5 7.1 1-5.2 5 1.3 7-6.4-3.4-6.4 3.4 1.3-7-5.2-5 7.1-1z',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.4',
    grid:'M4 3v18m8-18v18m8-18v18M3 4h18M3 12h18M3 20h18',
    zoom:'M4 12h16M12 4v16',minus:'M4 12h16',
    reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
    watch:'M5 3h14v18l-7-4-7 4zM9 8h6M9 12h6',
    calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 14h1m4 0h2m-7 3h1',
    heat:'M3 4h8v8H3zm12 0h6v8h-6zM3 16h8v4H3zm12 0h6v4h-6z',
    news:'M5 4h16v16H5zM2 7v11q0 2 3 2M9 8h8M9 12h8M9 16h5',
    pulse:'M2 12h5l3-9 4 18 3-9h5',bars:'M4 20v-6m5 6V8m6 12V4m5 16v-9',
    settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
    close:'M5 5l14 14M5 19 19 5',tick:'m4 13 5 5L20 6',
    key:'M2 5h20v14H2zM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
    layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    flag:'M5 22V3q4-2 8 0t7 0v11q-3 2-7 0t-8 0',
    left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7'
  };
  function symbol(parent,name,size=19){
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
    for(const [k,v] of Object.entries({width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',
      'stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
    path.setAttribute('d',glyphs[name]);svg.append(path);parent.append(svg);return svg;
  }
  const sectorColors={XLP:'#67d9ad',XLV:'#a0cade',XLE:'#f4ac66',XLU:'#e9d477',XLRE:'#d0a0ef',XLF:'#89aaff',
    XLB:'#d8a188',XLC:'#f0a1c3',XLY:'#e7bd8e',XLI:'#a7cf7d',XLK:'#59cfef',SOXX:'#ad97ff'};
  const instruments={
    'today-spx':['SPX','S&P 500','500','#e44252'],'us-QQQ':['QQQ','Nasdaq 100 · ETF','Q','#2868ec'],
    'us-IWM':['IWM','Russell 2000 · ETF','R','#6572db'],'us-DIA':['DIA','Dow Jones · ETF','D','#287bbe'],
    'spy':['SPY','S&P 500 · ETF','S','#de435b'],'vix':['VIX','Индекс волатильности','V','#7a57db'],
    'move':['MOVE','Волатильность облигаций','M','#475b75'],'dxy':['DXY','Индекс доллара','$','#219a75'],
    'gold':['GOLD','Золото · COMEX','Au','#bc8d36'],'energy-WTI':['WTI','Нефть WTI','W','#667487'],
    'btc':['BTCUSD','Биткоин','₿','#ed951c'],'eth':['ETHUSD','Эфир','Ξ','#6e82d3'],
    'yield-DGS10':['US10Y','Доходность 10-летних облигаций США','10','#346fb9'],
    'finra-m2':['FINRA/M2','Маржинальный долг / M2','F','#9570d5'],'stress':['STRESS','Индекс стресса','S','#db6b4d'],
    'today-hy-oas':['HY OAS','Кредитный спред High Yield','H','#526dc3'],
    'gdp-growth':['GDP','Реальный ВВП США · кв/кв SAAR','G','#277b9c'],'corepce-mom':['PCE','Базовый индекс PCE · м/м','P','#93744a'],
    'cpi-yoy':['CPI','Индекс потребительских цен · г/г','C','#c0834a'],
    'ffr':['FFR','Эффективная ставка по федеральным фондам','F','#3669b0'],
    'netliq':['NET LIQ','Чистая ликвидность ФРС','L','#826ac9']
  };
  function describe(o){
    const id=o.panel.id,title=o.title.replace(/^(.*?) · \1$/,'$1');
    const custom=instruments[id];
    if(custom&&o.panel.series[0]===o.spec)return custom;
    let code=o.spec.name;
    if(id.startsWith('sector-')){
      code=id.slice(7);
      if(sectorColors[code])return [code,title,code.slice(-2),sectorColors[code]];
    }
    if(code.length>12)code=title;
    return [code,title,code[0].toUpperCase(),['#376eb9','#9776db','#328579','#ac7042','#537395'][id.charCodeAt(id.length-1)%5]];
  }
  function roundel(parent,o){
    const [, ,badge,color]=describe(o);
    const tag=el(parent,'span',badge,'mv-badge');tag.style.background=color;
    if(o.panel.id.startsWith('sector-'))tag.style.color='#101724';
    tag.setAttribute('aria-hidden','true');
    return tag;
  }
  const rawQuotes=new Map();
  function quoteBars(o){
    const packed=DASH.candles?.[o.panel.id];
    if(!packed||o.panel.series[0]!==o.spec)return o.spec.data;
    if(!rawQuotes.has(o.key))rawQuotes.set(o.key,packed.map(([time,open,high,low,close,volume])=>({time,open,high,low,close,volume})));
    return rawQuotes.get(o.key);
  }
  const numberFormats=new Map();
  function deskFmt(value,decimals){
    if(!Number.isFinite(value))return '—';
    const a=Math.abs(value);
    const digits=decimals??(a>=100000?0:a>=1||!a?2:a<.01?5:3);
    if(!numberFormats.has(digits))numberFormats.set(digits,new Intl.NumberFormat('ru-RU',{minimumFractionDigits:digits,maximumFractionDigits:digits}));
    return numberFormats.get(digits).format(value);
  }
  const signedVal=(n,d=2)=>Number.isFinite(n)?(n>0?'+':'')+deskFmt(n,d):'—';
  const tone=n=>n>0?'gain':n<0?'loss':'flat';
  const compactVal=n=>n>=1e9?deskFmt(n/1e9,2)+'B':n>=1e6?deskFmt(n/1e6,2)+'M':n>=1e3?deskFmt(n/1e3,1)+'K':deskFmt(n,0);
  function quoteChange(o,points=o.spec.data,i=points.length-1){
    const value=pointValue(points[i]),prev=pointValue(points[i-1]);
    const unit=o.spec.suffix?.trim()||(o.panel.series[0]===o.spec&&({ffr:'%',netliq:'млрд $'})[o.panel.id])||'';
    const price=points[i]?.open!=null||!!DASH.candles?.[o.panel.id]||['USD','$'].includes(unit)||['today-spx','vix','move','dxy','tlt','energy-WTI'].includes(o.panel.id);
    const delta=value-prev,relative=price&&prev>0?100*delta/prev:NaN;
    const change=Number.isFinite(relative)?signedVal(relative)+'%':signedVal(delta,delta&&Math.abs(delta)<.01?3:2)+(unit==='%'?' п.п.':unit==='б.п.'?' б.п.':'');
    return {value,delta,relative,change,unit};
  }
  function renderTerminal(card){
    if(!catalogue.length){el(card,'p','Нет загруженных рядов');return;}
    card.className='mv-desk';
    const state=deskState;
    const header=el(card,'div','','mv-top'),body=el(card,'div','','mv-main');
    const left=el(body,'div','','mv-rail left-rail');
    const middle=el(body,'div','','mv-center');
    const board=el(middle,'div','','mv-board'),foot=el(middle,'div','','mv-foot');
    const watch=el(body,'aside','','mv-watch'),right=el(body,'div','','mv-rail right-rail');
    const backdrop=el(card,'button','','mv-shade');backdrop.setAttribute('aria-label','Закрыть меню разделов');
    backdrop.onclick=()=>document.body.classList.remove('show-sections');
    const menu=el(card,'div','','mv-menu');menu.hidden=true;
    const small=matchMedia('(max-width: 760px)');
    let active=0,panes=[],maxed=false,busy=false,tool='cursor',hidden=false,sort=0,visibleItems=[],watchOpen=false;
    const current=i=>lookup.get(state.keys[i])||catalogue[0];
    const edits=new Map();
    const split=p=>el(p,'i','','mv-sep');
    function action(p,name,label,click,on=false,text=''){
      const b=btn(p,'',click,on);b.title=label;b.setAttribute('aria-label',label);
      if(name)symbol(b,name);
      if(text)el(b,'span',text,'mv-label');
      return b;
    }
    function closeMenu(){menu.hidden=true;menu.replaceChildren();}
    function popup(button,make){
      const same=!menu.hidden&&menu.anchor===button;closeMenu();if(same)return;
      menu.hidden=false;menu.anchor=button;make(menu);
      const box=button.getBoundingClientRect();
      menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-7,box.left))+'px';
      menu.style.top=Math.max(6,box.bottom+menu.offsetHeight+6>innerHeight?
        Math.min(innerHeight-menu.offsetHeight-6,box.top-menu.offsetHeight-5):box.bottom+5)+'px';
    }
    function option(p,text,cast,on=false,icon){
      const b=btn(p,'',()=>{closeMenu();cast();},on);
      if(icon)symbol(b,icon,17);
      el(b,'span',text);if(on)symbol(b,'tick',16);return b;
    }
    const label=(p,title)=>el(p,'strong',title,'mv-caption');
    function outside(e){if(!menu.contains(e.target)&&!menu.anchor?.contains(e.target))closeMenu();}
    function navTo(id){
      const i=PAGES.findIndex(p=>p.id===id);if(i>=0)navigate(i);
    }
    function sections(){
      closeMenu();document.body.classList.add('show-sections');
      document.getElementById('workspace-search').focus();
    }
    function favorite(o){
      const id=o.panel.id,ids=settings.favorites;
      settings.favorites=ids.includes(id)?ids.filter(k=>k!==id):[...ids,id];
      persist();panes.forEach(item=>item.star.classList.toggle('active',settings.favorites.includes(item.o.panel.id)));
      renderWatch();
    }
    function choose(key){
      if(!lookup.has(key))return;
      if(current(active).key===key){watchOpen=false;adjust();return;}
      closeMenu();state.keys[active]=key;
      state.recent=[key,...state.recent.filter(k=>k!==key)].slice(0,8);
      watchOpen=false;saveDesk();setTool('cursor');
      replacePane(active);refresh();
    }
    quickChoose=choose;
    function compare(){
      const keys=[...new Set([current(active).key,...state.keys.slice(0,state.count).filter(k=>lookup.has(k))])].slice(0,4);
      if(keys.length===1){
        const next=firstKey(current(active).panel.id==='today-spx'?'vix':'today-spx');
        if(next)keys.push(next);
      }
      settings.compare=keys;settings.compareMode=keys.length>2?'z':'level';settings.compareCadence='auto';
      const r=panes[active]?.chart.timeScale().getVisibleRange();
      settings.compareRange=r?{from:isoFrom(r.from),to:isoFrom(r.to)}:currentRange;navTo('compare');
    }
    function focus(i){
      if(i===active)return;
      panes[active]?.stop();active=i;refresh();
    }
    function layout(n,stack=true){
      state.count=n;state.stack=stack;active=0;maxed=false;saveDesk();draw();
    }
    function maximize(i=active){
      if(i!==active)focus(i);
      maxed=!maxed;refresh();
    }
    function adjust(){
      board.classList.toggle('isolated',maxed);
      const stacked=state.count===2&&state.stack;
      board.style.gridTemplateColumns=maxed||state.count===1||stacked?'100%':'repeat(2,minmax(0,1fr))';
      board.style.gridTemplateRows=maxed||state.count===1?'100%':stacked?
        'minmax(0,'+state.split+'fr) minmax(0,'+(1-state.split)+'fr)':'repeat('+Math.ceil(state.count/2)+',minmax(0,1fr))';
      board.dataset.count=maxed?1:state.count;
      for(const [i,pane] of panes.entries()){
        pane.tile.hidden=maxed&&i!==active;
        pane.tile.classList.toggle('chosen',i===active);
        const icon=maxed?'restore':'full';
        if(pane.expand.dataset.icon!==icon){
          pane.expand.dataset.icon=icon;
          pane.expand.title=maxed?'Вернуть раскладку':'Развернуть график';
          pane.expand.setAttribute('aria-label',pane.expand.title);
          pane.expand.replaceChildren();symbol(pane.expand,icon,16);
        }
      }
      watch.hidden=small.matches?!watchOpen:!state.watch||maxed;
      card.classList.toggle('wide-chart',maxed);
    }
    function refresh(){
      closeMenu();adjust();toolbar();rails();renderWatch();bottom();
    }
    function toolbar(){
      header.replaceChildren();
      const p=panes[active],o=p.o;
      action(header,'menu','Разделы дашборда',sections).className='sections-key';
      const brand=el(header,'div','','mv-brand');
      brand.innerHTML='<svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true"><path fill="#3777ff" d="M1 18 7 6l5 8L20 2h5L12 23 7 15l-2 3z"/><path fill="#80aeff" d="m18 18 6-10v10z"/></svg>Macroview';
      split(header);
      const ticker=action(header,'search','Найти инструмент · Ctrl+K',()=>openQuick(),false,describe(o)[0]);ticker.className='symbol-search';
      action(header,'compare','Сравнить графики',compare);
      split(header);
      const freq=frequency(o);
      const intervals=freq==='D'?[['D','Д','Дневные данные'],['W','Н','Недели'],['M','М','Месяцы']]:
        freq==='W'?[['D','Н','Исходные значения'],['M','М','Месяцы']]:[['D',freq==='Q'?'КВ':freq==='Y'?'Г':'М','Исходные значения']];
      for(const [code,caption,hint] of intervals){
        const b=btn(header,caption,()=>{
          state.intervals[o.key]=code;saveDesk();setTool('cursor');replacePane(active,true);refresh();
        },p.interval===code);
        b.title=hint;b.setAttribute('aria-label',hint);b.classList.add('tf-key');b.disabled=intervals.length===1;
      }
      split(header);
      const style=action(header,p.style,'Тип графика',()=>popup(style,m=>{
        label(m,'Тип графика');
        for(const [value,title] of [['candles','Японские свечи'],['line','Линия'],['area','Область']]){
          const b=option(m,title,()=>{state.styles[o.key]=value;saveDesk();replacePane(active,true);refresh();},p.style===value,value);
          if(value==='candles'&&!p.ohlc){b.disabled=true;b.title='Есть только значения ряда';}
        }
        if(!p.ohlc)el(m,'small','Для свечей нужны данные OHLC');
      }));
      symbol(style,'down',12);
      const indicator=action(header,'indicator','Индикаторы',()=>popup(indicator,m=>{
        label(m,'Скользящая средняя');
        for(const value of ['','SMA 20','SMA 50','SMA 200','EMA 20','EMA 50','EMA 200']){
          const b=option(m,value||'Без средней',()=>{
            state.indicators[o.key]=value;saveDesk();p.overlay(value);toolbar();
          },(state.indicators[o.key]||'')===value);
          b.disabled=Number(value.split(' ')[1])>p.data.length;
        }
        if(p.hasVolume){
          label(m,'Объём');
          option(m,'Показывать объём',()=>{
            state.volumes[o.key]=!p.volume;saveDesk();replacePane(active,true);refresh();
          },p.volume,'bars');
        }
      }),p.averageVisible(),'Индикаторы');
      indicator.classList.add('indicator-button');
      el(header,'div','','mv-space');
      const layouts=action(header,state.count===2?(state.stack?'stack':'side'):state.count===4?'four':state.count===6?'six':'one','Раскладка графиков',()=>popup(layouts,m=>{
        label(m,'Расположение');
        for(const [n,stack,name,title] of [[1,true,'one','Один график'],[2,true,'stack','Два по вертикали'],[2,false,'side','Два рядом'],[4,true,'four','Четыре графика'],[6,true,'six','Шесть графиков']]){
          option(m,title,()=>layout(n,stack),n===state.count&&(n!==2||stack===state.stack),name);
        }
        if(Object.keys(state.views).length)label(m,'Мои раскладки');
        for(const [title,view] of Object.entries(state.views)){
          const row=el(m,'div','','saved-row');
          option(row,title,()=>{
            state.keys=initialKeys.map((key,i)=>lookup.has(view.keys[i])?view.keys[i]:key);
            state.split=view.split||.71;state.period=view.period||state.period;layout(view.count,view.stack);
          },false,'layers');
          action(row,'close','Удалить раскладку «'+title+'»',()=>{
            if(!confirm('Удалить раскладку «'+title+'»?'))return;
            delete state.views[title];saveDesk();closeMenu();
          });
        }
        option(m,'Сохранить раскладку…',saveView,false,'cloud');
      }));
      symbol(layouts,'down',12);
      function saveView(){
        const name=prompt('Название раскладки')?.trim();if(!name)return;
        if(Object.hasOwn(state.views,name)&&!confirm('Заменить раскладку «'+name+'»?'))return;
        state.views={...state.views,[name]:{keys:state.keys.slice(),count:state.count,stack:state.stack,split:state.split,period:state.period}};
        saveDesk();notice('Раскладка сохранена в браузере');
      }
      action(header,'cloud','Сохранить раскладку',saveView,false,'Сохранить').className='save-view';
      split(header);
      const config=action(header,'settings','Настройки терминала',()=>popup(config,m=>{
        label(m,'Вид графиков');
        option(m,'Сетка',()=>{state.grid=!state.grid;panes.forEach(t=>t.grid());saveDesk();},state.grid,'grid');
        option(m,'Общее перекрестие',()=>{state.sync=!state.sync;saveDesk();},state.sync,'cursor');
        option(m,'Уровни и заметки',()=>levels(config),false,'level');
        option(m,'Источники и даты',()=>openSource(o.panel),false,'info');
        option(m,'Сохранить PNG',()=>p.capture(),false,'camera');
        option(m,'Горячие клавиши',()=>help(config),false,'key');
      }));
      action(header,'camera','Сохранить график в PNG',()=>p.capture()).className='camera-key';
      action(header,maxed?'restore':'full',maxed?'Выйти из фокуса · Esc':'Режим фокуса · Alt+Enter',()=>maximize()).className='focus-key';
      action(header,'watch','Список инструментов',()=>panel('watch')).className='mobile-list';
    }
    function help(anchor){
      popup(anchor,m=>{
        label(m,'Горячие клавиши');
        for(const [name,key] of [['Поиск','Ctrl K'],['Сменить инструмент','↑  ↓'],['Фокус','Alt Enter'],['Сброс масштаба','Alt R'],['Уровни и заметки','Alt H'],['Отмена разметки','Ctrl Z'],['Повтор','Ctrl Y'],['Закрыть','Esc']]){
          const row=el(m,'div','','keyline');el(row,'span',name);el(row,'kbd',key);
        }
      });
    }
    function setTool(name){
      tool=name;
      for(const p of panes){p.stop();p.tile.classList.toggle('drawing',name!=='cursor');}
      left.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===name));
    }
    function levels(anchor){
      const p=panes[active];
      popup(anchor,m=>{
        label(m,'Уровень · '+describe(p.o)[0]);
        const price=el(m,'input');price.inputMode='decimal';price.value=String(pointValue(p.data.at(-1)));
        price.setAttribute('aria-label','Значение уровня');
        const note=el(m,'input');note.placeholder='Заметка к уровню';note.maxLength=60;
        const add=()=>{
          const text=price.value.replace(/\s/g,'').replace(',','.'),value=Number(text);
          if(!text||!Number.isFinite(value)||(p.positive&&state.logs[p.o.key]&&value<=0)){
            price.setCustomValidity('Проверьте значение для этой шкалы');price.reportValidity();return;
          }
          p.mark({price:value,title:note.value.trim()});setTool('cursor');closeMenu();
        };
        price.oninput=()=>price.setCustomValidity('');
        price.onkeydown=note.onkeydown=e=>{if(e.key==='Enter')add();};
        action(m,'add','Добавить уровень',add,false,'Добавить уровень');
        for(const [i,mark] of (state.marks[p.o.key]||[]).entries()){
          const text=deskFmt(mark.price)+' '+mark.title;
          option(m,'Убрать '+text,()=>p.mark(null,i),false,'close');
        }
        price.focus();price.select();
      });
    }
    function rails(){
      left.replaceChildren();right.replaceChildren();
      for(const [name,caption] of [['cursor','Перекрестие'],['trend','Линия тренда'],['level','Горизонтальный уровень'],['box','Прямоугольник'],['measure','Линейка']]){
        const b=action(left,name,caption,()=>{
          setTool(tool===name?'cursor':name);
          if(tool!=='cursor')notice(name==='level'?'Нажмите на нужную цену':'Отметьте две точки графика');
        },tool===name);
        b.dataset.tool=name;
      }
      const notes=action(left,'flag','Уровни и заметки · Alt+H',()=>levels(notes));
      split(left);
      action(left,'undo','Отменить разметку · Ctrl+Z',()=>panes[active].undo());
      action(left,'redo','Повторить · Ctrl+Y',()=>panes[active].redo());
      split(left);
      action(left,hidden?'hidden':'eye',hidden?'Показать разметку':'Скрыть разметку',()=>{
        hidden=!hidden;panes.forEach(p=>p.repaint());rails();
      },hidden);
      action(left,'trash','Удалить разметку этого графика',()=>panes[active].clear());
      el(left,'div','','mv-space');
      const hotkeys=action(left,'key','Горячие клавиши',()=>help(hotkeys));
      for(const [id,icon,title] of [['watch','watch','Список наблюдения'],['calendar','calendar','Календарь событий']]){
        action(right,icon,title,()=>panel(id),!watch.hidden&&state.panel===id);
      }
      split(right);
      for(const [id,icon,title] of [['market-today','pulse','Рынок сегодня'],['monitor','heat','Риск и тепловая карта'],['institutions','news','Аналитика инвестдомов'],['positions','bars','Позиции CFTC'],['favorites','star','Мой экран']]){
        if(PAGES.some(v=>v.id===id))action(right,icon,title,()=>navTo(id));
      }
      el(right,'div','','mv-space');
      if(PAGES.some(v=>v.id==='quality'))action(right,'info','Данные и источники',()=>navTo('quality'));
    }
    function panel(id){
      const same=id===state.panel;
      if(small.matches)watchOpen=!same||!watchOpen;
      else state.watch=!same||watch.hidden;
      state.panel=id;maxed=false;saveDesk();refresh();
    }
    function bottom(){
      foot.replaceChildren();
      const p=panes[active];
      const ranges=el(foot,'div','','mv-ranges');
      for(const [val,title] of [['1','1М'],['3','3М'],['6','6М'],['YTD','YTD'],['12','1Г'],['36','3Г'],['60','5Л'],['0','Всё']]){
        const b=btn(ranges,title,()=>{
          state.period=val;saveDesk();
          for(const item of panes)item.reset(val);
          bottom();
        },state.period===val);
        b.title='Период для всех графиков · '+title;
      }
      split(foot);
      const date=action(foot,'calendar','Перейти к дате',()=>popup(date,m=>{
        label(m,'Перейти к дате');
        const field=el(m,'input');field.type='date';field.min=p.data[0].time;field.max=p.data.at(-1).time;field.value=field.max;
        const go=()=>{
          if(!field.value||!field.reportValidity())return;
          const i=p.data.findIndex(d=>d.time>=field.value);
          if(i<0)return;
          const scale=p.chart.timeScale(),r=scale.getVisibleLogicalRange(),span=Math.min(120,(r?.to-r?.from)||80);
          scale.setVisibleLogicalRange({from:i-span/2,to:i+span/2});closeMenu();p.show(i);
        };
        option(m,'Перейти',go,false,'right').onclick=go;
        field.onkeydown=e=>{if(e.key==='Enter')go();};
      }));date.classList.add('date-key');
      el(foot,'div','','mv-space');
      const stamp=el(foot,'span','Снимок · '+DASH.generated,'desk-stamp');stamp.title='Время сборки данных';
      const log=btn(foot,'лог',()=>{
        state.logs[p.o.key]=!state.logs[p.o.key];saveDesk();p.log();bottom();
      },p.positive&&!!state.logs[p.o.key]);log.disabled=!p.positive;
      log.title=p.positive?'Логарифмическая шкала':'Для логарифмической шкалы нужны положительные значения';
      btn(foot,'авто',()=>p.reset(state.period)).title='Сбросить масштаб текущего графика';
    }
    function spark(parent,data,tint){
      const values=data.slice(-32).map(pointValue);
      const lo=Math.min(...values),span=Math.max(...values)-lo||1;
      const coords=values.map((v,i)=>[i*54/(values.length-1),20-18*(v-lo)/span].map(x=>x.toFixed(1)).join(',')).join(' ');
      const line=symbol(parent,'line',56);line.setAttribute('viewBox','0 0 54 22');line.setAttribute('height',22);
      line.setAttribute('class','mv-spark '+tint);line.firstChild.setAttribute('d','M'+coords);
      line.firstChild.setAttribute('stroke-width','1.25');
    }
    function renderWatch(){
      watch.replaceChildren();
      const head=el(watch,'div','','watch-head');
      const calendar=state.panel==='calendar';
      el(head,'strong',calendar?'Календарь':'Список наблюдения');
      if(small.matches)action(head,calendar?'watch':'calendar',calendar?'Открыть список':'Открыть календарь',()=>panel(calendar?'watch':'calendar'));
      if(!calendar)action(head,'add','Добавить в избранное',()=>openQuick(key=>{
        const o=lookup.get(key);state.group='stars';saveDesk();
        if(!settings.favorites.includes(o.panel.id))favorite(o);else renderWatch();
      }));
      action(head,'close','Закрыть правую панель',()=>panel(state.panel));
      if(calendar){
        visibleItems=[];
        const events=DASH.calendar?.events||[];
        const next=events.filter(e=>e.date>=DASH.generated.slice(0,10));
        for(const [title,list] of [['Предстоящие',next],['Прошедшие',events.filter(e=>e.date<DASH.generated.slice(0,10)).reverse().slice(0,12)]]){
          label(watch,title);
          if(!list.length)el(watch,'p','Нет событий');
          for(const e of list){
            const row=el(watch,'div','','mv-event');el(row,'small',e.date);external(row,e.title,e.url);
          }
        }
        return;
      }
      const tabs=el(watch,'div','','watch-tabs');
      for(const [id,title] of [['main','Обзор'],['sectors','Секторы'],['macro','Макро'],['stars','Избранное']]){
        const b=action(tabs,id==='stars'?'star':null,title,()=>{state.group=id;sort=0;saveDesk();renderWatch();},id===state.group,id==='stars'?'':title);
        if(id==='stars')b.classList.add('favorite-tab');
      }
      const lists={
        main:[['Индексы и ETF',['today-spx','us-QQQ','us-IWM','us-DIA','spy']],['Риск и ставки',['vix','move','yield-DGS10','dxy']],['Сырьё и крипто',['gold','energy-WTI','btc','eth']]],
        sectors:[['Секторы США','XLK XLF XLE XLV XLI XLP XLY XLU XLB XLRE XLC SOXX'.split(' ').map(s=>'sector-'+s)]],
        macro:[['Макроэкономика',['finra-m2','stress','today-hy-oas','nfci','cpi-yoy','corepce-mom','gdp-growth','unemployment','ffr','netliq','sahm']]],
        stars:[['Избранное',settings.favorites]]
      };
      const cols=el(watch,'div','','quote-cols');
      el(cols,'span','Тикер');el(cols,'span','График');el(cols,'span','Цена');
      btn(cols,'Изм.'+(sort===1?' ↑':sort===-1?' ↓':' ↕'),()=>{sort=sort===0?-1:sort===-1?1:0;renderWatch();}).title='Сортировать по изменению внутри группы';
      const scroll=el(watch,'div','','quote-scroll');visibleItems=[];
      for(const [title,ids] of lists[state.group]||lists.main){
        const items=ids.map(id=>lookup.get(firstKey(id))).filter(Boolean);
        if(!items.length)continue;
        label(scroll,title);
        const delta=o=>{const c=quoteChange(o);return Number.isFinite(c.relative)?c.relative:c.delta;};
        if(sort)items.sort((a,b)=>sort*(delta(a)-delta(b)));
        for(const o of items){
          visibleItems.push(o);
          const [code,name]=describe(o),c=quoteChange(o),tint=tone(c.delta);
          const b=btn(scroll,'',()=>choose(o.key),o===current(active));b.classList.add('mv-row');
          b.setAttribute('aria-label',code+' · '+name);b.title=name+' · '+o.spec.data.at(-1).time+' · '+c.change;
          const ident=el(b,'span','','quote-name');roundel(ident,o);el(ident,'strong',code);
          spark(b,o.spec.data,tint);
          el(b,'span',deskFmt(c.value)+(c.unit==='%'?'%':''),'row-price');
          el(b,'span',c.change,tint);
        }
      }
      if(!visibleItems.length)el(scroll,'p','Добавляйте графики звёздочкой у названия или кнопкой «+».','mv-empty');
      const activeRow=scroll.querySelector('.active');
      if(activeRow)requestAnimationFrame(()=>{if(activeRow.isConnected)scroll.scrollTop=Math.max(0,activeRow.offsetTop-scroll.clientHeight+40);});
      const o=current(active),[code,name]=describe(o),c=quoteChange(o);
      const summary=el(watch,'div','','summary-card'),caption=el(summary,'div','','summary-id');
      roundel(caption,o);el(caption,'strong',code);action(caption,'info','Источник данных',()=>openSource(o.panel));
      el(summary,'div',name+' · '+o.spec.data.at(-1).time,'instrument-name');
      const metric=el(summary,'div','','summary-value');
      el(metric,'strong',deskFmt(c.value));el(metric,'small',c.unit);
      el(metric,'span',(Number.isFinite(c.relative)?signedVal(c.delta)+'  ':'')+c.change,tone(c.delta));
      const data=quoteBars(o),last=data.at(-1),start=R.chartWindow(data,'12').from;
      const sample=data.filter(r=>r.time>=start);
      const low=Math.min(...sample.map(r=>r.low??pointValue(r))),high=Math.max(...sample.map(r=>r.high??pointValue(r)));
      if(high>low){
        const bounds=el(summary,'div','','bounds');
        el(bounds,'span',deskFmt(low));el(bounds,'small',Date.parse(last.time)-Date.parse(data[0].time)>=365*864e5?'За 12 мес.':'За период');el(bounds,'span',deskFmt(high));
        const track=el(summary,'div','','bounds-track');el(track,'i').style.left=((pointValue(last)-low)*100/(high-low))+'%';
        track.title='Минимум и максимум за доступный период в пределах 12 месяцев';
      }
    }
    function frequency(o){
      const tail=o.spec.data.slice(-32);
      const gaps=tail.slice(1).map((v,i)=>(Date.parse(v.time)-Date.parse(tail[i].time))/864e5).sort((a,b)=>a-b);
      const step=gaps[Math.floor(gaps.length/2)];
      return step<5?'D':step<18?'W':step<70?'M':step<150?'Q':'Y';
    }
    function makePane(index,range){
      const o=current(index),key=o.key,points=quoteBars(o),freq=frequency(o);
      const pref=state.intervals[key];
      const interval=pref==='W'&&freq==='D'?'W':pref==='M'&&['D','W'].includes(freq)?'M':'D';
      const unit={D:'1Д',W:'1Н',M:'1М',Q:'1К',Y:'1Г'}[interval==='D'?freq:interval];
      const data=R.chartInterval(points,interval,o.spec.type==='volume');
      const ohlc=data[0].open!=null;
      const style=['area','line'].includes(state.styles[key])?state.styles[key]:ohlc?'candles':'area';
      const hasVolume=ohlc&&data.some(pt=>pt.volume>0),volume=hasVolume&&state.volumes[key]!==false;
      const positive=data.every(d=>(d.low??pointValue(d))>0);
      const tile=el(board,'div','','mv-tile');tile.style.order=index;
      tile.onpointerdown=()=>focus(index);
      tile.classList.toggle('drawing',tool!=='cursor');
      const plot=el(tile,'div','','mv-plot');
      const opts=baseOptions(true,{series:[]},true);
      Object.assign(opts.layout,{background:{type:'solid',color:'#131722'},textColor:'#aaafbc',fontSize:12,attributionLogo:index===0});
      Object.assign(opts.rightPriceScale,{borderColor:'#2a2e39',minimumWidth:68,scaleMargins:{top:.17,bottom:volume?.24:.12}});
      Object.assign(opts.timeScale,{borderColor:'#2a2e39',rightOffset:5});
      opts.localization={locale:'ru-RU',dateFormat:'dd MMM yyyy'};
      const chart=LC.createChart(plot,opts),scale=chart.timeScale();
      const grid=()=>{
        const line={visible:state.grid,color:'#212633'};
        chart.applyOptions({grid:{vertLines:line,horzLines:line}});
      };
      grid();
      const up='#22ab94',down='#f7525f',color=o.panel.id==='vix'?'#9980ff':'#438bff';
      const common={priceFormat:{type:'custom',minMove:.00001,formatter:v=>deskFmt(v)},priceLineStyle:LC.LineStyle.Dotted};
      const candles={upColor:up,downColor:down,wickUpColor:up,wickDownColor:down,borderVisible:false};
      const area={lineColor:color,topColor:color+'40',bottomColor:color+'02',lineWidth:2};
      const api=style==='candles'?chart.addSeries(LC.CandlestickSeries,{...common,...candles}):
        style==='area'?chart.addSeries(LC.AreaSeries,{...common,...area}):chart.addSeries(LC.LineSeries,{...common,color,lineWidth:2});
      api.setData(style==='candles'?data:data.map(d=>({time:d.time,value:pointValue(d)})));
      if(volume){
        const bars=chart.addSeries(LC.HistogramSeries,{priceScaleId:'volume',priceFormat:{type:'volume'},lastValueVisible:false,priceLineVisible:false});
        bars.setData(data.map(d=>({time:d.time,value:d.volume||0,color:(d.close>=d.open?up:down)+'78'})));
        chart.priceScale('volume').applyOptions({scaleMargins:{top:.84,bottom:0}});
      }
      const log=()=>chart.priceScale('right').applyOptions({mode:positive&&state.logs[key]?LC.PriceScaleMode.Logarithmic:LC.PriceScaleMode.Normal});
      log();
      const legend=el(tile,'div','','mv-legend'),idline=el(legend,'div','','mv-identity');
      roundel(idline,o);
      const [code,title]=describe(o);
      const name=btn(idline,'',()=>openQuick());name.title=o.title+' · Выбрать инструмент';
      el(name,'span',title,'long-name');el(name,'span',code,'short-name');
      el(idline,'span','· '+unit,'mv-period');
      const asof=el(idline,'span','','mv-asof');
      const star=action(idline,'star','В избранное или из избранного',()=>favorite(o),settings.favorites.includes(o.panel.id));star.classList.add('mv-star');
      const quote=el(legend,'div','','mv-quote');
      const details=el(legend,'div','','mv-details');
      const vol=el(details,'span'),avgLabel=el(details,'span','','avg-legend');
      const tools=el(tile,'div','','mv-corner');
      action(tools,'info','Источник и описание',()=>openSource(o.panel));
      const expand=action(tools,'full','Развернуть график',()=>maximize(index));
      const zoomers=el(tile,'div','','mv-zoomer');
      action(zoomers,'minus','Отдалить',()=>zoom(chart,1.35));
      action(zoomers,'zoom','Приблизить',()=>zoom(chart,.72));
      action(zoomers,'reset','Сбросить масштаб',()=>reset(state.period));
      const fields=style==='candles'?[['О','open'],['МАКС','high'],['МИН','low'],['З','close']]:[['',null]];
      const labels=fields.map(([title])=>{
        const field=el(quote,'span','');
        if(title)el(field,'small',title+' ');
        return el(field,'span');
      });
      const deltaLabel=el(quote,'span');
      const volLabel=volume?el(vol,'span'):null;
      if(volume)vol.prepend('Объём  ');
      let lastIndex=-1,avg=null,averages=new Map(),avgName='';
      function show(i){
        if(lastIndex===i)return;
        lastIndex=i;
        if(!data[i]){
          asof.textContent='Нет данных';
          for(const label of labels){label.textContent='—';label.className='flat';}
          deltaLabel.textContent='';avgLabel.textContent='';
          if(volLabel)volLabel.textContent='—';
          return;
        }
        const d=data[i],c=quoteChange(o,data,i),cls=tone(c.delta);
        asof.textContent=d.time.split('-').reverse().join('.');
        for(const [j,label] of labels.entries()){
          const field=fields[j][1];
          label.textContent=field?deskFmt(d[field]):deskFmt(c.value)+(!c.unit?'':(c.unit==='%'?'':' ')+c.unit);
          label.className=cls;
        }
        const change=Number.isFinite(c.relative)?signedVal(c.delta)+' ('+c.change+')':c.change;
        deltaLabel.textContent=i>0?change:'';deltaLabel.className=cls;
        if(volume){
          volLabel.textContent=compactVal(d.volume);volLabel.className=d.close>=d.open?'gain':'loss';
        }
        avgLabel.textContent=avgName?avgName+'  '+deskFmt(averages.get(d.time)):'';
      }
      function overlay(value){
        if(avg)chart.removeSeries(avg);
        const [method,n]=(value||'').split(' ');
        const line=R.averageLine(data,method,Number(n));
        avg=null;avgName='';averages.clear();
        if(line.length){
          avgName=value;
          avg=chart.addSeries(LC.LineSeries,{...common,color:'#f5ab42',lineWidth:2,lastValueVisible:false,priceLineVisible:false,crosshairMarkerVisible:false});
          avg.setData(line);averages=new Map(line.map(d=>[d.time,d.value]));
        }
        lastIndex=-1;show(data.length-1);
      }
      overlay(state.indicators[key]);
      function locate(time){
        let lo=0,hi=data.length;
        while(lo<hi){
          const mid=(lo+hi)>>1;
          if(data[mid].time>time)hi=mid;else lo=mid+1;
        }
        return lo-1;
      }
      function reset(period,dates){
        const r=dates||R.chartWindow(data,period);
        const to=Math.max(0,locate(r.to)),start=locate(r.from);
        const from=Math.max(0,Math.min(to-1,start+(data[start]?.time===r.from?0:1)));
        chart.priceScale('right').applyOptions({autoScale:true});
        scale.setVisibleLogicalRange({from:from-.5,to:to+Math.max(1,(to-from)*.04)});
      }
      reset(state.period,range);
      const sketch=el(tile,'canvas','','mv-sketch');
      if(!edits.has(key))edits.set(key,{history:[],future:[]});
      const {history,future}=edits.get(key);
      let origin=null,draft=null,frame=0,dead=false;
      sketch.hidden=true;
      const snapshot=()=>({drawings:(state.drawings[key]||[]).slice(),marks:(state.marks[key]||[]).slice()});
      function restore(next){
        state.drawings[key]=next.drawings;state.marks[key]=next.marks;
        saveDesk();for(const p of panes)if(p.o.key===key)p.repaint();
      }
      function change(next){
        history.push(snapshot());if(history.length>60)history.shift();future.length=0;
        restore(next);
      }
      function undo(){
        if(history.length){future.push(snapshot());restore(history.pop());return;}
        const prev=snapshot();
        if(!prev.drawings.length&&!prev.marks.length)return;
        future.push(snapshot());
        if(prev.drawings.length)prev.drawings.pop();else prev.marks.pop();
        restore(prev);
      }
      function redo(){if(future.length){history.push(snapshot());restore(future.pop());}}
      function mark(entry,i){
        const next=snapshot();
        if(entry)next.marks.push(entry);else next.marks.splice(i,1);
        if(entry&&hidden){hidden=false;rails();panes.forEach(p=>p.repaint());}
        change(next);
      }
      function clear(){
        if((state.drawings[key]?.length||state.marks[key]?.length)&&confirm('Удалить все линии и уровни на этом графике?'))change({drawings:[],marks:[]});
      }
      function paint(){
        frame=0;if(dead||!plot.clientWidth)return;
        if(!draft&&(hidden||(!state.drawings[key]?.length&&!state.marks[key]?.length))){
          sketch.hidden=true;return;
        }
        sketch.hidden=false;
        const w=scale.width(),h=plot.clientHeight-scale.height(),ratio=devicePixelRatio||1;
        if(w<=0||h<=0)return;
        if(sketch.width!==Math.round(w*ratio)||sketch.height!==Math.round(h*ratio)){
          sketch.width=Math.round(w*ratio);sketch.height=Math.round(h*ratio);
          sketch.style.width=w+'px';sketch.style.height=h+'px';
        }
        const ctx=sketch.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
        ctx.font='12px Segoe UI, sans-serif';ctx.lineWidth=1.6;
        function tag(text,x,y,color){
          const width=ctx.measureText(text).width+14;
          x=Math.max(0,Math.min(x,w-width));y=Math.max(0,Math.min(y,h-24));
          ctx.fillStyle=color;ctx.fillRect(x,y,width,23);
          ctx.fillStyle='#fff';ctx.fillText(text,x+7,y+16);
        }
        if(!hidden)for(const m of state.marks[key]||[]){
          const y=api.priceToCoordinate(m.price);if(y==null||y<0||y>h)continue;
          ctx.setLineDash([6,4]);ctx.strokeStyle='#e7a52f';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);
          tag((m.title?m.title+'  ':'')+deskFmt(m.price),w,y-12,'#946018');
        }
        const shapes=hidden?[]:(state.drawings[key]||[]);
        for(const s of draft?[...shapes,draft]:shapes){
          const l=locate(s.start),r=locate(s.end);
          const x=scale.logicalToCoordinate(l),x2=scale.logicalToCoordinate(r);
          const y=api.priceToCoordinate(s.from),y2=api.priceToCoordinate(s.to);
          if([x,y,x2,y2].some(v=>v==null))continue;
          const measure=s.type==='measure',color=measure?(s.to>=s.from?'#168776':'#ca3b50'):'#387fff';
          ctx.strokeStyle=color;ctx.fillStyle=color+'33';
          if(s.type==='box'||measure){
            ctx.fillRect(x,y,x2-x,y2-y);ctx.strokeRect(x,y,x2-x,y2-y);
          }else{
            ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
          }
          if(measure){
            const pct=s.from>0?'  ('+signedVal((s.to/s.from-1)*100)+'%)':'';
            tag(signedVal(s.to-s.from)+pct+'   ·   '+Math.abs(r-l)+' инт.',Math.min(x,x2),Math.min(y,y2)-28,color);
          }
        }
      }
      function repaint(){
        if(sketch.hidden&&!draft&&(hidden||(!state.drawings[key]?.length&&!state.marks[key]?.length)))return;
        if(!frame&&!dead)frame=requestAnimationFrame(paint);
      }
      function stop(){origin=draft=null;repaint();}
      function shape(e){
        if(!e.time||!e.point)return;
        const price=api.coordinateToPrice(e.point.y);if(!Number.isFinite(price))return;
        return {end:isoFrom(e.time),to:price,type:tool};
      }
      chart.subscribeClick(e=>{
        if(tool==='cursor'||index!==active)return;
        const pt=shape(e);if(!pt)return;
        const next=snapshot();
        if(tool==='level'){
          next.marks.push({price:pt.to,title:''});
        }else if(!origin){
          origin={start:pt.end,from:pt.to};return;
        }else next.drawings.push({...origin,...pt});
        if(hidden){hidden=false;rails();panes.forEach(p=>p.repaint());}
        change(next);setTool('cursor');
      });
      let hoverFrame=0,hoverTime=null;
      chart.subscribeCrosshairMove(e=>{
        if(dead||busy)return;
        const pt=origin&&shape(e);
        if(pt){draft={...origin,...pt};repaint();}
        const next=e.time?isoFrom(e.time):null;
        if(next===hoverTime)return;
        hoverTime=next;
        if(!hoverFrame)hoverFrame=requestAnimationFrame(moveCrosshair);
      });
      function moveCrosshair(){
        hoverFrame=0;
        if(dead)return;
        const time=hoverTime;
        show(time?locate(time):data.length-1);
        if(!state.sync)return;
        busy=true;
        try{
          for(const other of panes){
            if(other.tile===tile||other.tile.hidden)continue;
            const i=time?other.locate(time):-1,d=other.data[i];
            if(!d){other.chart.clearCrosshairPosition();other.show(time?-1:other.data.length-1);continue;}
            other.chart.setCrosshairPosition(pointValue(d),d.time,other.api);other.show(i);
          }
        }finally{busy=false;}
      }
      function fitLegend(){
        if(dead||!plot.clientHeight)return;
        const height=plot.clientHeight-scale.height();
        const top=Math.max(.12,Math.min(.4,(legend.offsetHeight+17)/Math.max(1,height)));
        chart.priceScale('right').applyOptions({scaleMargins:{top,bottom:volume?.22:.11}});
        repaint();
      }
      const observer=new ResizeObserver(fitLegend);observer.observe(plot);observer.observe(legend);
      scale.subscribeVisibleLogicalRangeChange(repaint);
      plot.addEventListener('pointermove',e=>{if(e.buttons)repaint();});
      plot.addEventListener('pointerup',repaint);
      if(!index&&state.count===2&&state.stack){
        const grip=el(tile,'div','','mv-divider');grip.title='Изменить высоту графиков';
        grip.onpointerdown=e=>{e.stopPropagation();grip.setPointerCapture(e.pointerId);};
        grip.onpointermove=e=>{
          if(!grip.hasPointerCapture(e.pointerId))return;
          const box=board.getBoundingClientRect();
          state.split=Math.max(.24,Math.min(.76,(e.clientY-box.top)/box.height));
          board.style.gridTemplateRows='minmax(0,'+state.split+'fr) minmax(0,'+(1-state.split)+'fr)';
        };
        grip.onlostpointercapture=saveDesk;
      }
      function capture(){
        if(frame)cancelAnimationFrame(frame);
        paint();
        const canvas=document.createElement('canvas'),ratio=devicePixelRatio||1;
        canvas.width=plot.clientWidth*ratio;canvas.height=plot.clientHeight*ratio;
        if(!sketch.hidden)canvas.getContext('2d').drawImage(sketch,0,0);
        downloadPNG(chart,{id:o.panel.id,title:title+' · '+unit+(avgName?' · '+avgName:'')},canvas);
      }
      function dispose(){
        dead=true;cancelAnimationFrame(frame);cancelAnimationFrame(hoverFrame);observer.disconnect();chart.remove();tile.remove();
      }
      return {tile,expand,star,o,chart,api,interval,style,data,positive,volume,hasVolume,ohlc,
        log,grid,show,locate,overlay,reset,dispose,stop,repaint,clear,undo,redo,mark,capture,averageVisible:()=>!!avg};
    }
    function replacePane(i,keep=false){
      const prev=panes[i],r=keep&&prev?.chart.timeScale().getVisibleRange();
      prev?.dispose();
      panes[i]=makePane(i,r?{from:isoFrom(r.from),to:isoFrom(r.to)}:null);
    }
    function draw(){
      panes.forEach(p=>p.dispose());panes=[];tool='cursor';
      adjust();
      for(let i=0;i<state.count;i++)replacePane(i);
      refresh();
    }
    function keys(e){
      if(e.defaultPrevented||document.querySelector('dialog[open]')||m)return;
      if(e.key==='Escape'){
        if(!menu.hidden)closeMenu();
        else if(document.body.classList.contains('show-sections'))document.body.classList.remove('show-sections');
        else if(watchOpen){watchOpen=false;refresh();}
        else if(tool!=='cursor')setTool('cursor');
        else if(maxed)maximize();
        e.preventDefault();return;
      }
      if(e.target.matches('input,textarea,select')||document.body.classList.contains('show-sections'))return;
      if(e.altKey&&e.key==='Enter')maximize();
      else if(e.altKey&&e.code==='KeyH')levels(left.querySelector('[data-tool=level]'));
      else if(e.altKey&&e.code==='KeyR')panes[active].reset(state.period);
      else if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ')e.shiftKey?panes[active].redo():panes[active].undo();
      else if((e.ctrlKey||e.metaKey)&&e.code==='KeyY')panes[active].redo();
      else if(['ArrowUp','ArrowDown'].includes(e.key)&&visibleItems.length&&menu.hidden){
        const i=visibleItems.indexOf(current(active)),step=e.key==='ArrowDown'?1:-1;
        choose(visibleItems[i<0?0:(i+step+visibleItems.length)%visibleItems.length].key);
      }else return;
      e.preventDefault();
    }
    function resize(){watchOpen=false;refresh();}
    draw();
    document.addEventListener('keydown',keys);
    document.addEventListener('pointerdown',outside,true);
    small.addEventListener('change',resize);
    terminalRange=r=>panes.forEach(p=>p.reset(state.period,r));
    return ()=>{
      document.removeEventListener('keydown',keys);document.removeEventListener('pointerdown',outside,true);
      small.removeEventListener('change',resize);panes.forEach(p=>p.dispose());panes=[];
      quickChoose=terminalRange=null;
    };
  }
