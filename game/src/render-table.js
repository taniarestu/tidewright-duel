// render-table.js — the whole harbour table as one readable scene.
//
// Layout (1280x800 design space, scales down cleanly):
//   top    rival life plaque · rival hand arc (card backs) · round/deck
//   middle three tilted dock-plank lanes with forecast tokens and powers
//   bottom player life + Tide orb · fanned hand · End Round · legend
// Title, win and loss are full scenes of their own.

import { cardOf, SPECIALS } from './card-catalog.js';
import { LANES, lanePower, totalPower } from './duel-engine.js';
import { SUITS, suitIcon, counterLegendHtml, countersForecast } from './suit-counters.js';
import { cardHtml, cardBackHtml, forecastTokenHtml } from './render-cards.js';
import { bannerText } from './lane-resolution.js';
import { sayingForSeed, LANE_LORE } from './harbour-lore.js';

function lifePlaque(who, life, roundsWon, extra = '') {
  const label = who === 'player' ? 'YOU · TIDEWRIGHT' : 'RIVAL · HARBOURMASTER';
  const low = life <= 8 ? ' life-low' : '';
  return `<div class="life-plaque plaque-${who}${low}" data-life="${who}">
    <span class="life-label">${label}</span>
    <span class="life-number">${life}</span>
    <span class="life-sub">LIFE · rounds won ${roundsWon}${extra}</span>
  </div>`;
}

function rivalHandHtml(state) {
  const n = state.rival.hand.length;
  const backs = state.rival.hand.map((_inst, i) => {
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 7;
    const lift = Math.abs(i - mid) * 4;
    return `<div class="rival-back" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i}">${cardBackHtml({ size: 'rival' })}</div>`;
  }).join('');
  return `<div class="rival-hand" aria-label="Rival holds ${n} cards">
    <div class="rival-hand-arc">${backs}</div>
    <span class="rival-hand-count">${n} cards in hand</span>
  </div>`;
}

function laneCardsHtml(state, laneIndex, who) {
  const placed = state.lanes[laneIndex][who];
  if (!placed.length) {
    return `<div class="lane-empty">${who === 'player' ? 'play here' : 'rival side'}</div>`;
  }
  return placed.map((p) => {
    const card = cardOf(p.instance);
    const syncGlow = who === 'player' && state.syncSuit === card.suit && state.syncLane != null;
    return cardHtml(card, {
      size: 'lane', uid: p.instance.uid, effectiveValue: p.effectiveValue,
      countered: p.countered, syncGlow, fresh: p.fresh,
    });
  }).join('');
}

function laneHtml(state, laneIndex, ui) {
  const lane = LANES[laneIndex];
  const playerPower = lanePower(state, laneIndex, 'player');
  const rivalPower = lanePower(state, laneIndex, 'rival');
  const forecast = state.forecast[laneIndex];
  const selected = ui.selectedCard;
  const targeted = selected && countersForecast(selected.suit, forecast);
  const syncHere = state.syncLane === laneIndex && state.syncSuit;
  const locked = state.lanes[laneIndex].locked;
  const leading = playerPower > rivalPower ? 'lane-leading' : rivalPower > playerPower ? 'lane-losing' : '';
  return `<section class="lane ${leading}${ui.hoverLane === laneIndex ? ' lane-hover' : ''}"
      data-lane="${laneIndex}" style="transform:rotate(${(lane.tilt * 0.55).toFixed(2)}deg)"
      title="${LANE_LORE[lane.id]}"
      aria-label="${lane.name} lane, your power ${playerPower}, rival power ${rivalPower}">
    <header class="lane-head">
      <span class="lane-lantern" aria-hidden="true"></span>
      <h2 class="lane-name">${lane.name}</h2>
      <span class="lane-key">${lane.hint}</span>
      ${locked ? '<span class="lane-locked">⚓ ANCHORED</span>' : ''}
    </header>
    <div class="lane-rival-row">${laneCardsHtml(state, laneIndex, 'rival')}</div>
    <div class="lane-versus">
      ${forecastTokenHtml(forecast, { targeted })}
      <div class="lane-power">
        <span class="power-rival">${rivalPower}</span>
        <span class="power-vs">VS</span>
        <span class="power-player">${playerPower}</span>
      </div>
      ${syncHere ? `<span class="sync-label">TIDE SYNC +2</span>` : '<span class="sync-slot"></span>'}
    </div>
    <div class="lane-player-row">${laneCardsHtml(state, laneIndex, 'player')}</div>
  </section>`;
}

