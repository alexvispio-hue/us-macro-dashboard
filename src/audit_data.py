"""Audit the published snapshot without contacting sources or revealing API keys."""
import datetime as dt
import json
import math
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parent.parent

def inspect(payload):
    panels={}
    for col in payload['columns']+payload['markets']['columns']+[c for w in payload.get('workspaces',[]) for c in w['columns']]:
        for panel in col['panels']:panels[panel['id']]=panel
    errors=[];stale=[];unavailable=[];series_count=0;points=0
    today=dt.date.today().isoformat()
    for pid,panel in panels.items():
        for row in panel['series']:
            series_count+=1
            data=row.get('data',[]);points+=len(data)
            key={'panel':pid,'series':row['name']}
            times=[d['time'] for d in data]
            if not data:
                (unavailable if panel.get('allowUnavailable') else errors).append({**key,'issue':'empty'})
            if times!=sorted(set(times)):errors.append({**key,'issue':'dates_unsorted_or_duplicated'})
            if times and times[-1]>today:errors.append({**key,'issue':'future_observation','date':times[-1]})
            if any(not math.isfinite(v) for d in data for v in d.values() if isinstance(v,(int,float))):errors.append({**key,'issue':'non_finite_value'})
            if row.get('stale'):stale.append({**key,'asof':row.get('asof')})
            if data and row.get('lastRaw') is not None:
                last=data[-1].get('value',data[-1].get('close'))
                if abs(last-row['lastRaw'])>.001:errors.append({**key,'issue':'last_value_mismatch'})
            if any('open' in d and not (d['low']<=d['open']<=d['high'] and d['low']<=d['close']<=d['high'] and d.get('volume',0)>=0) for d in data):errors.append({**key,'issue':'invalid_ohlcv'})
    for pid,bars in payload.get('candles',{}).items():
        key={'panel':pid,'series':'OHLCV'}
        quotes=panels[pid]['series'][0]['data'] if pid in panels else []
        if not quotes or len(bars)!=len(quotes):
            errors.append({**key,'issue':'candle_coverage'})
            continue
        for bar,quote in zip(bars,quotes):
            if (len(bar)!=6 or not all(isinstance(v,(float,int)) and math.isfinite(v) for v in bar[1:])
                    or not (bar[3]<=bar[1]<=bar[2] and bar[3]<=bar[4]<=bar[2] and bar[5]>=0)):
                errors.append({**key,'issue':'invalid_ohlcv','date':quote['time']})
                break
            if bar[0]!=quote['time'] or abs(bar[4]-quote['value'])>.0001:
                errors.append({**key,'issue':'candle_close_mismatch','date':quote['time']})
                break
    for name,rows in payload.get('study',{}).items():
        key = dict(panel='study',series=name)
        dates=[r['time'] for r in rows]
        if not dates:
            errors.append({**key,'issue':'empty'})
        elif dates!=sorted(set(dates)):
            errors.append({**key,'issue':'dates_unsorted_or_duplicated'})
        elif dates[-1]>today:
            errors.append({**key,'issue':'future_observation','date':dates[-1]})
        if any(not math.isfinite(r['value']) for r in rows):
            errors.append({**key,'issue':'non_finite_value'})
    for contract in payload.get('positioning',[]):
        key = dict(panel='positions',series=contract['name'])
        rows=contract['rows']
        if not rows:
            unavailable.append({**key,'issue':'empty'})
            continue
        if dt.date.today() - dt.date.fromisoformat(rows[-1][0]) > dt.timedelta(days=15):
            stale.append({**key,'asof':rows[-1][0]})
        if contract['code']=='088691':
            by_date={r[0]:r for r in rows}
            for entry in payload['markets'].get('cot',[]):
                row=by_date.get(entry['asof'])
                if row and entry['value']!={'Long':row[2],'Short':row[3],'Net':row[2]-row[3]}[entry['name']]:
                    errors.append({**key,'issue':'gold_mismatch','date':row[0]})
    failed=[{'kind':d['kind'],'name':d['name'],'status':d['status']} for d in payload.get('diagnostics',[]) if d['status'] in ('fail','skip')]
    missing_curve=[{'curve':c['name'],'tenor':v['tenor']} for c in payload['markets']['curves'] for v in c['values'] if v['value'] is None]
    warnings=[d for d in payload.get('diagnostics',[]) if d['status']=='warning']
    return dict(generated=payload['generated'],panels=len(panels),series=series_count,points=points,errors=errors,stale=stale,unavailable=unavailable,source_failures=failed,source_warnings=warnings,missing_curve_points=missing_curve)

