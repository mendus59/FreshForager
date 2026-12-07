// Ingredient catalog. Rows below are Pacific Northwest (Washington, Oregon, coastal BC)
// ingredients with PNW seasons; ingredientsGeneral.js adds widely available ones.
// `pnw` marks ingredients characteristic of the PNW (see PNW_IDS; all foraged items).
//
// Each entry:
//   id, name, cat (category), months (1-12, when local/in season),
//   forage (true if commonly foraged/harvested wild in the PNW),
//   staple (true for year-round pantry items not shown in the seasonal view),
//   f: diet flags (meat, poultry, fish, shellfish, dairy, egg, honey, gluten, grain,
//      legume, sugar (refined), sweetener (any added sugar), nut, soy, alcohol)
//   n: nutrition per 100 g, in the order of NUTRIENT_KEYS (see nutrients.js)
//   p: ids of ingredients that pair well (the graph is made symmetric at load)
//   u: grams per unit for this ingredient (overrides the generic defaults)
//   note: tips, and safety notes for wild foods
import { nutritionFromArray } from './nutrients.js'
import { RAW_GENERAL, PNW_IDS } from './ingredientsGeneral.js'
import { USDA, EXTENDED_ROWS } from './generated/usda.js'

function months(spec) {
  if (spec === 'all') return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  const out = new Set()
  for (const part of spec.split(',')) {
    const [a, b] = part.split('-').map(Number)
    if (!b) out.add(a)
    else if (a <= b) for (let m = a; m <= b; m++) out.add(m)
    else {
      for (let m = a; m <= 12; m++) out.add(m)
      for (let m = 1; m <= b; m++) out.add(m)
    }
  }
  return [...out].sort((x, y) => x - y)
}

