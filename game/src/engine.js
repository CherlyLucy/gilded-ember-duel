// Gilded Ember — the duel engine. Pure logic, no DOM: the same module drives
// the browser game, the AI, the screenshot tableaux and the headless tests.
//
// Rules in one breath: you start at 30 life, your rival at theirs (24 for
// the Lantern Novice up to 38 for Old King Cinder — see rivals.js), each
// with a 30-card deck from the 34-card pool and a hand of five. Energy
// starts at 3 and grows by one each round (cap 9), refilling every turn.
// Creatures wait a turn before attacking unless they have Rush; Guard
// creatures must be attacked first; Ward prevents the first damage a
// creature would take; Lifesteal turns damage dealt into life restored.
// Reduce the rival to 0 life to win. An empty deck bites: fatigue damage
// grows by 1 each draw. Three actions in one turn (plays + attacks) kindle a
// combo for +1 energy, once per turn. Relics drafted between rivals bend
// these rules permanently — see relics.js for the nine and their hooks below.

import { CARD_BY_ID } from './cards.js';
import { DECK_BY_ID, RIVAL_BY_ID, buildDeck } from './rivals.js';
import { RELIC_BY_ID } from './relics.js';

export const START_LIFE = 30;
export const START_ENERGY = 3;
export const MAX_ENERGY = 9;
export const HAND_LIMIT = 8;
export const BOARD_LIMIT = 6;
export const NAMES = { player: 'You, the Gilded', ai: 'The Ashen Courtier' };
// Per-duel names live on game.names (the rival changes); NAMES is the default.
export const nameOf = (game, side) => game.names?.[side] ?? nameOf(game, side);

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
    ward: def.keywords.includes('ward'), // shield up until it prevents damage
  };
}

function shuffledDeck(rng, ids) {
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.map(instantiate);
}

function makeSide(rng, deckIds, life, energy = START_ENERGY) {
  return {
    life,
    maxLife: life,
    energy,
    maxEnergy: energy,
    combo: 0, // plays + attacks this turn; 3 kindles +1 energy (once)
    kindled: false,
    hand: [],
    board: [],
    deck: shuffledDeck(rng, deckIds),
    fatigue: 0,
    cardsPlayed: 0,
    turnsStarted: 0,
    damageDealt: 0,
  };
}

export function createGame(seed = 1, opts = {}) {
  const rival = RIVAL_BY_ID[opts.rivalId] ?? RIVAL_BY_ID.courtier;
  const deck = DECK_BY_ID[opts.deckId] ?? DECK_BY_ID.balanced;
  const rng = makeRng(seed);
  const relics = [...new Set(opts.relics ?? [])].filter((id) => RELIC_BY_ID[id]);
  const game = {
    seed,
    rng,
    rival,
    deckId: deck.id,
    daily: !!opts.daily,
    relics,
    relicUsed: {}, // once-per-duel relics (Ward Locket) mark themselves here
    names: { player: NAMES.player, ai: rival.name },
    phase: 'title', // title | play | win | loss
    turn: 1,
    active: 'player',
    player: makeSide(rng, buildDeck(deck.quotas),
      START_LIFE + (relics.includes('ember-heart') ? 4 : 0),
      START_ENERGY + (relics.includes('lantern-oil') ? 1 : 0)),
    ai: makeSide(rng, buildDeck(rival.quotas), rival.life),
    log: [],
    winner: null,
    lastEvent: null, // { kind, side, uid?, amount? } — drives animation/sound
  };
  for (let i = 0; i < 5; i++) { drawCard(game, 'player', true); drawCard(game, 'ai', true); }
  if (relics.includes('star-compass')) drawCard(game, 'player', true);
  log(game, `The candles are lit. ${rival.name} smiles first.`);
  return game;
}

export function log(game, text, kind = 'info') {
  game.log.push({ text, kind, turn: game.turn });
  if (game.log.length > 60) game.log.splice(0, game.log.length - 60);
}

export const other = (side) => (side === 'player' ? 'ai' : 'player');
export const defOf = (inst) => CARD_BY_ID[inst.defId];
export const hasKeyword = (inst, kw) => defOf(inst).keywords.includes(kw);
export const hasRelic = (game, id) => (game.relics ?? []).includes(id);

