"""Offline regression tests for new calculations and missing source handling."""
import json
import unittest
import tempfile
from pathlib import Path
from unittest.mock import patch
import numpy as np
import pandas as pd
import market
import sources

class MarketTests(unittest.TestCase):
    def test_terminal_candle_audit(self):
        import audit_data
        bar=['2024-01-02',20,24,17,18,150]
        row={'name':'SPX','data':[{'time':bar[0],'value':18}]}
        payload={'generated':'2024-01-03','markets':{'columns':[],'curves':[]},
                 'columns':[{'panels':[{'id':'spx','series':[row]}]}],'candles':{'spx':[bar]}}
        self.assertFalse(audit_data.inspect(payload)['errors'])
        bar[4]=19
        self.assertEqual(audit_data.inspect(payload)['errors'][0]['issue'],'candle_close_mismatch')
        bar[5]=-1
        self.assertEqual(audit_data.inspect(payload)['errors'][0]['issue'],'invalid_ohlcv')
        payload['candles']['spx']=[]
        self.assertEqual(audit_data.inspect(payload)['errors'][0]['issue'],'candle_coverage')

    def test_terminal_uses_only_matching_cached_candles(self):
        days = pd.date_range('2026-01-05',periods=2)
        candles = pd.DataFrame([[50,54,49,53,123],[52,56,50,51,170]],
                               index=days,columns=['open','high','low','close','volume'])
        with patch.object(market,'bars',return_value=candles) as fetch, patch.object(sources,'_log'):
            points=[{'time':'2026-01-05','value':53},{'time':'2026-01-06','value':51}]
            payload={'columns':[{'panels':[{'id':'today-spx','series':[{'data':points}]}]}]}
            extra=market.chart_candles(payload)
            fetch.assert_called_once_with('SPX','^GSPC',cached_only=True)
            self.assertEqual(extra['today-spx'][-1],['2026-01-06',52,56,50,51,170])
            points[-1]['value']=52
            self.assertEqual(market.chart_candles(payload),{})
            points.pop()
            self.assertEqual(len(market.chart_candles(payload)['today-spx']),1)
            points.append({'time':'2026-01-07','value':51})
            self.assertEqual(market.chart_candles(payload),{})
            self.assertEqual(market.chart_candles({}),{})

    def test_invalid_vendor_candle_is_excluded_with_warning(self):
        quote = dict(open=[10, 5], high=[12, 12], low=[9, 9],
                     close=[11, 11], volume=[100, 200])
        payload = {'chart': {'result': [{
            'timestamp': [1793700000, 1793786400],
            'indicators': {'quote': [quote]},
        }]}}
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / 'yahoo_GOLD.json').write_text(json.dumps(payload), encoding='utf-8')
            with patch.object(sources, 'RAW', Path(tmp)), patch.object(sources, 'fetch_yahoo'), patch.object(sources, '_log') as log:
                frame = market.bars('GOLD', 'GC=F')
            self.assertEqual(len(frame), 1)
            self.assertEqual(len(frame.attrs['rejected_dates']), 1)
            self.assertEqual(log.call_args.args[2], 'warning')
            self.assertIn(frame.attrs['rejected_dates'][0],
                          market.price_panel('gold', 'GOLD', frame)['sub'])

    def test_rsi_boundaries(self):
        self.assertEqual(market.rsi(pd.Series(np.arange(40))).iloc[-1],100)
        self.assertEqual(market.rsi(pd.Series(-np.arange(40))).iloc[-1],0)
        self.assertEqual(market.rsi(pd.Series([12.]*40)).iloc[-1],50)

    def test_cot_sort_numeric_deduplicate(self):
        def row(t,n): return dict(report_date_as_yyyy_mm_dd=t,m_money_positions_long_all=str(n),m_money_positions_short_all='5',open_interest_all='50')
        result=market.parse_cot(json.dumps([row('2026-09-22',20),row('2026-09-15',10),row('2026-09-22',30)]))
        self.assertEqual(list(result.long),[10,30])
        self.assertTrue(result.index.is_monotonic_increasing)

    def test_index_uses_only_past_and_handles_constant(self):
        s=pd.Series(np.arange(180,dtype=float))
        self.assertAlmostEqual(market.normalized(s).iloc[-1],100)
        self.assertAlmostEqual(market.normalized(-s).iloc[-1],-100)
        self.assertTrue(market.normalized(pd.Series([5.]*180)).isna().all())
        before=market.normalized(s.iloc[:100])
        pd.testing.assert_series_equal(before,market.normalized(s).iloc[:100])

    def test_missing_data_builds_empty_panels(self):
        empty_bars=pd.DataFrame(columns=['open','high','low','close','volume'],dtype=float)
        empty_cot=pd.DataFrame(columns=['long','short','oi'],dtype=float)
        with patch.object(market,'bars',return_value=empty_bars),patch.object(market,'cot',return_value=empty_cot),patch.object(sources,'fetch_fred',return_value=pd.Series(dtype=float)):
            result=market.build({})
        self.assertEqual(len(result['columns']),2)
        self.assertEqual(len(result['curves']),3)
        self.assertTrue(all(v['value'] is None for c in result['curves'] for v in c['values']))
        json.dumps(result,allow_nan=False)

    def test_offline_never_calls_network(self):
        with patch.object(sources,'OFFLINE',True),patch.object(sources.SESSION,'get') as get:
            with self.assertRaises(sources.HostBlocked): sources._get('https://example.com')
            get.assert_not_called()

if __name__=='__main__': unittest.main()
