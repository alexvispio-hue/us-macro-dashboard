"""Public-source workspaces supplementing the original macro dashboard."""
from __future__ import annotations
import pandas as pd
import numpy as np
import derive as D
import sources

FRED = {
 'WRESBAL':'Reserve balances', 'DRTSCILM':'SLOOS C&I large and middle-market firms',
 'TDSP':'Household debt service ratio', 'DRCLACBS':'Consumer loan delinquency',
 'VXVCLS':'Cboe 3-month volatility', 'NCBCMDPMVCE':'Nonfinancial corporate debt / equity',
 'GDPNOW':'Atlanta Fed GDPNow', 'CFNAI':'Chicago Fed activity',
 'JTSQUR':'Quits rate', 'JTSLDL':'Layoffs', 'UNEMPLOY':'Unemployed',
 'BOGZ1LM883164105Q':'Domestic corporate equities at market value',
 'CRDQUSAPABIS':'BIS US private credit', 'CRDQXMAPABIS':'BIS euro area private credit',
 'CRDQJPAPABIS':'BIS Japan private credit', 'CRDQCNAPABIS':'BIS China private credit',
 'PCEC96':'Real consumption', 'DSPIC96':'Real disposable personal income', 'PSAVERT':'Personal saving rate',
 'DRCCLACBS':'Credit card delinquency', 'JTSJOL':'Job openings', 'CIVPART':'Labor participation',
 'SOFR':'Secured overnight financing rate', 'IORB':'Interest on reserve balances',
 'CPILFESL':'Core CPI', 'PCEPI':'PCE price index', 'PCEPILFE':'Core PCE',
 'GDP':'Nominal GDP', 'GDPC1':'Real GDP', 'A191RL1Q225SBEA':'Real GDP growth, annualized',
 'GFDEBTN':'Federal debt', 'GFDEGDQ188S':'Federal debt / GDP',
 'UNRATE':'Unemployment', 'PAYEMS':'Nonfarm payrolls', 'ICSA':'Initial claims', 'CCSA':'Continuing claims',
 'INDPRO':'Industrial production', 'RSAFS':'Retail sales', 'HOUST':'Housing starts', 'MORTGAGE30US':'30Y mortgage',
 'TOTLL':'US bank loans and leases', 'BUSLOANS':'Commercial and industrial loans', 'TOTALSL':'Consumer credit',
 'BOGZ1FL663067003Q':'Broker customer receivables', 'CP':'Corporate profits after tax',
 'DFII5':'5Y real yield', 'DFII20':'20Y real yield', 'DFII30':'30Y real yield',
 'DGS3MO':'3M Treasury', 'DGS2':'2Y Treasury', 'DGS5':'5Y Treasury', 'DGS10':'10Y Treasury', 'DGS30':'30Y Treasury',
 'DGORDER':'Durable goods orders', 'NEWORDER':'Core capital goods orders',
 'PI':'Personal income', 'PCE':'Nominal consumer spending', 'PPIFIS':'PPI final demand',
 'TCU':'Capacity utilization', 'IPMAN':'Manufacturing production',
 'U6RATE':'Broad unemployment', 'CES0500000003':'Average hourly earnings, total private',
 'AWHAETP':'Average weekly hours, total private',
}
YAHOO = {k:k for k in ['SPY','QQQ','IWM','DIA','VT','EFA','EEM','XLK','XLF','XLE','XLV','XLI','XLP','XLY','XLU','XLB','XLRE','XLC','SOXX','GLD','SLV','DBC']}
YAHOO.update({'BTC':'BTC-USD','ETH':'ETH-USD','WTI':'CL=F','BRENT':'BZ=F','GAS':'NG=F','COPPER':'HG=F','SILVER':'SI=F','WHEAT':'ZW=F','CORN':'ZC=F','SOY':'ZS=F'})
COLORS=['#5bd8c0','#90aaff','#e8c47a','#e38ca9']