// Count one action toward the turn combo; the third kindles bonus energy.
export function bumpCombo(game, side) {
  const s = game[side];
  s.combo += 1;
  if (s.combo >= 3 && !s.kindled) {
    s.kindled = true;
    const gain = side === 'player' && hasRelic(game, 'gilded-purse') ? 2 : 1;
    s.energy += gain;
    log(game, `Combo ×${s.combo} kindles — ${nameOf(game, side)} gain${side === 'player' ? '' : 's'} ${gain} energy!`, 'good');
  }
  return s.combo;
}

export function drawCard(game, side, silent = false) {
  const s = game[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.life -= s.fatigue;
    log(game, `${nameOf(game, side)} reach${side === 'player' ? '' : 'es'} for an empty deck — fatigue bites for ${s.fatigue}.`, 'hurt');
    checkWinner(game);
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length >= HAND_LIMIT) {
    if (!silent) log(game, `${nameOf(game, side)}'s hand is full — ${defOf(card).name} burns away.`, 'hurt');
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
      log(game, `${sourceName} scorches ${nameOf(game, other(side))} for ${effect.amount}.`, side === 'player' ? 'good' : 'hurt');
      game.lastEvent = { kind: 'heroHit', side: other(side), amount: effect.amount };
      break;
    case 'healHero': {
      const healed = Math.min(effect.amount, me.maxLife - me.life);
      me.life += healed;
      log(game, `${nameOf(game, side)} restore${side === 'player' ? '' : 's'} ${healed} life.`, 'good');
      game.lastEvent = { kind: 'heal', side, amount: healed };
      break;
    }
    case 'draw':
      for (let i = 0; i < effect.amount; i++) drawCard(game, side);
      log(game, `${nameOf(game, side)} draw${side === 'player' ? '' : 's'} ${effect.amount} card${effect.amount > 1 ? 's' : ''}.`);
      break;
    case 'damageBoard': {
      const hit = foe.board.length;
      let warded = 0;
      for (const c of foe.board) if (damageCreature(c, effect.amount) === 0 && effect.amount > 0) warded++;
      log(game, `${sourceName} washes over ${hit} rival creature${hit === 1 ? '' : 's'} for ${effect.amount}${warded ? ` (${warded} Ward${warded > 1 ? 's' : ''} pop)` : ''}.`, side === 'player' ? 'good' : 'hurt');
      sweepDead(game);
      break;
    }
    case 'healBoard': {
      let mended = 0;
      for (const c of me.board) {
        const healed = Math.min(effect.amount, c.maxHp - c.hp);
        c.hp += healed; mended += healed;
      }
      log(game, `${nameOf(game, side)}'s creatures mend ${mended} health.`, 'good');
      break;
    }
    case 'summon': {
      if (me.board.length < BOARD_LIMIT) {
        const token = instantiate(effect.defId);
        token.justPlayed = true;
        me.board.push(token);
        log(game, `${sourceName} summons ${defOf(token).name} (${token.atk}/${token.hp}).`, side === 'player' ? 'good' : 'foe');
      }
      break;
    }
    case 'buffBoard':
      for (const c of me.board) { c.atk += effect.atk; c.hp += effect.hp; c.maxHp += effect.hp; }
      log(game, `${nameOf(game, side)}'s creatures gain +${effect.atk}/+${effect.hp}.`, 'good');
      break;
    case 'gainEnergy':
      me.energy += effect.amount;
      log(game, `${nameOf(game, side)} gain${side === 'player' ? '' : 's'} ${effect.amount} energy.`, 'good');
      break;
    default:
      break;
  }
  checkWinner(game);
}

// Deal damage to a creature, honouring Ward: a shielded creature takes 0
// from the first damage instance and the shield pops. Returns damage dealt.
export function damageCreature(inst, amount) {
  if (amount <= 0) return 0;
  if (inst.ward) { inst.ward = false; return 0; }
  inst.hp -= amount;
  return amount;
}

