"""Parse Allrecipes ingredient strings (as published in the tastyR dataset).

The dataset joins each recipe's ingredient lines with ", ", so commas inside a
line ("1 onion, chopped") look the same as commas between lines. split_items()
puts them back together: a piece that starts with a number starts a new line,
a piece that names a food ("salt and pepper to taste") starts an unquantified
line, and anything else is preparation for the line before it.
"""
import re, unicodedata

FRAC = {'¼': .25, '½': .5, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875,
        '⅕': .2, '⅖': .4, '⅗': .6, '⅘': .8, '⅙': 1 / 6, '⅚': 5 / 6}
NUM = r'(?:\d+\s+\d+/\d+|\d+/\d+|\d+(?:\.\d+)?(?:\s*[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])?|[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])'
QTY_RE = re.compile(rf'^\s*({NUM})(?:\s*(?:-|to|or)\s*({NUM}))?\s*', re.I)
STARTS_QTY = re.compile(r'^\s*[\d¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]')


def num(s):
    s = s.strip()
    if re.fullmatch(r'\d+\s+\d+/\d+', s):
        w, f = s.split()
        a, b = f.split('/')
        return int(w) + int(a) / int(b)
    if re.fullmatch(r'\d+/\d+', s):
        a, b = s.split('/')
        return int(a) / int(b) if int(b) else 0
    total = 0.0
    digits = re.match(r'\d+(?:\.\d+)?', s)
    if digits:
        total += float(digits.group())
    for ch in s:
        if ch in FRAC:
            total += FRAC[ch]
    return total


# Unit words -> (app unit, multiplier). Mass and volume convert to g / ml / cup / tbsp / tsp.
UNITS = [
    (r'cups?|c\.', 'cup', 1), (r'tablespoons?|tbsps?|tbs|T', 'tbsp', 1), (r'teaspoons?|tsps?|t', 'tsp', 1),
    (r'pounds?|lbs?\.?', 'g', 453.6), (r'ounces?|oz\.?', 'g', 28.35), (r'fluid ounces?|fl\.? ?oz\.?', 'ml', 29.57),
    (r'quarts?|qts?\.?', 'ml', 946), (r'pints?|pts?\.?', 'ml', 473), (r'gallons?|gal\.?', 'ml', 3785),
    (r'liters?|litres?', 'ml', 1000), (r'milliliters?|millilitres?|ml', 'ml', 1), (r'kilograms?|kg', 'g', 1000),
    (r'grams?|g', 'g', 1), (r'pinch(?:es)?|dash(?:es)?|sprinkles?', 'pinch', 1), (r'drops?', 'pinch', 0.25),
    (r'cloves?', 'clove', 1), (r'slices?', 'slice', 1), (r'fillets?|filets?', 'fillet', 1),
    (r'heads?', 'head', 1), (r'bunch(?:es)?', 'bunch', 1), (r'sprigs?|stalks?|stems?|leaves|leaf|ribs?|sticks?|'
     r'pieces?|links?|ears?|strips?|sheets?|wedges?|squares?|spears?|whole', 'each', 1),
]
UNIT_RE = []
for p, u, m in UNITS:
    flags = 0 if p in (r'tablespoons?|tbsps?|tbs|T', r'teaspoons?|tsps?|t') else re.I
    if flags == 0:
        p = p.replace('tablespoons?', '[Tt]ablespoons?').replace('teaspoons?', '[Tt]easpoons?').replace('tbsps?', '[Tt]bsps?').replace('tsps?', '[Tt]sps?').replace('tbs', '[Tt]bs')
    UNIT_RE.append((re.compile(rf'^(?:{p})(?![a-z])\.?\s*', flags), u, m))

PACKAGE = re.compile(r'^\(\s*(' + NUM + r')[\s-]*(ounce|oz|pound|lb|fluid ounce|fl oz|gram|g|ml|milliliter|count|inch)s?\.?\s*\)\s*'
                     r'(cans?|packages?|pkgs?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?|tubes?|'
                     r'pouche?s?|tubs?|blocks?|bars?|loa(?:f|ves)|rolls?|sticks?|pie crusts?|squares?|heads?|bunche?s?|'
                     r'pieces?|steaks?|fillets?|roasts?|links?|slices?|tins?|sheets?|tortillas?|shells?)?\b\s*', re.I)
