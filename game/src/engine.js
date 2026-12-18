// Gilded Ember — the duel engine. Pure logic, no DOM: the same module drives
// the browser game, the AI, the screenshot tableaux and the headless tests.
//
// Rules in one breath: both duellists start at 30 life with a 30-card deck and
// a hand of five. Energy starts at 3 and grows by one each round (cap 9),
// refilling every turn. Creatures wait a turn before attacking unless they
// have Rush; Guard creatures must be attacked first. Reduce the rival to
// 0 life to win. An empty deck bites: fatigue damage grows by 1 each draw.

import { CARD_BY_ID, deckList } from './cards.js';

export const START_LIFE = 30;
export const START_ENERGY = 3;
export const MAX_ENERGY = 9;
export const HAND_LIMIT = 8;
export const BOARD_LIMIT = 6;
export const NAMES = { player: 'You, the Gilded', ai: 'The Ashen Courtier' };

// Deterministic RNG (mulberry32) so ?seed= and screenshot states reproduce.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uidCounter = 1;
export function instantiate(defId) {
  const def = CARD_BY_ID[defId];
  return {
    uid: uidCounter++,
    defId,
    atk: def.atk ?? 0,
    hp: def.hp ?? 0,
    maxHp: def.hp ?? 0,
    exhausted: true, // creatures cannot attack the turn they arrive (Rush aside)
    justPlayed: false,
  };
}

function shuffledDeck(rng) {
  const ids = deckList();
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.map(instantiate);
}

function makeSide(rng) {
  return {
    life: START_LIFE,
    energy: START_ENERGY,
    maxEnergy: START_ENERGY,
    hand: [],
    board: [],
    deck: shuffledDeck(rng),
    fatigue: 0,
    cardsPlayed: 0,
    turnsStarted: 0,
    damageDealt: 0,
  };
}

export function createGame(seed = 1) {
  const rng = makeRng(seed);
  const game = {
    seed,
    rng,
    phase: 'title', // title | play | win | loss
    turn: 1,
    active: 'player',
    player: makeSide(rng),
    ai: makeSide(rng),
    log: [],
    winner: null,
    lastEvent: null, // { kind, side, uid?, amount? } — drives animation/sound
  };
  for (let i = 0; i < 5; i++) { drawCard(game, 'player', true); drawCard(game, 'ai', true); }
  log(game, 'The candles are lit. The Ashen Courtier smiles first.');
  return game;
}

export function log(game, text, kind = 'info') {
  game.log.push({ text, kind, turn: game.turn });
  if (game.log.length > 60) game.log.splice(0, game.log.length - 60);
}

export const other = (side) => (side === 'player' ? 'ai' : 'player');
export const defOf = (inst) => CARD_BY_ID[inst.defId];
export const hasKeyword = (inst, kw) => defOf(inst).keywords.includes(kw);

export function drawCard(game, side, silent = false) {
  const s = game[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.life -= s.fatigue;
    log(game, `${NAMES[side]} reach${side === 'player' ? '' : 'es'} for an empty deck — fatigue bites for ${s.fatigue}.`, 'hurt');
    checkWinner(game);
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length >= HAND_LIMIT) {
    if (!silent) log(game, `${NAMES[side]}'s hand is full — ${defOf(card).name} burns away.`, 'hurt');
    return null;
  }
  s.hand.push(card);
  return card;
}

function applyEffect(game, side, effect, sourceName) {
  if (!effect) return;
  const me = game[side];
  const foe = game[other(side)];
  switch (effect.type) {
    case 'damageHero':
      foe.life -= effect.amount;
      me.damageDealt += effect.amount;
      log(game, `${sourceName} scorches ${NAMES[other(side)]} for ${effect.amount}.`, side === 'player' ? 'good' : 'hurt');
      game.lastEvent = { kind: 'heroHit', side: other(side), amount: effect.amount };
      break;
    case 'healHero': {
      const healed = Math.min(effect.amount, START_LIFE - me.life);
      me.life += healed;
      log(game, `${NAMES[side]} restore${side === 'player' ? '' : 's'} ${healed} life.`, 'good');
      game.lastEvent = { kind: 'heal', side, amount: healed };
      break;
    }
    case 'draw':
      for (let i = 0; i < effect.amount; i++) drawCard(game, side);
      log(game, `${NAMES[side]} draw${side === 'player' ? '' : 's'} ${effect.amount} card${effect.amount > 1 ? 's' : ''}.`);
      break;
    case 'damageBoard': {
      const hit = foe.board.length;
      for (const c of foe.board) c.hp -= effect.amount;
      log(game, `${sourceName} washes over ${hit} rival creature${hit === 1 ? '' : 's'} for ${effect.amount}.`, side === 'player' ? 'good' : 'hurt');
      sweepDead(game);
      break;
    }
    case 'buffBoard':
      for (const c of me.board) { c.atk += effect.atk; c.hp += effect.hp; c.maxHp += effect.hp; }
      log(game, `${NAMES[side]}'s creatures gain +${effect.atk}/+${effect.hp}.`, 'good');
      break;
    case 'gainEnergy':
      me.energy += effect.amount;
      log(game, `${NAMES[side]} gain${side === 'player' ? '' : 's'} ${effect.amount} energy.`, 'good');
      break;
    default:
      break;
  }
  checkWinner(game);
}

export function sweepDead(game) {
  for (const side of ['player', 'ai']) {
    const dead = game[side].board.filter((c) => c.hp <= 0);
    for (const c of dead) log(game, `${defOf(c).name} crumbles to ash.`, 'death');
    game[side].board = game[side].board.filter((c) => c.hp > 0);
  }
}

