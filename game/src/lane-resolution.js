// lane-resolution.js — how a round is scored once both sides commit.
//
// Each lane compares power. The round margin is the sum of lane margins,
// and the loser takes that much damage (minus Reef block). A tied round
// hurts nobody and the tide simply turns.

import { LANES, lanePower, pushLog } from './duel-engine.js';

/** Per-lane comparison plus the round totals, without mutating state. */
export function compareLanes(state) {
  const lanes = LANES.map((lane, i) => {
    const player = lanePower(state, i, 'player');
    const rival = lanePower(state, i, 'rival');
    return { lane: lane.name, player, rival, margin: player - rival };
  });
  const playerTotal = lanes.reduce((s, l) => s + l.player, 0);
  const rivalTotal = lanes.reduce((s, l) => s + l.rival, 0);
  return { lanes, playerTotal, rivalTotal, margin: playerTotal - rivalTotal };
}

/**
 * Apply the round result: damage, life totals, round wins, end-of-duel.
 * Returns the resolution record the renderer animates.
 */
export function resolveRound(state) {
  const cmp = compareLanes(state);
  const resolution = {
    ...cmp,
    round: state.round,
    winner: cmp.margin > 0 ? 'player' : cmp.margin < 0 ? 'rival' : 'tie',
    damage: Math.abs(cmp.margin),
    blocked: 0,
    lifeAfter: { player: state.player.life, rival: state.rival.life },
  };

  if (resolution.winner === 'player') {
    resolution.blocked = Math.min(state.rival.block, resolution.damage);
    const dealt = resolution.damage - resolution.blocked;
    state.rival.life -= dealt;
    state.player.roundsWon++;
    state.stats.damageDealt += dealt;
    state.stats.biggestRound = Math.max(state.stats.biggestRound, cmp.playerTotal);
    pushLog(state, `Round ${state.round}: you win ${cmp.playerTotal}-${cmp.rivalTotal}, rival takes ${dealt}.`);
  } else if (resolution.winner === 'rival') {
    resolution.blocked = Math.min(state.player.block, resolution.damage);
    const dealt = resolution.damage - resolution.blocked;
    state.player.life -= dealt;
    state.rival.roundsWon++;
    pushLog(state, `Round ${state.round}: rival wins ${cmp.rivalTotal}-${cmp.playerTotal}, you take ${dealt}.`);
  } else {
    pushLog(state, `Round ${state.round}: dead even at ${cmp.playerTotal}. The tide turns.`);
  }

  resolution.lifeAfter = { player: state.player.life, rival: state.rival.life };
  state.lastResolution = resolution;

  if (state.rival.life <= 0 && state.player.life > 0) state.phase = 'won';
  else if (state.player.life <= 0) state.phase = 'lost';
  else state.phase = 'roundEnd';
  return resolution;
}

/** Banner copy for the resolution, big and readable. */
export function bannerText(resolution) {
  if (!resolution) return '';
  if (resolution.winner === 'tie') {
    return `ROUND TIED ${resolution.playerTotal}-${resolution.rivalTotal} · NO DAMAGE`;
  }
  const dealt = resolution.damage - resolution.blocked;
  if (resolution.winner === 'player') {
    return `ROUND WON ${resolution.playerTotal}-${resolution.rivalTotal} · RIVAL -${dealt} LIFE`;
  }
  return `ROUND LOST ${resolution.rivalTotal}-${resolution.playerTotal} · YOU -${dealt} LIFE`;
}
