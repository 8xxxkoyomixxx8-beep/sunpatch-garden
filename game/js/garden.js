// Sunpatch Garden — everything a gardener can DO: work a bed with the tool
// in hand, trade at the seed shelf and the basket, and turn the day over.
// Soil moisture and thirst carry between days; rain and pests arrive on a
// fixed, fair schedule the calendar already hints at.

import { CROPS, TOTAL_DAYS, seasonOf, sellPriceFor, weatherOn } from './crops.js';
import { ENERGY_PER_DAY, TANK_CAPACITY, basketValue } from './state.js';
import { sfx } from './audio.js';

function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

export function isReady(bed) {
  return Boolean(bed.cropId) && !bed.withered && bed.growth >= CROPS[bed.cropId].growthDays;
}

function spendEnergy(state, cost) {
  if (state.energy < cost) return false;
  state.energy -= cost;
  return true;
}

function refuse(state, message) {
  state.log = message;
  sfx('no');
  return false;
}

// One click on one bed, with whatever tool is in hand.
export function workBed(state, index) {
  if (state.over) return false;
  const bed = state.beds[index];
  if (!bed) return false;

  // A munchbug is always shooed first, whatever the tool — it is that rude.
  if (bed.pest) {
    if (!spendEnergy(state, 1)) return refuse(state, 'Too tired to shoo the munchbug. End the day and rest.');
    bed.pest = false;
    state.log = 'Shooed! The munchbug flees to bother someone else\'s garden.';
    sfx('shoo');
    return true;
  }

  switch (state.tool) {
    case 'hoe': {
      if (bed.tilled) return refuse(state, 'That bed is already tilled. Pick a seed and plant it.');
      if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
      bed.tilled = true;
      bed.moisture = 0;
      state.log = 'Fresh tilled soil, dark and crumbly. Ready for seeds.';
      sfx('till');
      return true;
    }
    case 'pouch': {
      if (!bed.tilled) return refuse(state, 'Seeds need tilled soil first — the hoe is your friend.');
      if (bed.cropId) return refuse(state, 'Something is already growing there.');
      if (bed.weed) return refuse(state, 'Weeds choke that bed. Pull them out with your hand.');
      const crop = CROPS[state.seedInHand];
      if (state.seeds[crop.id] <= 0) return refuse(state, `No ${crop.name} seeds left. Buy more at the seed shelf.`);
      if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
      state.seeds[crop.id] -= 1;
      bed.cropId = crop.id;
      bed.growth = 0;
      bed.thirst = 0;
      bed.withered = false;
      state.log = `Planted ${crop.name}. It needs ${crop.growthDays} watered days to ripen.`;
      sfx('plant');
      return true;
    }
    case 'can': {
      if (!bed.tilled) return refuse(state, 'Watering grass only makes happier grass. Till the bed first.');
      if (bed.withered) return refuse(state, 'Too late for that one — clear it with your hand and start again.');
      if (state.tank <= 0) return refuse(state, 'The can is empty. Refill it at the well.');
      if (bed.moisture >= 3) return refuse(state, 'That soil is soaked through already.');
      if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
      state.tank -= 1;
      bed.moisture = Math.min(3, bed.moisture + 2);
      state.log = bed.cropId
        ? `Watered the ${CROPS[bed.cropId].name}. The leaves perk up at once.`
        : 'Watered the soil. It will keep a seedling happy tomorrow.';
      sfx('water');
      return true;
    }
    case 'basket': {
      if (!bed.cropId) return refuse(state, 'Nothing planted there to harvest.');
      if (bed.withered) return refuse(state, 'That crop withered. Clear it with your hand instead.');
      if (!isReady(bed)) {
        const crop = CROPS[bed.cropId];
        return refuse(state, `Not ripe yet — ${crop.growthDays - bed.growth} more watered day(s) for the ${crop.name}.`);
      }
      if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
      const crop = CROPS[bed.cropId];
      state.basket[crop.id] += 1;
      state.harvestedTotal += 1;
      bed.cropId = null;
      bed.growth = 0;
      bed.thirst = 0;
      state.log = `Harvested a ${crop.name}! It lands in the basket, smelling of sun.`;
      sfx('harvest');
      return true;
    }
    case 'hand': {
      if (bed.weed) {
        if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
        bed.weed = false;
        state.log = 'Weeds pulled. The bed breathes again.';
        sfx('shoo');
        return true;
      }
      if (bed.withered) {
        if (!spendEnergy(state, 1)) return refuse(state, 'Out of energy. End the day to rest.');
        bed.cropId = null;
        bed.growth = 0;
        bed.thirst = 0;
        bed.withered = false;
        state.log = 'Cleared the withered crop. Sad, but the soil is free again.';
        sfx('till');
        return true;
      }
      return refuse(state, 'Nothing for bare hands here. Try a tool.');
    }
    default:
      return false;
  }
}

