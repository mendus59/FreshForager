// Seed recipes: mostly PNW seasonal and foraged dishes, plus everyday recipes from further afield.
// Diet tags (vegan, keto, gluten-free, ...) are derived from ingredients at runtime,
// so they stay correct when substitutions are applied. `styles` holds tags that cannot
// be derived from ingredients alone, such as Mediterranean.
//
// Ingredient row: [ingredientId, quantity, unit, preparation?]

import { parseRecipes, withHouseParts } from './recipes/parse.js'
import houseParts from './recipes/house-parts.txt?raw'
import breakfast from './recipes/breakfast.txt?raw'
import seafood from './recipes/seafood.txt?raw'
import meat from './recipes/meat.txt?raw'
import vegetarian from './recipes/vegetarian.txt?raw'
import soupsSalads from './recipes/soups-salads.txt?raw'
import sidesSnacks from './recipes/sides-snacks.txt?raw'
import desserts from './recipes/desserts.txt?raw'
import chefs from './recipes/chefs.txt?raw'

const R = (id, title, description, servings, minutes, meal, styles, ingredients, steps) => ({
  id,
  title,
  description,
  servings,
  minutes,
  meal,
  styles,
  ingredients: ingredients.map(([ingredientId, qty, unit, prep]) => ({ ingredientId, qty, unit, prep: prep || '' })),
  steps,
  source: 'seed',
})

