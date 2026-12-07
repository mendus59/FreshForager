// Index of recipes published by Michelin-starred chefs. FreshForager stores only the
// title, chef and a link: every recipe opens on the site that published it, which is
// cited as its source. Add entries to chef-recipes.psv as `chef | title | source | url`.
import raw from './chef-recipes.psv?raw'

// Michelin background for each chef in the index.
export const CHEFS = {
  'Gordon Ramsay': { restaurant: 'Restaurant Gordon Ramsay, London', stars: 'Three Michelin stars' },
  'Tom Kerridge': { restaurant: 'The Hand & Flowers, Marlow', stars: 'Two Michelin stars, the first pub to earn two' },
  'Michel Roux Jr': { restaurant: 'Le Gavroche, London', stars: 'Held two Michelin stars until the restaurant closed in 2024' },
  'Marcus Wareing': { restaurant: 'Pétrus and Marcus, London', stars: 'Two Michelin stars at Pétrus' },
  'Daniel Boulud': { restaurant: 'Daniel, New York', stars: 'Has held three Michelin stars' },
  'Thomas Keller': { restaurant: 'The French Laundry and Per Se', stars: 'Three Michelin stars at both' },
  'Simon Rogan': { restaurant: "L'Enclume, Cartmel", stars: 'Three Michelin stars' },
  'Atul Kochhar': { restaurant: 'Tamarind and Benares, London', stars: 'The first Indian chef to win a Michelin star' },
  'David Everitt-Matthias': { restaurant: 'Le Champignon Sauvage, Cheltenham', stars: 'Two Michelin stars' },
  'Nuno Mendes': { restaurant: 'Viajante, London', stars: 'One Michelin star at Viajante' },
}

export function parseChefRecipes(text) {
  return text.split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => {
      const [chef, title, source, url] = l.split(' | ').map((x) => x.trim())
      return { chef, title, source, url }
    })
}

export const CHEF_RECIPES = parseChefRecipes(raw)
