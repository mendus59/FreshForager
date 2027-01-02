#!/usr/bin/env python3
"""Find top-rated recipes on recipe sites and add them to the FreshForager Recipes tab.

Run by .github/workflows/ingest-recipes.yml once a day (and on demand from the app's
Admin page). Standard library only. For each run it:

  1. lists candidate recipe pages: the ranked seed lists in seeds/ first, then each
     enabled site's sitemaps (config.json), skipping pages already seen (state/seen.tsv);
  2. fetches each page politely (robots.txt, one request per host per delaySeconds) and
     reads its schema.org Recipe JSON-LD;
  3. keeps recipes with a rating of at least minRating from at least minRatingCount
     ratings, a full ingredient list and written steps;
  4. maps every ingredient line to a catalog id (mapper.py); a food the catalog does not
     know is added from USDA SR28 when a confident match exists (usda_auto.py), otherwise
     the recipe is skipped and the name is listed in the report;
  Sites with "mode": "link" (small sites Patrick trusts, e.g. foraging blogs) are read from
     their recipe index pages and sitemaps; any recipe found there is kept, whatever its rating,
     and its method links to the source page instead of being copied. Recipes written inline in
     a blog post (no schema.org data) are read from the post's ingredient lines.
  5. appends the recipe to src/data/recipes/imported/<site>.txt with a link to the source,
     and writes reports/latest.json plus a line in reports/history.jsonl.

Usage: python3 scripts/ingest/ingest.py [--count N] [--max-fetches N] [--site KEY] [--dry-run]
The catalog is read from `node scripts/ingest/dump_catalog.mjs`, which the script runs itself.
"""
import argparse, datetime as dt, gzip, html, json, os, random, re, subprocess, sys, tempfile, time, unicodedata
import urllib.error, urllib.parse, urllib.request, urllib.robotparser
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from lineparse import normalize, parse_item  # noqa: E402
from mapper import Mapper  # noqa: E402
import usda_auto  # noqa: E402

CONFIG = os.path.join(HERE, 'config.json')
SEEN = os.path.join(HERE, 'state', 'seen.tsv')
UNMAPPED = os.path.join(HERE, 'state', 'unmapped.tsv')
PENDING_DIR = os.path.join(HERE, 'state', 'pending')        # <site>.txt: pages found but not checked yet
SITEMAP_CACHE = os.path.join(HERE, 'state', 'sitemaps.json')  # sitemap url -> lastmod / date read
SITEMAP_REFRESH_DAYS = 7  # sitemaps without <lastmod> are read again after this many days  # url <tab> ingredient names it could not match
REPORTS = os.path.join(HERE, 'reports')
NEEDED = os.path.join(REPORTS, 'ingredients-needed.json')  # shown on the Admin page
OUT_DIR = os.path.join(ROOT, 'src', 'data', 'recipes', 'imported')
UA = 'FreshForagerRecipeBot/1.0 (+https://github.com/mendus59/FreshForager)'

GENERIC_UNITS = {'g', 'ml', 'cup', 'tbsp', 'tsp', 'pinch'}
PACKAGE_GRAMS = {'can': 425, 'package': 225, 'pkg': 225, 'jar': 450, 'box': 450, 'bag': 450, 'container': 450,
                 'bottle': 355, 'envelope': 28, 'packet': 28, 'carton': 950}
# Grams per piece for foods often counted ("2 sprigs thyme"), when the catalog has no `each`.
EACH_GRAMS = {'thyme': 1, 'rosemary': 1, 'sage': 0.7, 'parsley': 1, 'basil': 0.5, 'dill': 1, 'mint': 0.5, 'tarragon': 1,
              'cilantro': 1, 'chives': 0.3, 'oregano': 1, 'bay-leaves': 0.2, 'cloves': 0.1, 'cardamom': 0.2, 'vanilla': 2,
              'flavoring': 2, 'gelatin': 7, 'salt': 0.5, 'anise-seed': 0.5, 'cinnamon': 3, 'ginger': 15, 'pickles': 35,
              'scallions': 15, 'white-mushrooms': 18, 'mushrooms-cremini': 18, 'cherry-tomatoes': 17, 'radishes': 5,
              'figs': 50, 'dates': 24, 'chorizo': 60, 'crackers': 4, 'cookies': 10, 'graham-crackers': 7, 'olives': 4,
              'anchovies': 4, 'capers': 0.5, 'lemongrass': 15, 'chiles': 14, 'black-pepper': 0.1, 'saffron': 0.01,
              'chestnuts': 10, 'prunes': 10, 'apricots': 35, 'walnuts': 4, 'almonds': 1.2, 'hazelnuts': 1.5, 'pecans': 2,
              'shallots': 40, 'celery': 40, 'carrots': 60, 'strawberries': 12, 'marshmallows': 7, 'candy': 6,
              'white-bread': 30, 'flour-tortillas': 45, 'corn-tortillas': 26, 'pie-crust': 230, 'bacon': 28, 'ham': 28,
              'pepperoni': 2, 'salami': 10, 'smoked-sausage': 75, 'italian-sausage': 100, 'chicken-wings': 35,
              'chicken-drumsticks': 110, 'chicken-thigh': 130, 'shrimp': 15, 'scallops': 30, 'clams': 15, 'mussels': 20,
              'oysters': 25, 'pork-chops': 200, 'lamb-chops': 110, 'steak': 225, 'salmon': 170, 'cod': 170,
              'tilapia': 116, 'wonton-wrappers': 8, 'pita': 60, 'bagels': 105, 'english-muffins': 57, 'eggs': 50,
              'egg-whites': 33, 'lettuce': 10, 'romaine': 10, 'cabbage': 900, 'kale': 15, 'chard': 15, 'collard-greens': 20,
              'spinach': 5, 'butter': 113, 'cream-cheese': 225, 'american-cheese': 21, 'swiss-cheese': 28, 'provolone': 28,
              'cheddar': 28, 'mozzarella': 28, 'cooking-spray': 0.3, 'water': 30, 'ice-cream': 70, 'tofu': 400,
              'chocolate-chips': 1, 'milk-chocolate': 5, 'dark-chocolate': 10, 'white-chocolate': 10, 'jalapeno': 14,
              'chicken-bouillon': 4, 'beef-broth': 4, 'lime': 67, 'lemon': 58, 'orange': 130, 'kiwi': 70, 'peaches': 150}