SIZE_WORDS = r'(?:extra[- ]large|extra[- ]small|large|medium|small|jumbo|big|whole|heaping|level|generous|scant|rounded|good|thick|thin|heaped)'


def parse_qty(s):
    m = QTY_RE.match(s)
    if not m:
        return None, s
    q = num(m.group(1))
    if m.group(2):
        q = (q + num(m.group(2))) / 2
    return q, s[m.end():]


PREP_ONLY = re.compile(r'^(?:(?:peeled|cored|seeded|pitted|chopped|diced|sliced|cubed|halved|quartered|trimmed|stemmed|hulled|'
                       r'shredded|grated|minced|cooked|mashed|crushed|thinly|finely|coarsely|roughly|and|or|skinned|deveined|'
                       r'rinsed|drained|packed|loosely|lightly|firmly|cut|into|bite-size|bite-sized|pieces|fresh|frozen|thawed)[ ,]*)+', re.I)


NO_NUMBER_UNIT = re.compile(r'^(?:a\s+)?(?:pinch(?:es)?|dash(?:es)?|splash|handful|knob|sprinkle|drizzle)\s+(?:of\s+)?', re.I)
ONLY_DESCRIPTORS = re.compile(r'^(?:(?:young|fresh|dried|strong|mild|tender|small|large|medium|a few|few|good|ripe|wild|chopped|'
                              r'whole|raw|cooked|frozen|firm|soft|baby|tiny|older|new|very)\s*)+$', re.I)


def parse_item(text):
    """'2 (15 ounce) cans black beans, rinsed' -> (qty, unit, name, prep)."""
    m = NO_NUMBER_UNIT.match(text)
    if m and not STARTS_QTY.match(text):
        text = '1 ' + re.sub(r'^a\s+', '', text, flags=re.I)  # "pinch of salt" -> "1 pinch salt"
    q, u, name, prep = _parse_item(text)
    if prep and ONLY_DESCRIPTORS.fullmatch(name.strip()):
        # "2 cups young, tender nettle tops": the food is after the comma
        first, _, rest = prep.partition(', ')
        return q, u, name.strip() + ' ' + first, rest
    if prep and PREP_ONLY.fullmatch(name.strip() + ' '):
        # "8 cups peeled, cored and chopped pears": the food comes after the preparation words
        tail = PREP_ONLY.sub('', prep).strip()
        if tail:
            return q, u, tail, name + ', ' + prep
    return q, u, name, prep


def _parse_item(text):
    head, _, prep = text.partition(', ')
    head = head.strip()
    if ' - ' in head:
        head, _, extra = head.partition(' - ')
        prep = extra + (', ' + prep if prep else '')
    qty, rest = parse_qty(head)
    if qty is None:
        return None, None, head, prep
    # "1 can (4-oz) curry paste" reads like "1 (4-oz) can curry paste"
    m = re.match(r'^(cans?|packages?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?)\s+(\(.*?\))\s*', rest, re.I)
    if m and PACKAGE.match(m.group(2) + ' ' + m.group(1) + ' '):
        rest = m.group(2) + ' ' + m.group(1) + ' ' + rest[m.end():]
    # "1 (15 ounce) can": package weight times count
    m = PACKAGE.match(rest)
    if m:
        size = num(m.group(1))
        u = m.group(2).lower()
        rest = rest[m.end():]
        if u in ('count', 'inch'):
            return qty, 'each', rest, prep
        mult = {'ounce': 28.35, 'oz': 28.35, 'pound': 453.6, 'lb': 453.6, 'fluid ounce': 29.57, 'fl oz': 29.57,
                'gram': 1, 'g': 1, 'ml': 1, 'milliliter': 1}[u]
        unit = 'ml' if u in ('fluid ounce', 'fl oz', 'ml', 'milliliter') else 'g'
        return round(qty * size * mult, 1), unit, rest, prep
    rest = re.sub(rf'^{SIZE_WORDS}\s+', '', rest, flags=re.I)
    rest = re.sub(rf'^{SIZE_WORDS}\s+', '', rest, flags=re.I)
    for rx, unit, mult in UNIT_RE:
        m = rx.match(rest)
        if m and rest[m.end():].strip():
            rest = rest[m.end():]
            rest = re.sub(r'^of\s+', '', rest)
            return round(qty * mult, 3), unit, rest, prep
    # bare package words without a size: "1 can tuna" -> each
    m = re.match(r'^(cans?|packages?|jars?|boxe?s?|bags?|containers?|bottles?|envelopes?|packets?|cartons?)\s+', rest, re.I)
    if m:
        return qty, 'pkg:' + m.group(1).lower().rstrip('s'), rest[m.end():], prep
    return qty, 'each', rest, prep


