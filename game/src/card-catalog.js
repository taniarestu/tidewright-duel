// card-catalog.js — every card in Tidewright Duel, written for this game.
//
// A card is { id, name, suit, value, cost, effect, text }.
//   value  power it adds to its lane (1-9, printed huge)
//   cost   Tide pips paid from the round's growing Tide pool
//   effect one small rider, resolved when the card is played
// Specials (Anchor, Squall, Lantern, Reef) bend the round itself.

export const EFFECTS = {
  none: 'No rider. Honest power.',
  draw1: 'Draw 1 card.',
  draw2: 'Draw 2 cards.',
  tide1: '+1 Tide this round.',
  heal2: 'Heal 2 life.',
  burn2: 'Burn rival for 2.',
  anchor: 'Lane locked: rival cannot change its power this round.',
  squall: 'Swap the power of your two other lanes.',
  reef: 'Block: take 4 less damage this round.',
  surge: '+2 power if it counters the forecast.',
};

function card(id, name, suit, value, cost, effect) {
  return { id, name, suit, value, cost, effect, text: EFFECTS[effect] };
}

export const CATALOG = [
  // ---- WAVE (teal, the tide) -------------------------------------------
  card('w01', 'Harbour Bell', 'wave', 3, 1, 'draw1'),
  card('w02', 'Slack Water', 'wave', 2, 0, 'tide1'),
  card('w03', 'Moonlit Wake', 'wave', 5, 2, 'none'),
  card('w04', 'Lantern Tide', 'wave', 4, 2, 'draw2'),
  card('w05', 'Ninth Wave', 'wave', 9, 5, 'none'),
  card('w06', 'Salt Blessing', 'wave', 3, 2, 'heal2'),
  card('w07', 'Undertow', 'wave', 6, 3, 'surge'),
  card('w08', 'Ferry Song', 'wave', 1, 0, 'draw1'),

  // ---- EMBER (orange, the lanterns) ------------------------------------
  card('e01', 'Coal Sprite', 'ember', 3, 1, 'burn2'),
  card('e02', 'Market Brazier', 'ember', 4, 2, 'none'),
  card('e03', 'Signal Flare', 'ember', 2, 1, 'draw1'),
  card('e04', 'Forge Heart', 'ember', 7, 4, 'none'),
  card('e05', 'Ashen Oath', 'ember', 5, 3, 'burn2'),
  card('e06', 'Cinder Gulls', 'ember', 4, 2, 'surge'),
  card('e07', 'Last Lantern', 'ember', 8, 5, 'heal2'),
  card('e08', 'Spark Ledger', 'ember', 1, 0, 'tide1'),

  // ---- STONE (violet, the reef) ----------------------------------------
  card('s01', 'Reef Wall', 'stone', 4, 2, 'reef'),
  card('s02', 'Anchor Stone', 'stone', 5, 3, 'anchor'),
  card('s03', 'Basalt Steps', 'stone', 3, 1, 'none'),
  card('s04', 'Violet Quarry', 'stone', 6, 3, 'none'),
  card('s05', 'Old Breakwater', 'stone', 7, 4, 'reef'),
  card('s06', 'Tidepool Oracle', 'stone', 2, 1, 'draw1'),
  card('s07', 'Granite Psalm', 'stone', 8, 5, 'anchor'),
  card('s08', 'Pebble Tithe', 'stone', 1, 0, 'heal2'),

  // ---- GALE (gold, the sails) ------------------------------------------
  card('g01', 'Squall Dancer', 'gale', 4, 2, 'squall'),
  card('g02', 'Canvas Wing', 'gale', 5, 2, 'none'),
  card('g03', 'Harbour Gust', 'gale', 3, 1, 'tide1'),
  card('g04', 'Storm Petrel', 'gale', 6, 3, 'draw1'),
  card('g05', 'Tempest Sail', 'gale', 9, 6, 'none'),
  card('g06', 'Rope Trick', 'gale', 2, 1, 'squall'),
  card('g07', 'Golden Draught', 'gale', 5, 3, 'surge'),
  card('g08', 'Kite Message', 'gale', 1, 0, 'draw1'),
];

export const CARD_BY_ID = Object.fromEntries(CATALOG.map((c) => [c.id, c]));

/** The four named specials the title screen shows off. */
export const SPECIALS = ['s02', 'g01', 'w04', 's01'].map((id) => CARD_BY_ID[id]);

/**
 * Build one duelist's 30-card deck: the full 32-card catalogue minus two
 * seeded cuts, so both decks differ a little every duel.
 */
export function buildDeck(rng) {
  const ids = CATALOG.map((c) => c.id);
  rng.shuffle(ids);
  return ids.slice(2).map((id, i) => ({ uid: id + '#' + i, cardId: id }));
}

/** Fresh display instance of a catalogue card. */
export function instanceOf(cardId, uid) {
  return { uid: uid || cardId, cardId };
}

export function cardOf(instance) {
  return CARD_BY_ID[instance.cardId];
}
