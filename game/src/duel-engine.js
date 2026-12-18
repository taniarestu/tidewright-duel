// duel-engine.js — pure rules for Tidewright Duel. No DOM, no timers.
// The renderer reads this state; the AI and the shot states build it.
//
// A round: both duelists hold 5 cards and a Tide pool that grows
// 3, 4, 5 ... capped at 8. The rival's forecast (one suit token per lane)
// is public before anyone commits. You play cards into three lanes —
// Harbour, Market, Lighthouse — then the rival answers, lane powers are
// compared, and the total margin becomes damage to the loser's life.
// First life total to reach zero loses the duel.

import { SeededRandom } from './seeded-random.js';
import { buildDeck, cardOf } from './card-catalog.js';
import { SUIT_IDS, countersForecast, COUNTER_BONUS, SYNC_BONUS } from './suit-counters.js';

export const LANES = [
  { id: 'harbour', name: 'HARBOUR', hint: 'Q', tilt: -1.6 },
  { id: 'market', name: 'MARKET', hint: 'W', tilt: 0.8 },
  { id: 'lighthouse', name: 'LIGHTHOUSE', hint: 'E', tilt: 1.8 },
];

export const DIFFICULTIES = {
  calm: { id: 'calm', name: 'Calm', rivalLife: 26, aiSkill: 0.35, blurb: 'A gentle rival. Learn the ropes.' },
  storm: { id: 'storm', name: 'Storm', rivalLife: 30, aiSkill: 0.6, blurb: 'An even duel under grey sails.' },
  tempest: { id: 'tempest', name: 'Tempest', rivalLife: 34, aiSkill: 1.0, blurb: 'The harbour champion. No mercy.' },
};

export const START_LIFE = 30;
export const HAND_SIZE = 5;
export const TIDE_CAP = 8;

export function tideForRound(round) {
  return Math.min(TIDE_CAP, 2 + round);
}

function emptyLanes() {
  return LANES.map(() => ({ player: [], rival: [], locked: false }));
}

export function createDuel({ seed = 7, difficulty = 'storm' } = {}) {
  const rng = new SeededRandom(seed);
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.storm;
  const state = {
    seed: String(seed),
    difficulty: diff.id,
    rng,
    phase: 'title', // title | play | reveal | roundEnd | won | lost
    round: 1,
    player: {
      life: START_LIFE, hand: [], deck: buildDeck(rng), discard: [],
      tide: tideForRound(1), tideMax: tideForRound(1), block: 0, roundsWon: 0,
    },
    rival: {
      life: diff.rivalLife, hand: [], deck: buildDeck(rng), discard: [],
      tide: tideForRound(1), tideMax: tideForRound(1), block: 0, roundsWon: 0,
    },
    lanes: emptyLanes(),
    forecast: [null, null, null],
    selectedUid: null,
    log: [],
    stats: { cardsPlayed: 0, counters: 0, syncs: 0, biggestRound: 0, damageDealt: 0 },
    lastResolution: null,
    syncApplied: false,
    banner: null,
  };
  drawCards(state, 'player', HAND_SIZE);
  drawCards(state, 'rival', HAND_SIZE);
  rollForecast(state);
  return state;
}

export function drawCards(state, who, count) {
  const side = state[who];
  for (let i = 0; i < count; i++) {
    if (!side.deck.length) {
      if (!side.discard.length) return;
      side.deck = state.rng.shuffle(side.discard.splice(0));
      pushLog(state, who === 'player' ? 'You reshuffle your discard.' : 'The rival reshuffles.');
    }
    if (side.hand.length < 8) side.hand.push(side.deck.pop());
  }
}

export function rollForecast(state) {
  // The forecast is the rival's public intention: one suit per lane,
  // weighted toward suits actually in the rival's hand so it stays honest.
  const handSuits = state.rival.hand.map((inst) => cardOf(inst).suit);
  state.forecast = LANES.map(() => {
    if (handSuits.length && state.rng.next() < 0.75) return state.rng.pick(handSuits);
    return state.rng.pick(SUIT_IDS);
  });
}

export function pushLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 6) state.log.pop();
}

/** Power one side currently shows in a lane, bonuses included. */
export function lanePower(state, laneIndex, who) {
  const lane = state.lanes[laneIndex];
  let total = 0;
  for (const placed of lane[who]) {
    total += placed.effectiveValue;
  }
  if (who === 'player' && state.syncLane === laneIndex) total += SYNC_BONUS;
  if (who === 'rival' && state.rivalSyncLane === laneIndex) total += SYNC_BONUS;
  return total;
}

export function totalPower(state, who) {
  return LANES.reduce((sum, _lane, i) => sum + lanePower(state, i, who), 0);
}

/** Suits the player has committed this round, for Tide Sync checks. */
export function committedSuits(state, who) {
  const suits = [];
  for (const lane of state.lanes) {
    for (const placed of lane[who]) suits.push(cardOf(placed.instance).suit);
  }
  return suits;
}