BRAND = re.compile(r'\b[\w\'’&.-]+(?:\s+[\w\'’&.-]+){0,3}[®™]\s*', re.U)


def normalize(name):
    """Ingredient name -> lookup key: lower case, no brands, parentheses or sizes."""
    n = ''.join(c for c in unicodedata.normalize('NFKD', name) if not unicodedata.combining(c)).lower()
    out = _normalize(n, True)
    return out or _normalize(n, False)


def _normalize(n, brands):
    n = re.sub(r'\(.*?\)', ' ', n)
    n = re.sub(r'\(.*$', ' ', n)
    if brands:
        n = BRAND.sub(' ', n)
    n = re.sub(r'[®™]', '', n)
    n = re.sub(r'\b(?:such as|like)\b.*$', '', n)
    n = re.sub(r'\b(?:to taste|as needed|or (?:more|less|to taste|as needed).*|for (?:frying|garnish|serving|dusting|brushing|greasing|decoration|topping|drizzling).*|optional|divided|plus more.*|if desired|or desired.*)\b', ' ', n)
    n = re.sub(rf'^\s*(?:{SIZE_WORDS}\s+)+', '', n)
    n = re.sub(r'[^a-z0-9&\' -]', ' ', n)
    n = re.sub(r'(?:\s+(?:finely|thinly|roughly|coarsely|chopped|diced|minced|sliced|peeled|grated|shredded|crushed|'
               r'halved|quartered|cubed|torn|trimmed|cleaned|rinsed|drained|julienned|separated))+\s*$', '', n)
    n = re.sub(r'\s+', ' ', n).strip(" -'")
    return n


PREP_START = re.compile(r'^(?:or|and|plus|with|at|cut|for|to|in|into|about|each|divided|optional|more|room|well|very|lightly|finely|thinly|'
                        r'coarsely|roughly|freshly|thickly|slightly|cooled|chilled|cold|warm|hot|softened|melted|'
                        r'chopped|diced|minced|sliced|peeled|seeded|cored|beaten|drained|rinsed|thawed|juiced|zested|crushed|cubed|'
                        r'quartered|halved|shredded|grated|crumbled|pitted|trimmed|mashed|separated|toasted|split|sifted|pressed|'
                        r'torn|julienned|smashed|scrubbed|hulled|stemmed|deveined|flaked|cleaned|packed|cooked|uncooked|frozen|'
                        r'unwrapped|undrained|reserved|patted|broken|baked|skin|stems|casings|juice|neck|ends|tops|leaves removed|'
                        r'removed|halves|wedges|bones|boned|butterflied|pounded|squeezed|dissolved|whisked|blanched|steamed|'
                        r'roasted|grilled|warmed|heated|prepared|sorted|soaked|scalded|tied|wrapped|stirred|kept|left|cubes|'
                        r'chunks|pieces|strips|slices|rings|rounds|florets|matchsticks|ribbons|dice|bite|large|small|medium|'
                        r'thick|thin|1|2|3|4|5|6|7|8|9|½|¼|¾|⅓|⅔|preferably|if|as|not|only|room-temperature|unpeeled|'
                        r'whole|fresh|dried|any|your|other|homemade|store-bought|such|like|i|you|we|see|note|recipe)\b', re.I)


def split_items(s, maps):
    """Rebuild ingredient lines from the comma-joined string. `maps(name)` says whether a name is a food."""
    items = []  # [text]
    for piece in (s or '').split(', '):
        piece = piece.strip()
        if not piece:
            continue
        if STARTS_QTY.match(piece):
            items.append(piece)
            continue
        if items:
            prev = items[-1]
            _, _, pname, pprep = parse_item(prev)
            if not pprep and maps(normalize(pname)) is None and not PREP_START.match(piece):
                # "4 skinless" + "boneless chicken breast halves": one name split by a comma
                items[-1] = prev + ' ' + piece
                continue
        core = normalize(piece)
        if not PREP_START.match(piece) and core and maps(core) is not None:
            items.append(piece)
        elif items:
            items[-1] = items[-1] + ', ' + piece
        else:
            items.append(piece)
    return items
