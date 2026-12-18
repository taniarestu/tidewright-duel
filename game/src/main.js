// main.js — Tidewright Duel shell: input, flow, animation timing.
// Rules live in duel-engine.js; this file only turns clicks and keys
// into engine calls and re-renders the table after each beat.

import { createDuel, playCard, nextRound, DIFFICULTIES } from './duel-engine.js';
import { rivalTakeRound } from './opponent-ai.js';
import { resolveRound, bannerText } from './lane-resolution.js';
import { cardOf } from './card-catalog.js';
import { countersForecast } from './suit-counters.js';
import { tableHtml, titleHtml, winHtml, lossHtml } from './render-table.js';
import { SoundSynth } from './sound-synth.js';
import { floatNumber, shakeTable, confettiBurst } from './damage-numbers.js';
import { SHOT_BUILDERS } from './shot-states.js';
import { tauntFor } from './harbour-lore.js';
import { helpOverlayHtml } from './help-overlay.js';

const stage = document.getElementById('stage');
const sound = new SoundSynth();
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 1e9));
const shot = params.get('shot');

let state = null;
let difficulty = 'storm';
let ui = { hoverLane: null, justDealt: false, hint: null, floatText: null };
let busy = false;

function loadRecord() {
  try { return JSON.parse(localStorage.getItem('tidewright-record') || '{}'); }
  catch { return {}; }
}
function saveRecord(patch) {
  try {
    localStorage.setItem('tidewright-record', JSON.stringify({ ...loadRecord(), ...patch }));
  } catch { /* private mode: the duel still plays */ }
}

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function selectedCard() {
  if (!state || !state.selectedUid) return null;
  const inst = state.player.hand.find((c) => c.uid === state.selectedUid);
  return inst ? cardOf(inst) : null;
}

function render() {
  ui.selectedCard = selectedCard();
  let html;
  if (!state || state.phase === 'title') html = titleHtml(loadRecord(), seed);
  else if (state.phase === 'won') html = winHtml(state);
  else if (state.phase === 'lost') html = lossHtml(state);
  else html = tableHtml(state, ui);
  stage.innerHTML = html +
    `<button class="mute-chip" id="mute-chip">${sound.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)'}</button>` +
    (ui.helpOpen ? helpOverlayHtml() : '');
  wireEvents();
  if (state && state.phase === 'won' && !ui.confettiDone) {
    ui.confettiDone = true;
    const canvas = document.getElementById('confetti');
    if (canvas && !shot) confettiBurst(canvas);
  }
}

function wireEvents() {
  const start = document.getElementById('start-duel');
  if (start) start.addEventListener('click', () => { sound.unlock(); startDuel(); });
  const rematch = document.getElementById('rematch');
  if (rematch) rematch.addEventListener('click', () => { sound.unlock(); startDuel(); });
  const back = document.getElementById('back-title');
  if (back) back.addEventListener('click', () => { state.phase = 'title'; ui.confettiDone = false; render(); });
  document.querySelectorAll('.difficulty').forEach((btn) => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.difficulty;
      document.querySelectorAll('.difficulty').forEach((b) =>
        b.classList.toggle('difficulty-chosen', b === btn));
      sound.unlock(); sound.select();
    });
  });
  const mute = document.getElementById('mute-chip');
  if (mute) mute.addEventListener('click', toggleMute);
  const helpClose = document.getElementById('help-close');
  if (helpClose) helpClose.addEventListener('click', () => { ui.helpOpen = false; render(); });
  const backdrop = document.getElementById('help-backdrop');
  if (backdrop) backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) { ui.helpOpen = false; render(); }
  });

  document.querySelectorAll('.player-hand .card-hand').forEach((el) => {
    el.addEventListener('click', () => selectCard(el.dataset.uid));
  });
  document.querySelectorAll('.lane').forEach((el) => {
    const lane = Number(el.dataset.lane);
    el.addEventListener('click', () => playSelectedTo(lane));
    el.addEventListener('mouseenter', () => { ui.hoverLane = lane; render(); });
    el.addEventListener('mouseleave', () => { ui.hoverLane = null; render(); });
  });
  const end = document.getElementById('end-round');
  if (end) end.addEventListener('click', endRound);
}

function toggleMute() {
  sound.unlock();
  sound.toggleMute();
  render();
}

function startDuel() {
  state = createDuel({ seed: shot ? seed : String(Date.now() % 100000000), difficulty });
  state.phase = 'play';
  state.log = [tauntFor(state)];
  ui = { hoverLane: null, justDealt: true, hint: null, floatText: null, confettiDone: false };
  sound.bell();
  render();
  setTimeout(() => { ui.justDealt = false; }, 700);
}

function selectCard(uid) {
  if (busy || !state || state.phase !== 'play') return;
  sound.unlock();
  state.selectedUid = state.selectedUid === uid ? null : uid;
  ui.hint = null;
  sound.select();
  render();
}