def load(existing=None):
    """Reuse rows already loaded by the core, including manual CSV fallbacks."""
    existing=existing or {}
    manual=sources.manual_series()
    out={}
    for sid in FRED:
        if sid in existing and len(existing[sid]):
            out[sid]=existing[sid]
            continue
        data=sources.fetch_fred(sid)
        if data.empty and sid in manual:
            data=manual[sid]
            sources._log('MANUAL',sid,'ok',f'n={len(data)}')
        out[sid]=data
    for name,symbol in YAHOO.items():
        out[name]=existing[name] if name in existing and len(existing[name]) else sources.fetch_yahoo(name,symbol)
    return out


def calendar_change(series, months=12, weekly=False, annualize=False):
    """Match calendar periods; missing months/quarters must not shift the comparison."""
    a=series.dropna().sort_index()
    if a.empty:
        return a
    if weekly:
        targets=a.index-pd.DateOffset(years=1)
        base=a.reindex(targets,method='nearest',tolerance=pd.Timedelta(days=4)).to_numpy()
    else:
        periods=a.index.to_period('M')
        by_month=pd.Series(a.to_numpy(),index=periods).groupby(level=0).last()
        base=by_month.reindex(periods-months).to_numpy()
    ratio=a/pd.Series(base,index=a.index).replace(0,float('nan'))
    return ((ratio**(12/months) if annualize else ratio)-1)*100