CATEGORY_EACH = {'vegetable': 120, 'fruit': 120, 'herb': 1, 'protein': 150, 'seafood': 150, 'grain': 30, 'dairy': 30,
                 'nut': 2, 'legume': 100, 'pantry': 15, 'mushroom': 18}
TO_TASTE_TSP = {'salt', 'black-pepper', 'spice-blend', 'cayenne', 'chili-flakes', 'chili-powder', 'paprika',
                'garlic-powder', 'onion-powder', 'nutmeg', 'cinnamon', 'cumin'}

MEALS = [
    ('drink', r'\b(?:drinks?|cocktails?|beverages?|smoothies?|punch|lemonade|margaritas?|sangria|martinis?|mojitos?|shakes?|latte|cocoa|eggnog|spritz|sours?)\b'),
    ('dessert', r'\b(?:desserts?|cakes?|cookies?|brownies?|pies?|tarts?|cobblers?|crisps?|crumbles?|puddings?|fudge|candy|candies|'
                r'cheesecakes?|cupcakes?|frosting|icing|ice cream|sorbet|truffles?|bars|blondies|macarons?|meringues?|tiramisu|'
                r'mousse|parfaits?|trifle|biscotti|shortbread|baklava|cannoli|donuts?|doughnuts?|churros?|sweet rolls?|cinnamon rolls?)\b'),
    ('breakfast', r'\b(?:breakfast|brunch|pancakes?|waffles?|french toast|oatmeal|granola|muffins?|scones?|omelets?|omelettes?|'
                  r'frittatas?|quiche|eggs benedict|hash browns?|crepes?|porridge|overnight oats|breakfast casserole|bagels?|coffee cake)\b'),
    ('appetizer', r'\b(?:appetizers?|starters?|snacks?|dips?|salsas?|bruschetta|crostini|deviled eggs|wings|nachos|hummus|'
                  r'guacamole|spreads?|bites|poppers|sliders|canap[eé]s?|finger food|party|meatballs)\b'),
    ('side', r'\b(?:side dish(?:es)?|sides?|salads?|slaw|coleslaw|potatoes|mashed|rice pilaf|pilaf|stuffing|dressing|'
             r'roasted vegetables|green beans|corn|biscuits?|rolls?|breads?|cornbread|focaccia|sauces?|gravy|relish|pickles?|'
             r'condiments?|jams?|chutney|vinaigrette|marinades?|rubs?|seasonings?)\b'),
    ('lunch', r'\b(?:lunch|sandwich(?:es)?|wraps?|burgers?|soups?|chowders?|bisques?|panini|quesadillas?|tacos?|burritos?|pizzas?)\b'),
    ('dinner', r'\b(?:dinner|main dish(?:es)?|mains?|entr[eé]es?|casseroles?|stews?|chili|curry|curries|roasts?|lasagna|pasta|'
               r'stir[- ]fry|chicken|beef|pork|lamb|salmon|shrimp|fish|steak|meatloaf|risotto|enchiladas?|pot pie)\b'),
]


# --------------------------------------------------------------------------- utilities

def log(*a):
    print(*a, flush=True)


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('&', 'and')
    s = re.sub(r"['’]", '', s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:70]


def clean_text(s):
    s = html.unescape(html.unescape(str(s or '')))
    s = re.sub(r'<[^>]+>', ' ', s)
    s = s.replace(' ', ' ').replace('|', '/')
    return re.sub(r'\s+', ' ', s).strip()


def iso_minutes(s):
    m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?', str(s or ''))
    if not m or not any(m.groups()):
        return 0
    d, h, mi = (int(x or 0) for x in m.groups())
    return d * 1440 + h * 60 + mi


def fmt_qty(q):
    q = round(float(q), 3)
    return str(int(q)) if q == int(q) else f'{q:g}'


# --------------------------------------------------------------------------- fetching

