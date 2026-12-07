// Common substitutions: ingredient id -> options.
// ratio: amount of the substitute per 1 unit of the original, by weight.
export const SUBSTITUTIONS = {
  butter: [
    { id: 'olive-oil', ratio: 0.75, note: 'Dairy-free; best for savory cooking.' },
  ],
  'heavy-cream': [
    { id: 'coconut-milk', ratio: 1, note: 'Dairy-free, adds a mild coconut note.' },
    { id: 'greek-yogurt', ratio: 1, note: 'Lighter; stir in off the heat so it does not split.' },
    { id: 'milk', ratio: 1, note: 'Much lighter; thicken with a little flour.' },
  ],
  milk: [
    { id: 'almond-milk', ratio: 1, note: 'Dairy-free and lower calorie.' },
    { id: 'coconut-milk', ratio: 0.5, note: 'Richer; dilute with an equal amount of water.' },
  ],
  'greek-yogurt': [
    { id: 'coconut-milk', ratio: 1, note: 'Dairy-free; thinner texture.' },
  ],
  flour: [
    { id: 'almond-flour', ratio: 1, note: 'Gluten-free and low-carb; denser crumb.' },
    { id: 'oats', ratio: 1, note: 'Blend into oat flour; use certified gluten-free oats.' },
  ],
  pasta: [
    { id: 'zucchini', ratio: 2.5, note: 'Spiralized "zoodles" for low-carb and gluten-free.' },
    { id: 'quinoa', ratio: 0.8, note: 'Gluten-free grain swap.' },
  ],
  rice: [
    { id: 'cauliflower', ratio: 2.5, note: 'Riced cauliflower for keto and paleo.' },
    { id: 'quinoa', ratio: 1, note: 'More protein and fiber.' },
  ],
  farro: [
    { id: 'quinoa', ratio: 1, note: 'Gluten-free.' },
    { id: 'rice', ratio: 1, note: 'Gluten-free.' },
  ],
  sourdough: [
    { id: 'corn-tortillas', ratio: 1, note: 'Gluten-free.' },
  ],
  'corn-tortillas': [
    { id: 'lettuce', ratio: 1, note: 'Lettuce cups for low-carb.' },
    { id: 'cabbage', ratio: 1, note: 'Cabbage leaf wraps for low-carb.' },
  ],
  sugar: [
    { id: 'honey', ratio: 0.75, note: 'Reduce other liquids slightly.' },
    { id: 'maple-syrup', ratio: 0.75, note: 'Vegan; reduce other liquids slightly.' },
  ],
  honey: [{ id: 'maple-syrup', ratio: 1, note: 'Vegan.' }],
  'maple-syrup': [{ id: 'honey', ratio: 1 }],
  'chicken-breast': [
    { id: 'chicken-thigh', ratio: 1, note: 'Juicier, a bit more fat.' },
    { id: 'tofu', ratio: 1, note: 'Vegetarian; press before cooking.' },
  ],
  'chicken-thigh': [
    { id: 'chicken-breast', ratio: 1, note: 'Leaner; shorten cooking time.' },
    { id: 'tofu', ratio: 1, note: 'Vegetarian.' },
    { id: 'oyster-mushrooms', ratio: 1, note: 'Vegan and meaty.' },
  ],
  'ground-beef': [
    { id: 'lentils', ratio: 0.4, note: 'Vegan; dry weight, cooks to about 2.5×.' },
    { id: 'mushrooms-cremini', ratio: 1, note: 'Finely chopped and well browned.' },
    { id: 'lamb', ratio: 1 },
  ],
  lamb: [
    { id: 'ground-beef', ratio: 1 },
    { id: 'lentils', ratio: 0.4, note: 'Vegan; dry weight.' },
  ],
  pork: [
    { id: 'chicken-breast', ratio: 1 },
    { id: 'tofu', ratio: 1, note: 'Vegetarian.' },
  ],
  bacon: [
    { id: 'mushrooms-cremini', ratio: 1.5, note: 'Crisp with smoked paprika for a vegetarian swap.' },
  ],
  parmesan: [
    { id: 'nutritional-yeast', ratio: 0.5, note: 'Vegan; cheesy, umami flavor.' },
    { id: 'feta', ratio: 1 },
  ],
  cheddar: [
    { id: 'nutritional-yeast', ratio: 0.4, note: 'Vegan.' },
    { id: 'goat-cheese', ratio: 1 },
  ],
  feta: [
    { id: 'goat-cheese', ratio: 1, note: 'Creamier and less salty.' },
  ],
  'goat-cheese': [
    { id: 'feta', ratio: 1, note: 'Saltier and crumblier.' },
    { id: 'avocado', ratio: 1, note: 'Dairy-free creaminess.' },
  ],
  'soy-sauce': [
    { id: 'coconut-aminos', ratio: 1, note: 'Gluten- and soy-free, much less sodium.' },
  ],
  'white-wine': [
    { id: 'veg-stock', ratio: 1, note: 'Alcohol-free; add a splash of vinegar.' },
    { id: 'stock', ratio: 1, note: 'Alcohol-free.' },
  ],
  stock: [{ id: 'veg-stock', ratio: 1, note: 'Vegetarian.' }],
  'veg-stock': [{ id: 'stock', ratio: 1 }],
  potatoes: [
    { id: 'cauliflower', ratio: 1, note: 'Keto-friendly.' },
    { id: 'celeriac', ratio: 1, note: 'Lower carb, nutty flavor.' },
    { id: 'parsnips', ratio: 1 },
  ],
  salmon: [
    { id: 'halibut', ratio: 1 },
    { id: 'rockfish', ratio: 1 },
    { id: 'tofu', ratio: 1, note: 'Vegetarian.' },
  ],
  halibut: [
    { id: 'rockfish', ratio: 1 },
    { id: 'salmon', ratio: 1 },
  ],
  rockfish: [
    { id: 'halibut', ratio: 1 },
    { id: 'chicken-of-the-woods', ratio: 1, note: 'Vegan.' },
  ],
  sablefish: [
    { id: 'salmon', ratio: 1 },
    { id: 'tofu', ratio: 1, note: 'Vegetarian.' },
  ],
  albacore: [{ id: 'salmon', ratio: 1 }, { id: 'chickpeas', ratio: 1, note: 'Vegetarian.' }],
  crab: [{ id: 'spot-prawns', ratio: 1 }],
  'spot-prawns': [{ id: 'crab', ratio: 1 }, { id: 'oyster-mushrooms', ratio: 1, note: 'Vegan.' }],
  'razor-clams': [{ id: 'clams', ratio: 4, note: 'In-shell Manila clams.' }],
  mussels: [{ id: 'clams', ratio: 1 }],
  clams: [{ id: 'mussels', ratio: 1 }],
  eggs: [{ id: 'tofu', ratio: 1, note: 'Scrambles and frittatas only.' }],
  spinach: [{ id: 'chard', ratio: 1 }, { id: 'kale', ratio: 1 }, { id: 'nettles', ratio: 1 }],
  kale: [{ id: 'chard', ratio: 1 }, { id: 'spinach', ratio: 1 }, { id: 'dandelion-greens', ratio: 1 }],
  chard: [{ id: 'spinach', ratio: 1 }, { id: 'kale', ratio: 1 }],
  nettles: [{ id: 'spinach', ratio: 1, note: 'When nettles are out of season.' }],
  arugula: [{ id: 'watercress', ratio: 1 }, { id: 'lettuce', ratio: 1 }],
  'miners-lettuce': [{ id: 'lettuce', ratio: 1 }, { id: 'arugula', ratio: 1 }],
  basil: [{ id: 'parsley', ratio: 1 }, { id: 'mint', ratio: 0.5 }],
  parsley: [{ id: 'chives', ratio: 1 }, { id: 'basil', ratio: 1 }],
  dill: [{ id: 'parsley', ratio: 1 }],
  hazelnuts: [{ id: 'walnuts', ratio: 1 }, { id: 'almonds', ratio: 1 }],
  walnuts: [{ id: 'hazelnuts', ratio: 1 }],
  almonds: [{ id: 'hazelnuts', ratio: 1 }],
  morels: [{ id: 'mushrooms-cremini', ratio: 1.5, note: 'Year-round stand-in.' }, { id: 'oyster-mushrooms', ratio: 1 }],
  chanterelles: [{ id: 'mushrooms-cremini', ratio: 1 }, { id: 'oyster-mushrooms', ratio: 1 }, { id: 'hedgehog-mushroom', ratio: 1 }],
  porcini: [{ id: 'mushrooms-cremini', ratio: 1 }],
  matsutake: [{ id: 'oyster-mushrooms', ratio: 1 }, { id: 'mushrooms-cremini', ratio: 1 }],
  'chicken-of-the-woods': [{ id: 'chicken-thigh', ratio: 1 }, { id: 'oyster-mushrooms', ratio: 1 }],
  'oyster-mushrooms': [{ id: 'mushrooms-cremini', ratio: 1 }],
  fiddleheads: [{ id: 'asparagus', ratio: 1 }, { id: 'green-beans', ratio: 1 }],
  huckleberries: [{ id: 'blueberries', ratio: 1 }],
  blueberries: [{ id: 'huckleberries', ratio: 1 }],
  blackberries: [{ id: 'raspberries', ratio: 1 }, { id: 'blueberries', ratio: 1 }],
  raspberries: [{ id: 'blackberries', ratio: 1 }],
  'sea-beans': [{ id: 'asparagus', ratio: 1, note: 'Add a pinch of salt.' }, { id: 'green-beans', ratio: 1 }],
  'winter-squash': [{ id: 'pumpkin', ratio: 1 }, { id: 'carrots', ratio: 1 }],
  pumpkin: [{ id: 'winter-squash', ratio: 1 }],
  peaches: [{ id: 'plums', ratio: 1 }],
  'apple-cider-vinegar': [{ id: 'lemon', ratio: 1 }],
  lemon: [{ id: 'apple-cider-vinegar', ratio: 0.5 }],
  'almond-milk': [{ id: 'milk', ratio: 1 }],
  'coconut-milk': [{ id: 'heavy-cream', ratio: 0.8 }],
  'white-beans': [{ id: 'chickpeas', ratio: 1 }],
  chickpeas: [{ id: 'white-beans', ratio: 1 }],
  shallots: [{ id: 'onions', ratio: 1 }],
  leeks: [{ id: 'onions', ratio: 1 }],
  cauliflower: [{ id: 'broccoli', ratio: 1 }],
  broccoli: [{ id: 'cauliflower', ratio: 1 }],
}

export function substitutesFor(id) {
  return SUBSTITUTIONS[id] || []
}
