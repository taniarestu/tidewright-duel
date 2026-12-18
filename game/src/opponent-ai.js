// opponent-ai.js — the rival harbourmaster.
//
// The rival plays after seeing your committed lanes, but its forecast was
// public all along, so a prepared player can counter it. Skill (0..1)
// blends between random legal plays and a greedy lane-margin search:
// every affordable card x lane is scored by how much it swings the round,
// with small bonuses for matching its own forecast and for Tide Sync.

import { cardOf } from './card-catalog.js';
import { LANES, lanePower, playCard, committedSuits } from './duel-engine.js';
import { compareLanes } from './lane-resolution.js';

function legalPlays(state) {
  const plays = [];
  for (const inst of state.rival.hand) {
    const card = cardOf(inst);
    if (card.cost > state.rival.tide) continue;
    for (let lane = 0; lane < LANES.length; lane++) {
      if (state.lanes[lane].locked) continue;
      plays.push({ uid: inst.uid, card, lane });
    }
  }
  return plays;
}

function scorePlay(state, play) {
  const before = compareLanes(state).margin; // positive favours player
  const laneMargin = lanePower(state, play.lane, 'player') - lanePower(state, play.lane, 'rival');
  // Every point of power cuts the round margin, win or lose the lane.
  let score = play.card.value * 1.35;
  // Swinging a lane the player currently leads is worth extra.
  if (laneMargin > 0 && play.card.value >= laneMargin) score += 3;
  if (laneMargin <= 0) score -= 1.5; // piling onto a won lane wastes power
  // Honour the public forecast when possible: it keeps the duel honest.
  if (state.forecast[play.lane] === play.card.suit) score += 2.2;
  // Tide Sync: second card of a suit shores up the weakest lane.
  if (committedSuits(state, 'rival').includes(play.card.suit)) score += 2;
  // Riders that matter right now.
  if (play.card.effect === 'burn2') score += 1.6;
  if (play.card.effect === 'heal2' && state.rival.life < 14) score += 1.8;
  if (play.card.effect === 'draw2') score += 1.2;
  if (play.card.effect === 'reef' && before > 4) score += 1.4;
  // Efficiency: prefer not to strand Tide unspent late in the round.
  score -= play.card.cost * 0.1;
  return score;
}

/**
 * Play the rival's whole round. Returns the list of plays made, in order,
 * so the renderer can animate them one by one.
 */
export function rivalTakeRound(state, skill) {
  const made = [];
  let guard = 0;
  while (guard++ < 8) {
    const plays = legalPlays(state);
    if (!plays.length) break;
    // Stop spending only when the round is already a rout in its favour.
    const margin = compareLanes(state).margin;
    if (skill > 0.6 && margin < -14 && made.length >= 3) break;
    let chosen;
    if (state.rng.next() > skill) {
      chosen = state.rng.pick(plays);
    } else {
      chosen = plays
        .map((play) => ({ play, score: scorePlay(state, play) + state.rng.next() * 0.6 }))
        .sort((a, b) => b.score - a.score)[0].play;
    }
    const result = playCard(state, 'rival', chosen.uid, chosen.lane);
    if (!result.ok) break;
    made.push({ uid: chosen.uid, lane: chosen.lane, card: result.card });
  }
  return made;
}
