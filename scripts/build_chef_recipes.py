#!/usr/bin/env python3
"""Build src/data/recipes/chefs.txt from the chef recipe imports.

Each file in scripts/chef-import/ holds blocks like:

    ### https://source.example/recipe-url
    servings: 4
    minutes: 60
    meal: dinner
    desc: One-line description in our own words.
    - 4 each chicken breast | 4 chicken supremes, skin on

Ingredient names are mapped to catalog ids by exact id, catalog name, simple
plural forms or scripts/chef-import/synonyms.txt (`name = id`, or `name = skip`).

Only ingredient lists are imported (mapped to catalog ids, with the published
line kept as the preparation note). Methods stay on the source site, which the
recipe links to. Chef, title and source come from scripts/chef-import/index.psv.
"""
import glob, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'scripts/chef-import/index.psv')
OUT = os.path.join(ROOT, 'src/data/recipes/chefs.txt')

# Small herbs and spices often given as sprigs or leaves: grams per item.
EACH_GRAMS = {'thyme': 1, 'rosemary': 1, 'sage': 0.7, 'parsley': 1, 'basil': 0.5, 'dill': 1, 'mint': 0.5,
              'tarragon': 1, 'cilantro': 1, 'chives': 0.3, 'oregano': 1, 'bay-leaves': 0.2, 'cloves': 0.1,
              'cardamom': 0.2, 'vanilla': 2, 'gelatin': 2, 'salt': 0.5, 'anise-seed': 0.5, 'cinnamon': 3, 'ginger': 15, 'pickles': 7, 'scallions': 15, 'mushrooms-cremini': 18, 'white-mushrooms': 18, 'cherry-tomatoes': 17, 'radishes': 5, 'figs': 50, 'dates': 24, 'chorizo': 60, 'crackers': 10, 'pine-nuts': 0.2, 'olives': 4, 'anchovies': 4, 'capers': 0.5, 'lemongrass': 15, 'chiles': 14, 'black-pepper': 0.1, 'saffron': 0.01, 'chestnuts': 10, 'prunes': 10, 'red-onion': 150, 'apricots': 35, 'walnuts': 4, 'almonds': 1.2, 'hazelnuts': 1.5, 'shallots': 40, 'juniper': 0.2}

catalog = json.load(open(os.path.join(ROOT, 'scripts/chef-import/catalog.json'), encoding='utf-8'))
IDS = {c[0] for c in catalog}
UNITS = {c[0]: set(c[2]) for c in catalog}
NAMES = {}
for cid, name, _ in catalog:
    NAMES.setdefault(name.lower(), cid)
    NAMES.setdefault(re.sub(r'\s*\(.*\)', '', name.lower()), cid)
SYN = {}
for line in open(os.path.join(ROOT, 'scripts/chef-import/synonyms.txt'), encoding='utf-8'):
    if '=' in line and not line.startswith('#'):
        k, v = line.split('=', 1)
        SYN[k.strip().lower()] = v.strip()
BAD_SYN = sorted(f'{k} = {v}' for k, v in SYN.items() if v != 'skip' and v not in IDS)
if BAD_SYN:
    sys.exit('synonyms point to unknown catalog ids:\n  ' + '\n  '.join(BAD_SYN))
GENERIC = {'g', 'ml', 'tsp', 'tbsp', 'cup', 'pinch', 'kg', 'oz', 'lb', 'l'}

def to_id(name):
    n = name.lower().strip().rstrip('.')
    for cand in (n, n + 's', n + 'es', n[:-1] + 'ies' if n.endswith('y') else n, n[:-1] if n.endswith('s') else n, n[:-2] if n.endswith('es') else n):
        if cand in SYN:
            return SYN[cand]
        if cand.replace(' ', '-') in IDS:
            return cand.replace(' ', '-')
        if cand in NAMES:
            return NAMES[cand]
    return None

