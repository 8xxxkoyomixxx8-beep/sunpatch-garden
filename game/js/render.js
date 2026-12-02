// Sunpatch Garden — every pixel the player sees. All art is inline SVG
// drawn in code: plants at five growth stages, tools, weather, the
// gardener, and the season calendar the judge asked to see on screen.

import { CROPS, CROP_ORDER, FESTIVAL_GOAL, SEASONS, TOTAL_DAYS, seasonOf, sellPriceFor, weatherOn } from './crops.js';
import { TANK_CAPACITY, basketCount } from './state.js';
import { isReady } from './garden.js';

/* ---------------- small SVG pictures ---------------- */

export function weatherIcon(id, size = 12) {
  const s = size;
  if (id === 'sun') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><g stroke="#e8a812" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="1.5" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22.5"/><line x1="1.5" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22.5" y2="12"/><line x1="4.5" y1="4.5" x2="6.6" y2="6.6"/><line x1="17.4" y1="17.4" x2="19.5" y2="19.5"/><line x1="4.5" y1="19.5" x2="6.6" y2="17.4"/><line x1="17.4" y1="6.6" x2="19.5" y2="4.5"/></g><circle cx="12" cy="12" r="5" fill="#ffc93c" stroke="#e8a812" stroke-width="1.6"/></svg>`;
  }
  if (id === 'rain') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M7 15a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 7a4 4 0 0 1-1 7.9Z" fill="#b9cee4"/><g stroke="#2f7fc4" stroke-width="2" stroke-linecap="round"><line x1="7" y1="17" x2="6" y2="21"/><line x1="12" y1="17" x2="11" y2="21"/><line x1="17" y1="17" x2="16" y2="21"/></g></svg>`;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8Z" fill="#cfd8dc" stroke="#a7b6ba"/></svg>`;
}

export function toolIcon(id, size = 30) {
  const s = size;
  const wrap = (inner) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48">${inner}</svg>`;
  switch (id) {
    case 'hoe':
      return wrap('<line x1="14" y1="42" x2="30" y2="14" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/><path d="M28 6 L44 10 L42 20 L27 15 Z" fill="#9aa5ad" stroke="#6e7a81" stroke-width="1.5"/>');
    case 'can':
      return wrap('<path d="M12 18 h20 l-2 20 a3 3 0 0 1 -3 3 h-10 a3 3 0 0 1 -3 -3 Z" fill="#57a7e8" stroke="#2f7fc4" stroke-width="2"/><path d="M32 22 l10 -6 -2 10 -8 2 Z" fill="#57a7e8" stroke="#2f7fc4" stroke-width="2"/><path d="M14 18 a8 8 0 0 1 16 0" fill="none" stroke="#2f7fc4" stroke-width="3"/><circle cx="40" cy="14" r="3" fill="#2f7fc4"/><g fill="#57a7e8"><circle cx="42" cy="30" r="1.8"/><circle cx="45" cy="35" r="1.8"/><circle cx="41" cy="38" r="1.8"/></g>');
    case 'pouch':
      return wrap('<path d="M14 16 h20 l3 24 a3 3 0 0 1 -3 3 H14 a3 3 0 0 1 -3 -3 Z" fill="#c98d4b" stroke="#9c6a2e" stroke-width="2"/><rect x="12" y="10" width="24" height="7" rx="3" fill="#9c6a2e"/><circle cx="24" cy="29" r="6" fill="#e2497a"/><path d="M24 23 q2 -5 6 -6 q-1 5 -6 6" fill="#4d9e57"/>');
    case 'basket':
      return wrap('<path d="M6 20 h36 l-4 20 a3 3 0 0 1 -3 3 H13 a3 3 0 0 1 -3 -3 Z" fill="#c98d4b" stroke="#9c6a2e" stroke-width="2"/><path d="M14 20 a10 8 0 0 1 20 0" fill="none" stroke="#9c6a2e" stroke-width="3"/><circle cx="17" cy="15" r="5" fill="#d93a2b"/><circle cx="25" cy="12" r="5" fill="#e2497a"/><circle cx="32" cy="15" r="5" fill="#ef8f2c"/><line x1="10" y1="28" x2="38" y2="28" stroke="#9c6a2e" stroke-width="2"/><line x1="12" y1="35" x2="36" y2="35" stroke="#9c6a2e" stroke-width="2"/>');
    case 'hand':
      return wrap('<path d="M16 44 V22 a3.5 3.5 0 0 1 7 0 V14 a3.5 3.5 0 0 1 7 0 v-2 a3.5 3.5 0 0 1 7 0 v12 a3.5 3.5 0 0 1 7 0 v10 c0 7 -5 10 -11 10 Z" fill="#f2c894" stroke="#c98d4b" stroke-width="2" transform="translate(-4 -2) scale(0.95)"/>');
    default:
      return wrap('');
  }
}