class Fetcher:
    def __init__(self, delay):
        self.delay = delay
        self.host_delay = {}  # raised by robots.txt Crawl-delay and by 429 responses
        self.last = {}
        self.robots = {}
        self.requests = 0
        self.errors = Counter()
        self.fails = Counter()  # consecutive failures per host
        self.blocked = set()    # hosts given up on for this run

    def note(self, url, ok, why=''):
        host = urllib.parse.urlsplit(url).netloc
        if ok:
            self.fails[host] = 0
            return
        self.fails[host] += 1
        if self.fails[host] <= 5:
            log(f'  ! {why} {url}')
        limit = 3 if why == 'http-429' else 8  # a site asking us to slow down: stop for today
        if self.fails[host] >= limit and host not in self.blocked:
            self.blocked.add(host)
            log(f'  ! {host}: {self.fails[host]} failures in a row ({why}); skipping it for the rest of this run')

    def is_blocked(self, url):
        return urllib.parse.urlsplit(url).netloc in self.blocked

    def allowed(self, url):
        host = urllib.parse.urlsplit(url).netloc
        if host not in self.robots:
            rp = urllib.robotparser.RobotFileParser()
            try:
                body = self._get(f'https://{host}/robots.txt', 20)
                rp.parse(body.splitlines())
                crawl = rp.crawl_delay(UA) or rp.crawl_delay('*')
                if crawl:
                    self.host_delay[host] = max(self.host_delay.get(host, 0), min(float(crawl), 30))
            except Exception:
                rp = None  # no readable robots.txt: allowed
            self.robots[host] = rp
        rp = self.robots[host]
        return rp is None or rp.can_fetch(UA, url)

    def _get(self, url, timeout=30):
        host = urllib.parse.urlsplit(url).netloc
        wait = self.last.get(host, 0) + max(self.delay, self.host_delay.get(host, 0)) - time.time()
        if wait > 0:
            time.sleep(wait)
        self.last[host] = time.time()
        self.requests += 1
        req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,application/xml;q=0.9,*/*;q=0.8',
                                                   'Accept-Encoding': 'gzip', 'Accept-Language': 'en-US,en;q=0.8'})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
            if r.headers.get('Content-Encoding') == 'gzip' or url.endswith('.gz'):
                data = gzip.decompress(data)
        return data.decode('utf-8', 'replace')

    def get(self, url):
        for attempt in range(3):
            try:
                return self._get(url)
            except urllib.error.HTTPError as e:
                self.errors[f'HTTP {e.code}'] += 1
                if e.code in (401, 402, 403, 404, 410, 451) or attempt == 2:
                    raise
                if e.code == 429:
                    host = urllib.parse.urlsplit(url).netloc
                    self.host_delay[host] = min(max(self.delay, self.host_delay.get(host, 0)) * 2, 15)
                    try:
                        retry_after = int(e.headers.get('Retry-After', '30'))
                    except (TypeError, ValueError):
                        retry_after = 30
                    if attempt >= 1:
                        raise
                    time.sleep(min(max(retry_after, 5), 120))
            except Exception as e:  # network errors: retry with backoff
                self.errors[type(e).__name__] += 1
                time.sleep(3 * (attempt + 1))
        raise RuntimeError('fetch failed')


def sitemap_urls(fetcher, url, pattern, depth=0, limit=200000, cache=None, lastmod=None):
    """Page URLs under a sitemap or sitemap index that match pattern. With a cache, a sitemap
    read before is skipped while its <lastmod> is unchanged (or, without one, for
    SITEMAP_REFRESH_DAYS): its pages are already in the pending queue or seen."""
    today = dt.date.today()
    if cache is not None:
        prev = cache.get(url)
        if prev and prev.get('kind') == 'urlset':
            if lastmod and prev.get('lastmod') == lastmod:
                return []
            if not lastmod and (today - dt.date.fromisoformat(prev['read'])).days < SITEMAP_REFRESH_DAYS:
                return []
    try:
        body = fetcher.get(url)
    except Exception as e:
        log(f'  sitemap {url}: {e}')
        return []
    locs = re.findall(r'<loc>\s*(.*?)\s*</loc>', body, re.S)
    locs = [html.unescape(l) for l in locs]
    if '<sitemapindex' in body and depth < 3:
        mods = {}
        for block in re.findall(r'<sitemap>(.*?)</sitemap>', body, re.S):
            loc = re.search(r'<loc>\s*(.*?)\s*</loc>', block, re.S)
            mod = re.search(r'<lastmod>\s*(.*?)\s*</lastmod>', block, re.S)
            if loc and mod:
                mods[html.unescape(loc.group(1))] = mod.group(1)
        out = []
        for child in locs:
            if re.search(r'recipe|sitemap_\d|sitemap-\d|post-sitemap|page-sitemap', child, re.I) or len(locs) < 40:
                out += sitemap_urls(fetcher, child, pattern, depth + 1, limit, cache, mods.get(child))
            if len(out) >= limit:
                break
        return out
    if cache is not None:
        cache[url] = {'kind': 'urlset', 'lastmod': lastmod, 'read': today.isoformat()}
    rx = re.compile(pattern)
    return [l for l in locs if rx.search(l)]


# --------------------------------------------------------------------------- recipe extraction

def find_recipe(node):
    if isinstance(node, list):
        for n in node:
            r = find_recipe(n)
            if r:
                return r
    elif isinstance(node, dict):
        t = node.get('@type')
        if t == 'Recipe' or (isinstance(t, list) and 'Recipe' in t):
            return node
        for k in ('@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement'):
            if k in node:
                r = find_recipe(node[k])
                if r:
                    return r
    return None


def extract(page):
    for block in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', page, re.S | re.I):
        try:
            data = json.loads(block.strip())
        except json.JSONDecodeError:
            try:
                data = json.loads(re.sub(r'[\x00-\x1f]', ' ', block.strip()))
            except json.JSONDecodeError:
                continue
        r = find_recipe(data)
        if r:
            return r
    return None


QTY_START = re.compile(r'^(?:\d|[½⅓⅔¼¾⅛⅜⅝⅞]|(?:a|an|one|two|three|four|five|six|half|a few|several|handful)\b)', re.I)
UNIT_START = re.compile(r'^(?:cups?|tbsps?|tsps?|tablespoons?|teaspoons?|pinch|dash|lbs?|pounds?|oz|ounces?|grams?|g|kg|ml|cloves?|bunch(?:es)?|handful)\b', re.I)


STEP_START = re.compile(r'^(?:add|mix|stir|whisk|combine|place|put|peel|cut|chop|slice|dice|warm|heat|bring|cook|bake|roast|fry|saute|'
                        r'sauté|simmer|boil|blanch|remove|transfer|serve|pour|toss|season|preheat|meanwhile|after|when|once|'
                        r'let|set|cover|drain|return|reduce|garnish|top|spread|fold|beat|blend|puree|purée|strain|soak|rinse|'
                        r'clean|trim|make|prepare|in a|in the|using|repeat|finish)\b', re.I)


def page_title(page):
    for rx in (r'<h1[^>]*class="[^"]*(?:entry|post)-title[^"]*"[^>]*>(.*?)</h1>',
               r'<meta[^>]+property="og:title"[^>]+content="([^"]*)"', r'<h1[^>]*>(.*?)</h1>', r'<title>(.*?)</title>'):
        m = re.search(rx, page, re.S | re.I)
        if m and clean_text(m.group(1)):
            return re.sub(r'\s+[|–—-]\s+[^|–—-]{2,60}$', '', clean_text(m.group(1)))  # drop " - Site name"
    return ''


def page_lines(page):
    """The text lines of a blog post's body."""
    m = re.search(r'<(?:div|section)[^>]+class="[^"]*\b(?:entry-content|post-content|article-content|post-body)\b', page, re.I)
    if m:
        body = page[m.start():]
    else:
        m = re.search(r'<article\b', page, re.I)
        body = page[m.start():] if m else page
    body = re.split(r'(?i)<footer\b|<aside\b|class="[^"]*\b(?:sharedaddy|jp-relatedposts|comments-area|entry-footer|post-navigation)\b', body)[0]
    body = re.sub(r'(?is)<(script|style|noscript|figure|figcaption)\b.*?</\1>', ' ', body)
    body = re.sub(r'(?i)<br\s*/?>|</(?:p|li|h[1-6]|div|tr|td|dd|dt)>', '\n', body)
    return [t for t in (clean_text(x) for x in body.split('\n')) if t]


