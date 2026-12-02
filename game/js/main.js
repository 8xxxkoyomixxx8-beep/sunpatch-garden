// Sunpatch Garden — boot and wiring: one state, one render, every click
// routed to the garden. Also exposes the game to its own screenshot
// harness (window.SUNPATCH) so pictures are taken by playing, not posing.

import { FESTIVAL_GOAL, TOTAL_DAYS } from './crops.js';
import { newGame } from './state.js';
import { buySeed, endDay, refillTank, sellBasket, workBed } from './garden.js';
import { logoArt, render } from './render.js';
import { sfx } from './audio.js';

const els = {
  coinCount: document.getElementById('coin-count'),
  goalFill: document.getElementById('goal-fill'),
  goalLabel: document.getElementById('goal-label'),
  calendar: document.getElementById('calendar'),
  tools: document.getElementById('tools'),
  gardener: document.getElementById('gardener'),
  handName: document.getElementById('hand-name'),
  tankCount: document.getElementById('tank-count'),
  tankFill: document.getElementById('tank-fill'),
  energyPips: document.getElementById('energy-pips'),
  dayBanner: document.getElementById('day-banner'),
  weatherBanner: document.getElementById('weather-banner'),
  seasonClock: document.getElementById('season-clock'),
  toast: document.getElementById('toast'),
  field: document.getElementById('field'),
  seeds: document.getElementById('seeds'),
  basket: document.getElementById('basket'),
  almanacText: document.getElementById('almanac-text'),
};

let state = newGame();

function draw() {
  render(state, els);
}

function finishYear() {
  const earned = state.lifetimeEarned;
  const won = earned >= FESTIVAL_GOAL;
  const rank = earned >= 900 ? 'S — Meadow Legend'
    : earned >= FESTIVAL_GOAL ? 'A — Festival Favourite'
    : earned >= 420 ? 'B — Solid Grower'
    : earned >= 260 ? 'C — Promising Sprout'
    : 'D — The weeds won this year';
  document.getElementById('overlay-title').textContent = won
    ? 'The festival crowd cheers your stall!'
    : 'The festival ends quietly…';
  document.getElementById('overlay-body').innerHTML =
    `Over ${TOTAL_DAYS} days you earned <strong>${earned} coins</strong> and harvested ` +
    `<strong>${state.harvestedTotal} crops</strong>.<br>Gardener rank: <strong>${rank}</strong><br>` +
    (won ? 'Goal reached — the Sunpatch banner flies over your garden.' : `The goal was ${FESTIVAL_GOAL} coins. Next year: water daily, plant pumpkins by late summer.`);
  document.getElementById('overlay').hidden = false;
  sfx(won ? 'win' : 'day');
}

document.getElementById('logo').innerHTML = logoArt();

els.tools.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-tool]');
  if (!btn) return;
  state.tool = btn.dataset.tool;
  draw();
});

els.field.addEventListener('click', (event) => {
  const bedEl = event.target.closest('[data-bed]');
  if (!bedEl) return;
  workBed(state, Number(bedEl.dataset.bed));
  draw();
});

els.seeds.addEventListener('click', (event) => {
  const buy = event.target.closest('[data-buy]');
  if (buy) {
    buySeed(state, buy.dataset.buy);
    draw();
    return;
  }
  const row = event.target.closest('[data-seed]');
  if (row) {
    state.seedInHand = row.dataset.seed;
    state.tool = 'pouch';
    draw();
  }
});

document.getElementById('sell-btn').addEventListener('click', () => {
  sellBasket(state);
  draw();
});

document.getElementById('refill-btn').addEventListener('click', () => {
  refillTank(state);
  draw();
});

document.getElementById('end-day-btn').addEventListener('click', () => {
  const result = endDay(state);
  draw();
  if (result && result.over) finishYear();
});

document.getElementById('overlay-btn').addEventListener('click', () => {
  state = newGame();
  document.getElementById('overlay').hidden = true;
  draw();
});

document.addEventListener('keydown', (event) => {
  const keys = { 1: 'hoe', 2: 'pouch', 3: 'can', 4: 'basket', 5: 'hand' };
  if (keys[event.key]) {
    state.tool = keys[event.key];
    draw();
  }
  if (event.key === 'Enter' || event.key === ' ') {
    if (document.activeElement === document.body) {
      event.preventDefault();
      document.getElementById('end-day-btn').click();
    }
  }
});

draw();

// The game's own controls, within reach of its screenshot harness: every
// function here is the very one a player's click calls.
window.SUNPATCH = {
  get state() { return state; },
  draw,
  workBed: (i) => { workBed(state, i); draw(); },
  endDay: () => { const r = endDay(state); draw(); if (r && r.over) finishYear(); },
  buySeed: (id) => { buySeed(state, id); draw(); },
  sellBasket: () => { sellBasket(state); draw(); },
  refillTank: () => { refillTank(state); draw(); },
  setTool: (tool, seed) => {
    state.tool = tool;
    if (seed) state.seedInHand = seed;
    draw();
  },
  restart: () => {
    state = newGame();
    document.getElementById('overlay').hidden = true;
    draw();
  },
};
