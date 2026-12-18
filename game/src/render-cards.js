// render-cards.js — how a single card face (and card back) is drawn.
// Cream stock, thick suit-coloured frame, a huge value numeral, the suit
// silhouette, Tide cost pips and one short rider line. Everything is
// sized to stay readable when the whole table shrinks to a thumbnail.

import { SUITS, suitIcon } from './suit-counters.js';

export function tidePips(cost, max = 6) {
  let pips = '';
  for (let i = 0; i < Math.max(cost, 1); i++) {
    pips += `<span class="pip${i < cost ? ' pip-on' : ' pip-free'}"></span>`;
  }
  return `<span class="tide-pips" title="Costs ${cost} Tide">${pips}<span class="pip-cost">${cost}</span></span>`;
}

/**
 * A face-up card. opts: { size: 'hand'|'lane', selected, countered,
 * effectiveValue, playable, syncGlow, dealIndex }
 */
export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const size = opts.size || 'hand';
  const classes = [
    'card', 'card-' + size, 'suit-' + card.suit,
    opts.selected ? 'card-selected' : '',
    opts.playable === false ? 'card-unplayable' : '',
    opts.syncGlow ? 'card-sync-glow' : '',
    opts.fresh ? 'card-fresh' : '',
  ].join(' ');
  const shownValue = opts.effectiveValue ?? card.value;
  const counterBadge = opts.countered
    ? `<span class="counter-badge">COUNTER +2</span>` : '';
  const bonus = shownValue !== card.value
    ? `<span class="value-bonus">${card.value}+${shownValue - card.value}</span>` : '';
  const dealDelay = opts.dealIndex != null
    ? ` style="animation-delay:${opts.dealIndex * 90}ms"` : '';
  return `<article class="${classes}" data-uid="${opts.uid || ''}" data-suit="${card.suit}"
      style="--suit:${suit.color};--suit-deep:${suit.deep};--suit-glow:${suit.glow}"${dealDelay}
      role="button" aria-label="${card.name}, ${suit.name} ${card.value}, costs ${card.cost} Tide. ${card.text}">
    <header class="card-top">
      <span class="card-value">${shownValue}</span>
      ${size === 'hand' ? `<span class="card-suit">${suitIcon(card.suit, 26)}</span>` : ''}
      ${tidePips(card.cost)}
    </header>
    <div class="card-art art-${card.suit}" aria-hidden="true">${suitIcon(card.suit, size === 'hand' ? 52 : 34)}</div>
    <h3 class="card-name">${card.name}</h3>
    <p class="card-text">${card.text}</p>
    <footer class="card-foot"><span>${suit.name.toUpperCase()}</span>${bonus}</footer>
    ${counterBadge}
  </article>`;
}

/** Nautical card back: rope ring, compass rose, wave bands. */
export function cardBackHtml(opts = {}) {
  const rot = opts.rotation || 0;
  return `<div class="card card-back ${opts.size ? 'card-' + opts.size : ''}"
      style="transform:rotate(${rot}deg)" aria-hidden="true">
    <svg viewBox="0 0 100 140" class="back-art">
      <rect x="5" y="5" width="90" height="130" rx="10" fill="#123a4d" stroke="#d8b25c" stroke-width="3"/>
      <circle cx="50" cy="62" r="27" fill="none" stroke="#d8b25c" stroke-width="2.5" stroke-dasharray="5 4"/>
      <path d="M50 38 L56 62 L50 86 L44 62Z" fill="#ffc61a"/>
      <path d="M26 62 L50 56 L74 62 L50 68Z" fill="#12c2b8"/>
      <circle cx="50" cy="62" r="5" fill="#fff3d6"/>
      <path d="M14 108c8-7 16-7 24 0s16 7 24 0 16-7 24 0" fill="none" stroke="#12c2b8" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 120c8-7 16-7 24 0s16 7 24 0 16-7 24 0" fill="none" stroke="#ff7a1a" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
    </svg>
  </div>`;
}

/** Forecast token: the rival's public intention for one lane. */
export function forecastTokenHtml(suitId, opts = {}) {
  const suit = SUITS[suitId];
  return `<div class="forecast-token${opts.targeted ? ' forecast-targeted' : ''}"
      style="--suit:${suit.color};--suit-deep:${suit.deep}"
      title="Forecast: the rival plans ${suit.name} here">
    <span class="forecast-label">FORECAST</span>
    ${suitIcon(suitId, 28)}
    <span class="forecast-name">${suit.name.toUpperCase()}</span>
    ${opts.targeted ? '<span class="forecast-arrow" aria-hidden="true">&#8592; +2 COUNTER</span>' : ''}
  </div>`;
}