def ingredient_like(line):
    words = line.split()
    if not words or len(line) > 110 or len(words) > 16:
        return False
    if STEP_START.match(line):
        return False  # "Mix the sauce in a small bowl": a step written without a full stop
    if re.search(r'[.!?]["”]?$', line) and not QTY_START.match(line):
        return False  # a sentence, not a list item
    return not re.match(r'(?i)(?:serves|yield|makes|prep|cook|total|step|directions|instructions|method|ingredients|for the|note)\b', line)


def inline_recipe(page):
    """A recipe written inline in a blog post: the longest run of ingredient-like lines
    (most starting with a quantity) followed by method text. Returns a JSON-LD-like dict."""
    lines = page_lines(page)
    best, i = None, 0
    while i < len(lines):
        if not ingredient_like(lines[i]):
            i += 1
            continue
        j, run = i, []
        while j < len(lines):
            if ingredient_like(lines[j]):
                run.append(lines[j])
            elif not (lines[j].endswith(':') and len(lines[j]) < 50):  # sub-heading such as "For the sauce:"
                break
            j += 1
        qty = sum(1 for x in run if QTY_START.match(x) or UNIT_START.match(x))
        after = lines[j:j + 12]
        method = any(len(x) > 40 and re.search(r'[.!]$', x) for x in after)
        if len(run) >= 4 and qty >= max(3, len(run) / 2) and method and (not best or len(run) > len(best[0])):
            best = (run, after)
        i = j + 1
    if not best:
        return None
    text = ' '.join(lines)
    m = re.search(r'(?i)\b(?:serves|servings?:?|yield:?|makes)\s*(?:about\s*)?(\d+)', text)
    return {'name': page_title(page), 'recipeIngredient': best[0], 'recipeYield': m.group(1) if m else '4', 'inline': True}


def steps_of(instr):
    out = []
    if isinstance(instr, str):
        parts = re.split(r'\n+|(?<=\.)\s{2,}', html.unescape(instr))
        out += [clean_text(p) for p in parts]
    elif isinstance(instr, list):
        for x in instr:
            out += steps_of(x)
    elif isinstance(instr, dict):
        if instr.get('itemListElement'):
            out += steps_of(instr['itemListElement'])
        else:
            out.append(clean_text(instr.get('text') or instr.get('name') or ''))
    return [s for s in out if s and len(s) > 2]


def first_number(v, default):
    if isinstance(v, list):
        v = next((x for x in v if re.search(r'\d', str(x))), v[0] if v else '')
    m = re.search(r'\d+(?:\.\d+)?', str(v or ''))
    return float(m.group()) if m else default


def rating_of(r):
    a = r.get('aggregateRating') or {}
    if isinstance(a, list):
        a = a[0] if a else {}
    try:
        value = float(a.get('ratingValue') or 0)
        count = int(float(a.get('ratingCount') or a.get('reviewCount') or 0))
    except (TypeError, ValueError):
        return 0.0, 0
    best = float(a.get('bestRating') or 5)
    if best and best != 5:
        value = value * 5 / best
    return round(value, 2), count


def meal_of(recipe, title):
    cats = recipe.get('recipeCategory') or []
    cats = cats if isinstance(cats, list) else [cats]
    hay = ' '.join(str(c) for c in cats).lower()
    for meal, rx in MEALS:  # categories first, they are the site's own label
        if re.search(rx, hay):
            return meal
    for meal, rx in MEALS:
        if re.search(rx, title.lower()):
            return meal
    return 'dinner'


# --------------------------------------------------------------------------- conversion

