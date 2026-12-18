// Gilded Ember — entry point. Wires the pure engine (engine.js), the rival
// ladder (rivals.js) and the AI personalities (ai.js) to the DOM table
// (render.js): rival/deck pickers, the 34-card collection, the daily duel,
// relic drafting between rivals, and campaign progress in localStorage.
// Mouse and keyboard throughout.
// The AI turn is stepped with pauses so every play and attack can be watched;
// ?shot=start|play|win|loss&seed=N freezes a deterministic tableau instead.

import { attack, beginDuel, createGame, defOf, endTurn, playBlocker, playCard, readyAttackers } from './engine.js';
import { chooseAttack, choosePlay } from './ai.js';
import { floatNumber, render, spawnEmbers } from './render.js';
import { shotState } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { dailyDuel, RIVALS } from './rivals.js';
import { RELIC_BY_ID, draftOffer } from './relics.js';

// Campaign progress (candles lit per rival, W/L record) persists locally.
const PROGRESS_KEY = 'gilded-ember-progress-v1';
function loadProgress() {
  const blank = { beaten: {}, wins: 0, losses: 0, relics: [], drafted: {} };
  try { return { ...blank, ...(JSON.parse(localStorage.getItem(PROGRESS_KEY)) ?? {}) }; }
  catch { return blank; }
}
const progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 1e9) + 1;

let game;
let ui = {
  selectedUid: null, aiThinking: false, hint: null, shakeUid: null, draftOffer: null,
  rivalId: 'courtier', deckId: 'balanced', view: 'title', filter: 'all', progress,
};
let resultRecorded = false;
let toastTimer = null;

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function draw() { render(game, ui); }

function newDuel(nextSeed, opts = {}) {
  seed = nextSeed ?? Math.floor(Math.random() * 1e9) + 1;
  game = createGame(seed, { rivalId: ui.rivalId, deckId: ui.deckId, relics: progress.relics, ...opts });
  ui.selectedUid = null; ui.aiThinking = false; ui.hint = null; ui.shakeUid = null; ui.draftOffer = null;
  resultRecorded = false;
  draw();
}

function recordResult() {
  if (resultRecorded || !game.winner) return;
  resultRecorded = true;
  if (game.winner === 'player') {
    progress.wins++;
    progress.beaten[game.rival.id] = true;
    // One relic draft per rival beaten: offer 1-of-3 until it is claimed.
    if (!progress.drafted[game.rival.id]) {
      const offer = draftOffer(progress.relics, game.rival.id);
      if (offer.length) ui.draftOffer = offer;
    }
  } else progress.losses++;
  saveProgress();
}

function startDuel() {
  if (game.phase === 'win' || game.phase === 'loss') newDuel();
  beginDuel(game);
  sfx.turn();
  draw();
}

function afterAction(event) {
  if (!event) { draw(); return; }
  if (event.kind === 'heroHit') {
    sfx.heroHit();
    draw();
    const heroEl = document.querySelector(event.side === 'ai' ? '#opp-row .hero' : '#player-row .hero');
    floatNumber(heroEl, `−${event.amount}`);
  } else if (event.kind === 'heal' && event.amount > 0) {
    sfx.heal();
    draw();
    floatNumber(document.querySelector(event.side === 'ai' ? '#opp-row .hero' : '#player-row .hero'), `+${event.amount}`, 'heal');
  } else if (event.kind === 'clash') {
    sfx.hit();
    ui.shakeUid = event.targetUid;
    draw();
    floatNumber(document.querySelector(`[data-uid="${event.targetUid}"]`), `−${event.amount}`);
    if (event.back > 0) floatNumber(document.querySelector(`[data-uid="${event.uid}"]`), `−${event.back}`);
    setTimeout(() => { ui.shakeUid = null; draw(); }, 450);
  } else if (event.kind === 'play') {
    sfx.play();
    draw();
  } else {
    draw();
  }
  if (game.phase === 'win') sfx.win();
  if (game.phase === 'loss') sfx.loss();
  recordResult();
  if (ui.draftOffer) draw(); // victory draft appears on the win sheet
  for (const side of ['player', 'ai']) for (const c of game[side].board) c.justPlayed = false;
}

function tryPlay(index) {
  if (ui.aiThinking || game.phase !== 'play') return;
  const blocker = playBlocker(game, 'player', index);
  if (blocker) { sfx.error(); toast(blocker); return; }
  const def = defOf(game.player.hand[index]);
  const res = playCard(game, 'player', index);
  if (!res.ok) { toast(res.reason); return; }
  if (def.kind === 'spell') sfx.spell();
  ui.selectedUid = null;
  afterAction(game.lastEvent);
}