unknown = {}
index = {}
for line in open(INDEX, encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#'):
        continue
    chef, title, source, url = [x.strip() for x in line.split(' | ')]
    index[url] = (chef, title, source)

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('&', 'and')
    s = re.sub(r"['’]", '', s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:70]

# Components found by scripts/ingest/split.py are kept while a recipe's lines are unchanged.
split_rows = {}
if os.path.exists(OUT):
    for b in re.split(r'(?m)^(?=## )', open(OUT, encoding='utf-8').read())[1:]:
        if re.search(r'(?m)^@ ', b):
            split_rows[b[3:].split(' | ')[0]] = [l for l in b.split('\n') if l.startswith(('@ ', '- '))]

out, ids, errors = [], set(), []
for path in sorted(glob.glob(os.path.join(ROOT, 'scripts/chef-import/*.txt'))):
    blocks = re.split(r'^### ', open(path, encoding='utf-8').read(), flags=re.M)[1:]
    for b in blocks:
        lines = [l.strip() for l in b.strip().split('\n') if l.strip()]
        url = lines[0]
        if url not in index:
            errors.append(f'{os.path.basename(path)}: {url} is not in index.psv')
            continue
        chef, title, source = index[url]
        meta = {k: '' for k in ('servings', 'minutes', 'meal', 'desc')}
        rows = []
        for l in lines[1:]:
            m = re.match(r'(servings|minutes|meal|desc):\s*(.*)', l)
            if m:
                meta[m.group(1)] = m.group(2)
            elif l.startswith('- '):
                main, _, orig = l[2:].partition('|')
                parts = main.split()
                if len(parts) < 3:
                    errors.append(f'{url}: bad line {l}')
                    continue
                qty, unit, name = parts[0], parts[1], ' '.join(parts[2:])
                try:
                    float(qty)
                except ValueError:
                    errors.append(f'{url}: bad quantity {l}')
                    continue
                iid = to_id(name)
                if iid == 'skip':
                    continue
                if not iid:
                    unknown.setdefault(name.lower(), url)
                    continue
                if (iid.endswith('-oil') or iid == 'ghee') and re.search(r'\bfor (deep[- ])?fry|to fry|for frying|for shallow', orig, re.I):
                    qty, unit = '3', 'tbsp'  # frying oil: count roughly what is absorbed
                if unit == 'clove' and iid != 'garlic':
                    unit = 'each'
                if unit == 'each' and 'each' not in UNITS[iid]:
                    for alt in ('fillet', 'slice', 'can', 'block', 'head', 'bunch'):
                        if alt in UNITS[iid]:
                            unit = alt
                            break
                if unit not in GENERIC and unit not in UNITS[iid]:
                    if iid.endswith('-oil') or iid == 'ghee':
                        qty, unit = '2', 'tbsp'  # oil "for frying": count what is absorbed
                    elif iid in EACH_GRAMS:
                        qty, unit = str(round(float(qty) * EACH_GRAMS[iid], 2)), 'g'
                    else:
                        unknown.setdefault(f'UNIT {unit} for {iid}', url)
                        continue
                rows.append(f'- {qty} {unit} {iid} | {orig.strip().replace("|", "/")}')
        rid = slug(f'{chef} {title}')
        n = 2
        while rid in ids:
            rid = f'{slug(chef + " " + title)}-{n}'
            n += 1
        ids.add(rid)
        servings = re.sub(r'[^0-9.]', '', meta['servings'].split('-')[0]) or '4'
        minutes = re.sub(r'[^0-9]', '', meta['minutes']) or '45'
        meal = ','.join(m.strip() for m in meta['meal'].split(',') if m.strip()) or 'dinner'
        desc = (meta['desc'] or f'A recipe by {chef}.').replace('|', '/')
        out.append(f'## {rid} | {title.replace("|", "/")} | {servings} | {minutes} | {meal} | | {desc}')
        out.append(f'chef: {chef}')
        out.append(f'citation: {source} | {url}')
        kept = split_rows.get(rid)
        same = kept and {l.split(' | ', 1)[1] for l in kept if l.startswith('- ')} <= {l.split(' | ', 1)[1] for l in rows}
        out.extend(kept if same else rows)
        out.append('')

if unknown:
    errors += [f'unmapped: {k}   ({v})' for k, v in sorted(unknown.items())]
if errors:
    print('\n'.join(errors), file=sys.stderr)
    sys.exit(1)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('# Generated by scripts/build_chef_recipes.py. Ingredients only; methods link to the source.\n\n')
    f.write('\n'.join(out))
print(f'{len(ids)} chef recipes written to {os.path.relpath(OUT, ROOT)}')
