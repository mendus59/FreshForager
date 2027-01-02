#!/usr/bin/env python3
"""Split stored recipes into components (dough, sauce, toppings).

Imported and chef recipes were stored as one ingredient list. This reads each recipe's source
page once more, finds the headings in its recipe card and writes the components into the recipe
files as `@` lines (see src/data/recipes/parse.js). Amounts and catalog matches don't change.
The splitting itself is the app's own code (src/lib/webRecipe.js, run through split.js).

state/split.tsv remembers every page checked, so a run that stops early carries on next time.
A site that refuses the importer (HTTP 403) is left alone; its recipes are split only when
their stored lines name the parts ("FROSTING:", "1 recipe pie pastry").

Usage: python3 scripts/ingest/split.py [--max-minutes N] [--limit N]
The importer calls run() for the recipes it adds.
"""
import argparse, datetime as dt, json, os, re, subprocess, tempfile, threading, time, urllib.parse
import urllib.error
from collections import Counter, defaultdict

import ingest

STATE = os.path.join(ingest.HERE, 'state', 'split.tsv')  # url <tab> split | single | http-… <tab> date
CHEFS = os.path.join(ingest.ROOT, 'src', 'data', 'recipes', 'chefs.txt')
REFUSED = 8  # pages a site may refuse before it is left alone


def files():
    return [os.path.join(ingest.OUT_DIR, f) for f in sorted(os.listdir(ingest.OUT_DIR)) if f.endswith('.txt')] + [CHEFS]


def host(url):
    return urllib.parse.urlsplit(url).netloc


def load_state():
    if not os.path.exists(STATE):
        return {}
    rows = (l.rstrip('\n').split('\t') for l in open(STATE, encoding='utf-8'))
    return {r[0]: r[1] for r in rows if len(r) >= 2}


def record(rows):
    with open(STATE, 'a', encoding='utf-8') as f:
        for url, status in rows:
            f.write(f'{url}\t{status}\t{dt.date.today().isoformat()}\n')


def run(pages, offline=()):
    """Splits recipes given {url: html file}, and `offline` urls from their stored lines alone.
    Returns the urls that were split and records the pages as checked."""
    if not pages and not offline:
        return set()
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['npx', 'vite', 'build', '--ssr', 'scripts/ingest/split.js', '--outDir', tmp, '--emptyOutDir',
                        '--logLevel', 'warn'], cwd=ingest.ROOT, check=True)
        # the bundle is an ES module outside the repository
        os.rename(os.path.join(tmp, 'split.js'), os.path.join(tmp, 'split.mjs'))
        jobs = os.path.join(tmp, 'jobs.json')
        json.dump({'files': files(), 'pages': pages, 'offline': list(offline)}, open(jobs, 'w', encoding='utf-8'))
        out = subprocess.check_output(['node', os.path.join(tmp, 'split.mjs'), jobs], cwd=ingest.ROOT)
    done = set(json.loads(out.decode().strip().split('\n')[-1])['split'])
    record((u, 'split' if u in done else 'single') for u in pages)
    return done


def unsplit_urls():
    urls = []
    for path in files():
        for b in re.split(r'(?m)^(?=## )', open(path, encoding='utf-8').read())[1:]:
            m = re.search(r'(?m)^citation:.*\| (https?://\S+)', b)
            if m and not re.search(r'(?m)^@ ', b):
                urls.append(m.group(1))
    return list(dict.fromkeys(urls))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max-minutes', type=float, default=60)
    ap.add_argument('--limit', type=int, default=0, help='pages per site at most (0: no limit)')
    args = ap.parse_args()
    cfg = json.load(open(ingest.CONFIG, encoding='utf-8'))
    state, started = load_state(), time.time()
    refused = Counter(host(u) for u, s in state.items() if s == 'http-403')
    by_host = defaultdict(list)
    urls = unsplit_urls()
    for u in urls:
        if u not in state and refused[host(u)] < REFUSED:
            by_host[host(u)].append(u)
    pages, failed, lock = {}, [], threading.Lock()

    with tempfile.TemporaryDirectory() as tmp:
        def read(h, todo):  # one thread and one Fetcher per site, so each site keeps its own pace
            fetcher = ingest.Fetcher(cfg.get('delaySeconds', 1.0))
            got = 0
            for n, url in enumerate(todo[:args.limit or None]):
                if fetcher.is_blocked(url) or (time.time() - started) / 60 > args.max_minutes:
                    break
                status = None
                try:
                    if fetcher.allowed(url):
                        path = os.path.join(tmp, f'{h}-{n}.html')
                        with open(path, 'w', encoding='utf-8') as f:
                            f.write(fetcher.get(url))
                    else:
                        status = 'robots'
                except urllib.error.HTTPError as e:
                    status = f'http-{e.code}'
                except Exception:
                    status = 'error'
                if status != 'robots':
                    fetcher.note(url, not status, status or '')
                with lock:
                    if status:
                        failed.append((url, status))
                    else:
                        pages[url] = path
                        got += 1
            ingest.log(f'{h}: read {got} of {len(todo)} pages{", stopped early" if fetcher.is_blocked(todo[0]) else ""}')

        threads = [threading.Thread(target=read, args=i) for i in by_host.items()]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        # network errors and rate limits are tried again next time
        record((u, s) for u, s in failed if s not in ('error', 'http-429') and not s.startswith('http-5'))
        refused.update(host(u) for u, s in failed if s == 'http-403')
        gone = {u for u, s in {**state, **dict(failed)}.items() if s in ('http-403', 'http-404', 'http-410', 'robots')}
        offline = [u for u in urls if u not in pages and (u in gone or refused[host(u)] >= REFUSED)]
        done = run(pages, offline)
    ingest.log(json.dumps({
        'pagesRead': len(pages), 'splitFromPage': len(done & set(pages)), 'splitFromStoredLines': len(done - set(pages)),
        'bySite': dict(Counter(host(u) for u in done)), 'failed': dict(Counter(f'{host(u)} {s}' for u, s in failed)),
        'stillToRead': sum(1 for u in urls if u not in pages and u not in gone and u not in state and refused[host(u)] < REFUSED),
    }, indent=1))
    gh_out = os.environ.get('GITHUB_OUTPUT')
    if gh_out:
        with open(gh_out, 'a') as f:
            f.write(f'split={len(done)}\n')


if __name__ == '__main__':
    main()
