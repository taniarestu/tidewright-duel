// help-overlay.js — the harbourmaster's rule sheet (key H or ? button).
// One screen that teaches the whole duel: forecast, counters, Tide Sync,
// specials and keys. Pure markup; main.js toggles it.

import { SUITS, suitIcon } from './suit-counters.js';
import { SPECIALS } from './card-catalog.js';
import { cardHtml } from './render-cards.js';

function suitRow(suit, opposite) {
  return `<div class="help-suit" style="--suit:${SUITS[suit].color}">
    ${suitIcon(suit, 40)}
    <div>
      <b>${SUITS[suit].name.toUpperCase()}</b>
      <span>counters ${SUITS[opposite].name} for +2 · ${SUITS[suit].motto}</span>
    </div>
  </div>`;
}

export function helpOverlayHtml() {
  const specials = SPECIALS.map((card) =>
    cardHtml(card, { size: 'lane', uid: 'help-' + card.id })).join('');
  return `<div class="help-backdrop" id="help-backdrop" role="dialog" aria-label="How to play Tidewright Duel">
    <section class="help-sheet">
      <header class="help-head">
        <h2>HOW THE DUEL WORKS</h2>
        <button class="help-close" id="help-close" aria-label="Close help">✕</button>
      </header>
      <ol class="help-steps">
        <li><b>Read the forecast.</b> Each lane shows the suit the rival
          plans to play there. It is public before anyone commits.</li>
        <li><b>Counter it.</b> Play the opposite suit into that lane for
          <b>+2 power</b>. The rival gains +1 when it honours its own
          forecast, so ignoring the plan still costs you.</li>
        <li><b>Spend Tide wisely.</b> Your Tide pool grows every round
          (3, 4, 5 … up to 8). Card costs are the blue pips.</li>
        <li><b>Trigger Tide Sync.</b> Commit two cards of one suit in a
          round and your weakest lane gains <b>+2</b>.</li>
        <li><b>Win the margin.</b> Lane powers are compared; the total
          difference becomes damage to the loser's life. First life
          total to reach zero sinks.</li>
      </ol>
      <div class="help-suits">
        ${suitRow('wave', 'ember')}
        ${suitRow('ember', 'wave')}
        ${suitRow('stone', 'gale')}
        ${suitRow('gale', 'stone')}
      </div>
      <h3 class="help-subhead">THE FOUR SPECIALS</h3>
      <div class="help-specials">${specials}</div>
      <p class="help-keys">
        Keys: <b>1-5</b> select card · <b>Q W E</b> play to Harbour /
        Market / Lighthouse · <b>Enter</b> end round · <b>H</b> help ·
        <b>M</b> mute · <b>Esc</b> deselect
      </p>
    </section>
  </div>`;
}
