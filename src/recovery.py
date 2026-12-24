"""One on-demand, read-only quote collection per online update."""
import json
from pathlib import Path
import re
import subprocess
import tempfile
import time
import uuid

REPO = 'alexvispio-hue/us-macro-dashboard'


def github(*args, timeout=40):
    result = subprocess.run(['gh', *args, '--repo', REPO], capture_output=True,
                            encoding='utf-8', errors='replace', timeout=timeout)
    if result.returncode:
        raise RuntimeError(result.stderr.strip()[:300])
    return result.stdout.strip()


def download(run_id):
    with tempfile.TemporaryDirectory() as folder:
        github('run', 'download', run_id, '--name', 'market-data', '--dir', folder, timeout=120)
        return {file.name: file.read_text(encoding='utf-8') for file in Path(folder).glob('*.json')}


def collect():
    print('Проверяю резервную загрузку через GitHub Actions…', flush=True)
    try:
        url = github('workflow', 'run', 'market-data.yml', '--ref', 'main',
                     '-f', 'batch=' + uuid.uuid4().hex)
        match = re.search(r'/actions/runs/(\d+)', url)
        if not match:
            raise RuntimeError('Не получен номер запуска. Проверьте версию GitHub CLI.')
        run_id = match.group(1)
        print('Резервная загрузка · ' + url, flush=True)
        deadline = time.monotonic() + 420
        while time.monotonic() < deadline:
            time.sleep(8)
            run = json.loads(github('run', 'view', run_id, '--json', 'status,conclusion'))
            if run['status'] != 'completed':
                continue
            if run['conclusion'] != 'success':
                raise RuntimeError('GitHub Actions · ' + run['conclusion'])
            files = download(run_id)
            print(f'Получено файлов от GitHub Actions: {len(files)}', flush=True)
            return files
        raise RuntimeError('Истекло время ожидания GitHub Actions')
    except (OSError, RuntimeError, subprocess.TimeoutExpired, ValueError) as exc:
        print(f'Резервная загрузка недоступна · {exc}', flush=True)
        return {}
