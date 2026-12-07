// Widely available ingredients beyond the Pacific Northwest. Same row format as
// ingredients.js. Months are typical US peak season; imported and shelf-stable items
// are marked as staples.
export const RAW_GENERAL = [
  // ---------- Fruit ----------
  ['orange', 'Oranges', 'fruit', '12-4', 0, [], [47, 0.9, 0.1, 0.02, 11.8, 2.4, 9.4, 0, 181, 40, 0.1, 10, 11, 53.2, 0, 0, 30, 0], ['fennel', 'beets', 'dark-chocolate', 'cranberries', 'arugula', 'duck', 'olive-oil', 'pork-shoulder'], { each: 130, tbsp: 15 }, 'California and Florida navels peak in winter.'],
  ['grapefruit', 'Grapefruit', 'fruit', '12-4', 0, [], [42, 0.8, 0.1, 0.02, 10.7, 1.6, 6.9, 0, 135, 22, 0.1, 9, 58, 31.2, 0, 0, 13, 0], ['avocado', 'arugula', 'fennel', 'honey', 'mint', 'scallops'], { each: 250 }],
  ['lime', 'Lime', 'fruit', 'all', 0, [], [30, 0.7, 0.2, 0.02, 10.5, 2.8, 1.7, 2, 102, 33, 0.6, 6, 2, 29.1, 0, 0.6, 8, 0], ['avocado', 'cilantro', 'chiles', 'shrimp', 'mango', 'coconut-milk', 'fish-sauce', 'black-beans'], { each: 67, tbsp: 15, tsp: 5 }, null, 1],
  ['mango', 'Mango', 'fruit', '5-9', 0, [], [60, 0.8, 0.4, 0.09, 15, 1.6, 13.7, 1, 168, 11, 0.2, 10, 54, 36.4, 0, 4.2, 43, 0], ['lime', 'chiles', 'cilantro', 'shrimp', 'coconut-milk', 'avocado', 'greek-yogurt'], { each: 200, cup: 165 }],
  ['pineapple', 'Pineapple', 'fruit', '3-7', 0, [], [50, 0.5, 0.1, 0.01, 13.1, 1.4, 9.9, 1, 109, 13, 0.3, 12, 3, 47.8, 0, 0.7, 18, 0], ['lime', 'chiles', 'pork-shoulder', 'cilantro', 'coconut-milk', 'ginger'], { each: 900, cup: 165 }],
  ['banana', 'Bananas', 'fruit', 'all', 0, [], [89, 1.1, 0.3, 0.1, 22.8, 2.6, 12.2, 1, 358, 5, 0.3, 27, 3, 8.7, 0, 0.5, 20, 0], ['oats', 'peanut-butter', 'dark-chocolate', 'cinnamon', 'walnuts', 'honey', 'chia-seeds'], { each: 118, cup: 150 }, null, 1],
  ['figs', 'Figs', 'fruit', '8-10', 0, [], [74, 0.8, 0.3, 0.06, 19.2, 2.9, 16.3, 1, 232, 35, 0.4, 17, 7, 2, 0, 4.7, 6, 0], ['goat-cheese', 'honey', 'walnuts', 'arugula', 'balsamic', 'ricotta', 'pistachios'], { each: 50 }],
  ['pomegranate', 'Pomegranate', 'fruit', '9-12', 0, [], [83, 1.7, 1.2, 0.12, 18.7, 4, 13.7, 3, 236, 10, 0.3, 12, 0, 10.2, 0, 16.4, 38, 0], ['lamb', 'mint', 'feta', 'walnuts', 'couscous', 'greek-yogurt', 'tahini'], { each: 280, cup: 174 }, 'Quantities are arils (seeds).'],
  ['grapes', 'Grapes', 'fruit', '8-10', 0, [], [69, 0.7, 0.2, 0.05, 18.1, 0.9, 15.5, 2, 191, 10, 0.4, 7, 3, 3.2, 0, 14.6, 2, 0], ['cheddar', 'walnuts', 'chicken-breast', 'goat-cheese', 'rosemary'], { cup: 151 }],
  ['watermelon', 'Watermelon', 'fruit', '7-9', 0, [], [30, 0.6, 0.2, 0.02, 7.6, 0.4, 6.2, 1, 112, 7, 0.2, 10, 28, 8.1, 0, 0.1, 3, 0], ['feta', 'mint', 'lime', 'cucumber', 'chiles'], { cup: 152 }],
  ['melon', 'Cantaloupe & melons', 'fruit', '7-9', 0, [], [34, 0.8, 0.2, 0.05, 8.2, 0.9, 7.9, 16, 267, 9, 0.2, 12, 169, 36.7, 0, 2.5, 21, 0], ['mint', 'lime', 'basil', 'greek-yogurt', 'mozzarella'], { cup: 160, each: 550 }],
  ['apricots', 'Apricots', 'fruit', '6-7', 0, [], [48, 1.4, 0.4, 0.03, 11.1, 2, 9.2, 1, 259, 13, 0.4, 10, 96, 10, 0, 3.3, 9, 0], ['almonds', 'honey', 'pork', 'greek-yogurt', 'lamb', 'goat-cheese'], { each: 35 }],
  ['dates', 'Medjool dates', 'fruit', 'all', 0, [], [277, 1.8, 0.2, 0, 75, 6.7, 66.5, 1, 696, 64, 0.9, 54, 7, 0, 0, 2.7, 15, 0], ['almonds', 'oats', 'cinnamon', 'walnuts', 'banana', 'tahini'], { each: 24 }, null, 1],

  // ---------- Vegetables ----------
  ['sweet-potato', 'Sweet potatoes', 'vegetable', '9-12,1-3', 0, [], [86, 1.6, 0.1, 0.02, 20.1, 3, 4.2, 55, 337, 30, 0.6, 25, 709, 2.4, 0, 1.8, 11, 0], ['black-beans', 'chiles', 'lime', 'cinnamon', 'maple-syrup', 'kale', 'chickpeas', 'cumin', 'turkey', 'pecans'], { each: 130, cup: 133 }],
  ['artichokes', 'Artichokes', 'vegetable', '3-5,9-10', 0, [], [47, 3.3, 0.2, 0.04, 10.5, 5.4, 1, 94, 370, 44, 1.3, 60, 1, 11.7, 0, 14.8, 68, 0], ['lemon', 'garlic', 'parmesan', 'olive-oil', 'butter', 'mint'], { each: 128 }],
  ['okra', 'Okra', 'vegetable', '7-9', 0, [], [33, 1.9, 0.2, 0.03, 7.5, 3.2, 1.5, 7, 299, 82, 0.6, 57, 36, 23, 0, 31.3, 60, 0], ['tomatoes', 'onions', 'shrimp', 'chiles', 'cumin', 'rice', 'paprika'], { cup: 100 }],
  ['collard-greens', 'Collard greens', 'vegetable', '10-12,1-4', 0, [], [32, 3, 0.6, 0.06, 5.4, 4, 0.5, 17, 213, 232, 0.5, 27, 251, 35.3, 0, 437, 129, 0], ['bacon', 'garlic', 'white-beans', 'apple-cider-vinegar', 'chiles', 'sweet-potato', 'paprika'], { bunch: 400, cup: 36 }],
  ['bok-choy', 'Bok choy', 'vegetable', '3-5,9-11', 0, [], [13, 1.5, 0.2, 0.03, 2.2, 1, 1.2, 65, 252, 105, 0.8, 19, 223, 45, 0, 45.5, 66, 0], ['ginger', 'garlic', 'soy-sauce', 'sesame-oil', 'tofu', 'shiitake', 'rice-noodles', 'miso'], { each: 100, cup: 70 }],
  ['celery', 'Celery', 'vegetable', 'all', 0, [], [14, 0.7, 0.2, 0.04, 3, 1.6, 1.3, 80, 260, 40, 0.2, 11, 22, 3.1, 0, 29.3, 36, 0], ['carrots', 'onions', 'stock', 'apples', 'walnuts', 'peanut-butter'], { each: 40, cup: 101 }, null, 1],
  ['chiles', 'Chile peppers (jalapeño, serrano)', 'vegetable', '7-10', 0, [], [29, 0.9, 0.4, 0.04, 6.5, 2.8, 4.1, 3, 248, 12, 0.3, 15, 54, 118.6, 0, 18.5, 27, 0], ['lime', 'cilantro', 'tomatoes', 'avocado', 'sweet-corn', 'black-beans', 'mango', 'cheddar'], { each: 14 }],
  ['scallions', 'Scallions', 'vegetable', 'all', 0, [], [32, 1.8, 0.2, 0.03, 7.3, 2.6, 2.3, 16, 276, 72, 1.5, 20, 50, 18.8, 0, 207, 64, 0], ['ginger', 'soy-sauce', 'eggs', 'sesame-oil', 'rice', 'potatoes', 'miso'], { each: 15, bunch: 100 }, null, 1],
  ['spaghetti-squash', 'Spaghetti squash', 'vegetable', '9-12', 0, [], [31, 0.6, 0.6, 0.1, 6.9, 1.5, 2.8, 17, 108, 23, 0.3, 12, 6, 2.1, 0, 1, 12, 0], ['tomatoes', 'parmesan', 'garlic', 'basil', 'butter', 'ricotta'], { each: 1300, cup: 101 }],
  ['shiitake', 'Shiitake mushrooms', 'mushroom', 'all', 0, [], [34, 2.2, 0.5, 0.1, 6.8, 2.5, 2.4, 9, 304, 2, 0.4, 20, 0, 0, 0.4, 0, 13, 0], ['soy-sauce', 'ginger', 'bok-choy', 'garlic', 'rice-noodles', 'miso', 'tofu'], { cup: 70, each: 19 }, 'Widely cultivated.', 1],

  // ---------- Herbs ----------
  ['cilantro', 'Cilantro', 'herb', '5-10', 0, [], [23, 2.1, 0.5, 0.01, 3.7, 2.8, 0.9, 46, 521, 67, 1.8, 26, 337, 27, 0, 310, 62, 0], ['lime', 'chiles', 'avocado', 'mango', 'black-beans', 'coconut-milk', 'shrimp', 'corn-tortillas'], { cup: 16, tbsp: 1 }],
  ['sage', 'Sage', 'herb', '6-10', 0, [], [315, 10.6, 12.8, 7, 60.7, 40.3, 1.7, 11, 1070, 1652, 28.1, 428, 295, 32.4, 0, 1714.5, 274, 0], ['butter', 'winter-squash', 'pork', 'chicken-thigh', 'sweet-potato', 'white-beans', 'scallops'], { tbsp: 2, each: 1 }],
  ['oregano', 'Oregano', 'herb', '6-9', 0, [], [265, 9, 4.3, 1.6, 68.9, 42.5, 4.1, 25, 1260, 1597, 36.8, 270, 85, 2.3, 0, 621.7, 237, 0], ['tomatoes', 'feta', 'lemon', 'olive-oil', 'lamb', 'chicken-thigh', 'chickpeas', 'pork-shoulder'], { tsp: 1, tbsp: 3 }],

  // ---------- Seafood & proteins ----------
  ['shrimp', 'Shrimp', 'seafood', 'all', 0, ['shellfish'], [85, 20.1, 0.5, 0.1, 0, 0, 0, 119, 264, 64, 0.5, 35, 0, 0, 0, 0, 19, 1.1], ['garlic', 'lime', 'chiles', 'cilantro', 'mango', 'butter', 'rice', 'okra', 'coconut-milk'], { lb: 453.6 }, null, 1],
  ['cod', 'Cod', 'seafood', 'all', 0, ['fish'], [82, 17.8, 0.7, 0.1, 0, 0, 0, 54, 413, 16, 0.4, 32, 12, 1, 0.9, 0.1, 7, 0.9], ['lemon', 'potatoes', 'butter', 'parsley', 'canned-tomatoes', 'chiles', 'oregano'], { fillet: 170 }, null, 1],
  ['scallops', 'Sea scallops', 'seafood', '10-12,1-4', 0, ['shellfish'], [69, 12.1, 0.5, 0.1, 3.2, 0, 0, 392, 205, 6, 0.4, 22, 2, 0, 0, 0, 9, 1.4], ['butter', 'lemon', 'peas', 'bacon', 'sweet-corn', 'sage'], { each: 30 }],
  ['turkey', 'Ground turkey', 'protein', 'all', 0, ['poultry'], [148, 19.7, 7.7, 2.2, 0, 0, 0, 69, 250, 15, 1.1, 22, 0, 0, 0.4, 0, 6, 1.2], ['sweet-potato', 'black-beans', 'chiles', 'cumin', 'onions', 'sage'], { lb: 453.6 }, null, 1],
  ['steak', 'Beef steak (sirloin)', 'protein', 'all', 0, ['meat'], [160, 21, 8, 3.2, 0, 0, 0, 60, 330, 20, 1.7, 22, 0, 0, 0.1, 1.3, 10, 1.6], ['rosemary', 'garlic', 'potatoes', 'mushrooms-cremini', 'butter', 'parsley', 'chiles'], { each: 225 }, null, 1],
  ['pork-shoulder', 'Pork shoulder', 'protein', 'all', 0, ['meat'], [186, 17, 12.6, 4.5, 0, 0, 0, 76, 300, 18, 1.1, 19, 0, 0, 0.5, 0, 4, 0.7], ['chiles', 'cumin', 'pineapple', 'lime', 'corn-tortillas', 'cabbage', 'apples', 'oregano'], { lb: 453.6 }, null, 1],
  ['duck', 'Duck breast', 'protein', 'all', 0, ['poultry'], [132, 18.3, 6, 2.3, 0, 0, 0, 74, 271, 11, 4.5, 19, 24, 5.8, 0, 0, 25, 0.4], ['cherries', 'orange', 'plums', 'honey', 'ginger'], { each: 200 }, null, 1],
  ['tempeh', 'Tempeh', 'protein', 'all', 0, ['soy'], [192, 20.3, 10.8, 2.2, 7.6, 0, 0, 9, 412, 111, 2.7, 81, 0, 0, 0, 0, 24, 0.1], ['soy-sauce', 'maple-syrup', 'ginger', 'garlic', 'kale'], { block: 227 }, null, 1],

  // ---------- Legumes ----------
  ['black-beans', 'Black beans (cooked)', 'legume', 'all', 0, ['legume'], [132, 8.9, 0.5, 0.1, 23.7, 8.7, 0.3, 1, 355, 27, 2.1, 70, 0, 0, 0, 3.3, 149, 0], ['chiles', 'cilantro', 'lime', 'sweet-corn', 'sweet-potato', 'rice', 'avocado', 'cumin'], { can: 240, cup: 172 }, null, 1],
  ['edamame', 'Edamame (shelled)', 'legume', 'all', 0, ['legume', 'soy'], [121, 11.9, 5.2, 0.6, 8.9, 5.2, 2.2, 6, 436, 63, 2.3, 64, 9, 6.1, 0, 26.7, 311, 0], ['soy-sauce', 'sesame-oil', 'rice', 'ginger', 'scallions'], { cup: 155 }, null, 1],
  ['peanut-butter', 'Peanut butter', 'legume', 'all', 0, ['legume', 'peanut'], [588, 25.1, 50.4, 10.3, 19.6, 6, 9.2, 17, 649, 43, 1.9, 168, 0, 0, 0, 0.3, 87, 0], ['banana', 'oats', 'dark-chocolate', 'rice-noodles', 'lime', 'soy-sauce'], { tbsp: 16 }, 'Peanuts are legumes, not tree nuts.', 1],

  // ---------- Grains ----------
  ['brown-rice', 'Brown rice (dry)', 'grain', 'all', 0, ['grain'], [370, 7.9, 2.9, 0.6, 77.2, 3.5, 0.9, 7, 223, 23, 1.5, 143, 0, 0, 0, 1.9, 20, 0], ['black-beans', 'tofu', 'soy-sauce', 'edamame', 'kale'], { cup: 190 }, null, 1],
  ['rice-noodles', 'Rice noodles (dry)', 'grain', 'all', 0, ['grain'], [364, 6, 0.6, 0.2, 80.2, 1.6, 0.1, 182, 30, 18, 0.7, 12, 0, 0, 0, 0, 3, 0], ['peanut-butter', 'lime', 'shrimp', 'fish-sauce', 'cilantro', 'bok-choy'], { lb: 453.6 }, null, 1],
  ['couscous', 'Couscous (dry)', 'grain', 'all', 0, ['grain', 'gluten'], [376, 12.8, 0.6, 0.1, 77.4, 5, 0, 10, 166, 24, 1.1, 44, 0, 0, 0, 0, 20, 0], ['chickpeas', 'lemon', 'mint', 'parsley', 'feta', 'lamb', 'pomegranate'], { cup: 173 }, null, 1],
  ['barley', 'Pearl barley (dry)', 'grain', 'all', 0, ['grain', 'gluten'], [352, 9.9, 1.2, 0.2, 77.7, 15.6, 0.8, 9, 280, 29, 2.5, 79, 1, 0, 0, 2.2, 23, 0], ['mushrooms-cremini', 'steak', 'carrots', 'thyme', 'onions'], { cup: 200 }, null, 1],
  ['polenta', 'Polenta / cornmeal', 'grain', 'all', 0, ['grain'], [370, 8.1, 3.6, 0.5, 79.5, 7.3, 0.6, 35, 287, 6, 3.5, 127, 11, 0, 0, 0.3, 30, 0], ['parmesan', 'butter', 'mushrooms-cremini', 'canned-tomatoes', 'chanterelles'], { cup: 157 }, null, 1],
  ['flour-tortillas', 'Flour tortillas', 'grain', 'all', 0, ['grain', 'gluten'], [306, 8.2, 8, 3, 50, 3.5, 2, 600, 125, 120, 3.5, 20, 0, 0, 0, 0, 100, 0], ['chicken-breast', 'cheddar', 'black-beans', 'eggs'], { each: 45 }, null, 1],
  ['gf-pasta', 'Gluten-free pasta (dry)', 'grain', 'all', 0, ['grain'], [357, 7.5, 2.8, 0.5, 79, 2, 0.5, 5, 100, 10, 0.8, 40, 0, 0, 0, 0, 10, 0], ['canned-tomatoes', 'basil', 'parmesan', 'garlic'], { lb: 453.6 }, 'Rice and corn blend.', 1],
  ['panko', 'Panko breadcrumbs', 'grain', 'all', 0, ['grain', 'gluten'], [395, 13.4, 5.3, 1.2, 71.9, 4.5, 6.2, 732, 196, 183, 4.8, 43, 0, 0, 0, 0, 100, 0], ['crab', 'cod', 'eggs', 'parmesan'], { cup: 60, tbsp: 4 }, null, 1],

  // ---------- Nuts & seeds ----------
  ['pecans', 'Pecans', 'nut', 'all', 0, ['nut'], [691, 9.2, 72, 6.2, 13.9, 9.6, 4, 0, 410, 70, 2.5, 121, 3, 1.1, 0, 3.5, 22, 0], ['maple-syrup', 'sweet-potato', 'winter-squash', 'apples', 'dark-chocolate', 'oats'], { cup: 109 }, null, 1],
  ['pistachios', 'Pistachios', 'nut', 'all', 0, ['nut'], [560, 20.2, 45.3, 5.9, 27.2, 10.6, 7.7, 1, 1025, 105, 3.9, 121, 26, 5.6, 0, 0, 51, 0], ['lemon', 'honey', 'greek-yogurt', 'figs', 'lamb', 'couscous'], { cup: 123 }, null, 1],
  ['cashews', 'Cashews', 'nut', 'all', 0, ['nut'], [553, 18.2, 43.9, 7.8, 30.2, 3.3, 5.9, 12, 660, 37, 6.7, 292, 0, 0.5, 0, 34.1, 25, 0], ['soy-sauce', 'coconut-milk', 'chicken-thigh', 'broccoli', 'lime'], { cup: 137 }, null, 1],
  ['tahini', 'Tahini (sesame paste)', 'pantry', 'all', 0, [], [595, 17, 53.8, 7.5, 21.2, 9.3, 0.5, 115, 414, 426, 8.9, 95, 3, 0, 0, 0, 98, 0], ['chickpeas', 'lemon', 'garlic', 'eggplant', 'cauliflower', 'honey', 'pomegranate'], { tbsp: 15 }, null, 1],
  ['chia-seeds', 'Chia seeds', 'pantry', 'all', 0, [], [486, 16.5, 30.7, 3.3, 42.1, 34.4, 0, 16, 407, 631, 7.7, 335, 0, 1.6, 0, 0, 49, 0], ['oats', 'almond-milk', 'blackberries', 'banana', 'maple-syrup'], { tbsp: 12 }, null, 1],

  // ---------- Dairy ----------
  ['mozzarella', 'Fresh mozzarella', 'dairy', 'all', 0, ['dairy'], [300, 22.2, 22.4, 13.2, 2.2, 0, 1, 486, 76, 505, 0.4, 20, 179, 0, 0.4, 2.3, 7, 2.3], ['tomatoes', 'basil', 'olive-oil', 'peaches', 'balsamic'], { each: 225 }, null, 1],
  ['ricotta', 'Ricotta', 'dairy', 'all', 0, ['dairy'], [174, 11.3, 13, 8.3, 3, 0, 0.3, 84, 105, 207, 0.4, 11, 120, 0, 0.2, 1.1, 12, 0.3], ['lemon', 'spinach', 'honey', 'figs', 'pasta', 'peas', 'basil'], { cup: 246, tbsp: 15 }, null, 1],
  ['sour-cream', 'Sour cream', 'dairy', 'all', 0, ['dairy'], [198, 2.4, 19.4, 10.1, 4.6, 0, 3.4, 31, 125, 101, 0.1, 10, 175, 0.9, 0, 0.8, 7, 0.3], ['potatoes', 'chives', 'chiles', 'black-beans', 'dill'], { tbsp: 12, cup: 230 }, null, 1],
  ['cream-cheese', 'Cream cheese', 'dairy', 'all', 0, ['dairy'], [350, 6.2, 34.4, 20, 5.5, 0, 3.8, 314, 132, 97, 0.1, 9, 308, 0, 0, 2.9, 9, 0.2], ['salmon', 'chives', 'dill', 'sourdough'], { tbsp: 14.5 }, null, 1],

  // ---------- Pantry ----------
  ['canned-tomatoes', 'Canned tomatoes', 'pantry', 'all', 0, [], [32, 1.6, 0.3, 0.04, 7.3, 1.9, 4.4, 186, 191, 34, 1, 13, 9, 9, 0, 2.6, 8, 0], ['basil', 'garlic', 'olive-oil', 'onions', 'chickpeas', 'pasta', 'oregano'], { can: 400, cup: 240 }, null, 1],
  ['tomato-paste', 'Tomato paste', 'pantry', 'all', 0, [], [82, 4.3, 0.5, 0.1, 18.9, 4.1, 12.2, 59, 1014, 36, 3, 42, 76, 21.9, 0, 11.4, 12, 0], ['onions', 'garlic', 'lentils', 'ground-beef'], { tbsp: 16 }, null, 1],
  ['miso', 'White miso', 'pantry', 'all', 0, ['soy'], [198, 12.8, 6, 1.2, 25.4, 5.4, 6.2, 3728, 210, 57, 2.5, 48, 4, 0, 0, 29.3, 19, 0.1], ['sablefish', 'butter', 'shiitake', 'tofu', 'kelp', 'scallions', 'eggplant'], { tbsp: 17 }, null, 1],
  ['fish-sauce', 'Fish sauce', 'pantry', 'all', 0, ['fish'], [35, 5.1, 0, 0, 3.6, 0, 3.6, 7851, 288, 43, 0.8, 175, 4, 0.5, 0, 0.3, 51, 0.5], ['lime', 'chiles', 'cilantro', 'rice-noodles', 'shrimp', 'cabbage'], { tbsp: 18, tsp: 6 }, null, 1],
  ['sesame-oil', 'Toasted sesame oil', 'pantry', 'all', 0, [], [884, 0, 100, 14.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 13.6, 0, 0], ['soy-sauce', 'ginger', 'scallions', 'bok-choy', 'rice-noodles'], { tbsp: 13.6, tsp: 4.5 }, null, 1],
  ['coconut-oil', 'Coconut oil', 'pantry', 'all', 0, [], [892, 0, 99.1, 82.5, 0, 0, 0, 0, 0, 1, 0.1, 0, 0, 0, 0, 0.6, 0, 0], ['coconut-milk', 'sweet-potato', 'curry-powder'], { tbsp: 13.6, tsp: 4.5 }, null, 1],
  ['balsamic', 'Balsamic vinegar', 'pantry', 'all', 0, [], [88, 0.5, 0, 0, 17, 0, 15, 23, 112, 27, 0.7, 12, 0, 0, 0, 0, 0, 0], ['strawberries', 'tomatoes', 'figs', 'arugula', 'beets', 'mozzarella'], { tbsp: 16 }, null, 1],
  ['red-wine-vinegar', 'Red wine vinegar', 'pantry', 'all', 0, [], [19, 0, 0, 0, 0.3, 0, 0, 8, 39, 6, 0.5, 4, 0, 0.5, 0, 0, 0, 0], ['olive-oil', 'oregano', 'shallots', 'parsley'], { tbsp: 15 }, null, 1],
  ['mayonnaise', 'Mayonnaise', 'pantry', 'all', 0, ['egg'], [680, 1, 74.9, 11.7, 0.6, 0, 0.6, 635, 20, 8, 0.2, 1, 64, 0, 0.2, 163, 7, 0.1], ['crab', 'potatoes', 'eggs', 'albacore', 'dijon'], { tbsp: 13.8 }, null, 1],
  ['dark-chocolate', 'Dark chocolate (70%+)', 'pantry', 'all', 0, ['sugar', 'sweetener'], [598, 7.8, 42.6, 24.5, 45.9, 10.9, 24, 20, 715, 73, 11.9, 228, 2, 0, 0, 7.3, 0, 0.3], ['raspberries', 'cherries', 'hazelnuts', 'banana', 'orange', 'peanut-butter', 'almonds'], {}, 'Check labels: some dark chocolate contains milk.', 1],
  ['vanilla', 'Vanilla extract', 'pantry', 'all', 0, ['alcohol'], [288, 0.1, 0.1, 0, 12.7, 0, 12.7, 9, 148, 11, 0.1, 12, 0, 0, 0, 0, 0, 0], ['oats', 'banana', 'greek-yogurt'], { tsp: 4.2 }, null, 1],
  ['cumin', 'Ground cumin', 'pantry', 'all', 0, [], [375, 17.8, 22.3, 1.5, 44.2, 10.5, 2.3, 168, 1788, 931, 66.4, 366, 64, 7.7, 0, 5.4, 10, 0], ['chiles', 'black-beans', 'lamb', 'chickpeas', 'carrots', 'sweet-potato', 'cilantro'], { tsp: 2.1, tbsp: 6 }, null, 1],
  ['paprika', 'Smoked paprika', 'pantry', 'all', 0, [], [282, 14.1, 12.9, 2.1, 54, 34.9, 10.3, 68, 2280, 229, 21.1, 178, 2463, 0.9, 0, 80.3, 49, 0], ['potatoes', 'chicken-thigh', 'chickpeas', 'eggs', 'shrimp'], { tsp: 2.3, tbsp: 7 }, null, 1],
  ['cinnamon', 'Ground cinnamon', 'pantry', 'all', 0, [], [247, 4, 1.2, 0.3, 80.6, 53.1, 2.2, 10, 431, 1002, 8.3, 60, 15, 3.8, 0, 31.2, 6, 0], ['apples', 'oats', 'sweet-potato', 'banana', 'pumpkin', 'pears'], { tsp: 2.6 }, null, 1],
  ['curry-powder', 'Curry powder', 'pantry', 'all', 0, [], [325, 14.3, 14, 2.2, 55.8, 53.2, 2.8, 52, 1170, 525, 19.1, 255, 48, 0.7, 0, 99.8, 56, 0], ['coconut-milk', 'chickpeas', 'cauliflower', 'lentils', 'pumpkin', 'chicken-thigh'], { tsp: 2, tbsp: 6 }, null, 1],
  ['chili-flakes', 'Red chili flakes', 'pantry', 'all', 0, [], [314, 12, 17.3, 3.3, 56.6, 34.8, 10.3, 30, 2014, 148, 7.8, 152, 2081, 0.9, 0, 80.3, 106, 0], ['garlic', 'olive-oil', 'pasta', 'broccoli'], { tsp: 1.8 }, null, 1],
  ['black-pepper', 'Black pepper', 'pantry', 'all', 0, [], [251, 10.4, 3.3, 1.4, 63.9, 25.3, 0.6, 20, 1329, 443, 9.7, 171, 27, 0, 0, 163.7, 17, 0], ['eggs', 'parmesan', 'steak', 'potatoes'], { tsp: 2.3 }, null, 1],
]

// Ingredients that are grown, caught or foraged in the Pacific Northwest and are
// characteristic of it. All foraged items are PNW too.
export const PNW_IDS = [
  'asparagus', 'rhubarb', 'strawberries', 'cherries', 'raspberries', 'blueberries', 'apples', 'pears',
  'cranberries', 'hazelnuts', 'potatoes', 'onions', 'lentils', 'farro', 'cheddar',
  'salmon', 'halibut', 'rockfish', 'sablefish', 'albacore', 'crab', 'spot-prawns', 'oysters',
]