const RAW = [
  // ---------- Vegetables ----------
  ['asparagus', 'Asparagus', 'vegetable', '4-6', 0, [], [20, 2.2, 0.1, 0.04, 3.9, 2.1, 1.9, 2, 202, 24, 2.1, 14, 38, 5.6, 0, 41.6, 52, 0], ['lemon', 'parmesan', 'eggs', 'morels', 'garlic', 'butter', 'peas', 'salmon', 'chives', 'olive-oil'], { bunch: 450, each: 16 }, 'Eastern Washington (Yakima, Walla Walla) asparagus peaks in May.'],
  ['rhubarb', 'Rhubarb', 'vegetable', '4-7', 0, [], [21, 0.9, 0.2, 0.05, 4.5, 1.8, 1.1, 4, 288, 86, 0.2, 12, 5, 8, 0, 29.3, 7, 0], ['strawberries', 'ginger', 'oats', 'butter', 'honey', 'maple-syrup', 'greek-yogurt', 'sugar'], { each: 50, cup: 122 }, 'Leaves are toxic; use only the stalks.'],
  ['peas', 'Peas (snap & shelling)', 'vegetable', '5-7', 0, [], [81, 5.4, 0.4, 0.07, 14.5, 5.1, 5.7, 5, 244, 25, 1.5, 33, 38, 40, 0, 24.8, 65, 0], ['mint', 'feta', 'radishes', 'asparagus', 'butter', 'lemon', 'chives', 'bacon', 'arugula'], { cup: 145 }],
  ['tomatoes', 'Tomatoes', 'vegetable', '7-10', 0, [], [18, 0.9, 0.2, 0.03, 3.9, 1.2, 2.6, 5, 237, 10, 0.3, 11, 42, 13.7, 0, 7.9, 15, 0], ['basil', 'olive-oil', 'garlic', 'cucumber', 'feta', 'sourdough', 'zucchini', 'eggplant', 'bell-pepper', 'sweet-corn', 'albacore'], { each: 120, cup: 180 }],
  ['zucchini', 'Zucchini & summer squash', 'vegetable', '6-9', 0, [], [17, 1.2, 0.3, 0.08, 3.1, 1, 2.5, 8, 261, 16, 0.4, 18, 10, 17.9, 0, 4.3, 24, 0], ['basil', 'tomatoes', 'garlic', 'feta', 'dill', 'lemon', 'mint', 'eggplant', 'parmesan', 'eggs'], { each: 200, cup: 124 }],
  ['cucumber', 'Cucumbers', 'vegetable', '7-9', 0, [], [15, 0.7, 0.1, 0.04, 3.6, 0.5, 1.7, 2, 147, 16, 0.3, 13, 5, 2.8, 0, 16.4, 7, 0], ['dill', 'greek-yogurt', 'mint', 'tomatoes', 'feta', 'salmon', 'kelp', 'purslane'], { each: 300, cup: 120 }],
  ['green-beans', 'Green beans', 'vegetable', '7-9', 0, [], [31, 1.8, 0.2, 0.05, 7, 2.7, 3.3, 6, 211, 37, 1, 25, 35, 12.2, 0, 14.4, 33, 0], ['garlic', 'hazelnuts', 'potatoes', 'albacore', 'eggs', 'lemon', 'shallots', 'butter'], { cup: 110 }],
  ['sweet-corn', 'Sweet corn', 'vegetable', '8-9', 0, ['grain'], [86, 3.3, 1.4, 0.3, 19, 2, 6.3, 15, 270, 2, 0.5, 37, 9, 6.8, 0, 0.3, 42, 0], ['butter', 'tomatoes', 'basil', 'bell-pepper', 'white-beans', 'crab', 'chives', 'bacon'], { each: 90, cup: 145 }, 'Ear weight is kernels only.'],
  ['bell-pepper', 'Bell peppers', 'vegetable', '8-10', 0, [], [31, 1, 0.3, 0.03, 6, 2.1, 4.2, 4, 211, 7, 0.4, 12, 157, 127.7, 0, 4.9, 46, 0], ['tomatoes', 'eggplant', 'zucchini', 'onions', 'garlic', 'sweet-corn', 'tofu', 'olive-oil'], { each: 120, cup: 150 }],
  ['eggplant', 'Eggplant', 'vegetable', '8-9', 0, [], [25, 1, 0.2, 0.03, 5.9, 3, 3.5, 2, 229, 9, 0.2, 14, 1, 2.2, 0, 3.5, 22, 0], ['tomatoes', 'garlic', 'basil', 'olive-oil', 'lamb', 'mint', 'greek-yogurt', 'zucchini', 'bell-pepper'], { each: 450, cup: 82 }],
  ['winter-squash', 'Winter squash (butternut, delicata)', 'vegetable', '9-12,1-2', 0, [], [45, 1, 0.1, 0.02, 11.7, 2, 2.2, 4, 352, 48, 0.7, 34, 532, 21, 0, 1.1, 27, 0], ['hazelnuts', 'maple-syrup', 'thyme', 'goat-cheese', 'cranberries', 'apples', 'chanterelles', 'coconut-milk', 'ginger', 'kale'], { each: 900, cup: 140 }],
  ['pumpkin', 'Pumpkin (sugar pie)', 'vegetable', '9-11', 0, [], [26, 1, 0.1, 0.05, 6.5, 0.5, 2.8, 1, 340, 21, 0.8, 12, 426, 9, 0, 1.1, 16, 0], ['coconut-milk', 'ginger', 'chickpeas', 'maple-syrup', 'thyme', 'hazelnuts', 'spinach'], { cup: 116 }],
  ['potatoes', 'Potatoes', 'vegetable', '7-12,1-3', 0, [], [77, 2, 0.1, 0.03, 17.5, 2.2, 0.8, 6, 425, 12, 0.8, 23, 0, 19.7, 0, 2, 15, 0], ['rosemary', 'butter', 'leeks', 'chives', 'dill', 'salmon', 'green-beans', 'nettles', 'razor-clams', 'bacon'], { each: 210, cup: 150 }, 'Stored local potatoes carry through winter.'],
  ['carrots', 'Carrots', 'vegetable', '6-12,1-3', 0, [], [41, 0.9, 0.2, 0.04, 9.6, 2.8, 4.7, 69, 320, 33, 0.3, 12, 835, 5.9, 0, 13.2, 19, 0], ['parsnips', 'thyme', 'honey', 'ginger', 'dill', 'butter', 'lentils', 'onions'], { each: 60, cup: 128 }],
  ['beets', 'Beets', 'vegetable', '6-12', 0, [], [43, 1.6, 0.2, 0.03, 9.6, 2.8, 6.8, 78, 325, 16, 0.8, 23, 2, 4.9, 0, 0.2, 109, 0], ['goat-cheese', 'hazelnuts', 'arugula', 'dill', 'apple-cider-vinegar', 'orange-less', 'greek-yogurt', 'apples'], { each: 120, cup: 136 }],
  ['onions', 'Onions', 'vegetable', '7-12,1-3', 0, [], [40, 1.1, 0.1, 0.04, 9.3, 1.7, 4.2, 4, 146, 23, 0.2, 10, 0, 7.4, 0, 0.4, 19, 0], ['garlic', 'thyme', 'carrots', 'potatoes', 'butter', 'bell-pepper', 'tomatoes'], { each: 110, cup: 160 }, 'Walla Walla sweets are June–August; storage onions the rest of the year.'],
  ['garlic', 'Garlic', 'vegetable', '7-12', 0, [], [149, 6.4, 0.5, 0.09, 33, 2.1, 1, 17, 401, 181, 1.7, 25, 0, 31.2, 0, 1.7, 3, 0], ['olive-oil', 'butter', 'tomatoes', 'basil', 'spot-prawns', 'mussels', 'kale', 'chanterelles', 'rosemary', 'lemon'], { clove: 3, each: 40, tbsp: 8.5 }, 'Spring garlic scapes appear in June.'],
  ['shallots', 'Shallots', 'vegetable', '8-12', 0, [], [72, 2.5, 0.1, 0.02, 16.8, 3.2, 7.9, 12, 334, 37, 1.2, 21, 1, 8, 0, 0.8, 34, 0], ['butter', 'white-wine', 'mussels', 'chanterelles', 'oysters', 'thyme', 'morels', 'green-beans'], { each: 40, tbsp: 10 }],
  ['leeks', 'Leeks', 'vegetable', '9-12,1-3', 0, [], [61, 1.5, 0.3, 0.04, 14.2, 1.8, 3.9, 20, 180, 59, 2.1, 28, 83, 12, 0, 47, 64, 0], ['potatoes', 'butter', 'thyme', 'cauliflower', 'nettles', 'eggs', 'cheddar', 'heavy-cream'], { each: 90, cup: 89 }],
  ['kale', 'Kale', 'vegetable', 'all', 0, [], [49, 4.3, 0.9, 0.09, 8.8, 3.6, 2.3, 38, 491, 150, 1.5, 47, 500, 120, 0, 705, 141, 0], ['garlic', 'lemon', 'hazelnuts', 'apples', 'parmesan', 'white-beans', 'chanterelles', 'lentils', 'winter-squash', 'cheddar'], { bunch: 200, cup: 20 }, 'Overwinters in PNW gardens; sweetest after frost.'],
  ['chard', 'Swiss chard', 'vegetable', '5-11', 0, [], [19, 1.8, 0.2, 0.03, 3.7, 1.6, 1.1, 213, 379, 51, 1.8, 81, 306, 30, 0, 830, 14, 0], ['garlic', 'eggs', 'white-beans', 'lemon', 'goat-cheese', 'olive-oil'], { bunch: 300, cup: 36 }],
  ['spinach', 'Spinach', 'vegetable', '3-6,9-11', 0, [], [23, 2.9, 0.4, 0.06, 3.6, 2.2, 0.4, 79, 558, 99, 2.7, 79, 469, 28.1, 0, 483, 194, 0], ['eggs', 'feta', 'garlic', 'leeks', 'chickpeas', 'strawberries', 'goat-cheese', 'pumpkin'], { cup: 30, bunch: 340 }],
  ['lettuce', 'Lettuce & salad greens', 'vegetable', '4-10', 0, [], [15, 1.4, 0.2, 0.02, 2.9, 1.3, 0.8, 28, 194, 36, 0.9, 13, 370, 9.2, 0, 126, 38, 0], ['radishes', 'cucumber', 'tomatoes', 'albacore', 'eggs', 'dijon', 'chives'], { head: 300, cup: 36 }],
  ['arugula', 'Arugula', 'vegetable', '4-6,9-11', 0, [], [25, 2.6, 0.7, 0.09, 3.7, 1.6, 2, 27, 369, 160, 1.5, 47, 119, 15, 0, 108.6, 97, 0], ['beets', 'goat-cheese', 'cherries', 'parmesan', 'lemon', 'hazelnuts', 'pears', 'peas'], { cup: 20 }],
  ['cabbage', 'Cabbage', 'vegetable', '7-12,1-2', 0, [], [25, 1.3, 0.1, 0.03, 5.8, 2.5, 3.2, 18, 170, 40, 0.5, 12, 5, 36.6, 0, 76, 43, 0], ['apples', 'bacon', 'apple-cider-vinegar', 'rockfish', 'caraway-less', 'butter', 'pork', 'onions', 'chicken-of-the-woods'], { each: 900, cup: 89 }],
  ['brussels-sprouts', 'Brussels sprouts', 'vegetable', '10-12,1-2', 0, [], [43, 3.4, 0.3, 0.06, 9, 3.8, 2.2, 25, 389, 42, 1.4, 23, 38, 85, 0, 177, 61, 0], ['bacon', 'apples', 'maple-syrup', 'hazelnuts', 'parmesan', 'garlic', 'cranberries'], { cup: 88 }],
  ['broccoli', 'Broccoli', 'vegetable', '6-11', 0, [], [34, 2.8, 0.4, 0.04, 6.6, 2.6, 1.7, 33, 316, 47, 0.7, 21, 31, 89.2, 0, 101.6, 63, 0], ['garlic', 'tofu', 'ginger', 'soy-sauce', 'lemon', 'cheddar', 'parmesan'], { each: 300, cup: 91 }],
  ['cauliflower', 'Cauliflower', 'vegetable', '6-11', 0, [], [25, 1.9, 0.3, 0.13, 5, 2, 1.9, 30, 299, 22, 0.4, 15, 0, 48.2, 0, 15.5, 57, 0], ['cheddar', 'leeks', 'butter', 'thyme', 'chickpeas', 'garlic', 'heavy-cream'], { each: 600, cup: 107 }],
  ['parsnips', 'Parsnips', 'vegetable', '10-12,1-3', 0, [], [75, 1.2, 0.3, 0.05, 18, 4.9, 4.8, 10, 375, 36, 0.6, 29, 0, 17, 0, 22.5, 67, 0], ['carrots', 'honey', 'thyme', 'rosemary', 'butter', 'chicken-thigh', 'apples', 'pears'], { each: 130, cup: 133 }, 'Sweetest after the first frosts.'],
  ['celeriac', 'Celeriac', 'vegetable', '10-12,1-2', 0, [], [42, 1.5, 0.3, 0.08, 9.2, 1.8, 1.6, 100, 300, 43, 0.7, 20, 0, 8, 0, 41, 8, 0], ['apples', 'potatoes', 'thyme', 'butter', 'heavy-cream', 'hazelnuts', 'razor-clams'], { each: 450, cup: 156 }],
  ['radishes', 'Radishes', 'vegetable', '4-6,9-10', 0, [], [16, 0.7, 0.1, 0.03, 3.4, 1.6, 1.9, 39, 233, 25, 0.3, 10, 0, 14.8, 0, 1.3, 25, 0], ['butter', 'peas', 'miners-lettuce', 'lettuce', 'chives', 'mint', 'feta'], { each: 5, cup: 116 }],
  ['fennel', 'Fennel', 'vegetable', '6-10', 0, [], [31, 1.2, 0.2, 0.09, 7.3, 3.1, 3.9, 52, 414, 49, 0.7, 17, 48, 12, 0, 62.8, 27, 0], ['salmon', 'apples', 'mussels', 'lemon', 'parmesan', 'olive-oil', 'pork', 'halibut'], { each: 230, cup: 87 }],
  ['ginger', 'Ginger', 'pantry', 'all', 0, [], [80, 1.8, 0.8, 0.2, 17.8, 2, 1.7, 13, 415, 16, 0.6, 43, 0, 5, 0, 0.1, 11, 0], ['soy-sauce', 'garlic', 'sablefish', 'pumpkin', 'rhubarb', 'tofu', 'kelp'], { tbsp: 6, tsp: 2 }, null, 1],

  // ---------- Fruit ----------
  ['strawberries', 'Strawberries', 'fruit', '5-7', 0, [], [32, 0.7, 0.3, 0.02, 7.7, 2, 4.9, 1, 153, 16, 0.4, 13, 1, 58.8, 0, 2.2, 24, 0], ['rhubarb', 'basil', 'greek-yogurt', 'spinach', 'mint', 'honey', 'goat-cheese', 'hazelnuts'], { cup: 152, each: 12 }, 'Hood and Shuksan are classic PNW varieties.'],
  ['cherries', 'Cherries', 'fruit', '6-8', 0, [], [63, 1.1, 0.2, 0.04, 16, 2.1, 12.8, 0, 222, 13, 0.4, 11, 3, 7, 0, 2.1, 4, 0], ['goat-cheese', 'arugula', 'hazelnuts', 'pork', 'greek-yogurt', 'mint', 'oats'], { cup: 154 }, 'Washington Rainier and Bing cherries.'],
  ['raspberries', 'Raspberries', 'fruit', '7-8', 0, [], [52, 1.2, 0.7, 0.02, 11.9, 6.5, 4.4, 1, 151, 25, 0.7, 22, 2, 26.2, 0, 7.8, 21, 0], ['greek-yogurt', 'hazelnuts', 'oats', 'mint', 'honey', 'goat-cheese'], { cup: 123 }],
  ['blueberries', 'Blueberries', 'fruit', '7-9', 0, [], [57, 0.7, 0.3, 0.03, 14.5, 2.4, 10, 1, 77, 6, 0.3, 6, 3, 9.7, 0, 19.3, 6, 0], ['greek-yogurt', 'oats', 'lemon', 'maple-syrup', 'almonds', 'hazelnuts'], { cup: 148 }],
  ['peaches', 'Peaches', 'fruit', '7-9', 0, [], [39, 0.9, 0.3, 0.02, 9.5, 1.5, 8.4, 0, 190, 6, 0.3, 9, 16, 6.6, 0, 2.6, 4, 0], ['basil', 'halibut', 'pork', 'greek-yogurt', 'honey', 'mint', 'arugula'], { each: 150, cup: 154 }],
  ['plums', 'Plums', 'fruit', '8-9', 0, [], [46, 0.7, 0.3, 0.02, 11.4, 1.4, 9.9, 0, 157, 6, 0.2, 7, 17, 9.5, 0, 6.4, 5, 0], ['pork', 'ginger', 'hazelnuts', 'oats', 'greek-yogurt', 'honey'], { each: 66, cup: 165 }],
  ['apples', 'Apples', 'fruit', '8-12,1-3', 0, [], [52, 0.3, 0.2, 0.03, 13.8, 2.4, 10.4, 1, 107, 6, 0.1, 5, 3, 4.6, 0, 2.2, 3, 0], ['cheddar', 'hazelnuts', 'cabbage', 'pork', 'brussels-sprouts', 'kale', 'maple-syrup', 'oats', 'celeriac', 'fennel'], { each: 180, cup: 125 }, 'Washington grows most US apples; cold storage keeps them local through spring.'],
  ['pears', 'Pears', 'fruit', '8-12', 0, [], [57, 0.4, 0.1, 0.01, 15.2, 3.1, 9.8, 1, 116, 9, 0.2, 7, 1, 4.3, 0, 4.4, 7, 0], ['pork', 'rosemary', 'goat-cheese', 'arugula', 'hazelnuts', 'ginger', 'parsnips'], { each: 180, cup: 140 }, 'Hood River Anjou and Bartlett pears.'],
  ['cranberries', 'Cranberries', 'fruit', '10-12', 0, [], [46, 0.4, 0.1, 0.01, 12, 3.6, 4.3, 2, 80, 8, 0.2, 6, 3, 14, 0, 5, 1, 0], ['winter-squash', 'hazelnuts', 'brussels-sprouts', 'maple-syrup', 'oats', 'apples'], { cup: 100 }, 'Grown in coastal bogs near Long Beach, WA and Bandon, OR.'],
  ['lemon', 'Lemon', 'pantry', 'all', 0, [], [29, 1.1, 0.3, 0.04, 9.3, 2.8, 2.5, 2, 138, 26, 0.6, 8, 1, 53, 0, 0, 11, 0], ['asparagus', 'salmon', 'halibut', 'garlic', 'dill', 'spot-prawns', 'kale', 'olive-oil'], { each: 58, tbsp: 15, tsp: 5 }, null, 1],
  ['avocado', 'Avocado', 'pantry', 'all', 0, [], [160, 2, 14.7, 2.1, 8.5, 6.7, 0.7, 7, 485, 12, 0.6, 29, 7, 10, 0, 21, 81, 0], ['crab', 'rockfish', 'corn-tortillas', 'tomatoes', 'lemon', 'eggs'], { each: 150 }, null, 1],

  // ---------- Herbs ----------
  ['basil', 'Basil', 'herb', '7-9', 0, [], [23, 3.2, 0.6, 0.04, 2.7, 1.6, 0.3, 4, 295, 177, 3.2, 64, 264, 18, 0, 414.8, 68, 0], ['tomatoes', 'zucchini', 'strawberries', 'peaches', 'garlic', 'parmesan', 'olive-oil'], { cup: 21, tbsp: 2.6 }],
  ['dill', 'Dill', 'herb', '6-9', 0, [], [43, 3.5, 1.1, 0.06, 7, 2.1, 0, 61, 738, 208, 6.6, 55, 386, 85, 0, 0, 150, 0], ['salmon', 'cucumber', 'potatoes', 'greek-yogurt', 'beets', 'eggs', 'zucchini'], { tbsp: 1 }],
  ['parsley', 'Parsley', 'herb', '4-11', 0, [], [36, 3, 0.8, 0.13, 6.3, 3.3, 0.9, 56, 554, 138, 6.2, 50, 421, 133, 0, 1640, 152, 0], ['garlic', 'lemon', 'mussels', 'lamb', 'potatoes', 'olive-oil'], { cup: 60, tbsp: 3.8 }],
  ['mint', 'Mint', 'herb', '5-10', 0, [], [70, 3.8, 0.9, 0.24, 14.9, 8, 0, 31, 569, 243, 5.1, 80, 212, 31.8, 0, 0, 114, 0], ['peas', 'lamb', 'feta', 'cucumber', 'strawberries', 'greek-yogurt', 'zucchini'], { tbsp: 3.2 }],
  ['chives', 'Chives', 'herb', '3-10', 0, [], [30, 3.3, 0.7, 0.15, 4.4, 2.5, 1.9, 3, 296, 92, 1.6, 42, 218, 58, 0, 212, 105, 0], ['eggs', 'potatoes', 'crab', 'radishes', 'goat-cheese', 'asparagus'], { tbsp: 3 }],
  ['thyme', 'Thyme', 'herb', 'all', 0, [], [101, 5.6, 1.7, 0.47, 24.5, 14, 0, 9, 609, 405, 17.5, 160, 238, 160, 0, 0, 45, 0], ['chanterelles', 'winter-squash', 'chicken-thigh', 'mushrooms-cremini', 'onions', 'carrots', 'lentils'], { tsp: 0.8, tbsp: 2.4 }],
  ['rosemary', 'Rosemary', 'herb', 'all', 0, [], [131, 3.3, 5.9, 2.8, 20.7, 14.1, 0, 26, 668, 317, 6.7, 91, 146, 21.8, 0, 0, 109, 0], ['potatoes', 'lamb', 'pork', 'chicken-thigh', 'pears', 'garlic', 'parsnips'], { tsp: 1.2, tbsp: 3.4 }],

  // ---------- Wild mushrooms (forage) ----------
  ['morels', 'Morel mushrooms', 'mushroom', '4-6', 1, [], [31, 3.1, 0.6, 0.07, 5.1, 2.8, 0.6, 21, 411, 43, 12.2, 19, 0, 0, 5.1, 0, 9, 0], ['asparagus', 'butter', 'shallots', 'eggs', 'heavy-cream', 'fiddleheads', 'rice'], { cup: 66 }, 'Spring burn sites and Cascade foothills. Always cook morels; learn to tell them from false morels (Gyromitra).'],
  ['chanterelles', 'Golden chanterelles', 'mushroom', '7-11', 1, [], [38, 1.5, 0.5, 0.05, 6.9, 3.8, 1.2, 9, 506, 15, 3.5, 13, 0, 0, 5.3, 0, 2, 0], ['butter', 'thyme', 'shallots', 'eggs', 'chicken-thigh', 'heavy-cream', 'farro', 'kale', 'garlic'], { cup: 54 }, 'Douglas-fir forests after fall rains. Look for false gills (ridges) and compare against jack-o\'-lanterns.'],
  ['porcini', 'Porcini (king bolete)', 'mushroom', '5-6,9-10', 1, [], [26, 2.6, 0.4, 0.06, 4, 2.5, 1, 6, 350, 5, 1, 10, 0, 0, 3, 0, 20, 0], ['pasta', 'parmesan', 'garlic', 'butter', 'parsley', 'thyme'], { cup: 70 }, 'Spring kings in the high Cascades; fall kings on the coast. Check for worms.'],
  ['matsutake', 'Matsutake', 'mushroom', '9-11', 1, [], [26, 2, 0.6, 0.06, 8.2, 4.7, 1, 2, 410, 6, 1.3, 8, 0, 0, 0.6, 0, 63, 0], ['rice', 'soy-sauce', 'ginger', 'white-wine', 'kelp'], { cup: 70 }, 'Sandy soils under pine and hemlock in the Cascades and Oregon coast. Requires a permit in many national forests.'],
  ['lobster-mushroom', 'Lobster mushrooms', 'mushroom', '8-10', 1, [], [30, 2.5, 0.4, 0.05, 5, 3, 1, 5, 350, 5, 1, 10, 0, 0, 1, 0, 20, 0], ['butter', 'heavy-cream', 'shallots', 'crab', 'thyme'], { cup: 70 }, 'A parasitized Russula; only collect firm, bright specimens.'],
  ['hedgehog-mushroom', 'Hedgehog mushrooms', 'mushroom', '10-12,1', 1, [], [30, 2, 0.4, 0.05, 5, 3, 1, 5, 300, 5, 1, 10, 0, 0, 1, 0, 20, 0], ['butter', 'eggs', 'thyme', 'shallots', 'potatoes'], { cup: 70 }, 'Teeth instead of gills; a forgiving beginner mushroom.'],
  ['chicken-of-the-woods', 'Chicken of the woods', 'mushroom', '8-10', 1, [], [33, 3, 0.5, 0.06, 5, 3, 1, 10, 300, 5, 1, 10, 0, 0, 1, 0, 20, 0], ['corn-tortillas', 'lemon', 'garlic', 'cabbage', 'avocado', 'butter'], { cup: 70 }, 'Avoid specimens on conifers or eucalyptus; cook thoroughly and try a small amount first.'],
  ['oyster-mushrooms', 'Oyster mushrooms', 'mushroom', '3-11', 1, [], [33, 3.3, 0.4, 0.06, 6.1, 2.3, 1.1, 18, 420, 3, 1.3, 18, 2, 0, 0.7, 0, 38, 0], ['garlic', 'thyme', 'butter', 'sourdough', 'soy-sauce', 'tofu'], { cup: 86 }, 'On dead alder and cottonwood. Also widely cultivated.'],
  ['mushrooms-cremini', 'Cremini mushrooms', 'mushroom', 'all', 0, [], [22, 2.5, 0.1, 0.01, 4.3, 0.6, 1.7, 6, 448, 18, 0.4, 9, 0, 0, 0.1, 0, 25, 0.1], ['thyme', 'garlic', 'lentils', 'butter', 'ground-beef', 'onions'], { cup: 72, each: 18 }, null, 1],

  // ---------- Wild greens & plants (forage) ----------
  ['nettles', 'Stinging nettles', 'wild green', '2-5', 1, [], [42, 2.7, 0.1, 0, 7.5, 6.9, 0.3, 4, 334, 481, 1.6, 57, 101, 0, 0, 498.6, 14, 0], ['potatoes', 'leeks', 'garlic', 'parmesan', 'hazelnuts', 'eggs', 'lemon'], { cup: 89 }, 'Harvest top leaves before flowering, with gloves. Blanching removes the sting.'],
  ['fiddleheads', 'Fiddlehead ferns (lady fern)', 'wild green', '3-5', 1, [], [34, 4.6, 0.4, 0, 5.5, 2, 0, 1, 370, 32, 1.3, 34, 181, 26.6, 0, 0, 0, 0], ['butter', 'morels', 'garlic', 'lemon', 'shallots', 'eggs'], { cup: 70 }, 'Only lady fern or ostrich fern; never eat raw. Boil 10 minutes before sautéing.'],
  ['miners-lettuce', "Miner's lettuce", 'wild green', '2-5', 1, [], [20, 2, 0.3, 0, 3, 1.5, 0.5, 10, 300, 80, 1.5, 30, 200, 33, 0, 100, 40, 0], ['radishes', 'spruce-tips', 'goat-cheese', 'lemon', 'olive-oil'], { cup: 30 }, 'Shady, moist forest edges. Tender raw.'],
  ['dandelion-greens', 'Dandelion greens', 'wild green', '3-5', 1, [], [45, 2.7, 0.7, 0.17, 9.2, 3.5, 0.7, 76, 397, 187, 3.1, 36, 508, 35, 0, 778.4, 27, 0], ['garlic', 'white-beans', 'bacon', 'lemon', 'parmesan', 'eggs'], { cup: 55 }, 'Pick young leaves away from roadsides and sprayed lawns.'],
  ['sorrel', 'Sheep sorrel', 'wild green', '3-6', 1, [], [22, 2, 0.7, 0.02, 3.2, 2.9, 0, 4, 390, 44, 2.4, 103, 200, 48, 0, 0, 13, 0], ['salmon', 'eggs', 'potatoes', 'greek-yogurt', 'butter'], { cup: 30 }, 'Lemony; high in oxalates, so enjoy in moderation.'],
  ['spruce-tips', 'Spruce & fir tips', 'wild green', '4-5', 1, [], [20, 1, 0.5, 0, 4, 2, 0, 2, 100, 20, 0.5, 10, 10, 60, 0, 0, 0, 0], ['honey', 'butter', 'salmon', 'miners-lettuce', 'apple-cider-vinegar'], { tbsp: 3 }, 'Bright green new growth only. Avoid yew, which is toxic and looks similar.'],
  ['purslane', 'Purslane', 'wild green', '6-9', 1, [], [20, 2, 0.4, 0.07, 3.4, 0, 0, 45, 494, 65, 2, 68, 66, 21, 0, 0, 12, 0], ['cucumber', 'tomatoes', 'feta', 'lemon', 'olive-oil'], { cup: 43 }, 'Garden-edge succulent. Learn to tell it from spurge (milky sap).'],
  ['watercress', 'Wild watercress', 'wild green', '3-6', 1, [], [11, 2.3, 0.1, 0.03, 1.3, 0.5, 0.2, 41, 330, 120, 0.2, 21, 160, 43, 0, 250, 9, 0], ['potatoes', 'eggs', 'salmon', 'apples', 'pears'], { cup: 34 }, 'Only from clean, fast water; liver flukes are a risk downstream of livestock. Cook if unsure.'],
  ['sea-beans', 'Sea beans (salicornia)', 'wild green', '5-8', 1, [], [20, 1.5, 0.2, 0, 3.5, 1.5, 0, 1500, 300, 100, 1, 90, 30, 10, 0, 0, 0, 0], ['salmon', 'butter', 'lemon', 'halibut', 'spot-prawns'], { cup: 60 }, 'Salt marshes of Puget Sound and the Oregon coast. Naturally very salty: skip added salt.'],
  ['kelp', 'Bull kelp', 'wild green', '4-8', 1, [], [43, 1.7, 0.6, 0.25, 9.6, 1.3, 0.6, 233, 89, 168, 2.8, 121, 6, 3, 0, 66, 180, 0], ['cucumber', 'soy-sauce', 'ginger', 'apple-cider-vinegar', 'matsutake'], { cup: 80 }, 'Cut fronds from attached, living kelp with a seaweed license where required.'],
  ['rose-hips', 'Rose hips', 'fruit', '9-11', 1, [], [162, 1.6, 0.3, 0.02, 38.2, 24.1, 2.6, 4, 429, 169, 1.1, 69, 217, 426, 0, 25.9, 3, 0], ['honey', 'apples', 'ginger'], { cup: 127 }, 'Nootka rose. Remove the hairy seeds before eating.'],
  ['elderberries', 'Blue elderberries', 'fruit', '8-9', 1, [], [73, 0.7, 0.5, 0.02, 18.4, 7, 0, 6, 280, 38, 1.6, 5, 30, 36, 0, 0, 6, 0], ['honey', 'apples', 'ginger', 'oats'], { cup: 145 }, 'Must be cooked. Raw berries, stems and leaves are toxic. Avoid red elderberry.'],
  ['huckleberries', 'Mountain huckleberries', 'fruit', '7-9', 1, [], [50, 0.6, 0.3, 0, 12, 3, 8, 1, 100, 15, 0.5, 8, 3, 10, 0, 15, 6, 0], ['greek-yogurt', 'hazelnuts', 'oats', 'honey', 'flour', 'butter', 'goat-cheese'], { cup: 145 }, 'Subalpine Cascades, Mt. Adams and Mt. Hood. Pick by hand; rakes are banned on many forests.'],
  ['blackberries', 'Blackberries (wild & Marionberry)', 'fruit', '7-9', 1, [], [43, 1.4, 0.5, 0.01, 9.6, 5.3, 4.9, 1, 162, 29, 0.6, 20, 11, 21, 0, 19.8, 25, 0], ['oats', 'greek-yogurt', 'hazelnuts', 'peaches', 'mint', 'maple-syrup'], { cup: 144 }, 'Himalayan blackberries grow on nearly every PNW roadside; pick away from traffic.'],
  ['salmonberries', 'Salmonberries', 'fruit', '5-6', 1, [], [48, 1, 0.4, 0, 11, 4, 6, 1, 150, 20, 0.5, 15, 5, 20, 0, 8, 20, 0], ['greek-yogurt', 'honey', 'oats'], { cup: 140 }, 'Coastal forests and stream banks; the first wild berry of the year.'],
  ['thimbleberries', 'Thimbleberries', 'fruit', '7-8', 1, [], [50, 1, 0.5, 0, 12, 5, 6, 1, 150, 25, 0.6, 20, 2, 20, 0, 8, 20, 0], ['greek-yogurt', 'honey', 'butter'], { cup: 130 }, 'Very soft; eat on the trail or turn into jam.'],

  // ---------- Seafood ----------
  ['salmon', 'Pacific salmon (king, sockeye, coho)', 'seafood', '5-10', 0, ['fish'], [142, 20, 6.3, 1, 0, 0, 0, 44, 490, 12, 0.8, 29, 12, 0, 11, 0.1, 25, 3.2], ['dill', 'lemon', 'asparagus', 'potatoes', 'cucumber', 'sea-beans', 'fennel', 'greek-yogurt', 'sorrel'], { lb: 453.6, fillet: 170 }, 'Choose troll- or reef-net caught Pacific salmon. Copper River & Columbia runs start in May.'],
  ['halibut', 'Pacific halibut', 'seafood', '3-9', 0, ['fish'], [91, 18.6, 1.3, 0.33, 0, 0, 0, 68, 435, 6, 0.2, 25, 7, 0, 5.1, 0.1, 12, 1.1], ['peaches', 'lemon', 'butter', 'fennel', 'tomatoes', 'sea-beans'], { fillet: 170 }],
  ['rockfish', 'Rockfish', 'seafood', 'all', 0, ['fish'], [94, 18.8, 1.6, 0.4, 0, 0, 0, 74, 405, 10, 0.3, 26, 63, 0, 1, 0.1, 10, 1.2], ['corn-tortillas', 'cabbage', 'lemon', 'avocado', 'tomatoes'], { fillet: 170 }],
  ['sablefish', 'Sablefish (black cod)', 'seafood', '3-11', 0, ['fish'], [195, 13.4, 15.3, 3.2, 0, 0, 0, 56, 358, 35, 1.3, 55, 101, 0, 0, 0, 15, 1.4], ['soy-sauce', 'ginger', 'honey', 'cabbage', 'garlic'], { fillet: 170 }],
  ['albacore', 'Albacore tuna', 'seafood', '7-10', 0, ['fish'], [136, 24, 4.5, 1, 0, 0, 0, 40, 300, 10, 1, 40, 20, 0, 5, 0, 5, 4], ['tomatoes', 'green-beans', 'eggs', 'potatoes', 'olive-oil', 'lettuce', 'soy-sauce'], { can: 140 }, 'Pole-caught Oregon and Washington albacore.'],
  ['crab', 'Dungeness crab', 'seafood', '12,1-8', 0, ['shellfish'], [86, 17.4, 1, 0.13, 0.7, 0, 0, 295, 354, 46, 0.4, 58, 31, 3, 0, 0.1, 44, 9], ['butter', 'lemon', 'chives', 'avocado', 'sweet-corn', 'lobster-mushroom'], { cup: 135 }, 'Commercial season opens around December 1. Weight is picked meat.'],
  ['spot-prawns', 'Spot prawns', 'seafood', '5-6', 0, ['shellfish'], [85, 20, 0.5, 0.1, 0, 0, 0, 119, 264, 64, 0.5, 35, 0, 0, 0, 0, 19, 1.1], ['garlic', 'butter', 'lemon', 'parsley', 'white-wine', 'sea-beans'], { lb: 453.6 }, 'A short, sweet May–June season in Puget Sound and BC.'],
  ['oysters', 'Pacific oysters (shucked)', 'seafood', '9-12,1-4', 0, ['shellfish'], [81, 9.5, 2.3, 0.5, 5, 0, 0, 106, 168, 8, 5.1, 22, 81, 8, 8, 2, 10, 16], ['shallots', 'lemon', 'apple-cider-vinegar', 'butter', 'white-wine'], { each: 25 }, 'Willapa Bay and Hood Canal. Best in cold months.'],
  ['razor-clams', 'Razor clams (cleaned)', 'seafood', '10-12,1-5', 1, ['shellfish'], [86, 14.7, 1, 0.1, 3, 0, 0, 601, 46, 46, 1.6, 19, 90, 0, 0, 0.2, 16, 11.3], ['bacon', 'potatoes', 'butter', 'celeriac', 'milk', 'thyme'], { cup: 160 }, 'Dig on WDFW/ODFW-approved days only, and check for domoic acid closures.'],
  ['mussels', 'Mussels (in shell)', 'seafood', '10-12,1-4', 1, ['shellfish'], [26, 3.6, 0.7, 0.1, 1.1, 0, 0, 86, 96, 8, 1.2, 10, 14, 2.4, 0, 0, 13, 3.6], ['white-wine', 'garlic', 'shallots', 'butter', 'parsley', 'sourdough', 'fennel'], { lb: 453.6 }, 'Always check the state shellfish safety map (PSP biotoxins) before harvesting.'],
  ['clams', 'Manila clams (in shell)', 'seafood', 'all', 1, ['shellfish'], [17, 2.9, 0.2, 0.02, 0.7, 0, 0, 120, 9, 9, 0.3, 4, 18, 0, 0, 0, 3, 2.3], ['white-wine', 'garlic', 'butter', 'pasta', 'parsley'], { lb: 453.6 }, 'Hood Canal beaches; check biotoxin closures.'],

  // ---------- Proteins ----------
  ['chicken-breast', 'Chicken breast', 'protein', 'all', 0, ['poultry'], [120, 22.5, 2.6, 0.6, 0, 0, 0, 45, 334, 5, 0.4, 28, 9, 0, 0.1, 0, 4, 0.2], ['lemon', 'garlic', 'rosemary', 'thyme', 'kale', 'broccoli'], { each: 225 }, null, 1],
  ['chicken-thigh', 'Chicken thighs', 'protein', 'all', 0, ['poultry'], [121, 19.7, 4.1, 1, 0, 0, 0, 95, 242, 7, 0.8, 22, 10, 0, 0.1, 2, 7, 0.6], ['chanterelles', 'thyme', 'rosemary', 'lemon', 'parsnips', 'carrots', 'heavy-cream'], { each: 110 }, null, 1],
  ['eggs', 'Eggs', 'protein', 'all', 0, ['egg'], [143, 12.6, 9.5, 3.1, 0.7, 0, 0.4, 142, 138, 56, 1.8, 12, 160, 0, 2, 0.3, 47, 0.9], ['asparagus', 'chives', 'chanterelles', 'spinach', 'goat-cheese', 'morels', 'nettles'], { each: 50 }, null, 1],
  ['ground-beef', 'Ground beef (grass-fed)', 'protein', 'all', 0, ['meat'], [215, 18.6, 15, 5.7, 0, 0, 0, 66, 289, 18, 2, 19, 0, 0, 0.1, 1.8, 7, 2.1], ['onions', 'mushrooms-cremini', 'carrots', 'potatoes', 'thyme'], { lb: 453.6 }, null, 1],
  ['pork', 'Pork tenderloin', 'protein', 'all', 0, ['meat'], [120, 21, 3.5, 1.2, 0, 0, 0, 52, 399, 5, 1, 27, 2, 0, 0.5, 0, 0, 0.5], ['apples', 'pears', 'rosemary', 'dijon', 'plums', 'cabbage', 'cherries'], { each: 500 }, null, 1],
  ['lamb', 'Ground lamb', 'protein', 'all', 0, ['meat'], [282, 16.6, 23.4, 10.2, 0, 0, 0, 59, 222, 16, 1.6, 21, 0, 0, 0.1, 3.6, 19, 2.3], ['mint', 'rosemary', 'greek-yogurt', 'garlic', 'eggplant', 'parsley'], { lb: 453.6 }, null, 1],
  ['bacon', 'Bacon', 'protein', 'all', 0, ['meat'], [417, 13, 40, 13.3, 1.4, 0, 0, 662, 198, 5, 0.4, 12, 11, 0, 0.2, 0, 1, 0.4], ['brussels-sprouts', 'potatoes', 'razor-clams', 'cabbage', 'peas', 'dandelion-greens', 'eggs'], { slice: 28 }, null, 1],
  ['tofu', 'Tofu (firm)', 'protein', 'all', 0, ['soy'], [144, 17.3, 8.7, 1.3, 2.8, 2.3, 0.6, 14, 237, 683, 2.7, 58, 0, 0.2, 0, 2.4, 29, 0], ['broccoli', 'ginger', 'soy-sauce', 'garlic', 'bell-pepper', 'oyster-mushrooms'], { block: 400 }, null, 1],

  // ---------- Legumes & grains ----------
  ['chickpeas', 'Chickpeas (cooked)', 'legume', 'all', 0, ['legume'], [164, 8.9, 2.6, 0.3, 27.4, 7.6, 4.8, 7, 291, 49, 2.9, 48, 1, 1.3, 0, 4, 172, 0], ['pumpkin', 'spinach', 'cauliflower', 'lemon', 'garlic', 'coconut-milk'], { can: 240, cup: 164 }, null, 1],
  ['white-beans', 'White beans (cooked)', 'legume', 'all', 0, ['legume'], [139, 9.7, 0.4, 0.1, 25.1, 6.3, 0.3, 6, 561, 90, 3.7, 63, 0, 0, 0, 3.5, 81, 0], ['kale', 'rosemary', 'garlic', 'sweet-corn', 'dandelion-greens', 'chard'], { can: 240, cup: 179 }, null, 1],
  ['lentils', 'Lentils (dry)', 'legume', 'all', 0, ['legume'], [352, 24.6, 1.1, 0.15, 63.4, 10.7, 2, 6, 677, 35, 6.5, 47, 2, 4.5, 0, 5, 479, 0], ['carrots', 'thyme', 'mushrooms-cremini', 'kale', 'onions'], { cup: 192 }, 'The Palouse grows most US lentils.', 1],
  ['rice', 'Rice (dry)', 'grain', 'all', 0, ['grain'], [365, 7.1, 0.7, 0.2, 80, 1.3, 0.1, 5, 115, 28, 0.8, 25, 0, 0, 0, 0, 8, 0], ['matsutake', 'morels', 'soy-sauce', 'ginger', 'tofu'], { cup: 185 }, null, 1],
  ['quinoa', 'Quinoa (dry)', 'grain', 'all', 0, ['grain'], [368, 14.1, 6.1, 0.7, 64.2, 7, 0, 5, 563, 47, 4.6, 197, 1, 0, 0, 0, 184, 0], ['kale', 'lemon', 'chickpeas', 'cucumber', 'feta'], { cup: 170 }, null, 1],
  ['farro', 'Farro (dry)', 'grain', 'all', 0, ['grain', 'gluten'], [340, 14, 2.5, 0.4, 67, 10, 1, 5, 350, 30, 4, 120, 0, 0, 0, 0, 30, 0], ['chanterelles', 'kale', 'parmesan', 'hazelnuts', 'winter-squash'], { cup: 200 }, 'Washington-grown emmer farro.', 1],
  ['pasta', 'Pasta (dry)', 'grain', 'all', 0, ['grain', 'gluten'], [371, 13, 1.5, 0.3, 74.7, 3.2, 2.7, 6, 223, 21, 1.3, 53, 0, 0, 0, 0.1, 18, 0], ['porcini', 'parmesan', 'garlic', 'clams', 'basil', 'nettles'], { lb: 453.6 }, null, 1],
  ['sourdough', 'Sourdough bread', 'grain', 'all', 0, ['grain', 'gluten'], [272, 10.8, 2.4, 0.5, 51.9, 2.2, 2, 602, 117, 52, 3.4, 26, 0, 0, 0, 0.5, 98, 0], ['tomatoes', 'mussels', 'oyster-mushrooms', 'butter', 'goat-cheese'], { slice: 50 }, null, 1],
  ['flour', 'All-purpose flour', 'grain', 'all', 0, ['grain', 'gluten'], [364, 10.3, 1, 0.15, 76.3, 2.7, 0.3, 2, 107, 15, 4.6, 22, 0, 0, 0, 0.3, 291, 0], ['butter', 'huckleberries', 'eggs'], { cup: 125, tbsp: 8 }, null, 1],
  ['oats', 'Rolled oats', 'grain', 'all', 0, ['grain'], [389, 16.9, 6.9, 1.2, 66.3, 10.6, 0, 2, 429, 54, 4.7, 177, 0, 0, 0, 2, 56, 0], ['blackberries', 'huckleberries', 'apples', 'rhubarb', 'maple-syrup', 'hazelnuts'], { cup: 80 }, 'Certified gluten-free oats are widely available.', 1],
  ['corn-tortillas', 'Corn tortillas', 'grain', 'all', 0, ['grain'], [218, 5.7, 2.9, 0.4, 44.6, 6.3, 0.9, 45, 186, 81, 1.2, 72, 0, 0, 0, 0, 30, 0], ['rockfish', 'chicken-of-the-woods', 'cabbage', 'avocado'], { each: 26 }, null, 1],
  ['almond-flour', 'Almond flour', 'nut', 'all', 0, ['nut'], [571, 21.4, 50, 3.8, 21.4, 10.7, 3.6, 1, 705, 264, 3.7, 268, 0, 0, 0, 0, 44, 0], ['eggs', 'butter', 'crab'], { cup: 96, tbsp: 7 }, null, 1],

  // ---------- Nuts ----------
  ['hazelnuts', 'Hazelnuts', 'nut', '9-12,1-3', 0, ['nut'], [628, 15, 60.8, 4.5, 16.7, 9.7, 4.3, 0, 680, 114, 4.7, 163, 1, 6.3, 0, 14.2, 113, 0], ['kale', 'beets', 'winter-squash', 'apples', 'goat-cheese', 'chanterelles', 'huckleberries', 'pears'], { cup: 135, tbsp: 8 }, "Oregon's Willamette Valley grows ~99% of US hazelnuts."],
  ['walnuts', 'Walnuts', 'nut', 'all', 0, ['nut'], [654, 15.2, 65.2, 6.1, 13.7, 6.7, 2.6, 2, 441, 98, 2.9, 158, 1, 1.3, 0, 2.7, 98, 0], ['beets', 'apples', 'pears', 'blue-cheese-less', 'oats'], { cup: 117 }, null, 1],
  ['almonds', 'Almonds', 'nut', 'all', 0, ['nut'], [579, 21.2, 49.9, 3.8, 21.6, 12.5, 4.4, 1, 733, 269, 3.7, 270, 0, 0, 0, 0, 44, 0], ['blueberries', 'oats', 'cherries'], { cup: 143 }, null, 1],

  // ---------- Dairy ----------
  ['butter', 'Butter', 'dairy', 'all', 0, ['dairy'], [717, 0.9, 81.1, 51.4, 0.1, 0, 0.1, 11, 24, 24, 0, 2, 684, 0, 1.5, 7, 3, 0.2], ['morels', 'chanterelles', 'crab', 'radishes', 'sweet-corn', 'garlic'], { tbsp: 14, tsp: 4.7, cup: 227 }, null, 1],
  ['heavy-cream', 'Heavy cream', 'dairy', 'all', 0, ['dairy'], [340, 2.8, 36, 23, 2.7, 0, 2.9, 27, 95, 66, 0, 7, 411, 0.6, 1.6, 3.2, 4, 0.2], ['chanterelles', 'morels', 'leeks', 'cauliflower', 'chicken-thigh'], { tbsp: 15, cup: 238 }, null, 1],
  ['milk', 'Milk', 'dairy', 'all', 0, ['dairy'], [61, 3.2, 3.3, 1.9, 4.8, 0, 5, 43, 132, 113, 0, 10, 46, 0, 1.3, 0.3, 5, 0.5], ['oats', 'razor-clams', 'potatoes'], { cup: 244, tbsp: 15 }, null, 1],
  ['greek-yogurt', 'Greek yogurt', 'dairy', 'all', 0, ['dairy'], [97, 9, 5, 2.4, 3.9, 0, 3.6, 35, 141, 100, 0.1, 11, 27, 0, 0.1, 0.2, 7, 0.8], ['huckleberries', 'cucumber', 'dill', 'mint', 'lamb', 'honey', 'strawberries'], { cup: 245, tbsp: 15 }, null, 1],
  ['parmesan', 'Parmesan', 'dairy', 'all', 0, ['dairy'], [392, 35.8, 25.8, 16.4, 3.2, 0, 0.8, 1602, 92, 1184, 0.8, 44, 207, 0, 0.5, 1.7, 7, 1.2], ['asparagus', 'porcini', 'kale', 'nettles', 'pasta', 'farro'], { cup: 100, tbsp: 5 }, null, 1],
  ['goat-cheese', 'Goat cheese (chèvre)', 'dairy', 'all', 0, ['dairy'], [264, 18.5, 21.1, 14.6, 0.1, 0, 0.1, 368, 26, 140, 1.9, 16, 288, 0, 0.4, 1.8, 12, 0.2], ['beets', 'arugula', 'cherries', 'hazelnuts', 'winter-squash', 'eggs'], { tbsp: 14 }, null, 1],
  ['feta', 'Feta', 'dairy', 'all', 0, ['dairy'], [264, 14.2, 21.3, 14.9, 4.1, 0, 4.1, 1116, 62, 493, 0.7, 19, 125, 0, 0.4, 1.8, 32, 1.7], ['peas', 'mint', 'tomatoes', 'cucumber', 'zucchini', 'spinach', 'purslane'], { cup: 150 }, null, 1],
  ['cheddar', 'Aged cheddar', 'dairy', 'all', 0, ['dairy'], [403, 24.9, 33.1, 21.1, 1.3, 0, 0.5, 621, 98, 721, 0.7, 28, 265, 0, 0.6, 2.8, 18, 0.8], ['apples', 'cauliflower', 'broccoli', 'kale', 'leeks'], { cup: 113 }, 'Tillamook country, Oregon coast.', 1],

  // ---------- Pantry ----------
  ['olive-oil', 'Olive oil', 'pantry', 'all', 0, [], [884, 0, 100, 13.8, 0, 0, 0, 2, 1, 1, 0.6, 0, 0, 0, 0, 60.2, 0, 0], ['tomatoes', 'garlic', 'lemon', 'basil', 'zucchini'], { tbsp: 13.5, tsp: 4.5, cup: 216 }, null, 1],
  ['coconut-milk', 'Coconut milk (canned)', 'pantry', 'all', 0, [], [197, 2, 21.3, 18.9, 2.8, 0, 1.8, 13, 220, 18, 3.3, 46, 0, 1, 0, 0.1, 14, 0], ['pumpkin', 'winter-squash', 'ginger', 'chickpeas'], { can: 400, cup: 240 }, null, 1],
  ['almond-milk', 'Almond milk (unsweetened)', 'pantry', 'all', 0, ['nut'], [15, 0.6, 1.2, 0.1, 0.6, 0.2, 0, 72, 67, 184, 0.3, 6, 50, 0, 1, 0, 0, 0], ['oats', 'blackberries'], { cup: 240 }, null, 1],
  ['stock', 'Chicken stock', 'pantry', 'all', 0, ['poultry'], [15, 1.2, 0.5, 0.1, 1.4, 0, 0.6, 300, 90, 6, 0.2, 3, 0, 0, 0, 0, 2, 0.1], ['rice', 'potatoes', 'leeks'], { cup: 240 }, null, 1],
  ['veg-stock', 'Vegetable stock', 'pantry', 'all', 0, [], [5, 0.2, 0.1, 0, 1, 0, 0.4, 250, 80, 5, 0.1, 2, 0, 0, 0, 0, 1, 0], ['lentils', 'nettles', 'winter-squash'], { cup: 240 }, null, 1],
  ['white-wine', 'Dry white wine', 'pantry', 'all', 0, ['alcohol'], [82, 0.1, 0, 0, 2.6, 0, 1, 5, 71, 9, 0.3, 10, 0, 0, 0, 0, 0, 0], ['mussels', 'clams', 'shallots', 'chanterelles', 'spot-prawns'], { cup: 240, tbsp: 15 }, 'Washington Sauvignon Blanc or Oregon Pinot Gris.', 1],
  ['apple-cider-vinegar', 'Apple cider vinegar', 'pantry', 'all', 0, [], [22, 0, 0, 0, 0.9, 0, 0.4, 5, 73, 7, 0.2, 5, 0, 0, 0, 0, 0, 0], ['beets', 'cabbage', 'kale', 'oysters'], { tbsp: 15, tsp: 5 }, null, 1],
  ['dijon', 'Dijon mustard', 'pantry', 'all', 0, [], [66, 4, 3.3, 0.2, 5.8, 3.3, 0.9, 1135, 138, 63, 1.6, 48, 4, 1.5, 0, 1.4, 7, 0], ['pork', 'lettuce', 'crab', 'kale'], { tbsp: 15, tsp: 5 }, null, 1],
  ['soy-sauce', 'Soy sauce', 'pantry', 'all', 0, ['soy', 'gluten'], [53, 8.1, 0.6, 0.1, 4.9, 0.8, 0.4, 5493, 435, 33, 1.5, 43, 0, 0, 0, 0, 18, 0], ['ginger', 'sablefish', 'tofu', 'matsutake', 'kelp', 'broccoli'], { tbsp: 16, tsp: 5.3 }, null, 1],
  ['coconut-aminos', 'Coconut aminos', 'pantry', 'all', 0, [], [33, 0, 0, 0, 6.7, 0, 6.7, 1800, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ['ginger', 'tofu'], { tbsp: 15, tsp: 5 }, null, 1],
  ['nutritional-yeast', 'Nutritional yeast', 'pantry', 'all', 0, [], [380, 50, 5, 0.7, 36, 20, 0, 40, 2000, 30, 5, 100, 0, 0, 0, 0, 1500, 110], ['kale', 'pasta', 'cauliflower'], { tbsp: 5 }, 'Fortified brands supply B12.', 1],
  ['honey', 'Honey', 'pantry', 'all', 0, ['honey', 'sweetener'], [304, 0.3, 0, 0, 82.4, 0.2, 82.1, 4, 52, 6, 0.4, 2, 0, 0.5, 0, 0, 2, 0], ['greek-yogurt', 'carrots', 'parsnips', 'spruce-tips', 'rhubarb', 'goat-cheese'], { tbsp: 21, tsp: 7 }, null, 1],
  ['maple-syrup', 'Maple syrup', 'pantry', 'all', 0, ['sweetener'], [260, 0, 0.1, 0, 67, 0, 60, 12, 212, 102, 0.1, 21, 0, 0, 0, 0, 0, 0], ['winter-squash', 'brussels-sprouts', 'oats', 'apples', 'cranberries'], { tbsp: 20, tsp: 6.7 }, null, 1],
  ['sugar', 'Sugar', 'pantry', 'all', 0, ['sugar', 'sweetener'], [387, 0, 0, 0, 100, 0, 100, 1, 2, 1, 0.05, 0, 0, 0, 0, 0, 0, 0], ['rhubarb', 'strawberries'], { cup: 200, tbsp: 12.5, tsp: 4.2 }, null, 1],
  ['salt', 'Salt', 'pantry', 'all', 0, [], [0, 0, 0, 0, 0, 0, 0, 38758, 8, 24, 0.3, 1, 0, 0, 0, 0, 0, 0], [], { tsp: 6, pinch: 0.4 }, null, 1],
]

export const CATEGORIES = {
  vegetable: 'Vegetables',
  fruit: 'Fruit',
  herb: 'Herbs',
  mushroom: 'Mushrooms',
  'wild green': 'Wild greens & plants',
  seafood: 'Seafood',
  protein: 'Meat, eggs & tofu',
  legume: 'Legumes',
  grain: 'Grains & bread',
  nut: 'Nuts',
  dairy: 'Dairy',
  pantry: 'Pantry',
}

const PNW = new Set(PNW_IDS)

// Nutrition comes from USDA SR28 where an ingredient is mapped (scripts/usda-map.txt);
// the hand-entered values are used for wild foods USDA does not cover.
export const INGREDIENTS = [...RAW, ...RAW_GENERAL, ...EXTENDED_ROWS].map(([id, name, cat, m, forage, f, n, p, u, note, staple, pnw]) => ({
  id,
  name,
  cat,
  months: months(m),
  forage: !!forage,
  pnw: !!forage || !!pnw || PNW.has(id),
  usda: USDA[id] ? { ndb: USDA[id].ndb, desc: USDA[id].desc } : null,
  staple: !!staple,
  flags: f,
  nutrition: nutritionFromArray(USDA[id]?.n || n),
  pairs: p,
  units: { ...(USDA[id]?.units || {}), ...(u || {}) },
  note: note || null,
}))

export const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]))

// Make the pairing graph symmetric and drop ids that are not in the catalog.
for (const ing of INGREDIENTS) {
  ing.pairs = ing.pairs.filter((id) => INGREDIENT_BY_ID[id] && id !== ing.id)
}
for (const ing of INGREDIENTS) {
  for (const id of ing.pairs) {
    const other = INGREDIENT_BY_ID[id]
    if (!other.pairs.includes(ing.id)) other.pairs.push(ing.id)
  }
}

export function getIngredient(id) {
  return INGREDIENT_BY_ID[id]
}

export function inSeason(ing, month) {
  return ing.months.includes(month)
}
