"""Map ingredient names from recipe sites to FreshForager catalog ids.

Lookup order for a normalized name (see lineparse.normalize):
  1. names.txt         exact `name = id` (or `= skip`) overrides
  2. the catalog       ids and names, with simple plurals
  3. rules.txt         `regex = id` patterns; the longest match wins
  4. the same lookups with descriptive words removed ("fresh", "chopped", ...)
  5. the last words alone ("russet potatoes" -> potatoes), unless they are too generic
Returns a catalog id, 'skip' (not food: foil, skewers) or None.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))


def load_pairs(path, sep='='):
    out = []
    if not os.path.exists(path):
        return out
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#') or f' {sep} ' not in line:
            continue
        k, v = line.rsplit(f' {sep} ', 1)
        out.append((k.strip(), v.strip()))
    return out


DESCRIPTORS = r'(?:fresh|freshly|chopped|minced|diced|sliced|grated|shredded|crushed|cubed|cooked|uncooked|raw|' \
              r'boneless|skinless|bone-in|skin-on|peeled|pitted|seeded|frozen|thawed|canned|organic|ripe|firm|soft|' \
              r'softened|melted|cold|warm|hot|chilled|packed|lightly|firmly|finely|coarsely|thinly|roughly|loosely|' \
              r'unsalted|salted|plain|pure|light|lean|extra|natural|homemade|prepared|store-bought|good-quality|' \
              r'quality|high-quality|ready-to-use|refrigerated|fat-free|low-fat|reduced-fat|nonfat|non-fat|' \
              r'low-sodium|reduced-sodium|sodium-free|no-salt-added|unsweetened|sweetened|baby|young|mini|miniature|' \
              r'jumbo|large|medium|small|whole|halved|quartered|trimmed|cleaned|dry|dried|drained|rinsed|toasted|' \
              r'roasted|blanched|beaten|room-temperature|day-old|leftover|crisp|fine|coarse|thick-cut|thick|thin|' \
              r'center-cut|bite-size|bite-sized|kosher|wild|free-range|pasture-raised|grass-fed|medium-size|' \
              r'very|nice|good|regular|old-fashioned|instant|organic|local|seasonal|assorted|mixed|chunky|' \
              r'smooth|creamy|crunchy|heaping|level|julienned|matchstick|spiralized|bottled|jarred|' \
              r'store|bought|premium|imported|domestic|italian-style|mexican-style|greek-style|asian-style|' \
              r'gluten-free|vegan|vegetarian|dairy-free|sugar-free|keto|low-carb|whole-grain|whole-wheat-style)'

# Last words too generic to name the food on their own ("apple butter" is not butter).
GENERIC_HEADS = set('''butter milk cream pepper peppers oil sauce cheese juice powder seasoning mix soup water extract chips
crumbs paste syrup vinegar wine leaves seeds nuts meat steak broth stock spice spices salt sugar flour rice beans noodles pasta
filling dressing glaze jelly jam preserves bread rolls dough crust shells starch base concentrate liqueur greens sprouts
mustard ketchup roast chops ribs loin sausage cake tea coffee yogurt honey candy cereal bits chip flakes pie fillets fillet
halves pieces chunks cubes steaks breasts breast thighs thigh wings legs leg tenders strips slices links patties florets
tips spears hearts stalks ribs sprigs heads bunch cloves bulbs wedges rings rounds sticks squares bars balls chunks'''.split())


def _top_level_split(rx):
    parts, depth, cur, esc = [], 0, '', False
    for ch in rx:
        if esc:
            cur += ch
            esc = False
            continue
        if ch == '\\':
            esc = True
        elif ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        elif ch == '|' and depth == 0:
            parts.append(cur)
            cur = ''
            continue
        cur += ch
    parts.append(cur)
    return parts


def _plural_variants(n):
    out = [n]
    if n.endswith('ies'):
        out.append(n[:-3] + 'y')
    if n.endswith('oes'):
        out.append(n[:-2])
    if n.endswith('es'):
        out.append(n[:-2])
    if n.endswith('s') and not n.endswith('ss'):
        out.append(n[:-1])
    else:
        out += [n + 's', n + 'es']
        if n.endswith('y'):
            out.append(n[:-1] + 'ies')
    return out


class Mapper:
    def __init__(self, catalog):
        self.set_catalog(catalog)
        self.exact = {k.lower(): v for k, v in load_pairs(os.path.join(HERE, 'names.txt'))}
        self.rules = []
        for k, v in load_pairs(os.path.join(HERE, 'rules.txt')):
            k = '|'.join(sorted(_top_level_split(k), key=len, reverse=True))  # longest alternative first
            # letters may not touch a match on either side, so "sage" never matches "sausage"
            self.rules.append((re.compile(rf'(?<![a-z])(?:{k})(?![a-z])'), v))

    def set_catalog(self, catalog):
        self.catalog = catalog
        self.ids = {c[0] for c in catalog}
        self.units = {c[0]: dict(c[2]) for c in catalog}
        self.names = {}
        for c in catalog:
            n = c[1].lower()
            self.names.setdefault(n, c[0])
            self.names.setdefault(re.sub(r'\s*\(.*\)', '', n).strip(), c[0])
        self.cache = {}

    def add(self, cid, name, units, flags, staple, cat):
        self.catalog.append([cid, name, units, flags, staple, cat])
        self.set_catalog(self.catalog)

    def bad_targets(self):
        """Rule, name and synonym targets that are not catalog ids."""
        targets = {v for _, v in self.rules} | set(self.exact.values())
        return sorted(t for t in targets if t != 'skip' and t not in self.ids)

    def _direct(self, n):
        for cand in _plural_variants(n):
            if cand in self.exact:
                return self.exact[cand]
            if cand.replace(' ', '-') in self.ids:
                return cand.replace(' ', '-')
            if cand in self.names:
                return self.names[cand]
        return None

    def _rules(self, n):
        # The longest match wins ("spaghetti sauce" is marinara, not pasta); ties go to the earlier rule.
        best, best_len = None, 0
        for rx, target in self.rules:
            for m in rx.finditer(n):
                if m.end() - m.start() > best_len:
                    best, best_len = target, m.end() - m.start()
        return best

    def _lookup(self, n):
        return self._direct(n) or self._rules(n)

    def __call__(self, n):
        n = (n or '').strip()
        if not n:
            return None
        if n in self.cache:
            return self.cache[n]
        r = self._direct(n)
        if r is None and ' or ' in n:
            # "butter or margarine" -> butter
            r = self(re.split(r'\s+or\s+', n)[0])
        if r is None:
            r = self._rules(n)
        if r is None:
            sing = ' '.join(_plural_variants(w)[1] if w.endswith('s') and not w.endswith('ss') else w for w in n.split())
            if sing != n:
                r = self._direct(sing) or self._rules(sing)
        if r is None:
            stripped = n
            for _ in range(5):
                s2 = re.sub(rf'^{DESCRIPTORS}[ ,]+', '', stripped)
                s2 = re.sub(rf'\b(?:and|or|&)\s+{DESCRIPTORS}\s+', '', s2).strip()
                if s2 == stripped:
                    break
                stripped = s2
                r = self._lookup(stripped)
                if r is not None:
                    break
        if r is None:
            words = n.split()
            if ' or ' not in n and ' and ' not in n:
                for i in range(1, len(words)):
                    tail = ' '.join(words[i:])
                    if tail in GENERIC_HEADS or words[-1] in GENERIC_HEADS and i == len(words) - 1:
                        continue
                    r = self._direct(tail)
                    if r is not None:
                        break
        if r is None and (' or ' in n or ' and ' in n):
            # "butter or margarine" -> butter; "salt and pepper" -> salt
            first = re.split(r'\s+(?:or|and|&)\s+', n)[0]
            if first != n:
                r = self(first)
        self.cache[n] = r
        return r
