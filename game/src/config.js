// Verdant Hollow — tuning numbers and world layout.
// Every value that shapes how the garden plays lives here so the other
// modules can stay about behaviour, not about magic numbers.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The top strip holds the season calendar and the coin purse; the bottom
// strip holds the seed packets and the harvest basket.
export const HUD_TOP_H = 88;
export const HUD_BOTTOM_H = 96;
export const GARDEN_TOP = 108;
export const GARDEN_BOTTOM = 606;

// Three beds, four plots a bed: twelve plots in all.
export const BED_COUNT = 3;
export const PLOTS_PER_BED = 4;
export const BED_X = 96;
export const BED_W = 1088;
export const BED_H = 104;
export const BED_GAP_Y = 46;
export const BED_Y = [132, 282, 432];
export const PLOT_W = 254;
export const PLOT_H = 84;
export const PLOT_GAP_X = 24;

export const DAY_SECONDS = 45; // one in-game day, in real seconds
export const DAYS_PER_SEASON = 6;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8ff', rainChance: 0.45, icon: '🌱' },
  { id: 'summer', name: 'Summer', color: '#f2b234', sky: '#ffe9a8', rainChance: 0.2, icon: '☀️' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#ffd9b0', rainChance: 0.3, icon: '🍂' },
  { id: 'winter', name: 'Winter', color: '#8fb8d8', sky: '#dfe9f2', rainChance: 0.35, icon: '❄️' },
];

// A crop's favourite seasons grow fast; winter puts most crops to sleep.
export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Carrot', plural: 'Carrots',
    stages: ['seed', 'sprout', 'tops', 'ready'],
    stageSeconds: 16, seedPrice: 3, sellPrice: 6,
    favourites: ['spring', 'autumn'], colour: '#e8702a', leaf: '#4da34d',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', plural: 'Tomatoes',
    stages: ['seed', 'sprout', 'vine', 'blossom', 'ready'],
    stageSeconds: 15, seedPrice: 5, sellPrice: 11,
    favourites: ['summer'], colour: '#d93a2b', leaf: '#3f8f3f',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', plural: 'Pumpkins',
    stages: ['seed', 'sprout', 'vine', 'fruit', 'ready'],
    stageSeconds: 18, seedPrice: 8, sellPrice: 18,
    favourites: ['autumn'], colour: '#ef8f1f', leaf: '#4d8f2f',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', plural: 'Sunflowers',
    stages: ['seed', 'sprout', 'stalk', 'ready'],
    stageSeconds: 14, seedPrice: 6, sellPrice: 13,
    favourites: ['summer'], colour: '#f2c230', leaf: '#5a9e3f',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', plural: 'Moonberries',
    stages: ['seed', 'sprout', 'shrub', 'buds', 'glow', 'ready'],
    stageSeconds: 17, seedPrice: 12, sellPrice: 30,
    favourites: ['winter', 'spring'], colour: '#9b7ede', leaf: '#6f5aa8',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower', 'moonberry'];

export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, tomato: 2, pumpkin: 0, sunflower: 2, moonberry: 0 };

export const MOISTURE_DRY_PER_SECOND = 0.012; // soil dries out on its own
export const MOISTURE_GROWTH_FLOOR = 0.25; // below this, crops stop growing
export const WEED_SLOW = 0.5; // a weedy plot grows at half speed
export const FAVOURITE_BOOST = 1.6;
export const OFF_SEASON_RATE = 0.55;
export const WINTER_RATE = 0.25; // winter, for crops that do not love it

export const BEETLE_SPAWN_SECONDS = 26;
export const BEETLE_MAX = 3;
export const BEETLE_SPEED = 26; // px per second
export const BEETLE_NIBBLE_SECONDS = 4; // one growth stage eaten per this long
export const WEED_SPAWN_SECONDS = 20;
export const WEED_MAX = 4;

export const GARDENER_SPEED = 230;
export const GARDENER_RADIUS = 17;

export const FESTIVAL_DAY = { season: 2, day: 6 }; // end of Autumn: the Harvest Festival
export const FESTIVAL_GOAL_COINS = 150; // earn this much by the festival for a golden sheaf

// Plot rectangle for bed b, plot p (0-based), in canvas pixels.
export function plotRect(bed, plot) {
  const bedW = PLOT_W * PLOTS_PER_BED + PLOT_GAP_X * (PLOTS_PER_BED - 1);
  const x0 = BED_X + (BED_W - bedW) / 2 + plot * (PLOT_W + PLOT_GAP_X);
  return { x: x0, y: BED_Y[bed] + (BED_H - PLOT_H) / 2, w: PLOT_W, h: PLOT_H };
}

export function bedRect(bed) {
  return { x: BED_X, y: BED_Y[bed], w: BED_W, h: BED_H };
}
