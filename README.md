# FreshForager

What's in season and what to forage in the Pacific Northwest, what goes with it, and what to cook.

**Live site:** https://mendus59.github.io/FreshForager/

## Features

- **Explore by month**: produce, seafood and wild foods in season in Washington, Oregon and coastal BC, with a separate forage & harvest view and safety notes.
- **Pairings**: pick ingredients and get ranked pairing suggestions, then recipe ideas that use your basket.
- **Diet-tagged recipes**: Mediterranean, vegetarian, vegan, pescetarian, keto, low-carb, paleo, gluten-free, dairy-free, nut-free and high-protein. Tags are worked out from the ingredients, so they update when you swap something.
- **Nutrition**: calories, macros and 11 vitamins and minerals per serving, calculated from each ingredient.
- **Substitutions**: common swaps per ingredient with a side-by-side nutrition comparison.
- **Servings**: scale any recipe; amounts and nutrition follow.
- **Meal planner**: plan any week, then see calories per day, macro split, daily averages, week totals and a by-day nutrient table.
- **Grocery list**: built from the planned recipes (with your servings and swaps), grouped by aisle, with check-off.
- **Accounts (Google sign-in via Firebase)**: sync diet preferences, saved recipes, your own recipes and meal plans; add friends by code and filter recipes to suit everyone's diets; share your recipes with friends.

Without sign-in everything except friends works and is stored in the browser.

## Development

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests (data integrity, nutrition, diet tags, suggestions)
npm run lint
npm run build    # production build in dist/
```

### Data

- `src/data/ingredients.js`: ingredient catalog with PNW months, forage flag, diet flags, pairings and nutrition per 100 g (approximated from USDA FoodData Central; wild foods are best-effort estimates).
- `src/data/recipes.js`: seed recipes.
- `src/data/substitutions.js`: substitution options and ratios.

## Firebase setup

1. Create a project at https://console.firebase.google.com and add a **Web app**.
2. Web config values live in `src/firebaseConfig.js` (project `freshforager-96dbc`) (or set them as repository variables named `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`). These values are public by design.
3. **Authentication > Sign-in method**: enable Google.
4. **Authentication > Settings > Authorized domains**: add `mendus59.github.io`.
5. **Firestore Database**: create a database, then paste `firestore.rules` into the Rules tab (or `firebase deploy --only firestore:rules`).

## Deployment

`.github/workflows/deploy.yml` lints, tests, builds and deploys to GitHub Pages on every push to `main`. In the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.
