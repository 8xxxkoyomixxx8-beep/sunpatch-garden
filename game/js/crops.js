// Sunpatch Garden — the crop catalogue and the shape of the year.
// Every crop pays off on its own schedule and has one prime season in which
// the market pays half again as much: plant for the season that is coming.

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 12 },
  { id: 'summer', name: 'Summer', days: 12 },
  { id: 'autumn', name: 'Autumn', days: 12 },
];

export const TOTAL_DAYS = SEASONS.reduce((sum, s) => sum + s.days, 0);
export const FESTIVAL_GOAL = 600;

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Ruby Radish',
    seedPrice: 4,
    sellPrice: 11,
    growthDays: 3,
    primeSeason: 'spring',
    blurb: 'Fast and forgiving. Ready in 3 watered days — the spring earner.',
    fruit: '#e2497a',
    leaf: '#4d9e57',
  },
  carrot: {
    id: 'carrot',
    name: 'Honey Carrot',
    seedPrice: 7,
    sellPrice: 21,
    growthDays: 5,
    primeSeason: 'spring',
    blurb: 'Steady roots, 5 watered days. Sweetest money in spring soil.',
    fruit: '#ef8f2c',
    leaf: '#57a047',
  },
  tomato: {
    id: 'tomato',
    name: 'Scarlet Tomato',
    seedPrice: 12,
    sellPrice: 37,
    growthDays: 7,
    primeSeason: 'summer',
    blurb: 'A thirsty vine, 7 watered days. Summer sun doubles its worth.',
    fruit: '#d93a2b',
    leaf: '#3f8f3a',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Amber Pumpkin',
    seedPrice: 20,
    sellPrice: 64,
    growthDays: 10,
    primeSeason: 'autumn',
    blurb: 'The long game: 10 watered days. Plant by late summer for the festival.',
    fruit: '#e07b24',
    leaf: '#6aa84f',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'tomato', 'pumpkin'];

// Weather for one day: sunny days dry the soil faster, rain waters every bed.
export const WEATHERS = {
  sun: { id: 'sun', name: 'Sunny', drying: 2 },
  cloud: { id: 'cloud', name: 'Cloudy', drying: 1 },
  rain: { id: 'rain', name: 'Rain', drying: 0 },
};

// A fixed, fair forecast for the whole year (the calendar shows it openly):
// each season leans its own way — spring showers, summer heat, autumn mix.
const FORECAST_PATTERN = [
  // spring (days 1-12)
  'sun', 'cloud', 'rain', 'sun', 'sun', 'cloud', 'sun', 'rain', 'cloud', 'sun', 'cloud', 'sun',
  // summer (days 13-24)
  'sun', 'sun', 'cloud', 'sun', 'rain', 'sun', 'sun', 'cloud', 'sun', 'sun', 'rain', 'sun',
  // autumn (days 25-36)
  'cloud', 'sun', 'rain', 'cloud', 'sun', 'sun', 'cloud', 'rain', 'sun', 'cloud', 'sun', 'cloud',
];

export function weatherOn(dayIndex) {
  return WEATHERS[FORECAST_PATTERN[dayIndex % FORECAST_PATTERN.length]];
}

export function seasonOf(dayIndex) {
  let rest = dayIndex;
  for (const season of SEASONS) {
    if (rest < season.days) return { season, dayInSeason: rest + 1 };
    rest -= season.days;
  }
  const last = SEASONS[SEASONS.length - 1];
  return { season: last, dayInSeason: last.days };
}

export function sellPriceFor(crop, seasonId) {
  return crop.primeSeason === seasonId
    ? Math.round(crop.sellPrice * 1.5)
    : crop.sellPrice;
}
