// Nutrient definitions. Values in ingredient data are per 100 g edible portion,
// approximated from USDA FoodData Central (wild foods are best-effort estimates).
export const NUTRIENTS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', dv: 2000, group: 'energy' },
  { key: 'protein', label: 'Protein', unit: 'g', dv: 50, group: 'macro' },
  { key: 'fat', label: 'Fat', unit: 'g', dv: 78, group: 'macro' },
  { key: 'satFat', label: 'Saturated fat', unit: 'g', dv: 20, group: 'macro' },
  { key: 'carbs', label: 'Carbohydrates', unit: 'g', dv: 275, group: 'macro' },
  { key: 'fiber', label: 'Fiber', unit: 'g', dv: 28, group: 'macro' },
  { key: 'sugar', label: 'Sugars', unit: 'g', dv: 50, group: 'macro' },
  { key: 'sodium', label: 'Sodium', unit: 'mg', dv: 2300, group: 'micro' },
  { key: 'potassium', label: 'Potassium', unit: 'mg', dv: 4700, group: 'micro' },
  { key: 'calcium', label: 'Calcium', unit: 'mg', dv: 1300, group: 'micro' },
  { key: 'iron', label: 'Iron', unit: 'mg', dv: 18, group: 'micro' },
  { key: 'magnesium', label: 'Magnesium', unit: 'mg', dv: 420, group: 'micro' },
  { key: 'vitA', label: 'Vitamin A', unit: 'µg', dv: 900, group: 'micro' },
  { key: 'vitC', label: 'Vitamin C', unit: 'mg', dv: 90, group: 'micro' },
  { key: 'vitD', label: 'Vitamin D', unit: 'µg', dv: 20, group: 'micro' },
  { key: 'vitK', label: 'Vitamin K', unit: 'µg', dv: 120, group: 'micro' },
  { key: 'folate', label: 'Folate', unit: 'µg', dv: 400, group: 'micro' },
  { key: 'b12', label: 'Vitamin B12', unit: 'µg', dv: 2.4, group: 'micro' },
]

export const NUTRIENT_KEYS = NUTRIENTS.map((n) => n.key)

export function emptyNutrition() {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0]))
}

// Converts the compact array form used in the seed data into an object.
export function nutritionFromArray(arr) {
  return Object.fromEntries(NUTRIENT_KEYS.map((k, i) => [k, arr[i] ?? 0]))
}
