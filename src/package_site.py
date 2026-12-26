"""Create the GitHub Pages entry from the verified standalone build."""
from pathlib import Path
import os
ROOT=Path(__file__).resolve().parent.parent

def main():
    page=(ROOT/'dashboard.html').read_text(encoding='utf-8')
    if any(marker in page for marker in ('/*__DATA__*/','/*__RESEARCH__*/','/*__DESK_','/*__TERMINAL_')):
        raise RuntimeError('Dashboard must be built before publication')
    keyfile=ROOT/'fred_key.txt'
    keys=[os.getenv('FRED_API_KEY','').strip()]
    if keyfile.exists():
        keys.extend(line.strip() for line in keyfile.read_text(encoding='utf-8').splitlines() if line.strip() and not line.lstrip().startswith('#'))
    for text in [page,*(p.read_text(encoding='utf-8') for p in (ROOT/'DATA_AUDIT.md',ROOT/'data/audit-report.json') if p.exists())]:
        if any(len(key)>8 and key in text for key in keys):
            raise RuntimeError('Credential detected in release files')
    (ROOT/'index.html').write_text(page,encoding='utf-8')
    print('GitHub Pages entry prepared; credential scan passed.')

if __name__=='__main__':main()