class Converter:
    def __init__(self, cfg):
        self.cfg = cfg
        self.catalog = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'dump_catalog.mjs')], cwd=ROOT))
        self.cat_of = {c[0]: c[5] for c in self.catalog}
        self.kcal = {c[0]: c[6] for c in self.catalog}
        self.mapper = Mapper([c[:6] for c in self.catalog])
        bad = self.mapper.bad_targets()
        if bad:
            sys.exit('rules.txt / names.txt point to unknown ids: ' + ', '.join(bad))
        self.usda = usda_auto.UsdaIndex() if cfg.get('autoAddIngredients', True) else None
        self.new_rows = []
        self.added_by_desc = {}
        if os.path.exists(usda_auto.AUTO_FILE):
            for line in open(usda_auto.AUTO_FILE, encoding='utf-8'):
                parts = line.rstrip('\n').split('|')
                if len(parts) == 11 and not line.startswith('#'):
                    self.added_by_desc[re.sub(r'\\(.)', r'\1', parts[9].strip('^$'))] = parts[0]
        self.unmapped = Counter()

    def resolve(self, name):
        key = normalize(name)
        iid = self.mapper(key)
        if iid is None and self.usda and key and len(key) < 40:
            m = self.usda.match(key)
            if m and m[2] in self.added_by_desc:
                iid = self.added_by_desc[m[2]]  # same USDA food as an ingredient added earlier this run
            elif m:
                cid, title, cat, flags, staple, row = usda_auto.new_row(key, m, self.mapper.ids)
                units = {}  # household units come from build_usda.py; until then use grams
                self.mapper.add(cid, title, units, flags, staple, cat)
                self.cat_of[cid] = cat
                self.kcal[cid] = None
                self.new_rows.append(row)
                self.added_by_desc[m[2]] = cid
                log(f'    + new ingredient {cid} for "{key}" <- USDA "{m[2]}"')
                iid = cid
        return key, iid

    def unit_for(self, iid, qty, unit):
        """(qty, unit) that the app understands for this ingredient, or None."""
        units = self.mapper.units.get(iid, {})
        if unit and unit.startswith('pkg:'):
            return qty * PACKAGE_GRAMS.get(unit[4:], 225), 'g'
        if unit in GENERIC_UNITS:
            return qty, unit
        if unit == 'clove':
            unit = 'clove' if iid == 'garlic' else 'each'
        if unit in units:
            return qty, unit
        if unit == 'each':
            for alt in ('fillet', 'slice', 'clove', 'head', 'bunch', 'can', 'block'):
                if alt in units:
                    return qty, alt
        grams = None
        if unit in ('slice', 'fillet', 'head', 'bunch', 'block', 'can'):
            grams = {'slice': 30, 'fillet': 170, 'head': 500, 'bunch': 150, 'block': 400, 'can': 400}[unit]
            if unit == 'slice' and iid in EACH_GRAMS and EACH_GRAMS[iid] < 60:
                grams = EACH_GRAMS[iid]
        elif iid in EACH_GRAMS:
            grams = EACH_GRAMS[iid]
        elif 'each' in units:
            return qty, 'each'
        else:
            grams = CATEGORY_EACH.get(self.cat_of.get(iid), 50)
        return round(qty * grams, 1), 'g'

    def ingredient_rows(self, lines):
        rows, problems = [], []
        for raw in lines:
            line = clean_text(raw)
            # "1 cup (plus more, to taste) heavy cream", "2 cups or more, chicken stock"
            parse_line = re.sub(r'\s*\((?:plus|or) more[^)]*\)', '', line)
            parse_line = re.sub(r'\s+or more,?(?=\s)', '', parse_line)
            if not re.search(r'[a-z]', line, re.I):
                continue
            qty, unit, name, _prep = parse_item(parse_line)
            key, iid = self.resolve(name)
            if iid == 'skip':
                continue
            if iid is None:
                problems.append(key or line)
                continue
            if qty is None or qty <= 0:
                if iid in TO_TASTE_TSP or self.cat_of.get(iid) == 'herb':
                    qty, unit = 0.25, 'tsp'
                elif iid.endswith('-oil') or iid in ('cooking-spray', 'butter', 'margarine', 'shortening'):
                    qty, unit = 1, 'tsp'
                elif iid == 'water':
                    qty, unit = 0.5, 'cup'
                else:
                    qty, unit = 1, 'each'
            if (iid.endswith('-oil') or iid in ('lard', 'shortening')) and re.search(r'fry|frying', line, re.I):
                qty, unit = 3, 'tbsp'  # oil for frying: count roughly what the food absorbs
            res = self.unit_for(iid, qty, unit)
            if not res:
                problems.append(f'unit {unit} for {iid}')
                continue
            q, u = res
            rows.append((iid, q, u, line))
        return rows, problems

    def kcal_per_serving(self, rows, servings):
        total = 0.0
        for iid, q, u, _ in rows:
            per100 = self.kcal.get(iid)
            if per100 is None:
                continue
            units = self.mapper.units.get(iid, {})
            g = {'g': 1, 'ml': 1, 'tsp': 5, 'tbsp': 15, 'cup': 240, 'pinch': 0.4}.get(u)
            g = units.get(u, g if g is not None else {'each': 100, 'clove': 3, 'can': 240, 'slice': 30, 'bunch': 150,
                                                        'fillet': 170, 'head': 500, 'block': 400}.get(u, 1))
            total += per100 * q * g / 100
        return total / max(servings, 1)


# --------------------------------------------------------------------------- state

def load_seen():
    seen = {}
    if os.path.exists(SEEN):
        for line in open(SEEN, encoding='utf-8'):
            parts = line.rstrip('\n').split('\t')
            if len(parts) >= 2:
                seen[parts[0]] = parts[1]
                seen[same_page(parts[0])] = parts[1]
    return seen


def record_seen(rows):
    os.makedirs(os.path.dirname(SEEN), exist_ok=True)
    with open(SEEN, 'a', encoding='utf-8') as f:
        for url, status in rows:
            f.write(f'{url}\t{status}\t{dt.date.today().isoformat()}\n')


def existing_recipes():
    ids, titles = set(), set()
    if os.path.isdir(OUT_DIR):
        for fn in os.listdir(OUT_DIR):
            for line in open(os.path.join(OUT_DIR, fn), encoding='utf-8'):
                if line.startswith('## '):
                    parts = [p.strip() for p in line[3:].split('|')]
                    ids.add(parts[0])
                    titles.add((fn[:-4], parts[1].lower()))
    return ids, titles