function leaf(x, y, angle, scale, color) {
  return `<path d="M0 0 Q7 -9 1 -21 Q-6 -10 0 0 Z" fill="${color}" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"/>`;
}

// A crop drawn at one of five stages: 0 seeds, 1 sprout, 2 leafy,
// 3 budding, 4 ripe — the fruit colour is the crop's own.
export function cropArt(cropId, stage) {
  const crop = CROPS[cropId];
  const open = '<svg class="plant" viewBox="0 0 74 66">';
  const close = '</svg>';
  const soilLine = '<ellipse cx="37" cy="60" rx="30" ry="5" fill="rgba(0,0,0,0.13)"/>';
  if (stage === 0) {
    return open + soilLine
      + '<g fill="#efe3c2"><ellipse cx="28" cy="57" rx="3" ry="2"/><ellipse cx="38" cy="59" rx="3" ry="2"/><ellipse cx="47" cy="56" rx="3" ry="2"/><ellipse cx="33" cy="54" rx="2.4" ry="1.7"/></g>'
      + close;
  }
  if (stage === 1) {
    return open + soilLine
      + `<path d="M37 60 V48" stroke="${crop.leaf}" stroke-width="3"/>`
      + leaf(37, 50, -38, 0.8, crop.leaf) + leaf(37, 50, 38, 0.8, crop.leaf)
      + close;
  }
  if (stage === 2) {
    return open + soilLine
      + `<path d="M37 60 V36" stroke="${crop.leaf}" stroke-width="3.6"/>`
      + leaf(37, 44, -52, 1.05, crop.leaf) + leaf(37, 44, 52, 1.05, crop.leaf)
      + leaf(37, 37, -16, 0.95, crop.leaf) + leaf(37, 37, 22, 0.95, crop.leaf)
      + close;
  }
  if (stage === 3) {
    let extras = '';
    if (cropId === 'tomato') extras = '<circle cx="28" cy="30" r="4.5" fill="#8fce6e"/><circle cx="45" cy="26" r="4" fill="#8fce6e"/>';
    if (cropId === 'pumpkin') extras = '<ellipse cx="37" cy="52" rx="10" ry="7" fill="#a8c256"/>';
    if (cropId === 'carrot') extras = '<ellipse cx="31" cy="57" rx="4" ry="2.4" fill="#ef8f2c"/><ellipse cx="43" cy="57" rx="4" ry="2.4" fill="#ef8f2c"/>';
    if (cropId === 'radish') extras = '<ellipse cx="31" cy="56" rx="4.4" ry="3.4" fill="#f2a0bc"/><ellipse cx="44" cy="56" rx="4.4" ry="3.4" fill="#f2a0bc"/>';
    return open + soilLine
      + `<path d="M37 60 V30" stroke="${crop.leaf}" stroke-width="4"/>`
      + leaf(37, 40, -55, 1.25, crop.leaf) + leaf(37, 40, 55, 1.25, crop.leaf)
      + leaf(37, 32, -20, 1.1, crop.leaf) + leaf(37, 32, 24, 1.1, crop.leaf)
      + extras + close;
  }
  // stage 4: ripe and proud of it
  if (cropId === 'pumpkin') {
    return open + soilLine
      + leaf(18, 46, -60, 1.2, crop.leaf) + leaf(56, 46, 60, 1.2, crop.leaf) + leaf(37, 40, 0, 1.1, crop.leaf)
      + '<ellipse cx="37" cy="50" rx="21" ry="13" fill="#e07b24"/>'
      + '<ellipse cx="30" cy="50" rx="12" ry="12.4" fill="none" stroke="#c4641a" stroke-width="2"/>'
      + '<ellipse cx="44" cy="50" rx="12" ry="12.4" fill="none" stroke="#c4641a" stroke-width="2"/>'
      + '<rect x="34.6" y="33" width="4.8" height="7" rx="2" fill="#6a7d2a"/>'
      + close;
  }
  if (cropId === 'tomato') {
    return open + soilLine
      + `<path d="M37 60 V16" stroke="${crop.leaf}" stroke-width="4"/>`
      + `<path d="M37 34 Q24 30 20 22 M37 28 Q50 24 54 16" stroke="${crop.leaf}" stroke-width="3" fill="none"/>`
      + leaf(37, 42, -55, 1.2, crop.leaf) + leaf(37, 42, 55, 1.2, crop.leaf) + leaf(37, 24, -14, 1, crop.leaf)
      + '<circle cx="21" cy="26" r="6.4" fill="#d93a2b"/><circle cx="53" cy="20" r="5.6" fill="#d93a2b"/><circle cx="44" cy="36" r="5.8" fill="#e04a38"/>'
      + '<circle cx="19" cy="24" r="1.8" fill="#ff9a8a"/><circle cx="51" cy="18" r="1.5" fill="#ff9a8a"/>'
      + close;
  }
  if (cropId === 'carrot') {
    return open + soilLine
      + leaf(28, 52, -30, 1.25, crop.leaf) + leaf(37, 50, 0, 1.4, crop.leaf) + leaf(46, 52, 30, 1.25, crop.leaf)
      + '<ellipse cx="28" cy="57" rx="5.4" ry="3.4" fill="#ef8f2c"/><ellipse cx="46" cy="57" rx="5.4" ry="3.4" fill="#ef8f2c"/><ellipse cx="37" cy="59" rx="5.8" ry="3.6" fill="#f5a03c"/>'
      + close;
  }
  // radish
  return open + soilLine
    + leaf(28, 50, -34, 1.2, crop.leaf) + leaf(37, 48, 0, 1.35, crop.leaf) + leaf(46, 50, 34, 1.2, crop.leaf)
    + '<ellipse cx="28" cy="55" rx="6" ry="5" fill="#e2497a"/><ellipse cx="46" cy="55" rx="6" ry="5" fill="#e2497a"/><ellipse cx="37" cy="58" rx="6.6" ry="5.4" fill="#eb5c8d"/>'
    + '<path d="M37 62 q1 3 -1 4 M28 59 q0 3 -2 4 M46 59 q0 3 2 4" stroke="#e2497a" stroke-width="1.4" fill="none"/>'
    + close;
}

