// Sunpatch Garden — the whole game state in one plain object, and the
// small rules that never change: energy, the water tank, the festival goal.

import { CROP_ORDER } from './crops.js';

export const BED_COUNT = 12;
export const ENERGY_PER_DAY = 12;
export const TANK_CAPACITY = 6;

export function emptyBed() {
  return {
    tilled: false,      // grass until the hoe has been through
    cropId: null,       // what is planted here, if anything
    growth: 0,          // watered days of growth banked so far
    moisture: 0,        // 0 dry .. 3 soaked; carries between days
    thirst: 0,          // consecutive dry days; 3 wilts the crop
    pest: false,        // a munchbug is chewing this bed
    weed: false,        // weeds choke an empty tilled bed
    withered: false,    // died of thirst; clear it with the hand
  };
}

export function newGame() {
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = 0;
  seeds.radish = 3;
  seeds.carrot = 2;

  const basket = {};
  for (const id of CROP_ORDER) basket[id] = 0;

  return {
    day: 0,                 // 0-based index into the year
    coins: 40,
    lifetimeEarned: 40,     // coins count toward the festival goal
    energy: ENERGY_PER_DAY,
    tank: TANK_CAPACITY,
    beds: Array.from({ length: BED_COUNT }, emptyBed),
    seeds,
    basket,
    tool: 'can',            // the watering can starts in hand
    seedInHand: 'radish',   // which seed the pouch will plant
    harvestedTotal: 0,
    over: false,
    log: 'Welcome to Sunpatch Garden. The radishes are calling.',
  };
}

export function basketValue(state, seasonId, sellPriceFor, CROPS) {
  let total = 0;
  for (const id of CROP_ORDER) {
    total += state.basket[id] * sellPriceFor(CROPS[id], seasonId);
  }
  return total;
}

export function basketCount(state) {
  return CROP_ORDER.reduce((sum, id) => sum + state.basket[id], 0);
}
