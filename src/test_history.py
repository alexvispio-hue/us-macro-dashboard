import copy
import tempfile
from pathlib import Path
import unittest
import history

def snapshot(value,date='2026-01-01',generated='before'):
    panel={'id':'p','title':'Panel','series':[{'name':'s','asof':date,'lastRaw':value,'data':[{'time':date,'value':value}]}]}
    return {'generated':generated,'columns':[{'panels':[panel]}],'markets':{'columns':[]}}

class HistoryTests(unittest.TestCase):
    def test_embedded_snapshot_roundtrip_and_legacy(self):
        data=snapshot(1)
        data['text']='</ScRiPt><!--<script> & "цена"'
        blob=history.snapshot_json(data)
        self.assertNotIn('<',blob)
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'index.html'
            for content in [f'const DASH = {blob};',
                            f'<script id="dashboard-data" type="application/json">\n{blob}</script>']:
                path.write_text(content, encoding='utf-8')
                self.assertEqual(history.published_snapshot(path),data)
        with self.assertRaises(ValueError):
            history.snapshot_json({'value':float('nan')})

    def test_new_observation(self):
        result=history.snapshot_change(snapshot(1),snapshot(2,'2026-02-01','after'))
        self.assertEqual(result['rows'][0]['kind'],'Новое наблюдение')
        self.assertEqual(result['rows'][0]['delta'],1)
    def test_same_date_revision(self):
        result=history.snapshot_change(snapshot(1),snapshot(2))
        self.assertEqual(result['rows'][0]['kind'],'Пересчёт / уточнение')
        self.assertEqual(result['rows'][0]['revisions'],1)
    def test_offline_rebuild_keeps_last_meaningful_changes(self):
        previous=snapshot(2)
        previous['changes']={'previous':'a','current':'b','rows':[{'kind':'Новое наблюдение'}]}
        result=history.snapshot_change(previous,snapshot(2))
        self.assertEqual(result,previous['changes'])
    def test_missing_data_is_reported(self):
        current=snapshot(None)
        current['columns'][0]['panels'][0]['series'][0]['data']=[]
        result=history.snapshot_change(snapshot(1),current)
        self.assertEqual(result['rows'][0]['kind'],'Данные недоступны')
    def test_new_row_and_no_mutation(self):
        current=snapshot(1);original=copy.deepcopy(current)
        result=history.snapshot_change(None,current)
        self.assertEqual(result['rows'][0]['kind'],'Добавлен ряд')
        self.assertEqual(current,original)

if __name__=='__main__':unittest.main()