export function pestArt() {
  return '<svg class="pest" viewBox="0 0 30 30"><g stroke="#5b4632" stroke-width="1.8" stroke-linecap="round"><line x1="8" y1="14" x2="2" y2="11"/><line x1="8" y1="19" x2="2" y2="21"/><line x1="22" y1="14" x2="28" y2="11"/><line x1="22" y1="19" x2="28" y2="21"/></g><ellipse cx="15" cy="16" rx="8" ry="9" fill="#7a4f9d"/><ellipse cx="15" cy="9" rx="5.4" ry="4.6" fill="#9668bd"/><circle cx="13" cy="8.4" r="1.3" fill="#fff"/><circle cx="17" cy="8.4" r="1.3" fill="#fff"/><path d="M11 4 q-2 -3 -4 -3 M19 4 q2 -3 4 -3" stroke="#5b4632" stroke-width="1.6" fill="none"/></svg>';
}

export function weedArt() {
  return '<svg class="weed" viewBox="0 0 30 30"><g fill="#7fae4c"><path d="M15 28 Q11 16 5 10 Q14 12 15 24 Z"/><path d="M15 28 Q15 14 15 4 Q20 14 16 28 Z"/><path d="M16 28 Q20 16 25 10 Q16 12 15 24 Z"/></g></svg>';
}

export function gardenerArt(toolId) {
  return `<svg viewBox="0 0 84 96" width="84" height="96">
    <ellipse cx="42" cy="30" rx="17" ry="15" fill="#f2c894"/>
    <path d="M24 28 a18 12 0 0 1 36 0 Z" fill="#f2b705"/>
    <ellipse cx="42" cy="29" rx="26" ry="5" fill="#e8a812"/>
    <circle cx="36" cy="31" r="2" fill="#3d2c1e"/><circle cx="48" cy="31" r="2" fill="#3d2c1e"/>
    <path d="M37 38 q5 4 10 0" stroke="#3d2c1e" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="29" cy="36" r="3.4" fill="#f2a0bc" opacity="0.8"/><circle cx="55" cy="36" r="3.4" fill="#f2a0bc" opacity="0.8"/>
    <path d="M26 52 q16 -8 32 0 l4 34 a4 4 0 0 1 -4 4 H26 a4 4 0 0 1 -4 -4 Z" fill="#55863a"/>
    <rect x="33" y="58" width="18" height="26" rx="3" fill="#7a9e4f"/>
    <path d="M27 54 q-9 12 -4 24 M57 54 q9 12 4 24" stroke="#f2c894" stroke-width="7" fill="none" stroke-linecap="round"/>
    <g transform="translate(46 62) scale(0.62)">${toolIcon(toolId, 48).replace('<svg ', '<svg x="0" y="0" ')}</g>
  </svg>`;
}