export function hasSync(state, who) {
  const counts = {};
  for (const suit of committedSuits(state, who)) {
    counts[suit] = (counts[suit] || 0) + 1;
    if (counts[suit] >= 2) return suit;
  }
  return null;
}

/** Weakest lane index for a side (Tide Sync shores this one up). */
export function weakestLane(state, who) {
  let best = 0;
  for (let i = 1; i < LANES.length; i++) {
    if (lanePower(state, i, who) < lanePower(state, best, who)) best = i;
  }
  return best;
}

/**
 * Play a card from a hand into a lane. Returns { ok, reason, countered }.
 * Effects resolve immediately; Anchor locks its lane against the rival.
 */
export function playCard(state, who, uid, laneIndex) {
  const side = state[who];
  const handIndex = side.hand.findIndex((inst) => inst.uid === uid);
  if (handIndex < 0) return { ok: false, reason: 'That card is not in hand.' };
  const instance = side.hand[handIndex];
  const card = cardOf(instance);
  if (card.cost > side.tide) return { ok: false, reason: 'Not enough Tide.' };
  const lane = state.lanes[laneIndex];
  if (who === 'rival' && lane.locked) return { ok: false, reason: 'That lane is anchored.' };

  side.hand.splice(handIndex, 1);
  side.tide -= card.cost;

  const forecastSuit = state.forecast[laneIndex];
  const countered = who === 'player' && countersForecast(card.suit, forecastSuit);
  // The rival gains +1 for honouring its own public forecast: the plan is
  // readable, but it is not free to ignore.
  const honoured = who === 'rival' && card.suit === forecastSuit;
  let effectiveValue = card.value + (countered ? COUNTER_BONUS : 0) + (honoured ? 1 : 0);
  if (card.effect === 'surge' && countered) effectiveValue += 2;

  lane[who].push({ instance, effectiveValue, countered, fresh: true });
  if (who === 'player') {
    state.stats.cardsPlayed++;
    if (countered) state.stats.counters++;
  }
  applyEffect(state, who, card, laneIndex);
  refreshSync(state, who);
  pushLog(state, `${who === 'player' ? 'You play' : 'Rival plays'} ${card.name} (${effectiveValue}) to ${LANES[laneIndex].name}.`);
  return { ok: true, countered, card };
}

function applyEffect(state, who, card, laneIndex) {
  const side = state[who];
  const foe = state[who === 'player' ? 'rival' : 'player'];
  switch (card.effect) {
    case 'draw1': drawCards(state, who, 1); break;
    case 'draw2': drawCards(state, who, 2); break;
    case 'tide1': side.tide += 1; break;
    case 'heal2': side.life = Math.min(40, side.life + 2); break;
    case 'burn2': foe.life -= 2; break;
    case 'reef': side.block += 4; break;
    case 'anchor':
      if (who === 'player') state.lanes[laneIndex].locked = true;
      break;
    case 'squall': {
      // Swap this side's placed cards between the two other lanes.
      const others = [0, 1, 2].filter((i) => i !== laneIndex);
      const a = state.lanes[others[0]][who];
      state.lanes[others[0]][who] = state.lanes[others[1]][who];
      state.lanes[others[1]][who] = a;
      break;
    }
    default: break;
  }
}

function refreshSync(state, who) {
  const syncSuit = hasSync(state, who);
  if (who === 'player') {
    const before = state.syncLane;
    state.syncLane = syncSuit ? weakestLane(state, 'player') : null;
    state.syncSuit = syncSuit;
    if (syncSuit && before === null) state.stats.syncs++;
  } else {
    state.rivalSyncLane = syncSuit ? weakestLane(state, 'rival') : null;
    state.rivalSyncSuit = syncSuit;
  }
}

/** Can this side still afford anything in hand? */
export function hasPlayable(state, who) {
  return state[who].hand.some((inst) => cardOf(inst).cost <= state[who].tide);
}

/** Start the next round: clear lanes, refill Tide and hands, new forecast. */
export function nextRound(state) {
  for (const lane of state.lanes) {
    for (const placed of lane.player) state.player.discard.push(placed.instance);
    for (const placed of lane.rival) state.rival.discard.push(placed.instance);
  }
  state.lanes = emptyLanes();
  state.syncLane = null;
  state.rivalSyncLane = null;
  state.syncSuit = null;
  state.rivalSyncSuit = null;
  state.round++;
  const tide = tideForRound(state.round);
  for (const who of ['player', 'rival']) {
    state[who].tide = tide;
    state[who].tideMax = tide;
    state[who].block = 0;
    drawCards(state, who, Math.max(0, HAND_SIZE - state[who].hand.length));
  }
  state.selectedUid = null;
  state.banner = null;
  rollForecast(state);
  state.phase = 'play';
}