function playerHandHtml(state, ui) {
  const n = state.player.hand.length;
  const mid = (n - 1) / 2;
  return state.player.hand.map((inst, i) => {
    const card = cardOf(inst);
    const selected = state.selectedUid === inst.uid;
    const counterLane = state.forecast.findIndex((f) => countersForecast(card.suit, f));
    const rot = selected ? 0 : (i - mid) * 3.5;
    const lift = selected ? -30 : Math.abs(i - mid) * 4;
    return `<div class="hand-slot${selected ? ' hand-slot-selected' : ''}"
        style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${selected ? 30 : i}">
      ${cardHtml(card, {
        size: 'hand', uid: inst.uid, selected,
        playable: card.cost <= state.player.tide && state.phase === 'play',
        countered: selected && counterLane >= 0,
        dealIndex: ui.justDealt ? i : null,
      })}
      <span class="hand-key">${i + 1}</span>
    </div>`;
  }).join('');
}

function tideOrbHtml(state) {
  const pips = Array.from({ length: state.player.tideMax }, (_, i) =>
    `<span class="orb-pip${i < state.player.tide ? ' orb-on' : ''}"></span>`).join('');
  return `<div class="tide-orb" aria-label="Tide ${state.player.tide} of ${state.player.tideMax}">
    <span class="orb-label">TIDE</span>
    <span class="orb-number">${state.player.tide}</span>
    <span class="orb-pips">${pips}</span>
  </div>`;
}

export function tableHtml(state, ui = {}) {
  const banner = state.banner || (state.phase === 'roundEnd' ? bannerText(state.lastResolution) : null);
  const hint = ui.hint || defaultHint(state);
  return `<div class="table" id="table">
    <div class="table-vignette" aria-hidden="true"></div>
    <header class="table-top">
      ${lifePlaque('rival', state.rival.life, state.rival.roundsWon)}
      ${rivalHandHtml(state)}
      <div class="round-plaque">
        <span class="round-label">ROUND</span>
        <span class="round-number">${state.round}</span>
        <span class="deck-counts">deck ${state.player.deck.length} · discard ${state.player.discard.length}</span>
        <span class="total-power">power ${totalPower(state, 'player')} vs ${totalPower(state, 'rival')}</span>
      </div>
    </header>

    <main class="lanes">
      ${LANES.map((_lane, i) => laneHtml(state, i, ui)).join('')}
    </main>
    <div class="log-line" aria-live="polite">${state.log[0] || ''}</div>

    ${banner ? `<div class="round-banner" role="status">${banner}</div>` : ''}
    ${ui.floatText ? `<div class="float-number float-damage float-static">${ui.floatText}</div>` : ''}

    <footer class="table-bottom">
      <div class="player-corner">
        ${lifePlaque('player', state.player.life, state.player.roundsWon,
          state.player.block ? ` · block ${state.player.block}` : '')}
        ${tideOrbHtml(state)}
      </div>
      <div class="player-hand" role="listbox" aria-label="Your hand">${playerHandHtml(state, ui)}</div>
      <div class="action-corner">
        <button class="end-round" id="end-round" ${state.phase !== 'play' ? 'disabled' : ''}>
          END ROUND<span>Enter</span>
        </button>
        <p class="hint-line">${hint}</p>
        ${counterLegendHtml()}
      </div>
    </footer>
  </div>`;
}

function defaultHint(state) {
  if (state.phase === 'play') {
    return state.selectedUid
      ? 'Now click a lane (Q / W / E). Counter the forecast for +2.'
      : 'Click a card (1-5), then a lane. Read the forecast first.';
  }
  if (state.phase === 'reveal') return 'The rival answers…';
  if (state.phase === 'roundEnd') return 'Press Enter for the next round.';
  return '';
}