def main():
    payload=json.loads((ROOT/'data/dashboard.json').read_text(encoding='utf-8'))
    report=inspect(payload)
    (ROOT/'data/audit-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    lines=['# Проверка дашборда',f"Сборка от {report['generated']}",'',
           f"Проверено {report['panels']} панелей, {report['series']} рядов и {report['points']} точек.",
           f"Ошибок данных — {len(report['errors'])}. Ошибок загрузки — {len(report['source_failures'])}. "
           f"Пропусков на кривой доходности — {len(report['missing_curve_points'])}.",'',
           'Аудит проверяет полноту рядов, порядок дат, конечность значений, сводки и свечи OHLCV. '
           'Для золота сравниваются позиции в двух представлениях CFTC за общую дату. '
           'Проверка не подтверждает точность каждого значения у поставщика.','','## Свежесть','']
    lines+=['| Панель | Ряд | Последнее наблюдение |','|---|---|---|']
    lines += [f"| {r['panel']} | {r['series']} | {r['asof']} |" for r in report['stale']]
    lines += ['','## Дополнительные данные','',
              f"Выпусков инвестдомов — {len(payload.get('briefings', []))}.",
              f"Контрактов CFTC с историей — {sum(bool(c['rows']) for c in payload.get('positioning', []))}.",'']
    for name,rows in payload.get('study',{}).items():
        if rows:
            lines.append(f"- {name} · {len(rows)} наблюдений с {rows[0]['time']} по {rows[-1]['time']}")
    lines.append('')
    if report['source_warnings']:
        lines += ['## Предупреждения поставщиков', '']
        lines += [f"- {d['name']}. {d['detail']}" for d in report['source_warnings']]
        lines += ['']
    if report['unavailable']:
        lines += ['## Недоступные ряды', '']
        lines += [f"- {r['panel']} · {r['series']}" for r in report['unavailable']]
        lines += ['']
    if report['errors']:lines+=['## Ошибки',json.dumps(report['errors'],ensure_ascii=False,indent=2)]
    (ROOT/'DATA_AUDIT.md').write_text('\n'.join(lines),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=True,indent=2))
    issue_names = {
        'gold_mismatch': 'данные о позициях по золоту расходятся',
        'empty': 'пустой ряд',
        'dates_unsorted_or_duplicated': 'нарушен порядок дат или есть дубликаты',
        'future_observation': 'наблюдение с будущей датой',
        'non_finite_value': 'неконечное значение',
        'last_value_mismatch': 'последнее значение ряда не совпадает со сводкой',
        'invalid_ohlcv': 'противоречивые данные свечей или объёма',
    }
    for finding in report['errors']:
        date = f" ({finding['date']})" if 'date' in finding else ''
        issue = issue_names[finding['issue']]
        print(f"Данные: {finding['series']} · {issue}{date}", file=sys.stderr)
    for finding in report['source_failures']:
        print(f"Загрузка: {finding['kind']} · {finding['name']} · {finding['status']}", file=sys.stderr)
    for finding in report['missing_curve_points']:
        print(f"Кривая доходности: {finding['curve']} · нет данных для {finding['tenor']}", file=sys.stderr)
    return bool(report['errors'] or report['source_failures'] or report['missing_curve_points'])

if __name__=='__main__':raise SystemExit(main())