export function buySeed(state, cropId) {
  if (state.over) return false;
  const crop = CROPS[cropId];
  if (state.coins < crop.seedPrice) {
    state.log = `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c). Sell some harvest first.`;
    sfx('no');
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.log = `Bought a packet of ${crop.name} seeds for ${crop.seedPrice}c.`;
  sfx('coin');
  return true;
}

export function sellBasket(state) {
  if (state.over) return false;
  const { season } = seasonOf(state.day);
  const value = basketValue(state, season.id, sellPriceFor, CROPS);
  if (value <= 0) {
    state.log = 'The basket is empty. Harvest something first.';
    sfx('no');
    return false;
  }
  for (const id of Object.keys(state.basket)) state.basket[id] = 0;
  state.coins += value;
  state.lifetimeEarned += value;
  state.log = `Sold the basket for ${value}c at the ${season.name} market.`;
  sfx('coin');
  return true;
}

export function refillTank(state) {
  if (state.over) return false;
  if (state.tank >= TANK_CAPACITY) {
    state.log = 'The can is already full.';
    sfx('no');
    return false;
  }
  if (!spendEnergy(state, 1)) return refuse(state, 'Too tired to haul water. End the day and rest.');
  state.tank = TANK_CAPACITY;
  state.log = 'Can refilled at the well. Cold, clear, heavy.';
  sfx('water');
  return true;
}

// Turn the day over: rain soaks, crops drink and grow, dry beds thirst,
// and the new morning brings its small troubles on a fixed schedule.
export function endDay(state) {
  if (state.over) return null;
  const weather = weatherOn(state.day);
  let grew = 0;
  let wilted = 0;

  for (const bed of state.beds) {
    if (!bed.tilled) continue;
    if (weather.id === 'rain') bed.moisture = 3;
    if (bed.cropId && !bed.withered) {
      if (bed.pest) {
        // A chewed crop does not grow, but it still drinks.
        bed.moisture = Math.max(0, bed.moisture - weather.drying);
      } else if (bed.moisture >= 1) {
        bed.growth += 1;
        bed.thirst = 0;
        grew += 1;
        bed.moisture = Math.max(0, bed.moisture - weather.drying);
      } else {
        bed.thirst += 1;
        if (bed.thirst >= 3) {
          bed.withered = true;
          wilted += 1;
        }
      }
    } else {
      bed.moisture = Math.max(0, bed.moisture - weather.drying);
    }
  }

  state.day += 1;
  state.energy = ENERGY_PER_DAY;

  if (state.day >= TOTAL_DAYS) {
    state.over = true;
    return { over: true, grew, wilted };
  }

  const today = weatherOn(state.day);
  if (today.id === 'rain') state.tank = TANK_CAPACITY;

  // Morning troubles, dealt fairly: the same day always brings the same ones.
  let pests = 0;
  let weeds = 0;
  state.beds.forEach((bed, i) => {
    if (bed.cropId && !bed.withered && !bed.pest && hash2(state.day, i) % 7 === 0 && pests < 2) {
      bed.pest = true;
      pests += 1;
    }
    if (bed.tilled && !bed.cropId && !bed.weed && hash2(i, state.day) % 5 === 0 && weeds < 2) {
      bed.weed = true;
      weeds += 1;
    }
  });

  const { season, dayInSeason } = seasonOf(state.day);
  const parts = [`${season.name}, day ${dayInSeason}: ${today.name.toLowerCase()} skies.`];
  if (grew > 0) parts.push(`${grew} crop(s) grew overnight.`);
  if (wilted > 0) parts.push(`${wilted} crop(s) WILTED from thirst — water is life.`);
  if (pests > 0) parts.push('A munchbug has moved in! Click its bed to shoo it.');
  if (weeds > 0) parts.push('Weeds sprouted in an empty bed.');
  if (today.id === 'rain') parts.push('Rain filled your can for free.');
  state.log = parts.join(' ');
  sfx('day');
  return { over: false, grew, wilted };
}
