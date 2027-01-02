# FreshForager

<!-- site-summary:start -->
<!-- This section is this project's card on https://patmendus.com and is copied there daily.
     Keep it true of what's on main: one plain-text summary line (max 160 characters), then 1-6 short bullets.
     See CLAUDE.md ("Site summary"). -->
What's in season and what to forage in the Pacific Northwest each month, what goes with it, and what to cook.

- Browse produce, seafood and wild foods in season by month, with a separate forage and harvest view and safety notes.
- Pick ingredients to get ranked pairings and recipe ideas that use your basket.
- Over 5,000 top-rated, diet-tagged recipes from recipe sites and Michelin-starred chefs, each linked to its source.
- See USDA nutrition per serving, compare substitutions, and plan a week of meals with an aisle-sorted grocery list.
- Add recipes from a website link or cookbook photo, split into parts like dough and sauce that you can skip, replace or reuse, each with its own diet tags.
- Works without an account; sign in with Google to sync recipes and plans and share them with friends.
<!-- site-summary:end -->

<!-- site-icon: public/favicon.svg -->
<!-- site-screenshot: docs/screenshot.jpg -->
![Screenshot of FreshForager](docs/screenshot.jpg)

**Live site:** https://patmendus.com/FreshForager/

## Features

- **Explore by month**: produce, seafood and wild foods in season in Washington, Oregon and coastal BC, with a separate forage & harvest view and safety notes.
- **Pairings**: pick ingredients and get ranked pairing suggestions, then recipe ideas that use your basket.
- **Diet-tagged recipes**: Mediterranean, vegetarian, vegan, pescetarian, keto, low-carb, paleo, gluten-free, dairy-free, nut-free and high-protein. Tags are worked out from the ingredients, so they update when you swap something.
- **Nutrition**: calories, macros and 11 vitamins and minerals per serving, calculated from each ingredient.
- **Substitutions**: common swaps per ingredient with a side-by-side nutrition comparison.
- **Servings**: scale any recipe; amounts and nutrition follow.
- **Meal planner**: plan any week, then see calories per day, macro split, daily averages, week totals and a by-day nutrient table.
- **Grocery list**: built from the planned recipes (with your servings and swaps), grouped by aisle, with check-off.
- **Scan cookbook recipes**: photograph a recipe page (or several), the text is read in your browser with Tesseract.js OCR and sorted into title, servings, time, ingredients (matched to the catalog with the importer's rules) and steps. Review and fix it, pick the cookbook from Open Library or Google Books (title, author, ISBN, cover, page), and it's saved to your recipes like any other.
- **Add a recipe from a link**: paste a recipe page's address and its title, servings, time, ingredients and steps are read from the page's schema.org Recipe data (or the post's text when there is none) into the editor to check before saving, with a link back to the source. Browsers can't read most other sites directly, so the page is fetched through a public reader (Jina Reader, then AllOrigins), which is sent only the address. If a site blocks that, paste the recipe's text instead.
- **Components**: recipes you add are split into their parts (dough, sauce, toppings) using the headings in the source's recipe card. Fix the split in the editor, then skip a part, replace it with one you've saved, or save it to My components and combine saved parts into a new recipe. Nutrition, diet tags, meal plans and groceries follow. Each component shows its own diet tags, and the recipe has a tag when all its components do (keto, low-carb and high-protein are worked out per serving of the whole recipe). A part that isn't filled in yet, like a dough that is only linked, is a placeholder tagged "Any dough" and doesn't rule out any tag. See `src/lib/components.js`.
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

- `src/data/ingredients.js` and `src/data/ingredientsGeneral.js`: core ingredients with months, PNW and forage tags, diet flags and pairings.
- `scripts/ingredients-extended.txt`: the rest of the catalog (one ingredient per line).
- Nutrition per 100 g and household unit weights come from the USDA National Nutrient Database for Standard Reference, Release 28 (public domain), copied in `scripts/usda-sr28/`. `scripts/usda-map.txt` maps core ingredients to USDA foods. After editing either file, run `python3 scripts/build_usda.py` to regenerate `src/data/generated/usda.js`. Wild foods USDA doesn't cover (some mushrooms, spruce tips, sea beans and similar) use estimated values.
- `src/data/recipes.js`: seed recipes.
- `src/data/substitutions.js`: substitution options and ratios.

## Firebase setup

1. Create a project at https://console.firebase.google.com and add a **Web app**.
2. Web config values live in `src/firebaseConfig.js` (project `freshforager-96dbc`) (or set them as repository variables named `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`). These values are public by design.
3. **Authentication > Sign-in method**: enable Google.
4. **Authentication > Settings > Authorized domains**: add `patmendus.com` (the site's custom domain).
5. **Firestore Database**: create a database, then paste `firestore.rules` into the Rules tab (or `firebase deploy --only firestore:rules`).

## Recipe importer

`scripts/ingest/ingest.py` adds top-rated recipes from recipe sites to the Recipes tab. The `Import recipes` workflow runs it once a day and can be started from the Actions tab or the app's Admin page (`#/admin`). The Admin page only appears for the owner's Google account (`src/lib/admin.js`), and its actions need a GitHub token belonging to the repository owner.

- It reads each page's schema.org Recipe data and keeps recipes with a full ingredient list, written steps and at least `minRating` stars from `minRatingCount` ratings (`scripts/ingest/config.json`). Allrecipes pages are tried in rating order from `seeds/allrecipes.tsv` first, then each enabled site's sitemap.
- The first 5,022 Allrecipes recipes (4.5+ stars from 25+ ratings) were loaded in one go from the CC0 tastyR data set, which has ingredients and ratings but no steps, so their method links to Allrecipes. Their URLs are in `state/seen.tsv`, so the daily run skips them.
- Ingredient lines are mapped to catalog ids with `names.txt` (exact overrides) and `rules.txt` (patterns). A food the catalog lacks is added from USDA SR28 to `auto-ingredients.txt` when there is a confident match; otherwise the recipe is skipped and the name is listed in `reports/latest.json`.
- Sites with `"mode": "link"` in `config.json` (added from the Admin page, e.g. Langdon Cook and Forager Chef) are checked each run for recipes not seen before, from their index page and, with `"sitemap": true`, their sitemap. Every recipe found is kept whatever its rating, with its ingredients and a link to the source for the method. With `"inline": true`, recipes written into a blog post without a recipe card are read from the post's ingredient lines.
- Nothing is checked twice: every page checked is in `state/seen.tsv`; pages found but not checked yet wait in `state/pending/<site>.txt` for the next run; and a sitemap is read again only when its `<lastmod>` changes (or weekly without one, `state/sitemaps.json`). Pages that hit a network error or rate limit go back to the queue. A site that answers 429 three times in a row is left until the next run, and robots.txt `Crawl-delay` is honored.
- Recipes skipped for an unmatched ingredient are listed in `state/unmapped.tsv` and tried again once the name matches. Those names, and new produce whose season is unknown, are collected in `reports/ingredients-needed.json`, shown on the Admin page.
- Recipes are written to `src/data/recipes/imported/<site>.txt` with a source link and rating, and load after the app starts. The workflow runs lint, tests and a build before it commits to `main` and starts a deploy.

### Components of stored recipes

Recipes are split into components (dough, sauce, toppings) as they are imported, using the headings in the source's recipe card. `scripts/ingest/split.py` does the same for recipes stored earlier by reading their pages once more; start it with the `Split recipes` workflow, and the daily import continues it for up to 15 minutes. `state/split.tsv` lists the pages checked. A site that refuses the importer is left alone, so its recipes are split only when their stored lines name the parts. House recipes are split by hand in `src/data/recipes/house-parts.txt`.

## Deployment

`.github/workflows/deploy.yml` lints, tests, builds and deploys to GitHub Pages on every push to `main`. In the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.

The `Screenshot` workflow retakes `docs/screenshot.jpg` from the live site after each deploy, and the `Site summary` workflow checks the README section that is copied onto this project's card on https://patmendus.com (see `CLAUDE.md`).

## License

[MIT](LICENSE)