NOT_POST = re.compile(r'/(?:tag|category|categories|author|page|feed|comments|wp-content|wp-json|wp-admin|search|cart|shop|'
                      r'product|about|contact|privacy|terms|subscribe|newsletter|books?|events?|shop|blog|recipes|archives?)(?:/|$)|[?#]|\.(?:jpe?g|png|gif|pdf|webp)$|'
                      r'^https?://[^/]+/\d{4}/(?:\d{2}/)?(?:\d{2}/)?$', re.I)


def link_site_urls(fetcher, site, cache=None):
    """Post URLs from a link site's recipe index pages, and its sitemap when `sitemap` is on."""
    urls = []
    hosts = {urllib.parse.urlsplit(u).netloc.removeprefix('www.') for u in site.get('start', [])}
    for start in site.get('start', []):
        try:
            page = fetcher.get(start)
        except Exception as e:
            fetcher.note(start, False, f'index page: {e}')
            continue
        for href in re.findall(r'<a[^>]+href="([^"]+)"', page, re.I):
            u = urllib.parse.urljoin(start, html.unescape(href)).split('#')[0]
            parts = urllib.parse.urlsplit(u)
            if parts.netloc.removeprefix('www.') in hosts and parts.path.strip('/') and not NOT_POST.search(u) \
                    and u.rstrip('/') != start.rstrip('/'):
                urls.append(urllib.parse.urlunsplit(('https', parts.netloc, parts.path, '', '')))
    if site.get('sitemap', False):
        for host in hosts:
            for sm in (f'https://{host}/wp-sitemap.xml', f'https://{host}/sitemap_index.xml', f'https://{host}/sitemap.xml'):
                got = sitemap_urls(fetcher, sm, site.get('urlPattern', '.'), cache=cache)
                if got or any(k.startswith(f'https://{host}/') for k in (cache or {})):
                    urls += [u for u in got if not NOT_POST.search(u) and urllib.parse.urlsplit(u).path.strip('/')]
                    break
    return list(dict.fromkeys(urls))


def same_page(url):
    """http/https and www variants of a URL share one entry in seen.tsv."""
    p = urllib.parse.urlsplit(url)
    return p.netloc.removeprefix('www.') + p.path.rstrip('/')


def load_unmapped():
    out = {}
    if os.path.exists(UNMAPPED):
        for line in open(UNMAPPED, encoding='utf-8'):
            parts = line.rstrip('\n').split('\t')
            if len(parts) >= 2 and not line.startswith('#'):
                out[parts[0]] = [n for n in parts[1].split(';') if n]
    return out


def save_unmapped(rows):
    os.makedirs(os.path.dirname(UNMAPPED), exist_ok=True)
    with open(UNMAPPED, 'w', encoding='utf-8') as f:
        f.write('# Recipes skipped because an ingredient could not be matched. They are tried again\n'
                '# automatically once every name below maps (rules.txt, names.txt or a new catalog row).\n')
        for url, names in sorted(rows.items()):
            f.write(f'{url}\t{";".join(names)}\n')


def site_for(cfg, url):
    host = urllib.parse.urlsplit(url).netloc.removeprefix('www.')
    for site in cfg['sites']:
        hosts = [urllib.parse.urlsplit(u).netloc.removeprefix('www.') for u in site.get('start', []) + site.get('sitemaps', [])]
        if host in hosts or re.search(site.get('urlPattern', '^$'), url):
            return site
    return None


