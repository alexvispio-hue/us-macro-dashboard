"""Fetch public quotes on the GitHub runner. No user keys or local files required."""
import datetime as dt
import json
import time
from pathlib import Path
from urllib.parse import quote

import requests

import catalogue
import config
import market
import sources
import positioning
import briefings


def collect():
    output = Path('backup')
    output.mkdir(exist_ok=True)
    symbols = config.YAHOO | catalogue.YAHOO | {'GOLD': 'GC=F', 'NVDA': 'NVDA'}
    start = int(dt.datetime.fromisoformat(config.START_DATE).timestamp())
    for name, symbol in symbols.items():
        for host in ('query1', 'query2'):
            try:
                url = f'https://{host}.finance.yahoo.com/v8/finance/chart/{quote(symbol)}'
                response = sources.SESSION.get(url, params={
                    'period1': start, 'period2': int(time.time()), 'interval': '1d',
                    'events': 'div,split',
                }, timeout=12)
                response.raise_for_status()
                series = sources._parse_yahoo(name, response.text)
                if len(series) < 2:
                    raise ValueError('Empty history')
                (output / f'yahoo_{name}.json').write_bytes(response.content)
                print(name, series.index[-1].date(), flush=True)
                break
            except (requests.RequestException, KeyError, ValueError, TypeError) as exc:
                print(name, host, exc, flush=True)
        time.sleep(0.35)
    try:
        text = sources._get(market.COT_URL, timeout=25, retries=2)
        frame = market.parse_cot(text)
        (output / 'cot_gold.json').write_text(text, encoding='utf-8')
        print('CFTC', len(frame), frame.index[-1].date())
    except (OSError, ValueError, KeyError, RuntimeError) as exc:
        print('CFTC', exc)
    for report in positioning.REPORTS:
        try:
            data = sources._get(positioning.url(report), timeout=22, retries=2)
            positioning.parse(data, report)
            (output / ('positions_'+report+'.json')).write_text(data, encoding='utf-8')
        except (OSError, ValueError, KeyError, RuntimeError, TypeError) as exc:
            print(report, exc)
    for house, (feed, _) in briefings.FEEDS.items():
        try:
            rows = briefings.fetch(feed)
            (output / briefings.filename(house)).write_text(json.dumps(rows,ensure_ascii=False), encoding='utf-8')
            print('RSS', house, rows[0]['date'])
        except briefings.FEED_ERRORS as exc:
            print('RSS', house, type(exc).__name__)


if __name__ == '__main__':
    collect()