// Lifesteal: restore life to `side` for damage its creature just dealt.
function lifesteal(game, side, attacker, dealt) {
  if (dealt <= 0 || !hasKeyword(attacker, 'lifesteal')) return;
  const me = game[side];
  const extra = side === 'player' && hasRelic(game, 'moon-fang') ? 1 : 0;
  const healed = Math.min(dealt + extra, me.maxLife - me.life);
  if (healed > 0) {
    me.life += healed;
    log(game, `${defOf(attacker).name} drinks deep — ${nameOf(game, side)} restore${side === 'player' ? '' : 's'} ${healed} life.`, 'good');
  }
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
      ? `${nameOf(game, 'ai')} bows, applauding through the smoke. You win!`
      : `The candles gutter out. ${game.rival.short} keeps the gilded cup.`, 'end');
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
    if (side === 'player') { // relic hooks: buffs land before the log line
      if (def.keywords.includes('guard') && hasRelic(game, 'thorn-crown')) { inst.hp += 2; inst.maxHp += 2; }
      if (def.keywords.includes('rush') && hasRelic(game, 'cinder-banner')) inst.atk += 1;
      if (hasRelic(game, 'ward-locket') && !game.relicUsed['ward-locket']) {
        game.relicUsed['ward-locket'] = true;
        inst.ward = true;
      }
    }
    me.board.push(inst);
    log(game, `${nameOf(game, side)} play${side === 'player' ? '' : 's'} ${def.name} (${inst.atk}/${inst.hp}).`, side === 'player' ? 'good' : 'foe');
  } else {
    log(game, `${nameOf(game, side)} cast${side === 'player' ? '' : 's'} ${def.name}.`, side === 'player' ? 'good' : 'foe');
  }
  bumpCombo(game, side);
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
    lifesteal(game, side, attacker, attacker.atk);
    log(game, `${defOf(attacker).name} strikes ${nameOf(game, other(side))} for ${attacker.atk}.`, side === 'player' ? 'good' : 'hurt');
    game.lastEvent = { kind: 'heroHit', side: other(side), amount: attacker.atk, uid: attacker.uid };
  } else {
    const defender = foe.board.find((c) => c.uid === target.uid);
    if (!defender) return undoAttack(attacker, 'No such defender.');
    if (!legal.creatures.some((c) => c.uid === defender.uid)) return undoAttack(attacker, 'A Guard creature blocks the way!');
    const dealt = damageCreature(defender, attacker.atk);
    const back = damageCreature(attacker, defender.atk);
    lifesteal(game, side, attacker, dealt);
    if (hasKeyword(defender, 'lifesteal')) lifesteal(game, other(side), defender, back);
    const wardNote = (dealt === 0 && attacker.atk > 0) || (back === 0 && defender.atk > 0) ? ' A Ward pops!' : '';
    log(game, `${defOf(attacker).name} (${attacker.atk}/${attacker.hp}) clashes with ${defOf(defender).name} (${defender.atk}/${defender.hp}).${wardNote}`, 'clash');
    game.lastEvent = { kind: 'clash', side, uid: attacker.uid, targetUid: defender.uid, amount: attacker.atk, back: defender.atk };
  }
  bumpCombo(game, side);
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
  s.combo = 0;
  s.kindled = false;
  for (const c of s.board) { c.exhausted = false; c.justPlayed = false; }
  if (side === 'player' && s.turnsStarted > 1 && hasRelic(game, 'tide-chalice') && s.life < s.maxLife) {
    s.life += 1;
    log(game, 'Tide Chalice restores 1 life.', 'good');
  }
  drawCard(game, side);
  log(game, `— ${nameOf(game, side)}'s turn · ${s.energy} energy —`, 'turn');
}

export function endTurn(game, side) {
  if (game.winner) return;
  if (side === 'ai') game.turn += 1;
  startTurn(game, other(side));
}

export function beginDuel(game) {
  game.phase = 'play';
  game.active = 'player';
  game.player.combo = 0;
  game.player.kindled = false;
  game.player.turnsStarted = 1; // opening turn: starting energy, no extra draw
  log(game, 'Your move. Spend energy, summon creatures, strike true.', 'turn');
}