export function checkWinner(game) {
  if (game.winner) return game.winner;
  if (game.ai.life <= 0 && game.player.life > 0) game.winner = 'player';
  else if (game.player.life <= 0) game.winner = 'ai';
  if (game.winner) {
    game.phase = game.winner === 'player' ? 'win' : 'loss';
    log(game, game.winner === 'player'
      ? 'The Ashen Courtier bows, applauding through the smoke. You win!'
      : 'The candles gutter out. The Courtier keeps the gilded cup.', 'end');
  }
  return game.winner;
}

// Can `side` play the hand card at `index` right now? Returns a reason string
// when not, so the UI can explain instead of silently refusing.
export function playBlocker(game, side, index) {
  if (game.phase !== 'play' || game.winner) return 'The duel is not in play.';
  if (game.active !== side) return 'Not your turn.';
  const inst = game[side].hand[index];
  if (!inst) return 'No such card.';
  const def = defOf(inst);
  if (def.cost > game[side].energy) return `Needs ${def.cost} energy — you have ${game[side].energy}.`;
  if (def.kind === 'creature' && game[side].board.length >= BOARD_LIMIT) return 'Your board is full.';
  return null;
}

export function playCard(game, side, index) {
  const blocker = playBlocker(game, side, index);
  if (blocker) return { ok: false, reason: blocker };
  const me = game[side];
  const [inst] = me.hand.splice(index, 1);
  const def = defOf(inst);
  me.energy -= def.cost;
  me.cardsPlayed += 1;
  if (def.kind === 'creature') {
    inst.exhausted = !def.keywords.includes('rush');
    inst.justPlayed = true;
    me.board.push(inst);
    log(game, `${NAMES[side]} play${side === 'player' ? '' : 's'} ${def.name} (${inst.atk}/${inst.hp}).`, side === 'player' ? 'good' : 'foe');
  } else {
    log(game, `${NAMES[side]} cast${side === 'player' ? '' : 's'} ${def.name}.`, side === 'player' ? 'good' : 'foe');
  }
  game.lastEvent = { kind: 'play', side, uid: inst.uid, defId: def.id };
  applyEffect(game, side, def.effect, def.name);
  applyEffect(game, side, def.effect2, def.name);
  sweepDead(game);
  checkWinner(game);
  return { ok: true, inst };
}

export function readyAttackers(game, side) {
  return game[side].board.filter((c) => !c.exhausted && c.atk > 0);
}

// Legal targets for an attacker: Guard creatures first if any stand.
export function legalTargets(game, side) {
  const foe = game[other(side)];
  const guards = foe.board.filter((c) => hasKeyword(c, 'guard'));
  if (guards.length > 0) return { creatures: guards, hero: false };
  return { creatures: [...foe.board], hero: true };
}

// target: { hero: true } or { uid } of a defending creature.
export function attack(game, side, attackerUid, target) {
  if (game.phase !== 'play' || game.winner) return { ok: false, reason: 'The duel is not in play.' };
  if (game.active !== side) return { ok: false, reason: 'Not your turn.' };
  const me = game[side];
  const foe = game[other(side)];
  const attacker = me.board.find((c) => c.uid === attackerUid);
  if (!attacker) return { ok: false, reason: 'No such attacker.' };
  if (attacker.exhausted) return { ok: false, reason: `${defOf(attacker).name} is still catching its breath.` };
  const legal = legalTargets(game, side);
  attacker.exhausted = true;

  if (target.hero) {
    if (!legal.hero) return undoAttack(attacker, 'A Guard creature blocks the way!');
    foe.life -= attacker.atk;
    me.damageDealt += attacker.atk;
    log(game, `${defOf(attacker).name} strikes ${NAMES[other(side)]} for ${attacker.atk}.`, side === 'player' ? 'good' : 'hurt');
    game.lastEvent = { kind: 'heroHit', side: other(side), amount: attacker.atk, uid: attacker.uid };
  } else {
    const defender = foe.board.find((c) => c.uid === target.uid);
    if (!defender) return undoAttack(attacker, 'No such defender.');
    if (!legal.creatures.some((c) => c.uid === defender.uid)) return undoAttack(attacker, 'A Guard creature blocks the way!');
    defender.hp -= attacker.atk;
    attacker.hp -= defender.atk;
    log(game, `${defOf(attacker).name} (${attacker.atk}/${attacker.hp}) clashes with ${defOf(defender).name} (${defender.atk}/${defender.hp}).`, 'clash');
    game.lastEvent = { kind: 'clash', side, uid: attacker.uid, targetUid: defender.uid, amount: attacker.atk, back: defender.atk };
  }
  sweepDead(game);
  checkWinner(game);
  return { ok: true };
}

function undoAttack(attacker, reason) {
  attacker.exhausted = false;
  return { ok: false, reason };
}

export function startTurn(game, side) {
  const s = game[side];
  game.active = side;
  s.turnsStarted += 1;
  if (s.turnsStarted > 1) s.maxEnergy = Math.min(MAX_ENERGY, s.maxEnergy + 1);
  s.energy = s.maxEnergy;
  for (const c of s.board) { c.exhausted = false; c.justPlayed = false; }
  drawCard(game, side);
  log(game, `— ${NAMES[side]}'s turn · ${s.energy} energy —`, 'turn');
}

export function endTurn(game, side) {
  if (game.winner) return;
  if (side === 'ai') game.turn += 1;
  startTurn(game, other(side));
}

export function beginDuel(game) {
  game.phase = 'play';
  game.active = 'player';
  game.player.turnsStarted = 1; // opening turn: 3 energy, no extra draw
  log(game, 'Your move. Spend energy, summon creatures, strike true.', 'turn');
}
