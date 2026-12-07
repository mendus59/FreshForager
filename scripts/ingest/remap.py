#!/usr/bin/env python3
"""Drop bad auto-added ingredients and re-map the imported recipe lines that used them.

Usage: python3 scripts/ingest/remap.py ID [ID ...]

Removes each ID from auto-ingredients.txt, then maps every imported recipe line that used
it again from its original text (rules.txt / names.txt should cover it by now). A recipe
whose line still doesn't map is removed and listed in state/unmapped.tsv, so the importer
retries it once the name matches. usda.js is rebuilt first.
"""
import os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ingest, usda_auto  # noqa: E402


def main(drop):
    drop = set(drop)
    if os.path.exists(usda_auto.AUTO_FILE):
        lines = open(usda_auto.AUTO_FILE, encoding='utf-8').readlines()
        keep = [l for l in lines if l.startswith('#') or l.split('|')[0] not in drop]
        open(usda_auto.AUTO_FILE, 'w', encoding='utf-8').writelines(keep)
        print(f'removed {len(lines) - len(keep)} rows from auto-ingredients.txt')
    # rebuild usda.js so the catalog no longer has the dropped ids
    subprocess.run([sys.executable, os.path.join(os.path.dirname(HERE), 'build_usda.py')], check=True)
    conv = ingest.Converter({'autoAddIngredients': False})
    assert not drop & conv.mapper.ids, 'dropped ids are still in the catalog'
    unmapped = ingest.load_unmapped()
    for fn in sorted(os.listdir(ingest.OUT_DIR)):
        path = os.path.join(ingest.OUT_DIR, fn)
        blocks = re.split(r'(?m)^(?=## )', open(path, encoding='utf-8').read())
        out, changed, removed = [blocks[0]], 0, 0
        for b in blocks[1:]:
            rows = b.split('\n')
            url = next((r.split('|', 1)[1].strip() for r in rows if r.startswith('citation:')), '')
            new, bad = [], []
            for r in rows:
                m = re.match(r'- \S+ \S+ (\S+) \| (.*)$', r)
                if m and m.group(1) in drop:
                    got, problems = conv.ingredient_rows([m.group(2)])
                    bad += problems
                    new += [f'- {ingest.fmt_qty(q)} {u} {iid} | {line}' for iid, q, u, line in got]
                    changed += 1
                else:
                    new.append(r)
            if bad:
                removed += 1
                unmapped[url] = sorted(set(bad))
                continue
            out.append('\n'.join(new))
        open(path, 'w', encoding='utf-8').write(''.join(out))
        if changed:
            print(f'{fn}: re-mapped {changed} lines, removed {removed} recipes')
    ingest.save_unmapped(unmapped)


if __name__ == '__main__':
    main(sys.argv[1:])
