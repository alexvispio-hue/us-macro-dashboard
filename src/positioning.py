"""Weekly futures only. The two CFTC reports have different participant groups."""
from datetime import date
import json
from urllib.parse import urlencode

import sources

CODE = 'cftc_contract_market_code'
STAMP = 'report_date_as_yyyy_mm_dd'
OI = 'open_interest_all'
REPORTS = {
    'gpe5-46if': (
        {'13874A':'E-mini S&P 500','209742':'E-mini Nasdaq 100','239742':'E-mini Russell 2000',
         '043602':'10-летние T-Notes','098662':'Индекс доллара','133741':'Bitcoin CME'},
        {'Leveraged Funds':('lev_money_positions_long','lev_money_positions_short'),
         'Asset Managers':('asset_mgr_positions_long','asset_mgr_positions_short')}),
    '72hh-3qpy': (
        {'067651':'Нефть WTI','084691':'Серебро','085692':'Медь','088691':'Золото'},
        {'Managed Money':('m_money_positions_long_all','m_money_positions_short_all')})
}


def url(report):
    contracts, groups = REPORTS[report]
    fields = [CODE, STAMP, OI, *(name for pair in groups.values() for name in pair)]
    codes = ','.join(f"'{code}'" for code in contracts)
    query = {'$select':','.join(fields),'$where':f"{CODE} in ({codes}) AND {STAMP} >= '2015-01-01'",
             '$order':STAMP+','+CODE,'$limit':50000}
    return 'https://publicreporting.cftc.gov/resource/'+report+'.json?'+urlencode(query)


def parse(text, report):
    contracts, groups = REPORTS[report]
    history = {code:[] for code in contracts}
    for item in json.loads(text):
        code = item[CODE]
        day = date.fromisoformat(item[STAMP][:10])
        oi = int(item[OI])
        counts = [int(item[name]) for pair in groups.values() for name in pair]
        if day > date.today() or oi <= 0 or min(counts) < 0 or max(counts) > oi:
            raise ValueError(f'Некорректные позиции {code} за {day}')
        rows = history[code]
        if rows and rows[-1][0] >= day.isoformat():
            raise ValueError(f'Нарушена последовательность отчётов {code}')
        rows.append([day.isoformat(),oi,*counts])
    if not all(history.values()):
        raise ValueError('Не все контракты получены')
    return history


def build(previous):
    output = []
    for report, (contracts, groups) in REPORTS.items():
        path = sources.RAW / ('positions_'+report+'.json')
        history = {}
        try:
            if sources.OFFLINE or sources._fresh(path):
                history = parse(path.read_text(encoding='utf-8'), report)
            else:
                text, history, _ = sources.download_market(
                    path.name, url(report), lambda s:parse(s,report), timeout=22)
                pending = path.with_suffix('.tmp')
                pending.write_text(text, encoding='utf-8')
                pending.replace(path)
            sources._log('CFTC',report,'ok',f'Контрактов {len(history)}')
        except (OSError, RuntimeError, TypeError, KeyError, ValueError, IndexError) as exc:
            sources._log('CFTC',report,'warning',f'Недоступно обновление позиций · {exc}')
            if path.exists():
                try:
                    history = parse(path.read_text(encoding='utf-8'),report)
                except (OSError, TypeError, ValueError, KeyError, IndexError):
                    pass
        for code, name in contracts.items():
            prior = next((p['rows'] for p in previous if p['code']==code),[])
            rows = history.get(code, [])
            if prior and (not rows or rows[-1][0] < prior[-1][0]):
                rows = prior
                sources._log('CFTC',code,'warning',f'Сохранён отчёт за {rows[-1][0]}')
            output.append(dict(report=report, code=code, name=name, groups=list(groups), rows=rows))
    return output