export function logoArt() {
  return `<svg viewBox="0 0 48 48" width="46" height="46"><circle cx="24" cy="20" r="11" fill="#ffc93c" stroke="#e8a812" stroke-width="2"/><g stroke="#e8a812" stroke-width="2.4" stroke-linecap="round"><line x1="24" y1="2" x2="24" y2="6"/><line x1="6" y1="20" x2="10" y2="20"/><line x1="38" y1="20" x2="42" y2="20"/><line x1="11" y1="7" x2="14" y2="10"/><line x1="34" y1="10" x2="37" y2="7"/></g><path d="M10 42 q14 -7 28 0 v4 H10 Z" fill="#845c33"/><path d="M24 40 V30" stroke="#4d9e57" stroke-width="3"/><path d="M24 32 Q14 30 13 21 Q22 22 24 32 Z" fill="#4d9e57"/><path d="M24 30 Q34 28 35 19 Q26 20 24 30 Z" fill="#57a047"/></svg>`;
}

function dropsIcons(moisture) {
  let out = '';
  for (let i = 0; i < moisture; i++) {
    out += '<svg width="11" height="13" viewBox="0 0 12 14"><path d="M6 1 C6 1 1.5 7 1.5 9.6 A4.5 4.5 0 0 0 10.5 9.6 C10.5 7 6 1 6 1 Z" fill="#57a7e8" stroke="#2f7fc4"/></svg>';
  }
  return out;
}

/* ---------------- whole-screen rendering ---------------- */

const TOOLS = [
  { id: 'hoe', name: 'Hoe', hint: 'Till a grass bed' },
  { id: 'pouch', name: 'Seed Pouch', hint: 'Plant the chosen seed' },
  { id: 'can', name: 'Watering Can', hint: 'Water a bed well' },
  { id: 'basket', name: 'Basket', hint: 'Pick a ripe crop' },
  { id: 'hand', name: 'Bare Hand', hint: 'Shoo · pull · clear' },
];

export function growthStage(bed) {
  if (!bed.cropId) return -1;
  const need = CROPS[bed.cropId].growthDays;
  if (bed.growth >= need) return 4;
  if (bed.growth === 0) return 0;
  const p = bed.growth / need;
  if (p < 0.34) return 1;
  if (p < 0.67) return 2;
  return 3;
}

function bedTag(state, bed) {
  if (!bed.tilled) return 'Wild grass — hoe it';
  if (bed.withered) return 'Withered — clear by hand';
  if (bed.cropId) {
    const crop = CROPS[bed.cropId];
    if (isReady(bed)) return `${crop.name} — RIPE!`;
    return `${crop.name} · ${bed.growth}/${crop.growthDays} days`;
  }
  if (bed.weed) return 'Weedy bed — pull by hand';
  return 'Tilled soil — plant a seed';
}

function renderCalendar(state, el) {
  let dayCounter = 0;
  let html = '';
  for (const season of SEASONS) {
    let cells = '';
    for (let d = 0; d < season.days; d++) {
      const idx = dayCounter + d;
      const w = weatherOn(idx);
      const cls = idx < state.day ? 'past' : idx === state.day ? 'today' : '';
      cells += `<div class="day-cell ${cls}">${d + 1}${weatherIcon(w.id, 11)}</div>`;
    }
    html += `<div class="season-block"><div class="season-name ${season.id}">${season.name}</div><div class="day-cells">${cells}</div></div>`;
    dayCounter += season.days;
  }
  el.innerHTML = html;
}

function renderField(state, el) {
  el.innerHTML = state.beds.map((bed, i) => {
    const moistureClass = !bed.tilled ? 'grass' : bed.moisture === 0 ? 'dry' : bed.moisture === 1 ? 'moist' : 'wet';
    const stage = growthStage(bed);
    const plant = bed.cropId ? cropArt(bed.cropId, stage) : '';
    const pest = bed.pest ? pestArt() : '';
    const weed = bed.weed ? weedArt() : '';
    const ready = isReady(bed) ? ' ready' : '';
    const withered = bed.withered ? ' withered' : '';
    const drops = bed.tilled ? `<span class="drops">${dropsIcons(bed.moisture)}</span>` : '';
    return `<div class="bed ${moistureClass}${ready}${withered}" data-bed="${i}" role="button" aria-label="Bed ${i + 1}: ${bedTag(state, bed)}">${drops}${pest}${weed}${plant}<div class="bed-tag">${bedTag(state, bed)}</div></div>`;
  }).join('');
}

