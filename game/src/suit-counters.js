// suit-counters.js — the four harbour suits and their counter pairs.
//
// Two opposite pairs, deliberately intuitive rather than a four-way cycle:
//   WAVE  <-> EMBER   (water douses fire, fire boils water)
//   STONE <-> GALE    (rock breaks wind, wind wears rock)
// A card played into a lane whose forecast token shows the opposite suit
// gains +2 power there. Each suit owns a colour AND a silhouette, so the
// table reads at thumbnail size and for colour-blind players.

export const SUITS = {
  wave: {
    id: 'wave',
    name: 'Wave',
    color: '#12c2b8',
    deep: '#0a6e6a',
    glow: 'rgba(18,194,184,0.55)',
    motto: 'The tide remembers.',
  },
  ember: {
    id: 'ember',
    name: 'Ember',
    color: '#ff7a1a',
    deep: '#9c3d05',
    glow: 'rgba(255,122,26,0.55)',
    motto: 'Every lantern is a promise.',
  },
  stone: {
    id: 'stone',
    name: 'Stone',
    color: '#a06bff',
    deep: '#5b2ea6',
    glow: 'rgba(160,107,255,0.55)',
    motto: 'The reef does not hurry.',
  },
  gale: {
    id: 'gale',
    name: 'Gale',
    color: '#ffc61a',
    deep: '#96690a',
    glow: 'rgba(255,198,26,0.55)',
    motto: 'Sails first, questions later.',
  },
};

export const SUIT_IDS = Object.keys(SUITS);

/** The suit this suit counters (and is countered by): its opposite. */
export const OPPOSITE = {
  wave: 'ember',
  ember: 'wave',
  stone: 'gale',
  gale: 'stone',
};

export const COUNTER_BONUS = 2;
export const SYNC_BONUS = 2;

/** True when `suit` counters a forecast showing `forecastSuit`. */
export function countersForecast(suit, forecastSuit) {
  return OPPOSITE[suit] === forecastSuit;
}

/** Inline SVG silhouette per suit. Pure shapes, no external assets. */
export function suitIcon(suit, size = 30) {
  const c = SUITS[suit].color;
  const d = SUITS[suit].deep;
  const open = `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">`;
  if (suit === 'wave') {
    return open +
      `<path d="M4 30c6-8 12-8 18 0s12 8 22 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M4 18c6-8 12-8 18 0s12 8 22 0" fill="none" stroke="${d}" stroke-width="6" stroke-linecap="round" opacity="0.65"/>` +
      `</svg>`;
  }
  if (suit === 'ember') {
    return open +
      `<path d="M24 3c3 9 13 13 13 24a13 13 0 1 1-26 0c0-6 3-9 6-13 1 4 3 6 5 7-1-7 0-13 2-18z" fill="${c}" stroke="${d}" stroke-width="2.5"/>` +
      `<path d="M24 22c2 4 6 6 6 10a6 6 0 1 1-12 0c0-4 4-6 6-10z" fill="#ffe9b0"/>` +
      `</svg>`;
  }
  if (suit === 'stone') {
    return open +
      `<path d="M24 4 42 20 24 44 6 20Z" fill="${c}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M6 20h36M24 4 16 20l8 24 8-24Z" fill="none" stroke="${d}" stroke-width="2.2" opacity="0.7"/>` +
      `</svg>`;
  }
  // gale: a spiral gust with a leaf tip
  return open +
    `<path d="M8 16h22a7 7 0 1 0-7-7" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M4 28h30a8 8 0 1 1-8 8" fill="none" stroke="${d}" stroke-width="5.5" stroke-linecap="round" opacity="0.8"/>` +
    `<path d="M36 8c5-3 9-3 10-3 0 4-2 9-7 11-3 1-6-1-6-4 0-2 1-3 3-4z" fill="${c}"/>` +
    `</svg>`;
}

/** Small legend chip pair, e.g. "Wave ⇄ Ember +2". */
export function counterLegendHtml() {
  const pair = (a, b) =>
    `<span class="legend-pair">${suitIcon(a, 22)}<span class="legend-vs">counters</span>${suitIcon(b, 22)}<b>+${COUNTER_BONUS}</b></span>`;
  return `<div class="counter-legend" aria-label="Suit counters">
    ${pair('wave', 'ember')}${pair('stone', 'gale')}
    <span class="legend-sync">2 of a suit = TIDE SYNC +${SYNC_BONUS}</span>
  </div>`;
}
