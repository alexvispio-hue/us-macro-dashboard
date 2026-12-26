"""Only public RSS metadata is used. Numerical forecasts are curated separately."""
from datetime import date
from email.utils import parsedate_to_datetime
import json
from xml.etree import ElementTree as ET
from urllib3.exceptions import HTTPError as StreamError
import sources

FEED_ERRORS = (OSError, ValueError, ET.ParseError, StreamError)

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


def filename(house):
    return house.split()[0] + '_briefs.json'


def decode(text):
    items = json.loads(text)
    if not isinstance(items, list) or not items or len(items)>8:
        raise ValueError('Некорректная лента')
    for row in items:
        if (not isinstance(row,dict) or not isinstance(row.get('date'),str)
                or not isinstance(row.get('title'),str) or not 1<=len(row['title'].strip())<=240
                or date.fromisoformat(row['date']) > date.today()):
            raise ValueError('Некорректные данные выпуска')
    return items


def fetch(feed):
    with sources.SESSION.get(feed, stream=True, timeout=(5, 10)) as response:
        response.raise_for_status()
        response.raw.decode_content = True
        return parse(response.raw)


def download(house,feed):
    # Reuse a completed quote backup without triggering a separate remote job.
    backup = (sources.BACKUP_FILES or {}).get(filename(house))
    if backup:
        try:
            return decode(backup), 'GitHub Actions'
        except ValueError:
            pass
    try:
        return fetch(feed), 'RSS'
    except FEED_ERRORS:
        return fetch(feed), 'RSS · повтор'


def build(previous):
    result = []
    for house, (feed, page) in FEEDS.items():
        path = sources.RAW / filename(house)
        saved = [r for r in previous if r['house'] == house]
        cached = []
        if path.exists():
            try:
                cached = decode(path.read_text(encoding='utf-8'))
            except (OSError, ValueError):
                pass
        fresh = []
        if not sources.OFFLINE and (not cached or not sources._fresh(path)):
            try:
                fresh, route = download(house,feed)
                pending = path.with_suffix('.tmp')
                pending.write_text(json.dumps(fresh, ensure_ascii=False), encoding='utf-8')
                pending.replace(path)
                sources._log('RSS', house, 'ok', fresh[0]['date']+' · '+route)
            except FEED_ERRORS as exc:
                sources._log('RSS', house, 'warning', f'Лента не обновилась · {type(exc).__name__}')
        items = sorted({(x['date'], x['title']) for x in saved+cached+fresh}, reverse=True)
        for stamp, title in items[:8]:
            result.append(dict(house=house, url=page, date=stamp, title=title))
    return sorted(result, key=lambda x:x['date'], reverse=True)
