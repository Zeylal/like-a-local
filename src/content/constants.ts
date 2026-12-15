// Plain lists shared by the site (src/content/models.ts) and the online
// editor (keystatic.config.ts). No Astro imports here on purpose.

export const LABELS = [
  'must-see',
  'favourite',
  'hidden-gem',
  'worth-the-detour',
  'book-ahead',
  'overrated',
  'free',
] as const;

export const PLACE_CATEGORIES = {
  sight: 'Must-see sights',
  history: 'History & heritage',
  museum: 'Museums & art',
  architecture: 'Architecture',
  nature: 'Nature & outdoors',
  experience: 'Local experiences',
  'photo-spot': 'Photography spots',
  shopping: 'Shopping, boutiques & craft',
  neighbourhood: 'Neighbourhoods to wander',
  restaurant: 'Restaurants',
  cafe: 'Cafés & bakeries',
  bar: 'Bars & aperitivo',
  market: 'Markets',
  stay: 'Places to stay',
} as const;
export const EAT_CATEGORIES = ['restaurant', 'cafe', 'bar', 'market'];

export const DESTINATION_TYPES = ['city', 'island', 'village', 'region', 'nature'] as const;
