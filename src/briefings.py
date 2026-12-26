"""Only public RSS metadata is used. Numerical forecasts are curated separately."""
from datetime import date
from email.utils import parsedate_to_datetime
import json
from xml.etree import ElementTree as ET
import sources

FEEDS = {
    'Goldman Sachs': ('https://feeds.megaphone.fm/GLD9218176758',
                       'https://www.goldmansachs.com/insights/goldman-sachs-exchanges'),
    'Morgan Stanley': ('https://rss.art19.com/thoughts-on-the-market',
                        'https://www.morganstanley.com/insights/podcasts/thoughts-on-the-market'),
    'BlackRock': ('https://rss.art19.com/the-bid',
                  'https://www.blackrock.com/us/individual/podcasts/the-bid'),
}


def parse(stream, limit=5):
    rows = []
    for _, item in ET.iterparse(stream, events=('end',)):
        if item.tag != 'item':
            continue
        try:
            stamp = parsedate_to_datetime(item.findtext('pubDate', '')).date()
        except (ValueError, TypeError, OverflowError):
            continue
        title = ' '.join(item.findtext('title','').split())[:240]
        row = dict(date=stamp.isoformat(), title=title)
        if title and stamp <= date.today() and row not in rows:
            rows.append(row)
        if len(rows) == limit:
            break
        item.clear()
    if not rows:
        raise ValueError('нет выпусков с корректной датой')
    return rows


def build(previous):
    result = []
    for house, (feed, page) in FEEDS.items():
        path = sources.RAW / (house.split()[0] + '_briefs.json')
        saved = [r for r in previous if r['house'] == house]
        if path.exists():
            try:
                saved += json.loads(path.read_text(encoding='utf-8'))
            except (OSError, ValueError):
                pass
        fresh = []
        if not sources.OFFLINE and not sources._fresh(path):
            try:
                with sources.SESSION.get(feed, stream=True, timeout=(5, 10)) as response:
                    response.raise_for_status()
                    response.raw.decode_content = True
                    fresh = parse(response.raw)
                path.write_text(json.dumps(fresh, ensure_ascii=False), encoding='utf-8')
                sources._log('RSS', house, 'ok', fresh[0]['date'])
            except (OSError, ValueError, ET.ParseError, sources.requests.RequestException,
                    sources.requests.packages.urllib3.exceptions.HTTPError) as exc:
                sources._log('RSS', house, 'warning', f'Лента не обновилась · {type(exc).__name__}')
        items = sorted({(x['date'], x['title']) for x in saved+fresh}, reverse=True)
        for stamp, title in items[:8]:
            result.append(dict(house=house, url=page, date=stamp, title=title))
    return sorted(result, key=lambda x:x['date'], reverse=True)