// ---------------------------------------------------------------- scenes

export function titleHtml(record, seed = 7) {
  const gallery = ['wave', 'ember', 'stone', 'gale'].map((suit) => `
    <figure class="gallery-suit" style="--suit:${SUITS[suit].color}">
      ${suitIcon(suit, 64)}
      <figcaption><b>${SUITS[suit].name.toUpperCase()}</b><span>${SUITS[suit].motto}</span></figcaption>
    </figure>`).join('');
  const specials = SPECIALS.map((card) =>
    cardHtml(card, { size: 'lane', uid: 'title-' + card.id })).join('');
  return `<div class="scene scene-title">
    <div class="title-moon" aria-hidden="true"></div>
    <p class="title-kicker">A MOONLIT HARBOUR CARD DUEL</p>
    <h1 class="title-name">TIDEWRIGHT<br>DUEL</h1>
    <p class="title-rules">
      Read the rival forecast. Counter it for <b>+2</b>.<br>
      Win lanes, turn the margin into damage.<br>
      Two of a suit trigger <b>TIDE SYNC</b>. First life to zero sinks.
    </p>
    <div class="title-gallery">${gallery}</div>
    ${counterLegendHtml()}
    <div class="difficulty-row" role="radiogroup" aria-label="Difficulty">
      <button class="difficulty" data-difficulty="calm">CALM<span>rival 26 life</span></button>
      <button class="difficulty difficulty-chosen" data-difficulty="storm">STORM<span>rival 30 life</span></button>
      <button class="difficulty" data-difficulty="tempest">TEMPEST<span>rival 34 life</span></button>
    </div>
    <button class="start-duel" id="start-duel">START DUEL</button>
    <div class="title-specials">${specials}</div>
    <p class="title-foot"><i>"${sayingForSeed(seed)}"</i> · Keys 1-5 select · Q W E play lane · Enter end round · M mute
      ${record && record.wins ? ` · duels won here: ${record.wins}` : ''}</p>
  </div>`;
}

function statsHtml(state) {
  const s = state.stats;
  const rows = [
    ['Rounds played', state.round],
    ['Rounds won', `${state.player.roundsWon} – ${state.rival.roundsWon}`],
    ['Cards played', s.cardsPlayed],
    ['Forecasts countered', s.counters],
    ['Tide Syncs', s.syncs],
    ['Biggest round power', s.biggestRound],
    ['Damage dealt', s.damageDealt],
    ['Final life', `${state.player.life} – ${state.rival.life}`],
  ];
  return `<dl class="end-stats">${rows.map(([k, v]) =>
    `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

export function winHtml(state) {
  return `<div class="scene scene-win">
    <canvas id="confetti" aria-hidden="true"></canvas>
    <div class="win-lanterns" aria-hidden="true">${'✦ ✦ ✦ ✦ ✦'.split(' ').map(() => '<span class="win-lantern"></span>').join('')}</div>
    <p class="end-kicker">THE RIVAL STRIKES THEIR FLAG</p>
    <h1 class="end-name win-name">THE TIDE<br>IS YOURS</h1>
    <p class="end-line">Every lantern in the harbour burns your colour tonight.</p>
    ${statsHtml(state)}
    <button class="start-duel" id="rematch">REMATCH</button>
    <button class="ghost-button" id="back-title">Back to title</button>
  </div>`;
}

export function lossHtml(state) {
  return `<div class="scene scene-loss">
    <div class="loss-lantern" aria-hidden="true"><span class="loss-flame"></span></div>
    <p class="end-kicker">YOUR LAST LANTERN GUTTERS OUT</p>
    <h1 class="end-name loss-name">THE HARBOUR KEEPS<br>ITS SECRET</h1>
    <p class="end-line">The rival rows home under a moon that owes you nothing. Yet.</p>
    ${statsHtml(state)}
    <button class="start-duel" id="rematch">REMATCH</button>
    <button class="ghost-button" id="back-title">Back to title</button>
  </div>`;
}