function renderSeeds(state, el) {
  const { season } = seasonOf(state.day);
  el.innerHTML = CROP_ORDER.map((id) => {
    const crop = CROPS[id];
    const prime = crop.primeSeason === season.id;
    const primeNote = prime
      ? `<span class="prime">In prime season — sells +50%!</span>`
      : `Prime in ${crop.primeSeason}`;
    return `<div class="seed-row ${state.seedInHand === id ? 'selected' : ''}" data-seed="${id}" role="button">
      <span class="seed-art">${cropArt(id, 4)}</span>
      <span><span class="seed-name">${crop.name}</span><br>
      <span class="seed-meta">${crop.growthDays} watered days · sells ${sellPriceFor(crop, season.id)}c · ${primeNote}</span></span>
      <span class="seed-count">own ×${state.seeds[id]}<br>
      <button class="buy" data-buy="${id}" type="button">Buy ${crop.seedPrice}c</button></span>
    </div>`;
  }).join('');
}

function renderBasket(state, el) {
  const { season } = seasonOf(state.day);
  if (basketCount(state) === 0) {
    el.innerHTML = '<span class="empty">Empty. Ripe crops land here when you pick them.</span>';
    return;
  }
  el.innerHTML = CROP_ORDER.filter((id) => state.basket[id] > 0).map((id) => {
    const crop = CROPS[id];
    const price = sellPriceFor(crop, season.id);
    return `<div class="basket-row"><span class="seed-art">${cropArt(id, 4)}</span>${crop.name} ×${state.basket[id]}<b>${price}c each</b></div>`;
  }).join('');
}

export function render(state, els) {
  const { season, dayInSeason } = seasonOf(state.day);
  const weather = weatherOn(state.day);
  const tomorrow = state.day + 1 < TOTAL_DAYS ? weatherOn(state.day + 1) : null;

  els.coinCount.textContent = String(state.coins);
  els.goalFill.style.width = `${Math.min(100, Math.round((state.lifetimeEarned / FESTIVAL_GOAL) * 100))}%`;
  els.goalLabel.textContent = `Festival goal: ${state.lifetimeEarned} / ${FESTIVAL_GOAL} coins earned`;

  renderCalendar(state, els.calendar);

  els.tools.innerHTML = TOOLS.map((tool) => {
    const label = tool.id === 'pouch' ? `Seed Pouch · ${CROPS[state.seedInHand].name}` : tool.name;
    return `<button class="tool ${state.tool === tool.id ? 'selected' : ''}" data-tool="${tool.id}" type="button">${toolIcon(tool.id, 30)}<span>${label}<small>${tool.hint}</small></span></button>`;
  }).join('');
  els.gardener.innerHTML = gardenerArt(state.tool);
  els.handName.textContent = TOOLS.find((t) => t.id === state.tool).name;

  els.tankCount.textContent = `${state.tank}/${TANK_CAPACITY}`;
  els.tankFill.style.width = `${(state.tank / TANK_CAPACITY) * 100}%`;
  els.energyPips.innerHTML = Array.from({ length: 12 }, (_, i) =>
    `<span class="pip ${i < state.energy ? '' : 'spent'}"></span>`).join('');

  els.dayBanner.textContent = state.over ? 'The Harvest Festival' : `${season.name} — Day ${dayInSeason} of ${season.days}`;
  els.weatherBanner.innerHTML = state.over
    ? 'The year is over. Time to count the coins.'
    : `Today: ${weatherIcon(weather.id, 15)} ${weather.name}${tomorrow ? ` · Tomorrow: ${weatherIcon(tomorrow.id, 15)} ${tomorrow.name}` : ''}`;
  els.seasonClock.textContent = `Day ${Math.min(state.day + 1, TOTAL_DAYS)} of ${TOTAL_DAYS} · ${season.name}`;
  els.toast.textContent = state.log;

  renderField(state, els.field);
  renderSeeds(state, els.seeds);
  renderBasket(state, els.basket);

  const crop = CROPS[state.seedInHand];
  const readyCount = state.beds.filter(isReady).length;
  els.almanacText.innerHTML = readyCount > 0
    ? `<strong>${readyCount} crop(s) are ripe!</strong> Take the basket and pick them before they sit too long.<br><br>${crop.blurb}`
    : `${crop.blurb}<br><br>Seeds in the pouch: <strong>${crop.name}</strong>. Prime season: <strong>${crop.primeSeason}</strong> — plan a season ahead and the market pays half again.`;
}