def build(raw, columns, markets):
    g=lambda k:raw.get(k,pd.Series(dtype=float))
    existing={p['id']:p for c in columns+markets['columns'] for p in c['panels']}
    def p(pid,title,sid,unit='',factor=1):
        panel=D._p(pid,title,[D._s(sid,g(sid)*factor,COLORS[0],suffix=" "+unit if unit else "",stamp=D.asof(g(sid)))],sub=f'{sid} · {unit} · наблюдения источника',suffix=unit)
        panel['source_ids']=[sid]
        return panel
    def transformed(pid,title,sid,periods,kind='yoy'):
        a=g(sid).dropna()
        a=calendar_change(a,months=3 if kind=='annual3' else 12,weekly=periods==52,annualize=kind=='annual3')
        panel=D._p(pid,title,[D._s(sid,a,COLORS[1],suffix="%",stamp=D.asof(g(sid)))],zero=True,sub=f'{sid} · % · '+('3м, в годовом выражении' if kind=='annual3' else f'изменение за {periods} наблюдений'))
        panel['source_ids']=[sid]
        return panel
    def monthly_growth(pid, title, sid, months=1):
        growth = calendar_change(g(sid), months=months)
        description = 'к предыдущему месяцу' if months == 1 else 'к тому же месяцу год назад'
        panel = D._p(pid, title, [D._s(sid, growth, COLORS[1], suffix='%')], zero=True,
                     sub=f'{sid} · изменение {description}, %')
        panel.update(source_ids=[sid], cadence='month')
        return panel
    result=[]
    def section(key,family,title,panels,note='',curve=False):
        result.append(dict(id=key,family=family,title=title,note=note,curve=curve,
            columns=[dict(title=title,panels=panels[i:i+2]) for i in range(0,len(panels),2)]))
    def old(*ids): return [existing[k] for k in ids if k in existing]
    section('balances','MACRO / WORLD','Деньги и балансы ЦБ',old('gm2','gli','cbparts','netliq','rrp'))
    section('moneygrowth','MACRO / WORLD','Рост денежной массы',[transformed('m2-'+k,k+' · M2 YoY',k,12) for k in ['M2SL','M2EU','M2JP','M2CN','M2UK']], 'YoY рассчитан на месячных наблюдениях в национальной валюте; M2UK — M4 Банка Англии.')
    section('globalcredit','MACRO / WORLD','Рост кредита · мир',[transformed('credit-'+k,t+' · Credit YoY',k,4) for k,t in [('CRDQUSAPABIS','США'),('CRDQXMAPABIS','Еврозона'),('CRDQJPAPABIS','Япония'),('CRDQCNAPABIS','Китай')]],'BIS через FRED: кредит частному нефинансовому сектору, с поправкой на разрывы; YoY в национальной валюте. Покрытие четырёх экономик, не агрегат всего мира.')
    section('credit','MACRO / WORLD','Кредит',[p('loans','Кредиты банков США','TOTLL','млрд $'),transformed('loans-yoy','Кредиты банков США · YoY','TOTLL',52),p('businessloans','Кредиты бизнесу США','BUSLOANS','млрд $'),p('consumercredit','Потребительский кредит США','TOTALSL','млрд $',.001)], 'Покрытие: США. Полного Global Credit Growth у текущих источников нет; показатели других стран не подменяются американскими.')
    section('cycle','MACRO / USA','Экономический цикл',old('sahm','spx3','rspx')+[p('industry','Промышленное производство','INDPRO','индекс'),transformed('retail','Розничные продажи · YoY','RSAFS',12)], 'Публичные показатели цикла. Авторский Business Cycle · SOL не воспроизводится без формулы.')
    section('inflation','MACRO / USA','Инфляция · CPI и PCE',[transformed('cpi-yoy','CPI · YoY','CPIAUCSL',12),transformed('corecpi-yoy','Core CPI · YoY','CPILFESL',12),transformed('pce-yoy','PCE · YoY','PCEPI',12),transformed('corepce-yoy','Core PCE · YoY','PCEPILFE',12)]+old('t5yie'))
    section('momentum','MACRO / USA','Импульс инфляции',[transformed('momentum-'+k,t+' · 3m annualized',k,3,'annual3') for k,t in [('CPIAUCSL','CPI'),('CPILFESL','Core CPI'),('PCEPI','PCE'),('PCEPILFE','Core PCE')]], 'Формула: ((индекс / индекс 3 месяца назад)^4 − 1) × 100. Это темп, а не прогноз.')
    section('us-releases', 'MACRO / USA', 'Макрорелизы · спрос и доходы', [
        monthly_growth('durable-mom', 'Заказы на товары длительного пользования · MoM', 'DGORDER'),
        monthly_growth('capgoods-mom', 'Базовые заказы на каптовары · MoM', 'NEWORDER'),
        monthly_growth('personal-income-mom', 'Личные доходы · MoM', 'PI'),
        monthly_growth('personal-spending-mom', 'Потребительские расходы · MoM', 'PCE'),
        monthly_growth('corepce-mom', 'Базовый PCE · MoM', 'PCEPILFE'),
        monthly_growth('real-spending-mom', 'Реальные потребительские расходы · MoM', 'PCEC96'),
    ], 'Номинальные доходы и расходы, реальные расходы и индексы цен публикуются отдельно. Базовые заказы на каптовары исключают оборонные товары и самолёты.')
    section('us-prices-monthly', 'MACRO / USA', 'Инфляция · месячные релизы', [
        monthly_growth('cpi-mom', 'CPI · MoM', 'CPIAUCSL'),
        monthly_growth('corecpi-mom', 'Базовый CPI · MoM', 'CPILFESL'),
        monthly_growth('pce-mom', 'Индекс цен PCE · MoM', 'PCEPI'),
        monthly_growth('ppi-mom', 'Цены производителей PPI · MoM', 'PPIFIS'),
        monthly_growth('ppi-yoy', 'Цены производителей PPI · YoY', 'PPIFIS', 12),
    ], 'PPI относится к конечному спросу. Для всех индексов использованы сезонно скорректированные исходные ряды.')
    section('us-production-monthly', 'MACRO / USA', 'Производство и розница', [
        monthly_growth('industry-mom', 'Промышленное производство · MoM', 'INDPRO'),
        monthly_growth('manufacturing-mom', 'Обрабатывающая промышленность · MoM', 'IPMAN'),
        monthly_growth('retail-mom', 'Розничные продажи · MoM', 'RSAFS'),
        p('capacity-utilization', 'Загрузка производственных мощностей', 'TCU', '%'),
    ])
    receiv=(g('BOGZ1FL663067003Q')/1000).copy()
    receiv.index=pd.DatetimeIndex(receiv.index).to_period('Q').to_timestamp(how='end').normalize()
    m2raw=g('M2SL').dropna()
    m2monthly=pd.Series(m2raw.to_numpy(),index=pd.DatetimeIndex(m2raw.index).to_period('M')).groupby(level=0).last()
    m2=pd.Series(m2monthly.reindex(receiv.index.to_period('M')).to_numpy(),index=receiv.index)
    broker_ratio=receiv/m2.replace(0,float('nan'))*100
    margin = g('FINRA_MARGIN').dropna().sort_index()
    margin.index = pd.DatetimeIndex(margin.index).to_period('M').to_timestamp()
    aligned_m2 = pd.Series(m2monthly.reindex(margin.index.to_period('M')).to_numpy(), index=margin.index)
    margin_ratio = (margin / 1000).div(aligned_m2.where(aligned_m2.gt(0))).mul(100).dropna()
    margin_panel = D._p('finra-m2', 'FINRA Margin Debt / M2',
                        [D._s('FINRA / M2', margin_ratio, COLORS[0], 'area', suffix='%', start='1997-01-01')],
                        sub='Дебетовые остатки маржинальных счетов FINRA / M2 США за тот же месяц, %')
    margin_panel.update(source_ids=['FINRA_MARGIN', 'M2SL'], allowUnavailable=True, fullHistory=True)
    broker = D._p('broker-m2', 'Broker receivables / US M2',
                  [D._s('Доля, %', broker_ratio, COLORS[0], stamp=D.asof(broker_ratio), freshness_source=receiv)],
                  sub='FRED Z.1 · требования к клиентам / M2 на конец квартала, %')
    section('broker', 'MACRO / USA', 'Маржинальный долг / M2', [margin_panel, broker],
            'FINRA публикует маржинальный долг ежемесячно. Квартальный ряд FRED Z.1 охватывает также прочие требования брокеров к клиентам.')
    gdp_growth = p('gdp-growth', 'Реальный ВВП · QoQ SAAR', 'A191RL1Q225SBEA', '%')
    gdp_growth.update(cadence='quarter',
                      sub='BEA · квартальный темп в годовом выражении. Последняя опубликованная оценка для каждого квартала.')
    section('gdp', 'MACRO / USA', 'ВВП', [
        p('gdp-level', 'Номинальный ВВП', 'GDP', 'трлн $', .001),
        p('realgdp', 'Реальный ВВП', 'GDPC1', 'трлн $ 2017', .001),
        gdp_growth,
    ])
    section('debt','MACRO / USA','Государственный долг',[p('debt-level','Федеральный долг США','GFDEBTN','трлн $',.000001),p('debt-gdp','Федеральный долг / ВВП','GFDEGDQ188S','%')])
    section('conditions','MACRO / USA','Финансовые условия',old('nfci','stress','risk','vix','move'))
    section('labor','MACRO / USA','Рынок труда и заявки',[p('unemployment','Безработица','UNRATE','%'),p('payrolls','Nonfarm payrolls','PAYEMS','млн',.001),p('claims','Первичные заявки','ICSA','тыс.',.001),p('continuing','Повторные заявки','CCSA','млн',.000001)]+old('sahm'))
    section('consumer','MACRO / USA','Потребитель США',[p('consumption','Реальные расходы потребителей','PCEC96','трлн $ 2017',.001),transformed('consumption-yoy','Реальные расходы · YoY','PCEC96',12),p('realincome','Реальный располагаемый доход','DSPIC96','трлн $ 2017',.001),p('saving','Норма сбережений','PSAVERT','%'),p('carddelinq','Просрочки по кредитным картам','DRCCLACBS','%')], 'BEA: расходы и располагаемый доход в постоянных ценах, SAAR. Просрочки банков — квартальная статистика ФРС; это не текущая доля просрочки всех потребителей.')
    section('labor-detail','MACRO / USA','Найм и участие в труде',[p('jolts','Вакансии · JOLTS','JTSJOL','млн',.001),p('participation','Участие в рабочей силе','CIVPART','%'),D._p('payroll-change','Занятость · изменение за месяц',[D._s('PAYEMS Δ',g('PAYEMS').diff(),'#90aaff',suffix=' тыс.',stamp=D.asof(g('PAYEMS')))],sub='PAYEMS · изменение за одно месячное наблюдение, тыс. человек')])
    section('us-labor-wages', 'MACRO / USA', 'Зарплаты и рабочие часы', [
        monthly_growth('wages-mom', 'Средняя почасовая зарплата · MoM', 'CES0500000003'),
        monthly_growth('wages-yoy', 'Средняя почасовая зарплата · YoY', 'CES0500000003', 12),
        p('weekly-hours', 'Средняя продолжительность рабочей недели', 'AWHAETP', 'ч'),
        p('u6', 'Расширенная безработица U-6', 'U6RATE', '%'),
    ], 'Зарплаты и часы относятся к работникам частного сектора. U-6 включает также часть населения вне рабочей силы и занятых неполный день по экономическим причинам.')
    payroll=g('PAYEMS').dropna()
    if len(payroll):
        payroll_months=payroll.index.to_period('M')
        payroll_base=pd.Series(payroll.to_numpy(),index=payroll_months).groupby(level=0).last().reindex(payroll_months-1).to_numpy()
        payroll_change=payroll-pd.Series(payroll_base,index=payroll.index)
    else:
        payroll_change=payroll
    for workspace in result:
        if workspace['id']=='labor-detail':
            workspace['columns'][-1]['panels'][-1]['series']=[D._s('PAYEMS Δ',payroll_change,'#90aaff',suffix=' тыс.',stamp=D.asof(payroll))]
    repo=pd.concat([g('SOFR'),g('IORB')],axis=1).dropna()
    spread=repo.iloc[:,0]-repo.iloc[:,1] if not repo.empty else pd.Series(dtype=float)
    section('funding','BONDS','Денежный рынок',[p('sofr','SOFR','SOFR','%'),p('iorb','Ставка на резервные остатки','IORB','%'),D._p('sofr-iorb','SOFR − IORB',[D._s('Спред',spread*100,'#e8c47a',suffix=' б.п.')],zero=True,sub='Разность ставок на общих датах наблюдений, базисные пункты')], 'Ставки денежного рынка и резервных остатков. Спред выражен в базисных пунктах; интерпретация зависит от режима денежного рынка.')
    section('housing','MACRO / USA','Жильё и строительство',old('exhs','permit','cs','spxhgx')+[p('starts','Начатое строительство','HOUST','тыс. SAAR'),p('mortgage','Ипотека 30 лет','MORTGAGE30US','%')])
    section('forex','FOREX','Валюты',old('dxy')+[p('fx-'+k,t,k,u) for k,t,u in [('DEXUSEU','EUR / USD','USD за EUR'),('DEXUSUK','GBP / USD','USD за GBP'),('DEXJPUS','USD / JPY','JPY за USD'),('DEXCHUS','USD / CNY','CNY за USD')]])
    section('crypto','CRYPTO','Криптовалюты',[p('btc','Bitcoin / USD','BTC','$'),p('eth','Ethereum / USD','ETH','$')])
    for key,title,items in [('commodityetf','ETF на сырьё',[('GLD','Gold ETF'),('SLV','Silver ETF'),('DBC','Broad commodities ETF')]),('futures','Фьючерсы',[('WTI','WTI'),('COPPER','Copper'),('SILVER','Silver')]),('metals','Металлы',[('GLD','Gold ETF'),('SILVER','Silver futures'),('COPPER','Copper futures')]),('energy','Энергетика',[('WTI','WTI'),('BRENT','Brent'),('GAS','Natural gas')]),('agri','Сельхозтовары',[('WHEAT','Wheat'),('CORN','Corn'),('SOY','Soybeans')])]:
        section(key,'COMMODITY',title,[p(key+'-'+k,t,k,{'WTI':'$/барр.','BRENT':'$/барр.','GAS':'$/MMBtu','COPPER':'$/фунт','SILVER':'$/унц.','WHEAT':'¢/буш.','CORN':'¢/буш.','SOY':'¢/буш.'}.get(k,'$/акция')) for k,t in items]+(old('gold') if key=='metals' else []),'Фьючерсы — непрерывные ряды Yahoo Finance с переходами контрактов; единицы зависят от контракта. ETF — цена в USD за акцию.')
    section('yieldcurve','BONDS','Кривая доходности',old('curve'),curve=True)
    section('spreads','BONDS','Спреды доходностей',old('curve','carry','ffr3m','stance'))
    section('realyields','BONDS','Реальные доходности',[p('real-'+k,t,k,'%') for k,t in [('DFII5','TIPS · 5Y'),('DFII10','TIPS · 10Y'),('DFII20','TIPS · 20Y'),('DFII30','TIPS · 30Y')]])
    section('nominal','BONDS','Номинальные доходности',[p('yield-'+k,t,k,'%') for k,t in [('DGS2','Treasury · 2Y'),('DGS5','Treasury · 5Y'),('DGS10','Treasury · 10Y'),('DGS30','Treasury · 30Y')]]+old('ffr'))
    section('worldstocks','EQUITIES','Мировые акции',[p('world-'+k,t,k,'USD') for k,t in [('VT','Весь мир · VT'),('EFA','Развитые рынки · EFA'),('EEM','Развивающиеся рынки · EEM')]],'ETF служат доступными прокси региональных рынков. Цена без учёта реинвестирования дивидендов.')
    section('usindices','EQUITIES','Индексы США',old('spy')+[p('us-'+k,t,k,'USD') for k,t in [('QQQ','Nasdaq 100 · QQQ'),('IWM','Russell 2000 · IWM'),('DIA','Dow Jones · DIA')]])
    section('sectors','EQUITIES','Секторы США',[p('sector-'+k,t+' · '+k,k,'USD') for k,t in [('XLK','Technology'),('XLF','Financials'),('XLE','Energy'),('XLV','Health Care'),('XLI','Industrials'),('XLP','Consumer Staples'),('XLY','Consumer Discretionary'),('XLU','Utilities'),('XLB','Materials'),('XLRE','Real Estate'),('XLC','Communication'),('SOXX','Semiconductors')]])
    section('earnings','EQUITIES','Корпоративные прибыли',[p('profits','Прибыль компаний США после налогов','CP','млрд $'),transformed('profits-yoy','Прибыль компаний · YoY','CP',4)],'BEA / FRED: прибыль всех американских корпораций после налогов, SAAR. Это не EPS индекса S&P 500.')
    def metric(pid, title, values, ids, formula, unit='%', cadence=None):
        points=values.dropna()
        panel=D._p(pid,title,[D._s(title,points,COLORS[0],suffix=unit)],sub=formula)
        panel.update(source_ids=ids,cadence=cadence)
        return panel

    def ratio(a,b):
        return a.div(b.where(b.gt(0))).dropna()

    cross = []
    for left,right in [('COPPER','GOLD'),('GOLD','SILVER'),('SPY','TLT'),('XLY','XLP'),
                       ('XLF','XLK'),('SOXX','QQQ'),('HYG','LQD'),('BTC','GOLD'),('WTI','GOLD')]:
        multiplier = 1000 if left == 'COPPER' else 1
        title = f'{left} / {right}' + (' × 1000' if multiplier != 1 else '')
        cross.append(metric('pair-'+left+'-'+right, title, ratio(g(left),g(right))*multiplier,
                            [left,right], title+' · цены на общие даты без переноса пропусков. '
                            'Для сырья использованы фьючерсы. Дивиденды не учитываются.', ''))
    section('pairs','EQUITIES','Межрыночные коэффициенты',cross)

    def quarter_end(a):
        a=a.copy()
        a.index=pd.DatetimeIndex(a.index).to_period('Q').to_timestamp(how='end').normalize()
        return a

    equity=g('BOGZ1LM883164105Q')/1000
    quarterly_margin=margin[margin.index.month.isin([3,6,9,12])]/1000
    section('leverage','MACRO / USA','Кредитное плечо и оценка рынка',[
        monthly_growth('margin-yoy','Маржинальный долг · YoY','FINRA_MARGIN',12),
        metric('margin-gdp','Маржинальный долг / ВВП',100*ratio(quarter_end(quarterly_margin),quarter_end(g('GDP'))),
               ['FINRA_MARGIN','GDP'],'FINRA за последний месяц квартала / номинальный ВВП SAAR × 100',cadence='quarter'),
        metric('equity-gdp','Стоимость акций США / ВВП',100*ratio(equity,g('GDP')),
               ['BOGZ1LM883164105Q','GDP'],'Z.1 · акции всех внутренних секторов, включая непубличные / ВВП SAAR × 100',cadence='quarter'),
        metric('profits-gdp','Прибыль корпораций / ВВП',100*ratio(g('CP'),g('GDP')),
               ['CP','GDP'],'Прибыль после налогов / номинальный ВВП × 100',cadence='quarter'),
        p('corp-leverage','Долг нефинансовых корпораций / стоимость акций','NCBCMDPMVCE','%'),
        p('sloos','SLOOS · банки, ужесточившие условия, нетто','DRTSCILM','%'),
    ],'SLOOS охватывает кредиты крупным и средним компаниям. Оценка стоимости акций по Z.1 включает непубличные компании.')
    section('macro-pulse','MACRO / USA','Ликвидность и деловая активность',[
        p('reserves','Резервы банков в ФРС','WRESBAL','млрд $',.001),
        transformed('fed-yoy','Баланс ФРС · YoY','WALCL',52),
        p('gdpnow','GDPNow · оценка роста ВВП, SAAR','GDPNOW','%'),
        p('cfnai','Индекс активности ФРБ Чикаго','CFNAI'),
        p('tdsp','Обслуживание долга / доход домохозяйств','TDSP','%'),
        p('consumer-late','Просрочки по потребительским кредитам','DRCLACBS','%'),
    ])
    section('labor-flows','MACRO / USA','Рынок труда · потоки',[
        p('quits','Увольнения по собственному желанию · доля','JTSQUR','%'),
        p('layoffs','Увольнения по инициативе работодателя','JTSLDL','тыс.'),
        metric('vacancies-unemp','Вакансии на одного безработного',ratio(g('JTSJOL'),g('UNEMPLOY')),
               ['JTSJOL','UNEMPLOY'],'Вакансии JOLTS / число безработных за тот же месяц','','month'),
    ])
    spx=g('SPX').dropna()
    realized=np.log(spx.where(spx.gt(0))).diff().rolling(21).std()*np.sqrt(252)*100
    vix=g('VIXCLS')
    section('market-internals','EQUITIES','Риск и относительная динамика',[
        metric('vix-term','VIX / VIX3M',ratio(vix,g('VXVCLS')),['VIXCLS','VXVCLS'],'Закрытия на общие даты. Выше 1 — ближняя волатильность выше трёхмесячной.',''),
        metric('vol-gap','VIX − волатильность S&P 500',vix-realized,['VIXCLS','SPX'],'VIX минус стандартное отклонение лог-доходностей за 21 сессию × √252 × 100',' п.п.'),
        metric('iwm-spy','Малая капитализация · IWM / SPY',ratio(g('IWM'),g('SPY')),['IWM','SPY'],'Отношение цен закрытия ETF',''),
        metric('qqq-spy','Nasdaq 100 · QQQ / SPY',ratio(g('QQQ'),g('SPY')),['QQQ','SPY'],'Отношение цен закрытия ETF',''),
        metric('spx-dd','S&P 500 · просадка',(ratio(spx,spx.cummax())-1)*100,['SPX'],'Отклонение от максимального закрытия с начала загруженной истории'),
        metric('hy-tlt','Риск кредита · HYG / TLT',ratio(g('HYG'),g('TLT')),['HYG','TLT'],'Отношение цен ETF высокодоходного долга и длинных казначейских облигаций',''),
    ])
    sectors=['XLK','XLF','XLE','XLV','XLI','XLP','XLY','XLU','XLB','XLRE','XLC']
    prices=pd.concat([g(key) for key in sectors],axis=1).dropna()
    breadth=[]
    for window in (20,50,200):
        mean=prices.rolling(window).mean()
        share=prices.gt(mean).mean(axis=1).where(mean.notna().all(axis=1))*100
        breadth.append(metric(f'sectors-{window}',f'Секторы выше SMA {window}',share,sectors,
                              f'Доля 11 ETF секторов США с закрытием выше средней за {window} общих сессий.'))
    section('sector-breadth','EQUITIES','Ширина рынка · 11 секторов',breadth,
            'Каждый из 11 секторов имеет одинаковый вес. Расчёт ведётся на уровне ETF секторов.')

    def composite(pid,title,parts,ids,note,window,cadence):
        aligned=pd.concat(parts,axis=1).dropna()
        ranks=aligned.rolling(window).rank(pct=True)
        scores=ranks.mean(axis=1,skipna=False)*100
        return metric(pid,title,scores,ids,
                      f'{note} Среднее процентильных рангов за {window} общих наблюдений, шкала 0–100. Равные веса.','',cadence)

    section('composites','MACRO / USA','Сводные индексы',[
        composite('reserve-pulse','Ликвидность банков',
                  [g('WRESBAL'),g('WALCL'),-g('WTREGEN')],
                  ['WRESBAL','WALCL','WTREGEN'],'Резервы банков, баланс ФРС и счёт Казначейства с обратным знаком.',104,'week'),
        composite('cycle-pressure','Признаки охлаждения экономики',
                  [g('UNRATE'),-g('CFNAI'),-calendar_change(g('INDPRO'))],
                  ['UNRATE','CFNAI','INDPRO'],'Безработица, обратные ранги CFNAI и годового роста промышленного производства.',60,'month'),
        composite('risk-pressure','Рыночное напряжение',
                  [vix,g('MOVE'),g('BAMLH0A0HYM2'),ratio(vix,g('VXVCLS'))],
                  ['VIXCLS','MOVE','BAMLH0A0HYM2','VXVCLS'],
                  'VIX, MOVE, спред HY и VIX / VIX3M. Выше — больше напряжение.',252,'exact'),
        composite('risk-appetite','Аппетит к риску',
                  [ratio(g('IWM'),g('SPY')),ratio(g('HYG'),g('TLT')),-vix],
                  ['IWM','SPY','HYG','TLT','VIXCLS'],'IWM / SPY, HYG / TLT и VIX с обратным знаком.',252,'exact'),
        composite('consumer-pulse','Состояние потребителя',
                  [calendar_change(g('PCEC96')),calendar_change(g('DSPIC96')),-g('UNRATE')],
                  ['PCEC96','DSPIC96','UNRATE'],'Годовой рост реальных расходов и располагаемых доходов, безработица с обратным знаком.',60,'month'),
        composite('leverage-pulse','Нагрузка и оценка акций',
                  [ratio(quarter_end(quarterly_margin),quarter_end(g('GDP'))),quarter_end(ratio(equity,g('GDP')))],
                  ['FINRA_MARGIN','GDP','BOGZ1LM883164105Q'],'Маржинальный долг / ВВП и рыночная стоимость акций Z.1 / ВВП.',20,'quarter'),
    ],'Экспериментальные индексы показывают положение относительно предыдущих наблюдений. Формулы доступны по кнопке i. Значения не являются вероятностями.')
    order=['MACRO / WORLD','MACRO / USA','FOREX','CRYPTO','COMMODITY','BONDS','EQUITIES']
    return sorted(result,key=lambda w:order.index(w['family']))