def write_needed(unmapped, cfg):
    """reports/ingredients-needed.json: what the importer could not handle on its own, for the Admin page."""
    names = {}
    for url, missing in unmapped.items():
        for n in missing:
            e = names.setdefault(n, {'name': n, 'recipes': 0, 'examples': []})
            e['recipes'] += 1
            if len(e['examples']) < 3:
                e['examples'].append(url)
    no_season = []
    if os.path.exists(usda_auto.AUTO_FILE):
        for line in open(usda_auto.AUTO_FILE, encoding='utf-8'):
            parts = line.rstrip('\n').split('|')
            if len(parts) == 11 and not line.startswith('#') and usda_auto.SEASON_UNKNOWN in parts[10]:
                no_season.append({'id': parts[0], 'name': parts[1], 'usda': re.sub(r'\\(.)', r'\1', parts[9].strip('^$'))})
    out = {
        'updatedAt': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
        'unmatched': sorted(names.values(), key=lambda e: (-e['recipes'], e['name'])),
        'noSeason': no_season,
    }
    os.makedirs(REPORTS, exist_ok=True)
    json.dump(out, open(NEEDED, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    return out


def load_pending(key):
    path = os.path.join(PENDING_DIR, f'{key}.txt')
    if not os.path.exists(path):
        return []
    return [l.strip() for l in open(path, encoding='utf-8') if l.strip() and not l.startswith('#')]


def save_pending(key, urls):
    os.makedirs(PENDING_DIR, exist_ok=True)
    path = os.path.join(PENDING_DIR, f'{key}.txt')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(f'# Pages found on {key} that the importer has not checked yet; the last line is tried first.\n')
        for u in urls:
            f.write(u + '\n')


def candidates(cfg, fetcher, seen, only_site, rng, retry=(), cache=None):
    """Yield (site, url) in the order to try them."""
    for site, url in retry:
        if not only_site or site['key'] == only_site:
            yield site, url
    for site in cfg['sites']:
        if not site.get('enabled', True) or (only_site and site['key'] != only_site):
            continue
        for seed in site.get('seeds', []):
            path = os.path.join(HERE, seed)
            if os.path.exists(path):
                for line in open(path, encoding='utf-8'):
                    if line.startswith('#'):
                        continue
                    parts = line.rstrip('\n').split('\t')
                    if parts[0] and parts[0] not in seen:
                        yield site, parts[0]
    for site in cfg['sites']:
        if not site.get('enabled', True) or (only_site and site['key'] != only_site):
            continue
        # Pages found on earlier runs but not checked yet, then anything new in the index
        # page or in sitemaps that changed since they were last read.
        fresh = (lambda u: u not in seen and same_page(u) not in seen)
        pending = [u for u in load_pending(site['key']) if fresh(u)]
        found = []
        if site.get('mode') == 'link':
            found = link_site_urls(fetcher, site, cache)
        for sm in site.get('sitemaps', []):
            found += sitemap_urls(fetcher, sm, site.get('urlPattern', '.'), cache=cache)
        known = set(pending)
        new = [u for u in dict.fromkeys(found) if fresh(u) and u not in known]
        if site.get('mode') == 'link':
            new.reverse()  # index order (usually newest first), popped from the end
        else:
            rng.shuffle(new)
        log(f'  {site["key"]}: {len(pending)} pages waiting from earlier runs, {len(new)} new')
        site['_queue'] = pending + new
    # interleave sites so one slow or blocked site does not use up the run
    queues = [s for s in cfg['sites'] if s.get('_queue')]
    for s in cfg['sites']:
        s.setdefault('_queue', [])
    while queues:
        for s in list(queues):
            if s['_queue']:
                yield s, s['_queue'].pop()
            else:
                queues.remove(s)


# --------------------------------------------------------------------------- main

def split_new(pages):
    """Splits newly added recipes into components. A failure leaves them in one piece."""
    import split
    try:
        with tempfile.TemporaryDirectory() as tmp:
            paths = {}
            for n, (url, page) in enumerate(pages.items()):
                paths[url] = os.path.join(tmp, f'{n}.html')
                with open(paths[url], 'w', encoding='utf-8') as f:
                    f.write(page)
            log(f'Split {len(split.run(paths))} of {len(pages)} new recipes into components')
    except Exception as e:
        log(f'  ! could not split new recipes: {e}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--count', type=int, help='recipes to add this run (default: config perRun)')
    ap.add_argument('--max-fetches', type=int, help='pages to fetch at most (default: config maxFetchesPerRun)')
    ap.add_argument('--site', help='only this site key')
    ap.add_argument('--max-minutes', type=float, help='stop fetching after this many minutes (default: config maxMinutesPerRun)')
    ap.add_argument('--dry-run', action='store_true', help='fetch and report, write nothing')
    args = ap.parse_args()

    cfg = json.load(open(CONFIG, encoding='utf-8'))
    want = args.count or cfg.get('perRun', 150)
    max_fetch = args.max_fetches or cfg.get('maxFetchesPerRun', max(want * 8, 500))
    min_rating, min_count = cfg.get('minRating', 4.5), cfg.get('minRatingCount', 25)
    started = time.time()
    # Stop in time to write and commit what was found: a cancelled or timed-out job keeps nothing.
    args.max_minutes = args.max_minutes or cfg.get('maxMinutesPerRun', 45)
    rng = random.Random(dt.date.today().toordinal())

    conv = Converter(cfg)
    fetcher = Fetcher(cfg.get('delaySeconds', 1.0))
    seen = load_seen()
    ids, titles = existing_recipes()
    outcome, per_site, problems = Counter(), {}, Counter()
    seen_rows, accepted = [], []
    pages = {}  # url -> HTML of accepted recipes, to split them into components
    # Recipes skipped earlier for an unmatched ingredient are retried once every name maps now.
    unmapped = load_unmapped()
    retry = []
    for url, names in unmapped.items():
        if names and all(not n.startswith('unit ') and conv.mapper(normalize(n)) and not conv.ingredient_rows([n])[1] for n in names):
            site = site_for(cfg, url)
            if site and site.get('enabled', True):
                retry.append((site, url))
    if retry:
        log(f'Retrying {len(retry)} recipes whose missing ingredients now match')
    log(f'Target {want} recipes, at most {max_fetch} pages, rating >= {min_rating} from >= {min_count} ratings')

    cache = json.load(open(SITEMAP_CACHE, encoding='utf-8')) if os.path.exists(SITEMAP_CACHE) else {}
    later = {}  # site key -> pages yielded but not checked (host skipped, network error, rate limited)
    for site, url in candidates(cfg, fetcher, seen, args.site, rng, retry, cache):
        if len(accepted) >= want or fetcher.requests >= max_fetch or (time.time() - started) / 60 > args.max_minutes:
            later.setdefault(site['key'], []).append(url)  # taken from the queue but not checked
            break
        st = per_site.setdefault(site['key'], Counter())
        if fetcher.is_blocked(url):
            outcome['host-skipped'] += 1
            st['host-skipped'] += 1
            later.setdefault(site['key'], []).append(url)
            continue
        st['tried'] += 1
        link = site.get('mode') == 'link'
        try:
            if not fetcher.allowed(url):
                status = 'robots'
            else:
                page = fetcher.get(url)
                status = None
        except urllib.error.HTTPError as e:
            status = f'http-{e.code}'
        except Exception:
            status = 'error'
        if status not in ('robots',):
            fetcher.note(url, not status, status or '')
        if status:
            outcome[status] += 1
            st[status] += 1
            if status not in ('error', 'http-429'):
                seen_rows.append((url, status))
            else:
                later.setdefault(site['key'], []).append(url)
            continue
        r = extract(page) or (inline_recipe(page) if link and site.get('inline', True) else None)
        if not r:
            status = 'no-recipe-data'
        else:
            title = clean_text(r.get('name'))
            value, count = rating_of(r)
            lines = r.get('recipeIngredient') or r.get('ingredients') or []
            lines = lines if isinstance(lines, list) else [lines]
            steps = steps_of(r.get('recipeInstructions'))
            if not title:
                status = 'no-title'
            elif not link and (count < min_count or value < min_rating):
                status = 'below-rating'
            elif len(lines) < 2:
                status = 'no-ingredients'
            elif not steps and not link and cfg.get('requireSteps', True):
                status = 'no-steps'
            elif (site['key'], title.lower()) in titles:
                status = 'duplicate'
            else:
                rows, bad = conv.ingredient_rows(lines)
                servings = max(1, min(100, int(first_number(r.get('recipeYield'), 4))))
                if bad:
                    status = 'unmapped'
                    unmapped[url] = sorted(set(bad))
                    for b in bad:
                        problems[b] += 1
                elif len(rows) < 2:
                    status = 'no-ingredients'
                else:
                    kcal = conv.kcal_per_serving(rows, servings)
                    unknown = any(conv.kcal.get(i) is None for i, *_ in rows)
                    if (kcal < 1 and not unknown) or kcal > 2500:
                        status = 'implausible-calories'
                        log(f'  ! {title}: {kcal:.0f} kcal per serving, skipped ({url})')
                    else:
                        status = 'accepted'
                        minutes = iso_minutes(r.get('totalTime')) or (iso_minutes(r.get('prepTime')) + iso_minutes(r.get('cookTime')))
                        rid = slug(f'{site["key"]} {title}')
                        base, n = rid, 2
                        while rid in ids:
                            rid = f'{base}-{n}'
                            n += 1
                        ids.add(rid)
                        titles.add((site['key'], title.lower()))
                        if link:
                            steps = []  # link sites: the method stays on the source page
                        pages[url] = page
                        accepted.append((site, url, rid, title, servings, min(minutes, 2880), meal_of(r, title), value, count, rows, steps))
                        log(f'  + {title} ({value}★ x{count}{", inline" if r.get("inline") else ""}) {url}')
        outcome[status] += 1
        st[status] += 1
        seen_rows.append((url, status))
        if status != 'unmapped':
            unmapped.pop(url, None)

    # ---- write results
    added = Counter()
    if not args.dry_run:
        os.makedirs(OUT_DIR, exist_ok=True)
        for site, url, rid, title, servings, minutes, meal, value, count, rows, steps in accepted:
            path = os.path.join(OUT_DIR, f'{site["key"]}.txt')
            new = not os.path.exists(path)
            with open(path, 'a', encoding='utf-8') as f:
                if new:
                    f.write(f'# Recipes from {site["name"]}, added by scripts/ingest/ingest.py. Each links to its source.\n\n')
                rated = count > 0 and value > 0
                desc = f'Rated {value:.1f} from {count:,} ratings on {site["name"]}.' if rated else f'From {site["name"]}.'
                f.write(f'## {rid} | {title} | {servings} | {minutes} | {meal} | | {desc}\n')
                f.write(f'citation: {site["name"]} | {url}\n')
                if rated:
                    f.write(f'rating: {value} | {count}\n')
                for iid, q, u, line in rows:
                    f.write(f'- {fmt_qty(q)} {u} {iid} | {line}\n')
                for s in steps:
                    f.write(f'> {s}\n')
                f.write('\n')
            added[site['key']] += 1
        if conv.new_rows:
            usda_auto.append_rows(conv.new_rows)
        split_new(pages)
        record_seen(seen_rows)
        checked = {u for u, _ in seen_rows}
        for site in cfg['sites']:
            if '_queue' in site:  # sites read this run: what is left, plus pages to try again
                left = [u for u in site['_queue'] if u not in checked]
                save_pending(site['key'], list(dict.fromkeys(later.get(site['key'], [])[::-1] + left)))
        json.dump(cache, open(SITEMAP_CACHE, 'w', encoding='utf-8'), indent=0, sort_keys=True)
        save_unmapped(unmapped)
        needed = write_needed(unmapped, cfg)
        log(f'Ingredients needing review: {len(needed["unmatched"])} unmatched, {len(needed["noSeason"])} without a season')

    total = len(ids)
    report = {
        'finishedAt': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
        'minutes': round((time.time() - started) / 60, 1),
        'dryRun': args.dry_run,
        'target': want,
        'added': len(accepted),
        'fetched': fetcher.requests,
        'totalImported': total,
        'outcomes': dict(outcome.most_common()),
        'sites': {k: dict(v.most_common()) for k, v in per_site.items()},
        'addedBySite': dict(added),
        'newIngredients': [r.split('|')[0] for r in conv.new_rows],
        'topUnmapped': problems.most_common(40),
        'fetchErrors': dict(fetcher.errors),
        'hostsSkipped': sorted(fetcher.blocked),
        'settings': {k: cfg.get(k) for k in ('minRating', 'minRatingCount', 'perRun', 'maxFetchesPerRun', 'requireSteps')},
    }
    log(json.dumps(report, indent=1))
    if not args.dry_run:
        os.makedirs(REPORTS, exist_ok=True)
        json.dump(report, open(os.path.join(REPORTS, 'latest.json'), 'w'), indent=1)
        summary = {k: report[k] for k in ('finishedAt', 'minutes', 'target', 'added', 'fetched', 'totalImported', 'outcomes', 'newIngredients')}
        with open(os.path.join(REPORTS, 'history.jsonl'), 'a') as f:
            f.write(json.dumps(summary) + '\n')
    gh_out = os.environ.get('GITHUB_OUTPUT')
    if gh_out:
        with open(gh_out, 'a') as f:
            f.write(f'added={len(accepted)}\nnew_ingredients={len(conv.new_rows)}\ntotal={total}\n')


if __name__ == '__main__':
    main()