function playSelectedTo(lane) {
  if (busy || !state || state.phase !== 'play' || !state.selectedUid) return;
  const card = selectedCard();
  const syncBefore = state.syncLane != null;
  const result = playCard(state, 'player', state.selectedUid, lane);
  if (!result.ok) {
    ui.hint = result.reason;
    sound.error();
    render();
    return;
  }
  state.selectedUid = null;
  ui.hint = null;
  sound.play();
  if (result.countered) {
    sound.counter();
    ui.hint = `Counter! ${card.name} gains +2 against the ${state.forecast[lane]} forecast.`;
  }
  if (!syncBefore && state.syncLane != null) {
    sound.sync();
    ui.hint = 'TIDE SYNC! Two of a suit shore up your weakest lane (+2).';
  }
  if (card.effect === 'heal2') sound.heal();
  render();
  clearFreshSoon();
}

function clearFreshSoon() {
  setTimeout(() => {
    if (!state) return;
    for (const lane of state.lanes) {
      for (const p of [...lane.player, ...lane.rival]) p.fresh = false;
    }
  }, 450);
}

function endRound() {
  if (busy || !state) return;
  if (state.phase === 'roundEnd') {
    nextRound(state);
    ui = { ...ui, justDealt: true, hint: null, floatText: null };
    sound.deal();
    render();
    setTimeout(() => { ui.justDealt = false; }, 700);
    return;
  }
  if (state.phase !== 'play') return;
  busy = true;
  state.phase = 'reveal';
  state.selectedUid = null;
  ui.hint = 'The rival answers…';
  render();

  const skill = DIFFICULTIES[state.difficulty].aiSkill;
  const plays = rivalTakeRound(state, skill);
  // The engine applied every rival card at once; reveal them in sequence
  // by re-rendering with fresh-card animation and a flip sound each beat.
  let beat = 0;
  const revealNext = () => {
    if (beat < plays.length) {
      sound.flip();
      render();
      beat++;
      setTimeout(revealNext, 420);
      return;
    }
    finishRound();
  };
  setTimeout(revealNext, 350);
}

function finishRound() {
  const resolution = resolveRound(state);
  state.banner = bannerText(resolution);
  const dealt = resolution.damage - resolution.blocked;
  render();
  const table = document.getElementById('table');
  if (resolution.winner === 'player' && dealt > 0) {
    sound.hit(dealt >= 6);
    shakeTable(table, dealt >= 6);
    floatNumber('-' + dealt, { anchor: document.querySelector('[data-life="rival"]') });
  } else if (resolution.winner === 'rival' && dealt > 0) {
    sound.hit(dealt >= 6);
    shakeTable(table, dealt >= 6);
    floatNumber('-' + dealt, { anchor: document.querySelector('[data-life="player"]') });
  } else {
    sound.bell();
  }
  busy = false;
  clearFreshSoon();

  if (state.phase === 'won') {
    const record = loadRecord();
    saveRecord({ wins: (record.wins || 0) + 1 });
    setTimeout(() => { sound.winSting(); ui.confettiDone = false; render(); }, 1500);
  } else if (state.phase === 'lost') {
    setTimeout(() => { sound.loseTone(); render(); }, 1500);
  } else {
    setTimeout(() => { if (state.phase === 'roundEnd') { state.banner = null; render(); } }, 2600);
  }
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { ui.helpOpen = !ui.helpOpen; render(); return; }
  if (ui.helpOpen && key === 'escape') { ui.helpOpen = false; render(); return; }
  if (!state || state.phase === 'title') {
    if (key === 'enter' || key === ' ') { sound.unlock(); startDuel(); }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'enter') startDuel();
    return;
  }
  if (key >= '1' && key <= '9') {
    const inst = state.player.hand[Number(key) - 1];
    if (inst) selectCard(inst.uid);
  } else if (key === 'q') playSelectedTo(0);
  else if (key === 'w') playSelectedTo(1);
  else if (key === 'e') playSelectedTo(2);
  else if (key === 'enter' || key === ' ') { event.preventDefault(); endRound(); }
  else if (key === 'escape') { state.selectedUid = null; render(); }
});

// Counter hint for the selected card, recomputed each render pass.
setInterval(() => {
  if (!state || state.phase !== 'play' || busy) return;
  const card = selectedCard();
  if (card && state.forecast.some((f) => countersForecast(card.suit, f))) {
    // The badge and forecast arrow already show it; nothing to nag about.
  }
}, 4000);

// Boot: screenshot scene, or the title over a fresh duel state.
if (shot && SHOT_BUILDERS[shot]) {
  state = SHOT_BUILDERS[shot](seed);
  difficulty = state.difficulty;
  if (shot === 'cover') ui.floatText = '-5';
  if (shot === 'title') state.phase = 'title';
} else {
  state = createDuel({ seed, difficulty });
  state.phase = 'title';
}
render();
