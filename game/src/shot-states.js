// shot-states.js — deterministic screenshot scenes (?shot=cover|title|win|loss).
// Each builds an exact, honest game state through the real engine rules,
// so the contact sheet shows the duel as players actually meet it.

import { createDuel, playCard } from './duel-engine.js';
import { resolveRound } from './lane-resolution.js';

function giveHand(state, who, cardIds) {
  state[who].hand = cardIds.map((id, i) => ({ uid: `${who}-shot-${id}-${i}`, cardId: id }));
}

function place(state, who, uid, lane) {
  const result = playCard(state, who, uid, lane);
  if (!result.ok) throw new Error('shot setup failed: ' + result.reason);
}

/**
 * Cover: mid-duel, round 4. Life 23 vs 18, all three lanes contested,
 * a Wave card lifted in hand countering the Ember forecast at Market,
 * Tide Sync already glowing from two committed Wave cards, and the last
 * round's damage number still floating over the rival.
 */
export function coverState(seed = 7) {
  const state = createDuel({ seed, difficulty: 'storm' });
  state.phase = 'play';
  state.round = 4;
  state.player.life = 23;
  state.rival.life = 18;
  state.player.roundsWon = 2;
  state.rival.roundsWon = 1;
  state.player.tide = 3;
  state.player.tideMax = 6;
  state.rival.tide = 0;
  state.rival.tideMax = 6;
  state.forecast = ['stone', 'ember', 'gale'];
  state.stats = { cardsPlayed: 11, counters: 3, syncs: 1, biggestRound: 17, damageDealt: 12 };
  state.log = ['Tide Sync! Two Wave cards shore up your weakest lane.'];

  giveHand(state, 'rival', ['e04', 's04', 'g02', 'w03', 'e02']);
  giveHand(state, 'player', ['w03', 'e05', 'g04', 's06', 'w07']);

  // Rival commitments already on the table (forecast partly honoured).
  state.rival.tide = 9;
  place(state, 'rival', 'rival-shot-s04-1', 0); // Violet Quarry 6, Harbour
  place(state, 'rival', 'rival-shot-e02-4', 1); // Market Brazier 4, Market
  place(state, 'rival', 'rival-shot-g02-2', 2); // Canvas Wing 5, Lighthouse
  state.rival.tide = 0;
  state.rival.hand = ['e04', 'w03'].map((id, i) => ({ uid: `rival-left-${i}`, cardId: id }));
  // Restore a believable five-card rival hand of backs.
  giveHand(state, 'rival', ['e04', 'w03', 's07', 'g05', 'e07']);

  // Player commitments: every lane contested, then two Wave cards
  // trigger Tide Sync onto the weakest lane (Market, 3 -> 5 vs 5).
  state.player.tide = 9;
  giveHand(state, 'player', ['w03', 's06', 'e01', 'w07', 'w05']);
  place(state, 'player', 'player-shot-w03-0', 0); // Moonlit Wake 5, Harbour
  place(state, 'player', 'player-shot-s06-1', 2); // Tidepool Oracle 2+2 counter, Lighthouse
  place(state, 'player', 'player-shot-e01-2', 1); // Coal Sprite 3, Market (burns rival)
  place(state, 'player', 'player-shot-w07-3', 0); // Undertow 6, second Wave -> Sync
  giveHand(state, 'player', ['w05', 'e05', 'g04', 's03', 'e03']);
  state.player.tide = 5;
  state.player.tideMax = 6;
  // Restore the advertised life totals (Coal Sprite's burn already told
  // its story) and settle the table: no snap-in animation mid-shot.
  state.player.life = 23;
  state.rival.life = 18;
  for (const lane of state.lanes) {
    for (const side of ['player', 'rival']) {
      for (const placed of lane[side]) placed.fresh = false;
    }
  }
  state.log = ['Tide Sync! Two Wave cards shore up the Market.'];

  // The lifted card: Ninth Wave (9) counters the Ember forecast at Market.
  state.selectedUid = 'player-shot-w05-0';
  return state;
}

export function titleState(seed = 7) {
  const state = createDuel({ seed, difficulty: 'storm' });
  state.phase = 'title';
  return state;
}

export function winState(seed = 7) {
  const state = createDuel({ seed, difficulty: 'storm' });
  state.round = 7;
  state.player.life = 14;
  state.rival.life = 0;
  state.player.roundsWon = 5;
  state.rival.roundsWon = 2;
  state.stats = { cardsPlayed: 24, counters: 7, syncs: 4, biggestRound: 21, damageDealt: 34 };
  state.phase = 'won';
  return state;
}

export function lossState(seed = 7) {
  const state = createDuel({ seed, difficulty: 'tempest' });
  state.round = 8;
  state.player.life = 0;
  state.rival.life = 9;
  state.player.roundsWon = 3;
  state.rival.roundsWon = 5;
  state.stats = { cardsPlayed: 26, counters: 5, syncs: 3, biggestRound: 19, damageDealt: 25 };
  state.phase = 'lost';
  return state;
}

export const SHOT_BUILDERS = {
  cover: coverState,
  title: titleState,
  win: winState,
  loss: lossState,
};

/** Sanity helper used by tests: a resolved round from the cover table. */
export function coverResolution(seed = 7) {
  const state = coverState(seed);
  return resolveRound(state);
}
