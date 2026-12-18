// harbour-lore.js — the harbour's voice: rotating dockside sayings and
// the rival's round-by-round taunts. Flavour only; never rules.

export const DOCKSIDE_SAYINGS = [
  'The tide owes nobody a favour twice.',
  'Count the lanterns before you count your cards.',
  'A forecast read is a debt half paid.',
  'Stone remembers. Gale forgets. Play accordingly.',
  'Two waves together move what one wave cannot.',
  'The harbourmaster smiles only when the forecast lies.',
  'Anchor early, brag later.',
  'Every squall is just the harbour rearranging furniture.',
  'Burn bright, but keep one lantern for the row home.',
  'The reef has heard every boast ever made here.',
];

export const RIVAL_TAUNTS = {
  opening: [
    'The harbourmaster shuffles like the tide owes her money.',
    '"Read my forecast, tidewright. I dare you."',
    'Gulls scatter. The duel is on.',
  ],
  rivalAhead: [
    '"The lanes are mine tonight."',
    'The rival hums a shanty in a minor key.',
    '"Your lanterns look tired."',
  ],
  playerAhead: [
    'The harbourmaster stops smiling.',
    '"Lucky currents. They turn."',
    'A rope creaks somewhere, approvingly.',
  ],
  sync: [
    '"Sync? Cute. The harbour taught me that trick."',
    'Two matching suits. The water itself leans in.',
  ],
  counter: [
    '"You read that forecast. Noted."',
    'The forecast token seems to wilt.',
  ],
  closing: [
    '"One more round, tidewright. Make it sing."',
    'The moon climbs. The harbour holds its breath.',
  ],
};

/** Deterministic saying for a seed, so screenshots stay stable. */
export function sayingForSeed(seed) {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return DOCKSIDE_SAYINGS[h % DOCKSIDE_SAYINGS.length];
}

/** Pick a taunt for the current duel mood. */
export function tauntFor(state) {
  const pool = state.round <= 1
    ? RIVAL_TAUNTS.opening
    : state.rival.life <= 8 || state.player.life <= 8
      ? RIVAL_TAUNTS.closing
      : state.player.life > state.rival.life
        ? RIVAL_TAUNTS.playerAhead
        : RIVAL_TAUNTS.rivalAhead;
  return pool[state.round % pool.length];
}

export const LANE_LORE = {
  harbour: 'Where every duel begins and every debt comes due.',
  market: 'Braziers, ledgers and the loudest gulls in the harbour.',
  lighthouse: 'The keeper watches. The keeper always watches.',
};
