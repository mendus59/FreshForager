"""Find a USDA SR28 food for an ingredient name the catalog does not know yet.

Used by ingest.py to add new ingredients automatically. A match needs every
meaningful word of the name in the USDA description (ignoring order and
plurals); among those, plain and raw foods with short descriptions win, and
branded, fast-food, baby and restaurant foods are never used. New ingredients
are written to auto-ingredients.txt in the ingredients-extended.txt format, with
diet flags from the USDA food group and months from SEASONS for produce.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SR28 = os.path.join(HERE, '..', 'usda-sr28')
AUTO_FILE = os.path.join(HERE, 'auto-ingredients.txt')

# USDA food group -> (catalog category, diet flags, staple)
GROUPS = {
    '0100': ('dairy', ['dairy'], 1), '0200': ('herb', [], 1), '0400': ('pantry', [], 1),
    '0500': ('protein', ['poultry'], 0), '0600': ('pantry', [], 1), '0700': ('protein', ['meat'], 1),
    '0800': ('grain', ['grain'], 1), '0900': ('fruit', [], 0), '1000': ('protein', ['meat'], 0),
    '1100': ('vegetable', [], 0), '1200': ('nut', ['nut'], 1), '1300': ('protein', ['meat'], 0),
    '1400': ('pantry', [], 1), '1500': ('seafood', ['fish'], 0), '1600': ('legume', ['legume'], 1),
    '1700': ('protein', ['meat'], 0), '1800': ('grain', ['grain', 'gluten'], 1), '1900': ('pantry', ['sugar', 'sweetener'], 1),
    '2000': ('grain', ['grain'], 1), '2500': ('pantry', [], 1),
}
SKIP_GROUPS = {'0300', '2100', '2200', '3500', '3600'}
SKIP_WORDS = re.compile(r'\b(?:babyfood|infant|formula|fast foods?|restaurant|school lunch|usda commodity|military|'
                        r'industrial|extender|mcdonald|burger king|kfc|wendy|taco bell|subway|pizza hut|dominos|denny|applebee|'
                        r'olive garden|kraft|kellogg|general mills|quaker|nabisco|pillsbury|campbell|heinz|nestle|'
                        r'hormel|oscar mayer|kashi|archway|keebler|malt-o-meal|ralston|post|morningstar|gardenburger|'
                        r'worthington|loma linda|silk|tyson|banquet|stouffer|lean cuisine|healthy choice|smart ones|'
                        r'prepared with|reduced calorie|dietetic|low calorie|imitation|substitute)\b', re.I)
SHELLFISH = re.compile(r'\b(?:crustaceans|mollusks|shrimp|crab|lobster|clam|oyster|mussel|scallop|squid|octopus)\b', re.I)
GLUTEN = re.compile(r'\b(?:wheat|barley|rye|semolina|durum|spelt|bulgur|couscous|farina|bread|pasta|noodles|flour)\b', re.I)

# Typical US months for produce, by keyword (PNW-specific items already live in the catalog).
SEASON_UNKNOWN = 'Season unknown, listed for review.'
SEASONS = [
    (r'asparagus|ramps|fiddlehead|morel|artichoke|fava|pea shoots|green garlic|spring onion', '3-6'),
    (r'strawberr|rhubarb|cherr|apricot', '5-7'),
    (r'berr|currant|gooseberr', '6-9'),
    (r'peach|nectarine|plum|melon|cantaloupe|honeydew|watermelon|fig|corn|tomato|tomatillo|okra|eggplant|'
     r'zucchini|squash, summer|cucumber|pepper|bean, snap|beans, snap|basil|edamame', '6-9'),
    (r'apple|pear|grape|cranberr|quince|persimmon|pomegranate', '8-11'),
    (r'squash, winter|pumpkin|sweet potato|yam|brussels|cabbage|kale|collard|parsnip|turnip|rutabaga|celeriac|'
     r'beet|leek|chestnut|cauliflower|broccoli|kohlrabi|radicchio|endive|escarole|fennel', '9-12,1-3'),
    (r'orange|tangerine|mandarin|grapefruit|lemon|lime|kumquat|pummelo|citron|clementine', '11-12,1-4'),
    (r'lettuce|spinach|arugula|chard|radish|cress|mustard greens|sorrel|dandelion', '3-6,9-11'),
    (r'onion|garlic|potato|carrot|celery|mushroom|ginger|avocado|banana|pineapple|mango|papaya|coconut|kiwi', 'all'),
]

# Words that describe a food but never name one ("sweetened", "cold", "red green").
FORM_WORDS = re.compile(r'\b(?:juices?|soups?|sauces?|dressings?|chips|bars?|drinks?|beverages?|snacks?|cereals?|'
                        r'puffs|rolls|breads?|cakes?|pies?|muffins?|crackers?|cookies?|candies|candy|pudding|gravy|dinner|entree|meal|nectar|smoothie)\b', re.I)
NOT_FOOD = set('''sweetened unsweetened unpeeled peeled soft hard cold hot warm red green yellow white black brown orange purple
mixed roasted toasted fat lean light dark sweet sour spicy mild smoked cured plain regular low reduced free heavy thick thin
cut whole half quarter neck giblet bone skin seed stem extra virgin pure natural organic raw cooked uncooked dry wet
fine coarse instant quick old fashioned refrigerated prepared homemade store bought granulated batter sauce rub
ingredients mix firm young diced dressing extender
vegetable vegetables spice spices'''.split())

GENERIC_FIRST = set('''fish mollusks crustaceans spices oil beverages alcoholic beverage nuts seeds cereals snacks candies
cookies sauce soup beans peppers squash lettuce cabbage cheese pork beef lamb veal chicken turkey game meat sausage bread
crackers pasta rice wheat flour tomatoes vegetable oil fruit juice syrups sugars leavening agents seaweed mushrooms
peas lentils corn potatoes onions spices pie fillings puddings toppings frostings cake jams and preserves'''.replace('and preserves', 'jams and preserves').split('\n'))
GENERIC_FIRST = {w.strip() for line in GENERIC_FIRST for w in line.split()} | {'alcoholic beverage', 'game meat', 'leavening agents', 'jams and preserves', 'pie fillings'}

STOP = {'and', 'or', 'with', 'of', 'the', 'a', 'in', 'for', 'to', 'style', 'type', 'fresh', 'raw', 'ground', 'whole',
        'fillet', 'filet', 'steak', 'piece', 'halve', 'half', 'leave', 'leaf', 'sprig', 'slice', 'chunk', 'cube', 'strip',
        'dried', 'chopped', 'sliced', 'diced', 'frozen', 'canned', 'organic', 'large', 'small', 'medium'}


def _sing(w):
    if w.endswith('ies') and len(w) > 4:
        return w[:-3] + 'y'
    if w.endswith('oes') or w.endswith('ches') or w.endswith('shes') or w.endswith('sses'):
        return w[:-2]
    if w.endswith('s') and not w.endswith('ss') and len(w) > 3:
        return w[:-1]
    return w


def _words(s):
    return [_sing(w) for w in re.findall(r'[a-z]+', s.lower())]


class UsdaIndex:
    def __init__(self):
        rows = [l.rstrip('\r\n').split('^') for l in open(os.path.join(SR28, 'FOOD_DES.txt'), encoding='latin-1')]
        self.foods = []
        seen = {}
        for r in rows:
            desc = r[2].strip('~')
            seen[desc] = seen.get(desc, 0) + 1
            self.foods.append((r[0].strip('~'), r[1].strip('~'), desc, set(_words(desc))))
        self.unique = {d for d, n in seen.items() if n == 1}

    def match(self, name):
        """Best USDA food for an ingredient name, or None."""
        if re.search(r'\d', name):
            return None
        need = [w for w in _words(name) if w not in STOP and len(w) > 1]
        if not need or all(w in NOT_FOOD for w in need) or not any(len(w) > 3 for w in need):
            return None
        best, best_score = None, None
        for ndb, grp, desc, words in self.foods:
            if grp in SKIP_GROUPS or desc not in self.unique or SKIP_WORDS.search(desc):
                continue
            if not all(w in words for w in need):
                continue
            if FORM_WORDS.search(desc) and not FORM_WORDS.search(name):
                continue  # "green vegetable" must not become "Vegetable juice"
            first = desc.split(',')[0].lower()
            if not (set(_words(first)) & set(need)) and first not in GENERIC_FIRST:
                continue  # "cheese curds" must not become "Soybean, curd cheese
            if len(need) == 1 and [_sing(w) for w in _words(first)] != [_sing(need[0])]:
                continue  # one word must name the food itself: "heart" is not "Hearts of palm", "firm" not tofu"
            score = len(words) * 2
            score -= 6 if any(w in _words(first) for w in need) else 0
            score -= 3 if re.search(r'\braw\b', desc, re.I) else 0
            score += 4 if re.search(r'\b(?:cooked|boiled|fried|baked|roasted|braised|grilled|broiled|stewed|microwaved|prepared|canned)\b', desc, re.I) and not re.search(r'\b(?:canned|cooked|prepared)\b', name) else 0
            score += 5 if re.search(r'[A-Z]{3,}', desc) else 0
            if best_score is None or score < best_score:
                best, best_score = (ndb, grp, desc), score
        return best


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:40]


def new_row(name, match, existing_ids):
    """ingredients-extended.txt row for a new ingredient, plus its id."""
    ndb, grp, desc = match
    name = ' '.join(w for w in name.split() if _sing(w) not in STOP) or name
    cat, flags, staple = GROUPS.get(grp, ('pantry', [], 1))
    flags = list(flags)
    if grp == '0100' and re.search(r'\begg\b', desc, re.I):
        flags = ['egg']
    if grp == '1500' and SHELLFISH.search(desc):
        flags = ['shellfish']
    if grp == '1200' and re.search(r'peanut', desc, re.I):
        flags = ['legume', 'peanut']
    if grp in ('1800', '2000', '2500') and GLUTEN.search(desc) and 'gluten' not in flags and not re.search(r'gluten-free', desc, re.I):
        flags.append('gluten')
    if grp == '1400' and re.search(r'alcoholic', desc, re.I):
        flags = ['alcohol']
    if re.search(r'\b(?:sweetened|syrup|candied|sugar)\b', desc, re.I) and 'sweetener' not in flags and grp not in ('1900',):
        flags += ['sugar', 'sweetener']
    months = 'all'
    if cat in ('vegetable', 'fruit'):
        for pat, m in SEASONS:
            if re.search(pat, desc, re.I):
                months = m
                break
    base = slug(name)
    cid, n = base, 2
    while cid in existing_ids:
        cid = f'{base}-{n}'
        n += 1
    title = name[:1].upper() + name[1:]
    regex = '^' + re.escape(desc).replace('\\ ', ' ').replace('\\,', ',').replace('\\-', '-') + '$'
    note = 'Added by the recipe importer; nutrition from USDA SR28.'
    if cat in ('vegetable', 'fruit') and months == 'all':
        note += ' ' + SEASON_UNKNOWN
    row = '|'.join([cid, title, cat, months, '0', str(staple), '0', ';'.join(flags), '', regex, note])
    return cid, title, cat, flags, bool(staple), row


def append_rows(rows):
    new = not os.path.exists(AUTO_FILE)
    with open(AUTO_FILE, 'a', encoding='utf-8') as f:
        if new:
            f.write('# Ingredients added automatically by scripts/ingest/ingest.py (same format as ingredients-extended.txt).\n'
                    '# Edit a row to fix its name, months or flags; delete it and add a names.txt entry to remap it.\n')
        for r in rows:
            f.write(r + '\n')