const CORE_RECIPES = [
  R('roasted-asparagus-parmesan', 'Roasted Asparagus with Lemon & Parmesan', 'Spring asparagus roasted hot and finished with lemon and shaved Parmesan.', 4, 20, ['side'], ['mediterranean'], [
    ['asparagus', 450, 'g', 'woody ends snapped off'], ['olive-oil', 2, 'tbsp'], ['garlic', 2, 'clove', 'minced'], ['lemon', 1, 'each', 'zest and juice'], ['parmesan', 30, 'g', 'shaved'], ['salt', 0.5, 'tsp'],
  ], ['Heat the oven to 220°C / 425°F.', 'Toss asparagus with olive oil, garlic and salt on a sheet pan.', 'Roast 10–12 minutes until tender and browned at the tips.', 'Finish with lemon zest, a squeeze of juice and the Parmesan.']),

  R('morel-asparagus-risotto', 'Morel & Asparagus Risotto', 'A spring forager\'s risotto with buttery morels and bright asparagus.', 4, 45, ['dinner'], [], [
    ['rice', 300, 'g', 'arborio'], ['morels', 200, 'g', 'halved and rinsed'], ['asparagus', 300, 'g', 'cut in 3 cm pieces'], ['shallots', 2, 'each', 'minced'], ['white-wine', 120, 'ml'], ['stock', 1200, 'ml', 'kept warm'], ['butter', 2, 'tbsp'], ['olive-oil', 1, 'tbsp'], ['parmesan', 50, 'g', 'grated'],
  ], ['Sauté morels in half the butter until browned; set aside.', 'Soften shallots in olive oil, add the rice and toast 2 minutes.', 'Add wine, then stock a ladle at a time, stirring, for about 18 minutes.', 'Add asparagus for the final 4 minutes.', 'Stir in morels, remaining butter and Parmesan. Rest 2 minutes and serve.']),

  R('nettle-potato-soup', 'Stinging Nettle & Potato Soup', 'Silky green soup that tastes like early spring.', 4, 40, ['lunch', 'dinner'], ['mediterranean'], [
    ['nettles', 300, 'g', 'top leaves, handled with gloves'], ['potatoes', 400, 'g', 'diced'], ['leeks', 1, 'each', 'sliced'], ['garlic', 3, 'clove'], ['veg-stock', 1000, 'ml'], ['olive-oil', 2, 'tbsp'], ['greek-yogurt', 60, 'g', 'to serve'], ['lemon', 0.5, 'each'], ['salt', 0.5, 'tsp'],
  ], ['Soften leeks and garlic in olive oil.', 'Add potatoes and stock; simmer 15 minutes.', 'Add nettles and simmer 3 more minutes.', 'Blend smooth, season with lemon and salt, and serve with a spoon of yogurt.']),

  R('wild-greens-pesto-pasta', 'Nettle & Hazelnut Pesto Pasta', 'Blanched nettles become a deep-green pesto with Oregon hazelnuts.', 4, 25, ['dinner'], ['mediterranean'], [
    ['pasta', 400, 'g'], ['nettles', 150, 'g', 'blanched and squeezed'], ['hazelnuts', 50, 'g', 'toasted'], ['parmesan', 40, 'g'], ['garlic', 2, 'clove'], ['olive-oil', 6, 'tbsp'], ['lemon', 0.5, 'each'], ['salt', 0.5, 'tsp'],
  ], ['Cook pasta in salted water.', 'Blend nettles, hazelnuts, Parmesan, garlic, lemon and olive oil into a pesto.', 'Toss with pasta and a splash of pasta water.']),

  R('pea-mint-feta-salad', 'Spring Pea, Radish & Mint Salad', 'Sweet peas, peppery radishes and salty feta.', 4, 15, ['lunch', 'side'], ['mediterranean'], [
    ['peas', 300, 'g', 'blanched'], ['radishes', 100, 'g', 'thinly sliced'], ['arugula', 60, 'g'], ['mint', 10, 'g', 'torn'], ['feta', 80, 'g', 'crumbled'], ['lemon', 1, 'each', 'juiced'], ['olive-oil', 2, 'tbsp'],
  ], ['Whisk lemon juice and olive oil.', 'Toss peas, radishes, arugula and mint with the dressing.', 'Top with feta.']),

  R('rhubarb-strawberry-crisp', 'Rhubarb Strawberry Hazelnut Crisp', 'The classic June dessert with a hazelnut-oat topping.', 8, 55, ['dessert'], [], [
    ['rhubarb', 400, 'g', 'in 2 cm pieces'], ['strawberries', 400, 'g', 'halved'], ['sugar', 100, 'g'], ['oats', 90, 'g'], ['flour', 60, 'g'], ['butter', 80, 'g', 'cold, cubed'], ['hazelnuts', 50, 'g', 'chopped'],
  ], ['Heat oven to 190°C / 375°F.', 'Toss fruit with half the sugar in a baking dish.', 'Rub butter into oats, flour, hazelnuts and remaining sugar.', 'Scatter over fruit and bake 40 minutes until bubbling.']),

  R('garlic-butter-spot-prawns', 'Garlic Butter Spot Prawns', 'Sweet spot prawns seared in garlic butter. Ready in 10 minutes.', 4, 15, ['dinner'], [], [
    ['spot-prawns', 600, 'g', 'peeled'], ['butter', 3, 'tbsp'], ['garlic', 4, 'clove', 'sliced'], ['white-wine', 60, 'ml'], ['lemon', 1, 'each'], ['parsley', 10, 'g', 'chopped'],
  ], ['Melt butter and cook garlic until fragrant.', 'Add prawns and cook 1 minute per side.', 'Splash in wine, reduce 30 seconds, and finish with lemon and parsley.']),

  R('salmon-dill-yogurt', 'Roasted Salmon with Dill-Cucumber Yogurt', 'Wild salmon with a cool tzatziki-style sauce.', 4, 25, ['dinner'], ['mediterranean'], [
    ['salmon', 680, 'g'], ['olive-oil', 1, 'tbsp'], ['lemon', 1, 'each'], ['greek-yogurt', 150, 'g'], ['cucumber', 150, 'g', 'grated'], ['dill', 10, 'g', 'chopped'], ['garlic', 1, 'clove', 'grated'], ['salt', 0.5, 'tsp'],
  ], ['Heat oven to 200°C / 400°F.', 'Rub salmon with oil, salt and lemon zest; roast 12–15 minutes.', 'Squeeze excess water from cucumber and mix with yogurt, dill, garlic and lemon juice.', 'Serve salmon with the sauce.']),

  R('halibut-peach-salsa', 'Grilled Halibut with Peach-Basil Salsa', 'Late-summer halibut with juicy peach salsa.', 4, 25, ['dinner'], ['mediterranean'], [
    ['halibut', 600, 'g'], ['peaches', 2, 'each', 'diced'], ['bell-pepper', 1, 'each', 'diced'], ['onions', 0.5, 'each', 'Walla Walla, diced'], ['basil', 10, 'g'], ['lemon', 1, 'each'], ['olive-oil', 2, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Combine peaches, pepper, onion, basil, lemon juice and half the oil.', 'Oil and salt halibut; grill 4 minutes per side.', 'Top with salsa.']),

  R('dungeness-crab-cakes', 'Dungeness Crab Cakes', 'Crab-forward cakes bound with almond flour. Gluten-free and keto.', 4, 30, ['dinner', 'lunch'], [], [
    ['crab', 450, 'g', 'picked'], ['eggs', 1, 'each'], ['almond-flour', 50, 'g'], ['dijon', 1, 'tbsp'], ['chives', 10, 'g'], ['lemon', 1, 'each'], ['butter', 2, 'tbsp'],
  ], ['Gently mix crab, egg, almond flour, mustard, chives and lemon zest.', 'Form 8 cakes and chill 15 minutes.', 'Fry in butter 3–4 minutes per side. Serve with lemon wedges.']),

  R('albacore-nicoise', 'Albacore Niçoise Salad', 'Seared Oregon albacore with summer beans, potatoes and eggs.', 4, 35, ['lunch', 'dinner'], ['mediterranean'], [
    ['albacore', 400, 'g'], ['green-beans', 200, 'g'], ['potatoes', 300, 'g', 'small'], ['eggs', 4, 'each'], ['tomatoes', 200, 'g'], ['lettuce', 150, 'g'], ['olive-oil', 3, 'tbsp'], ['dijon', 1, 'tsp'], ['lemon', 1, 'each'], ['salt', 0.5, 'tsp'],
  ], ['Boil potatoes until tender; add beans for the last 3 minutes.', 'Boil eggs 8 minutes, cool and halve.', 'Sear tuna 1 minute per side; slice.', 'Whisk oil, mustard and lemon; arrange everything and dress.']),

  R('chanterelle-farro-bowl', 'Chanterelle, Kale & Farro Bowl', 'Nutty farro with golden chanterelles and toasted hazelnuts.', 4, 40, ['dinner', 'lunch'], [], [
    ['farro', 200, 'g'], ['chanterelles', 250, 'g', 'torn'], ['kale', 150, 'g', 'chopped'], ['shallots', 1, 'each'], ['butter', 1, 'tbsp'], ['olive-oil', 1, 'tbsp'], ['thyme', 1, 'tsp'], ['parmesan', 30, 'g'], ['hazelnuts', 40, 'g', 'toasted'],
  ], ['Simmer farro in salted water 25 minutes; drain.', 'Dry-sauté chanterelles until their water cooks off, then add butter, oil, shallot and thyme.', 'Wilt in kale, fold in farro, top with Parmesan and hazelnuts.']),

  R('chanterelle-omelet', 'Chanterelle & Goat Cheese Omelet', 'A fall breakfast of eggs, chanterelles and chèvre.', 2, 15, ['breakfast'], [], [
    ['eggs', 5, 'each'], ['chanterelles', 150, 'g'], ['butter', 1, 'tbsp'], ['chives', 5, 'g'], ['goat-cheese', 50, 'g'],
  ], ['Sauté chanterelles in half the butter until golden.', 'Cook beaten eggs in the remaining butter, add mushrooms and goat cheese, fold.', 'Top with chives.']),

  R('butternut-ginger-soup', 'Butternut Squash & Ginger Soup', 'Velvety vegan squash soup with coconut and ginger.', 6, 45, ['lunch', 'dinner'], [], [
    ['winter-squash', 1000, 'g', 'peeled and cubed'], ['onions', 1, 'each'], ['garlic', 2, 'clove'], ['ginger', 1, 'tbsp', 'grated'], ['veg-stock', 1000, 'ml'], ['coconut-milk', 200, 'g'], ['olive-oil', 2, 'tbsp'], ['salt', 1, 'tsp'],
  ], ['Soften onion, garlic and ginger in oil.', 'Add squash and stock; simmer 25 minutes.', 'Blend with coconut milk and season.']),

  R('delicata-hazelnut-cranberry', 'Roasted Delicata with Hazelnuts & Cranberries', 'Maple-roasted squash over arugula with chèvre.', 4, 35, ['side', 'lunch'], [], [
    ['winter-squash', 800, 'g', 'delicata, sliced into rings'], ['olive-oil', 2, 'tbsp'], ['maple-syrup', 2, 'tbsp'], ['cranberries', 80, 'g'], ['hazelnuts', 50, 'g'], ['arugula', 60, 'g'], ['goat-cheese', 60, 'g'], ['salt', 0.5, 'tsp'],
  ], ['Roast squash with oil and salt at 220°C / 425°F for 20 minutes.', 'Add cranberries and maple for 5 more minutes.', 'Serve over arugula with hazelnuts and goat cheese.']),

  R('apple-hazelnut-crumble', 'Apple Hazelnut Crumble', 'Gluten-free fall crumble with Washington apples.', 8, 50, ['dessert'], [], [
    ['apples', 800, 'g', 'sliced'], ['maple-syrup', 3, 'tbsp'], ['oats', 100, 'g'], ['almond-flour', 60, 'g'], ['hazelnuts', 60, 'g', 'chopped'], ['butter', 70, 'g'],
  ], ['Toss apples with 1 tbsp maple in a baking dish.', 'Combine oats, almond flour, hazelnuts, butter and remaining maple.', 'Top apples and bake at 180°C / 350°F for 35 minutes.']),

  R('matsutake-rice', 'Matsutake Rice', 'Fragrant matsutake steamed with rice, ginger and soy.', 4, 40, ['dinner'], [], [
    ['rice', 300, 'g', 'rinsed'], ['matsutake', 200, 'g', 'thinly sliced'], ['soy-sauce', 2, 'tbsp'], ['ginger', 1, 'tsp', 'julienned'], ['white-wine', 30, 'ml'], ['veg-stock', 400, 'ml'], ['kelp', 10, 'g', 'optional'],
  ], ['Combine rice, stock, soy, wine and ginger in a pot.', 'Lay mushrooms (and kelp) on top, cover and simmer 15 minutes.', 'Rest 10 minutes, remove kelp and fluff.']),

  R('black-cod-ginger-soy', 'Black Cod with Ginger-Soy Glaze', 'Buttery sablefish under a sticky glaze with charred cabbage.', 4, 30, ['dinner'], [], [
    ['sablefish', 600, 'g'], ['soy-sauce', 3, 'tbsp'], ['honey', 1, 'tbsp'], ['ginger', 1, 'tbsp'], ['garlic', 2, 'clove'], ['cabbage', 300, 'g', 'wedges'], ['olive-oil', 1, 'tbsp'],
  ], ['Mix soy, honey, ginger and garlic; marinate fish 15 minutes.', 'Broil fish 8–10 minutes, basting with glaze.', 'Sear cabbage wedges in oil until charred and serve together.']),

  R('brussels-bacon-apple', 'Brussels Sprouts with Bacon & Apple', 'Crispy sprouts, smoky bacon and tart apple.', 4, 30, ['side'], [], [
    ['brussels-sprouts', 600, 'g', 'halved'], ['bacon', 120, 'g', 'chopped'], ['apples', 1, 'each', 'diced'], ['apple-cider-vinegar', 1, 'tbsp'], ['maple-syrup', 1, 'tbsp'],
  ], ['Render bacon; remove and keep the fat.', 'Roast sprouts in the fat at 220°C / 425°F for 20 minutes.', 'Toss with bacon, apple, vinegar and maple.']),

  R('mussels-white-wine', 'Penn Cove-style Mussels in White Wine', 'Steamed mussels with garlic, shallot and parsley.', 4, 20, ['dinner'], ['mediterranean'], [
    ['mussels', 1000, 'g', 'scrubbed'], ['white-wine', 250, 'ml'], ['shallots', 2, 'each'], ['garlic', 3, 'clove'], ['butter', 2, 'tbsp'], ['parsley', 15, 'g'], ['sourdough', 200, 'g', 'to serve'],
  ], ['Soften shallot and garlic in butter.', 'Add wine and mussels; cover and steam 5 minutes until opened (discard any that stay shut).', 'Finish with parsley and serve with bread.']),

  R('razor-clam-chowder', 'Razor Clam Chowder', 'A coastal Washington classic.', 6, 50, ['dinner', 'lunch'], [], [
    ['razor-clams', 450, 'g', 'chopped'], ['bacon', 100, 'g'], ['potatoes', 400, 'g', 'diced'], ['onions', 1, 'each'], ['celeriac', 150, 'g', 'diced'], ['milk', 500, 'ml'], ['heavy-cream', 120, 'ml'], ['butter', 1, 'tbsp'], ['flour', 2, 'tbsp'], ['thyme', 1, 'tsp'],
  ], ['Render bacon, add onion and celeriac with butter, then stir in flour.', 'Add milk, potatoes and thyme; simmer 15 minutes.', 'Add clams and cream and heat gently 3 minutes without boiling.']),

  R('oysters-mignonette', 'Willapa Oysters with Mignonette', 'Raw oysters with a sharp shallot vinegar.', 4, 15, ['appetizer'], [], [
    ['oysters', 24, 'each'], ['shallots', 1, 'each', 'finely minced'], ['apple-cider-vinegar', 4, 'tbsp'], ['lemon', 1, 'each', 'wedges'],
  ], ['Mix shallot and vinegar; rest 10 minutes.', 'Shuck oysters onto ice.', 'Serve with mignonette and lemon.']),

  R('huckleberry-parfait', 'Huckleberry Hazelnut Yogurt Parfait', 'Wild huckleberries layered with yogurt and toasted oats.', 4, 10, ['breakfast'], [], [
    ['greek-yogurt', 500, 'g'], ['huckleberries', 200, 'g'], ['honey', 2, 'tbsp'], ['hazelnuts', 40, 'g', 'toasted'], ['oats', 40, 'g', 'toasted'],
  ], ['Layer yogurt, berries, oats and hazelnuts.', 'Drizzle with honey.']),

  R('blackberry-overnight-oats', 'Blackberry Overnight Oats', 'Make-ahead vegan breakfast with roadside blackberries.', 4, 5, ['breakfast'], [], [
    ['oats', 160, 'g'], ['almond-milk', 480, 'ml'], ['blackberries', 200, 'g'], ['maple-syrup', 2, 'tbsp'], ['hazelnuts', 30, 'g'],
  ], ['Stir oats, almond milk and maple; refrigerate overnight.', 'Top with blackberries and hazelnuts.']),

  R('tomato-panzanella', 'Summer Tomato Panzanella', 'Ripe tomatoes and toasted sourdough soaking up the juices.', 4, 25, ['lunch', 'side'], ['mediterranean'], [
    ['tomatoes', 600, 'g', 'chunked'], ['sourdough', 250, 'g', 'torn and toasted'], ['cucumber', 200, 'g'], ['onions', 0.5, 'each', 'thinly sliced'], ['basil', 20, 'g'], ['olive-oil', 4, 'tbsp'], ['apple-cider-vinegar', 2, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Salt the tomatoes and let them release juice for 10 minutes.', 'Toss everything with oil and vinegar; rest 10 minutes before serving.']),

  R('zucchini-feta-fritters', 'Zucchini, Feta & Dill Fritters', 'Crispy fritters for the zucchini glut.', 4, 30, ['lunch', 'dinner'], ['mediterranean'], [
    ['zucchini', 500, 'g', 'grated and squeezed'], ['eggs', 2, 'each'], ['flour', 60, 'g'], ['feta', 80, 'g'], ['dill', 10, 'g'], ['olive-oil', 3, 'tbsp'], ['greek-yogurt', 100, 'g', 'to serve'],
  ], ['Mix zucchini, eggs, flour, feta and dill.', 'Fry spoonfuls in oil 3 minutes per side.', 'Serve with yogurt.']),

  R('corn-white-bean-salad', 'Sweet Corn & White Bean Salad', 'A vegan, gluten-free summer salad.', 4, 20, ['lunch', 'side'], ['mediterranean'], [
    ['sweet-corn', 4, 'each', 'kernels'], ['white-beans', 1, 'can', 'drained'], ['bell-pepper', 1, 'each'], ['tomatoes', 200, 'g'], ['basil', 10, 'g'], ['olive-oil', 3, 'tbsp'], ['lemon', 1, 'each'], ['salt', 0.5, 'tsp'],
  ], ['Char corn kernels in a dry pan.', 'Toss with beans, pepper, tomatoes and basil.', 'Dress with oil, lemon and salt.']),

  R('ratatouille', 'Late-Summer Ratatouille', 'Eggplant, zucchini, peppers and tomatoes slowly stewed.', 6, 60, ['dinner', 'side'], ['mediterranean'], [
    ['eggplant', 1, 'each', 'cubed'], ['zucchini', 2, 'each', 'cubed'], ['bell-pepper', 2, 'each'], ['tomatoes', 600, 'g'], ['onions', 1, 'each'], ['garlic', 4, 'clove'], ['olive-oil', 4, 'tbsp'], ['thyme', 1, 'tsp'], ['basil', 15, 'g'], ['salt', 1, 'tsp'],
  ], ['Brown eggplant and zucchini in batches in oil.', 'Soften onion, pepper and garlic; add tomatoes and thyme.', 'Return vegetables and simmer 30 minutes. Finish with basil.']),

  R('chicken-chanterelle-cream', 'Chicken Thighs with Chanterelle Cream', 'Golden chicken in a white-wine chanterelle sauce.', 4, 40, ['dinner'], [], [
    ['chicken-thigh', 700, 'g'], ['chanterelles', 250, 'g'], ['shallots', 2, 'each'], ['heavy-cream', 120, 'ml'], ['white-wine', 120, 'ml'], ['thyme', 1, 'tsp'], ['butter', 1, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Brown salted chicken skin-side down 8 minutes; flip and cook through. Set aside.', 'Cook chanterelles and shallots in butter.', 'Deglaze with wine, add cream and thyme, and return chicken to the sauce.']),

  R('roast-chicken-roots', 'Lemon-Herb Chicken with Root Vegetables', 'One-pan winter dinner.', 4, 60, ['dinner'], [], [
    ['chicken-thigh', 900, 'g'], ['carrots', 300, 'g'], ['parsnips', 300, 'g'], ['potatoes', 400, 'g'], ['onions', 1, 'each'], ['rosemary', 1, 'tbsp'], ['garlic', 4, 'clove'], ['lemon', 1, 'each'], ['olive-oil', 3, 'tbsp'], ['salt', 1, 'tsp'],
  ], ['Toss vegetables with oil, rosemary, garlic and salt in a roasting pan.', 'Nestle chicken on top with lemon slices.', 'Roast at 200°C / 400°F for 45 minutes.']),

  R('lamb-meatballs-mint-yogurt', 'Lamb Meatballs with Mint Yogurt', 'Herby lamb meatballs and a cooling sauce.', 4, 35, ['dinner'], ['mediterranean'], [
    ['lamb', 500, 'g'], ['eggs', 1, 'each'], ['mint', 15, 'g'], ['parsley', 15, 'g'], ['garlic', 2, 'clove'], ['onions', 0.5, 'each', 'grated'], ['greek-yogurt', 200, 'g'], ['cucumber', 100, 'g'], ['lemon', 1, 'each'], ['salt', 0.75, 'tsp'],
  ], ['Mix lamb, egg, half the herbs, garlic, onion and salt; roll into 20 balls.', 'Roast at 220°C / 425°F for 15 minutes.', 'Stir remaining mint, cucumber and lemon into yogurt and serve.']),

  R('shepherds-pie', "Shepherd's Pie with Root Mash", 'Beef and vegetables under a potato-parsnip mash.', 6, 75, ['dinner'], [], [
    ['ground-beef', 500, 'g'], ['carrots', 200, 'g'], ['peas', 150, 'g'], ['onions', 1, 'each'], ['mushrooms-cremini', 200, 'g'], ['stock', 250, 'ml'], ['potatoes', 700, 'g'], ['parsnips', 200, 'g'], ['butter', 3, 'tbsp'], ['milk', 120, 'ml'], ['thyme', 1, 'tsp'], ['salt', 1, 'tsp'],
  ], ['Boil potatoes and parsnips; mash with butter and milk.', 'Brown beef with onion, carrots and mushrooms; add stock, thyme and peas and simmer 10 minutes.', 'Top with mash and bake at 200°C / 400°F for 25 minutes.']),

  R('kale-apple-cheddar-salad', 'Kale, Apple & Cheddar Salad', 'Massaged kale with crisp apple, aged cheddar and hazelnuts.', 4, 15, ['lunch', 'side'], [], [
    ['kale', 200, 'g', 'ribs removed'], ['apples', 1, 'each', 'matchsticks'], ['cheddar', 60, 'g'], ['hazelnuts', 50, 'g'], ['lemon', 1, 'each'], ['olive-oil', 3, 'tbsp'], ['honey', 1, 'tsp'], ['dijon', 1, 'tsp'],
  ], ['Massage kale with a pinch of salt and half the lemon juice.', 'Whisk oil, remaining lemon, honey and mustard.', 'Toss with apple, cheddar and hazelnuts.']),

  R('beet-goat-cheese-salad', 'Roasted Beet & Chèvre Salad', 'Earthy beets, tangy chèvre and toasted hazelnuts.', 4, 60, ['lunch', 'side'], ['mediterranean'], [
    ['beets', 500, 'g'], ['goat-cheese', 80, 'g'], ['arugula', 80, 'g'], ['hazelnuts', 40, 'g'], ['olive-oil', 3, 'tbsp'], ['apple-cider-vinegar', 1, 'tbsp'], ['honey', 1, 'tsp'],
  ], ['Roast wrapped beets at 200°C / 400°F for 45 minutes; peel and wedge.', 'Whisk oil, vinegar and honey.', 'Arrange beets on arugula with chèvre and hazelnuts; dress.']),

  R('lentil-mushroom-stew', 'Palouse Lentil & Mushroom Stew', 'Hearty, vegan and freezer-friendly.', 6, 50, ['dinner', 'lunch'], ['mediterranean'], [
    ['lentils', 250, 'g'], ['mushrooms-cremini', 300, 'g'], ['carrots', 200, 'g'], ['onions', 1, 'each'], ['garlic', 3, 'clove'], ['veg-stock', 1200, 'ml'], ['thyme', 1, 'tsp'], ['kale', 100, 'g'], ['olive-oil', 2, 'tbsp'], ['salt', 1, 'tsp'],
  ], ['Brown mushrooms in oil; add onion, carrot and garlic.', 'Add lentils, stock and thyme; simmer 30 minutes.', 'Stir in kale until wilted.']),

  R('tofu-broccoli-stirfry', 'Ginger Tofu & Broccoli Stir-Fry', 'Quick weeknight stir-fry over rice.', 4, 30, ['dinner'], [], [
    ['tofu', 400, 'g', 'pressed and cubed'], ['broccoli', 400, 'g'], ['bell-pepper', 1, 'each'], ['garlic', 3, 'clove'], ['ginger', 1, 'tbsp'], ['soy-sauce', 3, 'tbsp'], ['maple-syrup', 1, 'tbsp'], ['olive-oil', 2, 'tbsp'], ['rice', 200, 'g'],
  ], ['Cook rice.', 'Crisp tofu in half the oil; remove.', 'Stir-fry broccoli and pepper, add garlic and ginger, then tofu, soy and maple.']),

  R('cauliflower-leek-gratin', 'Cauliflower & Leek Gratin', 'Bubbling, cheesy and low-carb.', 6, 50, ['side', 'dinner'], [], [
    ['cauliflower', 900, 'g', 'florets'], ['leeks', 2, 'each'], ['heavy-cream', 200, 'ml'], ['cheddar', 120, 'g'], ['butter', 1, 'tbsp'], ['thyme', 1, 'tsp'], ['salt', 0.75, 'tsp'],
  ], ['Blanch cauliflower 4 minutes.', 'Soften leeks in butter; combine with cauliflower, cream, thyme and half the cheese.', 'Top with remaining cheese and bake at 200°C / 400°F for 25 minutes.']),

  R('pork-pears-rosemary', 'Pork Tenderloin with Roasted Pears', 'Mustard-crusted pork with Hood River pears.', 4, 40, ['dinner'], [], [
    ['pork', 600, 'g'], ['pears', 2, 'each', 'wedges'], ['onions', 1, 'each', 'wedges'], ['rosemary', 1, 'tbsp'], ['dijon', 2, 'tbsp'], ['maple-syrup', 1, 'tbsp'], ['olive-oil', 2, 'tbsp'], ['salt', 0.75, 'tsp'],
  ], ['Brown salted pork in oil.', 'Brush with mustard and maple; surround with pears, onion and rosemary.', 'Roast at 200°C / 400°F for 20 minutes; rest before slicing.']),

  R('rockfish-tacos', 'Rockfish Tacos with Cabbage Slaw', 'Crispy rockfish, crunchy slaw and avocado.', 4, 30, ['dinner'], [], [
    ['rockfish', 600, 'g'], ['corn-tortillas', 8, 'each'], ['cabbage', 250, 'g', 'shredded'], ['greek-yogurt', 100, 'g'], ['lemon', 1, 'each'], ['avocado', 1, 'each'], ['chives', 5, 'g'], ['olive-oil', 1, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Toss cabbage with yogurt, lemon and salt.', 'Sear rockfish in oil 3 minutes per side and flake.', 'Fill warm tortillas with fish, slaw, avocado and chives.']),

  R('fiddlehead-morel-saute', 'Fiddlehead & Morel Sauté', 'The taste of a PNW spring forest floor.', 4, 25, ['side'], [], [
    ['fiddleheads', 250, 'g', 'cleaned'], ['morels', 150, 'g'], ['butter', 2, 'tbsp'], ['garlic', 2, 'clove'], ['shallots', 1, 'each'], ['lemon', 0.5, 'each'], ['salt', 0.25, 'tsp'],
  ], ['Boil fiddleheads 10 minutes (required for safety); drain.', 'Sauté morels and shallot in butter until browned.', 'Add fiddleheads and garlic for 3 minutes; finish with lemon.']),

  R('miners-lettuce-salad', "Miner's Lettuce Salad with Spruce-Tip Vinaigrette", 'A foraged spring salad.', 4, 15, ['side', 'lunch'], [], [
    ['miners-lettuce', 150, 'g'], ['radishes', 100, 'g'], ['spruce-tips', 2, 'tbsp', 'minced'], ['olive-oil', 3, 'tbsp'], ['apple-cider-vinegar', 1, 'tbsp'], ['honey', 1, 'tsp'], ['goat-cheese', 50, 'g'],
  ], ['Whisk spruce tips, oil, vinegar and honey.', 'Toss greens and radishes with the dressing and top with goat cheese.']),

  R('salmon-sea-beans', 'Seared Salmon with Sea Beans & Brown Butter', 'Salty sea beans and nutty brown butter.', 4, 20, ['dinner'], [], [
    ['salmon', 600, 'g'], ['sea-beans', 150, 'g'], ['butter', 3, 'tbsp'], ['lemon', 1, 'each'], ['olive-oil', 1, 'tbsp'],
  ], ['Sear salmon skin-side down in oil until crisp; flip briefly.', 'Brown the butter, add sea beans for 1 minute.', 'Spoon over salmon with lemon. No added salt needed.']),

  R('huckleberry-pancakes', 'Huckleberry Pancakes', 'A summer cabin breakfast.', 4, 25, ['breakfast'], [], [
    ['flour', 190, 'g'], ['milk', 360, 'ml'], ['eggs', 2, 'each'], ['butter', 2, 'tbsp', 'melted'], ['sugar', 2, 'tbsp'], ['huckleberries', 150, 'g'], ['maple-syrup', 4, 'tbsp', 'to serve'],
  ], ['Whisk flour and sugar (add 2 tsp baking powder and a pinch of salt).', 'Whisk in milk, eggs and butter.', 'Cook on a hot griddle, scattering berries on each pancake.']),

  R('purslane-tomato-salad', 'Purslane, Tomato & Cucumber Salad', 'A lemony, Greek-style salad with a foraged green.', 4, 10, ['side', 'lunch'], ['mediterranean'], [
    ['purslane', 100, 'g'], ['tomatoes', 300, 'g'], ['cucumber', 200, 'g'], ['feta', 80, 'g'], ['olive-oil', 3, 'tbsp'], ['lemon', 1, 'each'],
  ], ['Chop vegetables; toss with purslane, oil and lemon.', 'Top with feta.']),

  R('dandelion-white-beans', 'Garlicky Dandelion Greens & White Beans', 'Bitter greens mellowed by beans and garlic.', 4, 20, ['side', 'lunch'], ['mediterranean'], [
    ['dandelion-greens', 300, 'g'], ['white-beans', 1, 'can'], ['garlic', 4, 'clove'], ['olive-oil', 3, 'tbsp'], ['lemon', 1, 'each'], ['salt', 0.5, 'tsp'],
  ], ['Blanch greens 2 minutes; squeeze dry and chop.', 'Sizzle garlic in oil, add beans and greens for 5 minutes.', 'Finish with lemon and salt.']),

  R('pumpkin-chickpea-curry', 'Pumpkin & Chickpea Coconut Curry', 'Warming vegan curry over rice.', 6, 45, ['dinner'], [], [
    ['pumpkin', 600, 'g', 'cubed'], ['chickpeas', 1, 'can'], ['coconut-milk', 1, 'can'], ['onions', 1, 'each'], ['garlic', 3, 'clove'], ['ginger', 1, 'tbsp'], ['spinach', 100, 'g'], ['olive-oil', 1, 'tbsp'], ['rice', 250, 'g'], ['salt', 1, 'tsp'],
  ], ['Cook rice.', 'Soften onion, garlic and ginger in oil (add curry spices to taste).', 'Add pumpkin, chickpeas and coconut milk; simmer 20 minutes. Stir in spinach.']),

  R('cherry-arugula-salad', 'Cherry, Arugula & Chèvre Salad', 'Sweet Washington cherries with peppery greens.', 4, 15, ['side', 'lunch'], ['mediterranean'], [
    ['cherries', 300, 'g', 'pitted'], ['arugula', 100, 'g'], ['goat-cheese', 60, 'g'], ['hazelnuts', 40, 'g'], ['olive-oil', 3, 'tbsp'], ['apple-cider-vinegar', 1, 'tbsp'],
  ], ['Whisk oil and vinegar.', 'Toss arugula and cherries; top with goat cheese and hazelnuts.']),

  R('chicken-of-woods-tacos', 'Chicken-of-the-Woods Tacos', 'A meaty foraged mushroom in vegan tacos.', 4, 30, ['dinner'], [], [
    ['chicken-of-the-woods', 400, 'g', 'sliced'], ['corn-tortillas', 8, 'each'], ['cabbage', 200, 'g'], ['avocado', 1, 'each'], ['lemon', 1, 'each'], ['garlic', 2, 'clove'], ['olive-oil', 2, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Sear mushroom with garlic in oil until crisp and fully cooked.', 'Toss cabbage with lemon and salt.', 'Fill tortillas with mushroom, slaw and avocado.']),

  R('oyster-mushroom-toast', 'Garlic-Thyme Oyster Mushroom Toast', 'Crispy oyster mushrooms on sourdough.', 4, 20, ['breakfast', 'lunch'], [], [
    ['oyster-mushrooms', 400, 'g'], ['butter', 2, 'tbsp'], ['garlic', 2, 'clove'], ['thyme', 1, 'tsp'], ['sourdough', 4, 'slice'], ['salt', 0.5, 'tsp'],
  ], ['Sear mushrooms in butter undisturbed until crisp.', 'Add garlic and thyme for 1 minute.', 'Pile onto toasted sourdough.']),

  R('bull-kelp-salad', 'Bull Kelp & Cucumber Salad', 'Crunchy, briny and refreshing.', 4, 15, ['side'], [], [
    ['kelp', 200, 'g', 'blanched, thin strips'], ['cucumber', 200, 'g'], ['soy-sauce', 2, 'tbsp'], ['apple-cider-vinegar', 2, 'tbsp'], ['ginger', 1, 'tsp'], ['maple-syrup', 1, 'tsp'],
  ], ['Whisk soy, vinegar, ginger and maple.', 'Toss with kelp and cucumber; chill 10 minutes.']),

  R('spinach-leek-frittata', 'Spinach, Leek & Feta Frittata', 'An easy brunch that reheats well.', 6, 30, ['breakfast', 'lunch'], ['mediterranean'], [
    ['eggs', 8, 'each'], ['spinach', 150, 'g'], ['leeks', 1, 'each'], ['feta', 80, 'g'], ['olive-oil', 2, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Soften leeks in oil in an ovenproof pan; wilt spinach.', 'Pour in beaten eggs, scatter feta.', 'Cook 5 minutes, then bake at 190°C / 375°F for 12 minutes.']),

  R('porcini-pasta', 'Porcini Pasta with Parsley & Parmesan', 'Simple pasta that lets king boletes shine.', 4, 25, ['dinner'], ['mediterranean'], [
    ['pasta', 400, 'g'], ['porcini', 300, 'g', 'sliced'], ['garlic', 3, 'clove'], ['olive-oil', 3, 'tbsp'], ['butter', 1, 'tbsp'], ['parmesan', 50, 'g'], ['parsley', 15, 'g'], ['salt', 0.5, 'tsp'],
  ], ['Cook pasta.', 'Sear porcini in oil until golden; add garlic and butter.', 'Toss with pasta, a splash of pasta water, Parmesan and parsley.']),

  R('braised-cabbage-apples', 'Braised Cabbage with Apples', 'Sweet-sour winter side.', 6, 45, ['side'], [], [
    ['cabbage', 800, 'g', 'shredded'], ['apples', 2, 'each'], ['onions', 1, 'each'], ['apple-cider-vinegar', 3, 'tbsp'], ['maple-syrup', 2, 'tbsp'], ['butter', 2, 'tbsp'], ['salt', 0.75, 'tsp'],
  ], ['Soften onion in butter.', 'Add cabbage, apples, vinegar, maple and salt.', 'Cover and braise 35 minutes, stirring occasionally.']),

  R('steamed-clams-pasta', 'Hood Canal Clam Linguine', 'Briny clams, garlic and white wine.', 4, 30, ['dinner'], ['mediterranean'], [
    ['pasta', 400, 'g', 'linguine'], ['clams', 1000, 'g', 'scrubbed'], ['garlic', 4, 'clove'], ['white-wine', 180, 'ml'], ['olive-oil', 3, 'tbsp'], ['butter', 1, 'tbsp'], ['parsley', 15, 'g'],
  ], ['Cook pasta.', 'Sizzle garlic in oil, add wine and clams; cover until they open.', 'Toss with pasta, butter and parsley.']),

  R('spot-prawn-pea-quinoa', 'Spot Prawn & Pea Quinoa Bowl', 'A gluten-free spring bowl.', 4, 25, ['lunch', 'dinner'], ['mediterranean'], [
    ['quinoa', 200, 'g'], ['spot-prawns', 400, 'g'], ['peas', 200, 'g'], ['mint', 10, 'g'], ['lemon', 1, 'each'], ['olive-oil', 3, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Cook quinoa.', 'Sear prawns in a little oil.', 'Toss quinoa with peas, mint, lemon and remaining oil; top with prawns.']),

  // ---------- Beyond the PNW ----------
  R('shrimp-mango-tacos', 'Shrimp & Mango Tacos', 'Chile-lime shrimp with juicy mango salsa.', 4, 25, ['dinner'], [], [
    ['shrimp', 500, 'g', 'peeled'], ['mango', 1, 'each', 'diced'], ['corn-tortillas', 8, 'each'], ['cabbage', 150, 'g', 'shredded'], ['lime', 2, 'each'], ['cilantro', 15, 'g'], ['chiles', 1, 'each', 'minced'], ['avocado', 1, 'each'], ['olive-oil', 1, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Mix mango, chile, half the cilantro and the juice of 1 lime.', 'Sear shrimp in oil with salt 2 minutes per side; squeeze over remaining lime.', 'Fill warm tortillas with cabbage, shrimp, salsa, avocado and cilantro.']),

  R('sweet-potato-black-bean-chili', 'Sweet Potato & Black Bean Chili', 'Smoky, hearty vegan chili.', 6, 50, ['dinner', 'lunch'], [], [
    ['sweet-potato', 600, 'g', 'cubed'], ['black-beans', 2, 'can', 'drained'], ['canned-tomatoes', 1, 'can'], ['onions', 1, 'each'], ['garlic', 3, 'clove'], ['chiles', 1, 'each'], ['cumin', 1, 'tbsp'], ['paprika', 2, 'tsp'], ['veg-stock', 500, 'ml'], ['olive-oil', 2, 'tbsp'], ['salt', 1, 'tsp'], ['cilantro', 10, 'g', 'to serve'],
  ], ['Soften onion, garlic and chile in oil; add spices.', 'Add sweet potato, tomatoes, stock and beans; simmer 30 minutes.', 'Season and top with cilantro.']),

  R('peanut-noodles-tofu', 'Peanut Rice Noodles with Tofu & Bok Choy', 'Creamy, tangy noodles in 25 minutes.', 4, 25, ['dinner', 'lunch'], [], [
    ['rice-noodles', 250, 'g'], ['tofu', 400, 'g', 'cubed'], ['bok-choy', 300, 'g'], ['peanut-butter', 4, 'tbsp'], ['soy-sauce', 3, 'tbsp'], ['lime', 1, 'each'], ['ginger', 1, 'tbsp'], ['garlic', 2, 'clove'], ['sesame-oil', 1, 'tbsp'], ['scallions', 3, 'each'], ['maple-syrup', 1, 'tbsp'],
  ], ['Soak or boil noodles per the package.', 'Whisk peanut butter, soy, lime, ginger, garlic, maple and hot water into a sauce.', 'Crisp tofu in sesame oil, wilt bok choy, then toss everything with the sauce and scallions.']),

  R('shakshuka', 'Shakshuka with Feta', 'Eggs poached in spiced tomato and pepper sauce.', 4, 30, ['breakfast', 'dinner'], ['mediterranean'], [
    ['eggs', 6, 'each'], ['canned-tomatoes', 1, 'can'], ['bell-pepper', 1, 'each'], ['onions', 1, 'each'], ['garlic', 3, 'clove'], ['cumin', 1, 'tsp'], ['paprika', 1, 'tsp'], ['olive-oil', 2, 'tbsp'], ['feta', 60, 'g'], ['cilantro', 10, 'g'], ['salt', 0.5, 'tsp'],
  ], ['Soften onion and pepper in oil; add garlic and spices.', 'Add tomatoes and simmer 10 minutes.', 'Make wells, crack in eggs, cover and cook 6–8 minutes. Top with feta and cilantro.']),

  R('pomegranate-couscous-salad', 'Pomegranate, Chickpea & Herb Couscous', 'Jewel-toned salad that keeps well for lunches.', 6, 20, ['lunch', 'side'], ['mediterranean'], [
    ['couscous', 200, 'g'], ['chickpeas', 1, 'can'], ['pomegranate', 150, 'g', 'arils'], ['mint', 15, 'g'], ['parsley', 20, 'g'], ['feta', 80, 'g'], ['pistachios', 40, 'g'], ['lemon', 1, 'each'], ['olive-oil', 3, 'tbsp'], ['salt', 0.5, 'tsp'],
  ], ['Pour boiling water over couscous, cover 5 minutes, fluff.', 'Toss with everything else and dress with lemon, oil and salt.']),

  R('miso-black-cod', 'Miso-Glazed Black Cod', 'Silky PNW sablefish under a sweet miso glaze.', 4, 25, ['dinner'], [], [
    ['sablefish', 600, 'g'], ['miso', 3, 'tbsp'], ['honey', 1, 'tbsp'], ['white-wine', 2, 'tbsp'], ['bok-choy', 300, 'g'], ['scallions', 2, 'each'], ['sesame-oil', 1, 'tsp'],
  ], ['Whisk miso, honey and wine; coat fish and rest 15 minutes (or overnight).', 'Broil 8–10 minutes until caramelized.', 'Sauté bok choy in sesame oil and serve with fish and scallions.']),

  R('pork-carnitas-pineapple', 'Pork Carnitas with Pineapple Salsa', 'Slow-cooked, crisp-edged pork tacos.', 8, 180, ['dinner'], [], [
    ['pork-shoulder', 1200, 'g', 'in large chunks'], ['orange', 1, 'each', 'juiced'], ['lime', 2, 'each'], ['cumin', 2, 'tsp'], ['oregano', 1, 'tsp'], ['garlic', 4, 'clove'], ['onions', 1, 'each'], ['pineapple', 300, 'g', 'diced'], ['cilantro', 15, 'g'], ['corn-tortillas', 16, 'each'], ['salt', 1.5, 'tsp'],
  ], ['Rub pork with salt, cumin and oregano; braise with orange, half the lime, garlic and half the onion, covered, at 160°C / 325°F for 2½ hours.', 'Shred and broil until crisp.', 'Mix pineapple, remaining onion, cilantro and lime. Serve in tortillas.']),

  R('steak-chimichurri', 'Steak with Chimichurri', 'Seared sirloin with a bright herb sauce.', 4, 25, ['dinner'], [], [
    ['steak', 700, 'g'], ['parsley', 30, 'g'], ['oregano', 1, 'tsp'], ['garlic', 2, 'clove'], ['red-wine-vinegar', 2, 'tbsp'], ['chili-flakes', 0.5, 'tsp'], ['olive-oil', 5, 'tbsp'], ['salt', 1, 'tsp'],
  ], ['Chop parsley, oregano and garlic; stir in vinegar, chili, 4 tbsp oil and a pinch of salt.', 'Salt steak and sear in remaining oil 4 minutes per side for medium-rare; rest 5 minutes.', 'Slice and spoon chimichurri over.']),

  R('scallops-sage-brown-butter', 'Seared Scallops with Sage Brown Butter', 'Restaurant-style scallops at home.', 2, 15, ['dinner'], [], [
    ['scallops', 10, 'each', 'patted very dry'], ['butter', 3, 'tbsp'], ['sage', 8, 'each', 'leaves'], ['lemon', 0.5, 'each'], ['olive-oil', 1, 'tbsp'], ['salt', 0.25, 'tsp'],
  ], ['Sear salted scallops in hot oil 2 minutes per side; remove.', 'Brown butter with sage until nutty.', 'Spoon over scallops with lemon.']),

  R('peach-caprese', 'Peach & Tomato Caprese', 'Summer on a plate.', 4, 10, ['side', 'lunch'], ['mediterranean'], [
    ['tomatoes', 400, 'g'], ['peaches', 2, 'each'], ['mozzarella', 1, 'each'], ['basil', 10, 'g'], ['olive-oil', 2, 'tbsp'], ['balsamic', 1, 'tbsp'], ['salt', 0.25, 'tsp'],
  ], ['Slice tomatoes, peaches and mozzarella.', 'Layer with basil; drizzle with oil and balsamic and sprinkle with salt.']),

  R('coconut-chicken-curry', 'Coconut Chicken Curry', 'Weeknight curry with warm spices.', 4, 40, ['dinner'], [], [
    ['chicken-thigh', 700, 'g', 'bite-size'], ['coconut-milk', 1, 'can'], ['canned-tomatoes', 200, 'g'], ['onions', 1, 'each'], ['garlic', 3, 'clove'], ['ginger', 1, 'tbsp'], ['curry-powder', 2, 'tbsp'], ['spinach', 100, 'g'], ['coconut-oil', 1, 'tbsp'], ['cilantro', 10, 'g'], ['rice', 250, 'g'], ['salt', 1, 'tsp'],
  ], ['Cook rice.', 'Soften onion, garlic and ginger in oil; add curry powder and chicken and brown.', 'Add tomatoes and coconut milk; simmer 20 minutes. Stir in spinach and top with cilantro.']),

  R('turkey-sweet-potato-skillet', 'Turkey, Sweet Potato & Kale Skillet', 'One-pan, paleo-friendly dinner.', 4, 35, ['dinner'], [], [
    ['turkey', 500, 'g'], ['sweet-potato', 400, 'g', 'small dice'], ['kale', 120, 'g'], ['onions', 1, 'each'], ['garlic', 2, 'clove'], ['paprika', 1, 'tsp'], ['cumin', 1, 'tsp'], ['olive-oil', 2, 'tbsp'], ['salt', 1, 'tsp'],
  ], ['Brown sweet potato in oil, covered, 10 minutes.', 'Add onion, turkey, garlic and spices; cook until browned.', 'Fold in kale until wilted.']),

  R('banana-pb-oats', 'Banana Peanut Butter Oatmeal', 'Cozy, filling and vegan.', 2, 10, ['breakfast'], [], [
    ['oats', 80, 'g'], ['almond-milk', 360, 'ml'], ['banana', 1, 'each'], ['peanut-butter', 2, 'tbsp'], ['cinnamon', 0.5, 'tsp'], ['chia-seeds', 1, 'tbsp'],
  ], ['Simmer oats, chia, cinnamon and almond milk 5 minutes.', 'Top with sliced banana and peanut butter.']),

  R('cauliflower-tahini-pomegranate', 'Roasted Cauliflower with Tahini & Pomegranate', 'Charred cauliflower with a lemony tahini drizzle.', 4, 35, ['side', 'dinner'], ['mediterranean'], [
    ['cauliflower', 900, 'g', 'florets'], ['olive-oil', 3, 'tbsp'], ['cumin', 1, 'tsp'], ['tahini', 3, 'tbsp'], ['lemon', 1, 'each'], ['garlic', 1, 'clove'], ['pomegranate', 80, 'g'], ['parsley', 10, 'g'], ['salt', 0.75, 'tsp'],
  ], ['Roast cauliflower with oil, cumin and salt at 220°C / 425°F for 25 minutes.', 'Whisk tahini, lemon, garlic and water to a drizzle.', 'Top cauliflower with sauce, pomegranate and parsley.']),

  R('spaghetti-squash-marinara', 'Spaghetti Squash Marinara with Ricotta', 'A low-carb take on baked pasta.', 4, 60, ['dinner'], ['mediterranean'], [
    ['spaghetti-squash', 1, 'each'], ['canned-tomatoes', 1, 'can'], ['garlic', 3, 'clove'], ['basil', 10, 'g'], ['olive-oil', 2, 'tbsp'], ['ricotta', 150, 'g'], ['parmesan', 30, 'g'], ['salt', 0.75, 'tsp'],
  ], ['Halve and roast squash cut-side down at 200°C / 400°F for 40 minutes.', 'Simmer tomatoes with garlic, oil and salt 15 minutes; add basil.', 'Scrape squash into strands, top with sauce, ricotta and Parmesan.']),

  R('shrimp-okra-stew', 'Shrimp, Okra & Tomato Stew', 'A Gulf-style stew over rice.', 4, 40, ['dinner'], [], [
    ['shrimp', 450, 'g'], ['okra', 300, 'g', 'sliced'], ['canned-tomatoes', 1, 'can'], ['onions', 1, 'each'], ['bell-pepper', 1, 'each'], ['celery', 2, 'each'], ['garlic', 3, 'clove'], ['paprika', 2, 'tsp'], ['olive-oil', 2, 'tbsp'], ['rice', 250, 'g'], ['salt', 1, 'tsp'],
  ], ['Cook rice.', 'Soften onion, pepper and celery in oil; add garlic, paprika and okra.', 'Add tomatoes and simmer 15 minutes; add shrimp for the last 4 minutes.']),

  R('watermelon-feta-salad', 'Watermelon, Feta & Mint Salad', 'The ultimate hot-day salad.', 4, 10, ['side'], ['mediterranean'], [
    ['watermelon', 600, 'g', 'cubed'], ['cucumber', 150, 'g'], ['feta', 80, 'g'], ['mint', 10, 'g'], ['lime', 1, 'each'], ['olive-oil', 1, 'tbsp'],
  ], ['Toss watermelon and cucumber with lime and oil.', 'Top with feta and mint.']),

  R('fig-ricotta-toast', 'Fig, Ricotta & Honey Toast', 'A five-minute late-summer breakfast.', 2, 5, ['breakfast'], [], [
    ['sourdough', 2, 'slice'], ['ricotta', 120, 'g'], ['figs', 3, 'each'], ['honey', 1, 'tbsp'], ['pistachios', 15, 'g'],
  ], ['Toast bread and spread with ricotta.', 'Top with sliced figs, honey and chopped pistachios.']),

  R('chocolate-hazelnut-bark', 'Dark Chocolate Hazelnut Bark', 'Oregon hazelnuts and orange zest in dark chocolate.', 8, 20, ['dessert'], [], [
    ['dark-chocolate', 200, 'g'], ['hazelnuts', 60, 'g', 'toasted'], ['orange', 1, 'each', 'zest only'], ['salt', 1, 'pinch'],
  ], ['Melt chocolate gently.', 'Spread on parchment; scatter hazelnuts, zest and salt.', 'Chill until set and break into pieces.']),

  R('mediterranean-baked-cod', 'Mediterranean Baked Cod', 'Cod baked in tomatoes with oregano and chickpeas.', 4, 30, ['dinner'], ['mediterranean'], [
    ['cod', 600, 'g'], ['canned-tomatoes', 1, 'can'], ['chickpeas', 1, 'can'], ['garlic', 3, 'clove'], ['oregano', 1, 'tsp'], ['lemon', 1, 'each'], ['olive-oil', 2, 'tbsp'], ['parsley', 10, 'g'], ['salt', 0.75, 'tsp'],
  ], ['Simmer tomatoes, chickpeas, garlic, oregano and oil 10 minutes in an ovenproof pan.', 'Nestle in salted cod and bake at 200°C / 400°F for 12 minutes.', 'Finish with lemon and parsley.']),
]

// Further recipes kept in the compact text format (see recipes/parse.js). They are
// FreshForager house write-ups of widely known dishes; any recipe adapted from a
// published source carries a `citation: name | url` line, shown on the recipe page.
export const RECIPE_FILES = { breakfast, seafood, meat, vegetarian, soupsSalads, sidesSnacks, desserts, chefs }

export const SEED_RECIPES = withHouseParts([...CORE_RECIPES, ...Object.values(RECIPE_FILES).flatMap(parseRecipes)], houseParts)

// Recipes added by the daily importer (scripts/ingest) from recipe sites, each with a
// source link and the site's rating. There are thousands, so they load after the app starts.
const IMPORTED_FILES = import.meta.glob('./recipes/imported/*.txt', { query: '?raw', import: 'default' })

export async function loadImportedRecipes() {
  const texts = await Promise.all(Object.values(IMPORTED_FILES).map((load) => load()))
  return texts.flatMap(parseRecipes).map((r) => ({ ...r, imported: true }))
}