function tryAttack(target) {
  if (!ui.selectedUid || ui.aiThinking) return;
  const res = attack(game, 'player', ui.selectedUid, target);
  if (!res.ok) { sfx.error(); toast(res.reason); return; }
  ui.selectedUid = null;
  afterAction(game.lastEvent);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runAiTurn() {
  ui.aiThinking = true;
  ui.selectedUid = null;
  draw();
  await sleep(650);
  let guard = 0;
  while (!game.winner && guard++ < 30) {
    const index = choosePlay(game);
    if (index === -1) break;
    const def = defOf(game.ai.hand[index]);
    const res = playCard(game, 'ai', index);
    if (!res.ok) break;
    if (def.kind === 'spell') sfx.spell();
    afterAction(game.lastEvent);
    await sleep(720);
  }
  for (const attacker of [...readyAttackers(game, 'ai')]) {
    if (game.winner) break;
    if (!game.ai.board.some((c) => c.uid === attacker.uid) || attacker.exhausted) continue;
    const move = chooseAttack(game, attacker);
    if (!move) continue;
    ui.selectedUid = attacker.uid; // show the Courtier's chosen attacker
    draw();
    await sleep(480);
    ui.selectedUid = null;
    const res = attack(game, 'ai', move.uid, move.target);
    if (res.ok) afterAction(game.lastEvent);
    await sleep(640);
  }
  ui.aiThinking = false;
  recordResult();
  if (!game.winner) {
    endTurn(game, 'ai');
    sfx.turn();
    toast('Your turn — draw, spend, strike.');
  }
  draw();
}

function endPlayerTurn() {
  if (game.phase !== 'play' || game.active !== 'player' || ui.aiThinking) return;
  ui.selectedUid = null;
  endTurn(game, 'player');
  sfx.flip();
  draw();
  runAiTurn();
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'start') { sfx.flip(); startDuel(); return; }
  if (action === 'rival' && game.phase === 'title') {
    ui.rivalId = el.dataset.id; sfx.flip(); newDuel(seed); return;
  }
  if (action === 'deck' && game.phase === 'title') {
    ui.deckId = el.dataset.id; sfx.flip(); newDuel(seed); return;
  }
  if (action === 'collection') { ui.view = 'collection'; sfx.flip(); draw(); return; }
  if (action === 'relics') { ui.view = 'relics'; sfx.flip(); draw(); return; }
  if (action === 'relic-pick') { pickRelic(el.dataset.id); return; }
  if (action === 'next-rival') {
    const rung = RIVALS.findIndex((r) => r.id === game.rival.id);
    const next = RIVALS[rung + 1];
    if (next) { ui.rivalId = next.id; ui.view = 'title'; sfx.flip(); newDuel(); startDuel(); }
    return;
  }
  if (action === 'back') { ui.view = 'title'; sfx.flip(); draw(); return; }
  if (action === 'filter') { ui.filter = el.dataset.id; sfx.flip(); draw(); return; }
  if (action === 'daily') {
    const daily = dailyDuel();
    ui.rivalId = daily.rivalId;
    sfx.flip();
    newDuel(daily.seed, { daily: true });
    toast(`Daily Duel — same seed and rival for everyone today.`);
    return;
  }
  if (game.phase !== 'play' || ui.aiThinking) return;
  if (action === 'hand-card') { tryPlay(Number(el.dataset.index)); return; }
  if (action === 'attack-hero') { tryAttack({ hero: true }); return; }
  if (action === 'board-card') {
    const uid = Number(el.dataset.uid);
    if (el.dataset.side === 'player') {
      const inst = game.player.board.find((c) => c.uid === uid);
      if (!inst) return;
      if (inst.exhausted || inst.atk === 0) {
        toast(`${defOf(inst).name} cannot attack yet — creatures rest a turn unless they have Rush.`);
        sfx.error();
        return;
      }
      ui.selectedUid = ui.selectedUid === uid ? null : uid;
      sfx.flip();
      draw();
    } else if (ui.selectedUid) {
      tryAttack({ uid });
    } else {
      toast('Select one of your glowing creatures first, then choose its target.');
    }
  }
});

function pickRelic(id) {
  if (!RELIC_BY_ID[id] || !(ui.draftOffer ?? []).includes(id)) return;
  if (!progress.relics.includes(id)) progress.relics.push(id);
  progress.drafted[game.rival.id] = true;
  ui.draftOffer = null;
  saveProgress();
  sfx.win();
  toast(`◆ ${RELIC_BY_ID[id].name} is yours — ${RELIC_BY_ID[id].text}`);
  draw();
}

document.getElementById('end-turn').addEventListener('click', endPlayerTurn);
document.getElementById('restart').addEventListener('click', () => { sfx.flip(); ui.view = 'title'; newDuel(); toast('A fresh shuffle. Begin when ready.'); });
document.getElementById('mute').addEventListener('click', (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? '♪ Muted (M)' : '♪ Sound (M)';
});

document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'm') { document.getElementById('mute').click(); return; }
  if (key === 'r') { newDuel(); return; }
  if (game.phase === 'title' && (key === 'enter' || key === ' ')) { event.preventDefault(); startDuel(); return; }
  if ((game.phase === 'win' || game.phase === 'loss') && key === 'enter') { startDuel(); return; }
  if (game.phase === 'win' && ui.draftOffer?.length && ['1', '2', '3'].includes(key)) {
    pickRelic(ui.draftOffer[Number(key) - 1]);
    return;
  }
  if (game.phase !== 'play' || ui.aiThinking) return;
  if (key === ' ' || key === 'enter') { event.preventDefault(); endPlayerTurn(); return; }
  if (key === 'escape') { ui.selectedUid = null; draw(); return; }
  const n = Number(key);
  if (Number.isInteger(n) && n >= 1 && n <= 8) tryPlay(n - 1);
});

// Boot: a frozen screenshot tableau, or a fresh duel on the title screen.
// ?rival=vex&deck=ember-rush preselects the ladder rung and deck.
spawnEmbers();
if (params.get('rival')) ui.rivalId = params.get('rival');
if (params.get('deck')) ui.deckId = params.get('deck');
if (params.get('view') === 'collection') ui.view = 'collection';
const shot = params.get('shot');
const frozen = shot ? shotState(shot, seed) : null;
if (frozen) {
  game = frozen.game;
  ui.selectedUid = frozen.selectedUid;
  ui.rivalId = game.rival.id;
  ui.deckId = game.deckId;
  if (frozen.progress) ui.progress = frozen.progress;
  ui.draftOffer = frozen.draftOffer ?? null;
  draw();
} else {
  newDuel(seed);
}
