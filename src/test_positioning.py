import json
import unittest
import positioning as cot


class PositionTests(unittest.TestCase):
    def test_inconsistent_gold_snapshots_block_publication(self):
        import audit_data
        payload = dict(columns=[], generated='example',
                       markets=dict(columns=[],curves=[],cot=[dict(asof='2026-01-05',name='Net',value=5)]),
                       positioning=[dict(code='088691',name='Gold',rows=[['2026-01-05',90,20,15]])])
        self.assertFalse(audit_data.inspect(payload)['errors'])
        payload['markets']['cot'][0]['value']=1
        self.assertEqual(audit_data.inspect(payload)['errors'][0]['issue'],'gold_mismatch')

    def test_validate_contract_dates_and_groups(self):
        for report,(contracts,groups) in cot.REPORTS.items():
            items = [{cot.CODE:code, cot.STAMP:'2023-02-14T00:00:00',cot.OI:'120',
                      **{k:str(i+5) for pair in groups.values() for i,k in enumerate(pair)}}
                     for code in contracts]
            def parse(rows):
                return cot.parse(json.dumps(rows),report)
            row = parse(items)[items[0][cot.CODE]][0]
            self.assertEqual(row,['2023-02-14',120,*([5,6]*len(groups))])
            with self.assertRaises(ValueError):
                parse(items[:-1])
            with self.assertRaises(ValueError):
                parse(items*2)
            items[0][cot.OI]='2'
            with self.assertRaises(ValueError):
                parse(items)
