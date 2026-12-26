import unittest
import datetime as dt
import json
import sys
from contextlib import redirect_stdout
from io import StringIO
from types import SimpleNamespace
from unittest.mock import patch
import sources
import update_publish as U

class UpdatePublishTests(unittest.TestCase):
    def test_publisher_stops_if_actions_key_found_in_report(self):
        import tempfile
        import package_site
        with tempfile.TemporaryDirectory() as folder, patch.object(package_site, 'ROOT', sources.Path(folder)), \
                patch.dict(package_site.os.environ, FRED_API_KEY='test-placeholder'):
            (package_site.ROOT/'dashboard.html').write_text('safe',encoding='utf-8')
            (package_site.ROOT/'DATA_AUDIT.md').write_text('test-placeholder',encoding='utf-8')
            with self.assertRaises(RuntimeError):
                package_site.main()
            self.assertFalse((package_site.ROOT/'index.html').exists())

    def test_auto_sync_only_allows_fast_forward_with_generated_files(self):
        for path in ['index.html','src/build.py']:
            calls = []
            def fake(*args, **kwargs):
                calls.append(args)
                out = {('branch','--show-current'):'main',
                       ('diff','--name-only','HEAD','origin/main'):path}
                return SimpleNamespace(stdout=out.get(args,''), returncode=int(
                    args == ('merge-base','--is-ancestor','origin/main','HEAD')))
            with patch.object(U,'git',side_effect=fake):
                if path == 'index.html':
                    U.preflight(fetch=True)
                    self.assertIn(('merge','--ff-only','origin/main'),calls)
                else:
                    with self.assertRaises(U.UpdateError):
                        U.preflight(fetch=True)
                    self.assertNotIn(('merge','--ff-only','origin/main'),calls)

    def test_optional_fallback_keeps_date_and_marks_stale(self):
        import history
        def snapshot(date):
            panel = dict(id='sample',allowUnavailable=True,series=[dict(asof=date)])
            return dict(columns=[dict(panels=[panel])],markets=dict(columns=[]))
        old, new = snapshot('2025-01-01'), snapshot(None)
        with patch.object(sources,'_log'):
            history.preserve_optional(old,new)
        self.assertEqual(history.panels(new)['sample']['series'],[dict(asof='2025-01-01',stale=True)])
        self.assertNotIn('stale',history.panels(old)['sample']['series'][0])

    def test_fred_retries_with_start_date_on_timeout(self):
        with patch.object(sources,'_get',side_effect=[sources.requests.Timeout(),'date,DFF\n2001-02-01,3.8']), \
                patch.object(sources,'fred_key',return_value=''), patch.object(sources,'_fresh',return_value=False), \
                patch.object(sources,'_log'), patch.object(sources.Path,'write_text'):
            self.assertEqual(sources.fetch_fred('DFF').tolist(),[3.8])

    def test_market_timeout_collects_only_one_validated_backup(self):
        files={'a.json':'123','b.json':'456','broken.json':'invalid'}
        with patch.object(sources,'USE_BACKUP',True), patch.object(sources,'BACKUP_FILES',None), \
                patch.object(sources,'_get',side_effect=TimeoutError()) as get, \
                patch.object(sources.recovery,'collect',return_value=files) as collect:
            self.assertEqual(sources.download_market('a.json','url',int)[1],123)
            self.assertEqual(sources.download_market('b.json','url',int)[1],456)
            with self.assertRaises(ValueError):
                sources.download_market('broken.json','url',int)
            get.assert_called_once()
            with self.assertRaises(TimeoutError):
                sources.download_market('missing.json','url',int)
            collect.assert_called_once()

    def test_market_offline_never_dispatches_a_workflow(self):
        with patch.object(sources,'OFFLINE',True), patch.object(sources,'USE_BACKUP',True), \
                patch.object(sources.recovery,'collect') as collect:
            with self.assertRaises(sources.HostBlocked):
                sources.download_market('test.json','url',int)
            collect.assert_not_called()

    def test_scheduled_fred_rows_do_not_enter_dashboard_before_their_date(self):
        today = dt.date.today()
        yesterday = (today - dt.timedelta(days=1)).isoformat()
        tomorrow = (today + dt.timedelta(days=1)).isoformat()
        observations = [
            {'date': yesterday, 'value': '3.9'},
            {'date': today.isoformat(), 'value': '3.8'},
            {'date': tomorrow, 'value': '3.7'},
        ]
        api = json.dumps({'observations': observations})
        csv = 'observation_date,IORB\n' + '\n'.join(
            row['date'] + ',' + row['value'] for row in observations
        )
        for response in (api, csv):
            with self.subTest(response=response):
                series = sources._parse_fred('IORB', response)
                self.assertEqual(series.index[-1].date(), today)
                self.assertEqual(series.tolist(), [3.9, 3.8])

    def test_failed_command_displays_stderr_and_reports_step(self):
        console = StringIO()
        with redirect_stdout(console), self.assertRaisesRegex(U.UpdateError, 'Аудит данных.*код 7'):
            U.command([sys.executable, '-c', "import sys; print('row IORB', file=sys.stderr); sys.exit(7)"],
                      step='Аудит данных')
        self.assertIn('row IORB', console.getvalue())

    def test_cache_fallback_stops_publication(self):
        for status,detail in [('cache','сеть упала, старый кэш n=10'),('skip','offline')]:
            with self.assertRaises(U.UpdateError):U.validate_fallbacks({'diagnostics':[{'name':'GDP','status':status,'detail':detail}]})
    def test_regular_cache_is_allowed(self):
        U.validate_fallbacks({'diagnostics':[{'name':'GDP','status':'cache','detail':'n=20'}]})
    def test_unrelated_staged_files_are_not_committed(self):
        def fake(*args,**kwargs):
            output='main\n' if args==('branch','--show-current') else 'src/config.py\n' if args==('diff','--cached','--name-only') else ''
            return SimpleNamespace(stdout=output,returncode=0)
        with patch.object(U,'git',side_effect=fake):
            with self.assertRaises(U.UpdateError):U.preflight()
    def test_wrong_branch_is_not_published(self):
        with patch.object(U,'git',return_value=SimpleNamespace(stdout='checkpoint/test',returncode=0)):
            with self.assertRaises(U.UpdateError):U.preflight()
    def test_build_failure_prevents_git_push(self):
        with patch.object(U,'preflight'),patch.object(U,'prepare',side_effect=U.UpdateError('build failed')),patch.object(U,'publish') as publish:
            self.assertEqual(U.main(['--no-open']),1)
            publish.assert_not_called()
    def test_prepare_only_never_touches_git(self):
        with patch.object(U,'preflight') as preflight,patch.object(U,'prepare') as prepare,patch.object(U,'publish') as publish:
            self.assertEqual(U.main(['--prepare-only','--offline']),0)
            prepare.assert_called_once_with(offline=True)
            preflight.assert_not_called();publish.assert_not_called()
    def test_publish_only_uses_allowlisted_paths(self):
        calls=[]
        def fake(*args,**kwargs):
            calls.append(args)
            return SimpleNamespace(stdout='',returncode=1 if args[:3]==('diff','--cached','--quiet') else 0)
        with patch.object(U,'preflight'),patch.object(U,'git',side_effect=fake):U.publish()
        self.assertIn(('add','--',*U.PUBLIC_FILES),calls)
        commit=next(args for args in calls if args[0]=='commit')
        self.assertIn('--only',commit)
        self.assertEqual(commit[-3:],U.PUBLIC_FILES)
        self.assertEqual(calls[-1],('push','origin','main'))
    def test_no_changes_do_not_make_an_empty_commit(self):
        with patch.object(U,'preflight'),patch.object(U,'git',return_value=SimpleNamespace(stdout='',returncode=0)) as git:
            U.publish()
        self.assertFalse(any(call.args[0]=='commit' for call in git.call_args_list))

if __name__=='__main__':unittest.main()
