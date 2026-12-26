import datetime
from io import BytesIO
import unittest
from unittest.mock import patch
import briefings


class TestBriefings(unittest.TestCase):
    def test_validate_dates_and_duplicates(self):
        item = '<item><title>A &amp; B</title><pubDate>Tue, 01 Jan 2019 00:01 GMT</pubDate></item>'
        later = item.replace('2019', str(datetime.date.today().year + 1))
        stream = BytesIO(('<rss><channel><item/>'+later+item*2+'</channel></rss>').encode())
        self.assertEqual(briefings.parse(stream),[dict(title='A & B', date='2019-01-01')])

    def test_offline_keeps_published_episode_without_network(self):
        with patch.object(briefings.sources, 'OFFLINE', True), \
                patch.object(briefings.sources.SESSION,'get') as get, \
                patch.object(briefings.sources.Path, 'exists', return_value=False):
            rows=briefings.build([dict(house='BlackRock',title='Saved',date='2024-01-01')])
        self.assertEqual(rows[0]['title'], 'Saved')
        get.assert_not_called()
