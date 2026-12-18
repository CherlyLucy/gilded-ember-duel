// Deterministic screenshot tableaux (?shot=start|play|win|loss&seed=1).
// Each state is built through the real engine objects — real cards, real life
// totals, a real chronicle — then frozen mid-duel so screenshots show the
// game as it actually looks in play, never an empty board. The title shot
// shows the four-rival ladder, deck picker and relic shelf; the table shot
// is a late duel against Old King Cinder with Ward bubbles, Lifesteal, full
// boards, the rival-intent telegraph, a ×2 combo and two drafted relics; the
// win shot shows the 1-of-3 relic draft the victory earns.

import { createGame, instantiate, log } from './engine.js';
import { draftOffer } from './relics.js';

function place(game, side, defId, { hp, atk, exhausted = false, ward } = {}) {
  const inst = instantiate(defId);
  if (hp !== undefined) inst.hp = hp;
  if (atk !== undefined) inst.atk = atk;
  if (ward !== undefined) inst.ward = ward;
  inst.exhausted = exhausted;
  inst.justPlayed = false;
  game[side].board.push(inst);
  return inst;
}

function hold(game, side, defIds) {
  game[side].hand = defIds.map(instantiate);
}

function tableau(seed) {
  const game = createGame(seed, { rivalId: 'cinder-king', deckId: 'balanced', relics: ['ember-heart', 'star-compass'] });
  game.phase = 'play';
  game.turn = 7;
  game.active = 'player';
  game.log = [];

  // Late duel vs the boss: you are behind on life, his Guard wall is up,
  // and your Lifesteal serpent is how you climb back.
  Object.assign(game.player, { life: 21, energy: 5, maxEnergy: 7, cardsPlayed: 11, damageDealt: 17, combo: 2, turnsStarted: 7 });
  Object.assign(game.ai, { life: 26, energy: 1, maxEnergy: 7, cardsPlayed: 12, damageDealt: 9, turnsStarted: 6 });
  game.player.deck = game.player.deck.slice(0, 13);
  game.ai.deck = game.ai.deck.slice(0, 12);

  place(game, 'ai', 'thornback-tortoise');                       // Guard + Ward bubble
  place(game, 'ai', 'grove-matriarch', { hp: 6 });               // Guard, battle-worn
  place(game, 'ai', 'magma-brute', { exhausted: true });         // Ward, struck last round
  place(game, 'ai', 'eclipse-duellist');                         // Ward + Lifesteal

  const hound = place(game, 'player', 'forge-hound');            // Rush, ready, selected
  place(game, 'player', 'riptide-serpent');                      // Lifesteal
  place(game, 'player', 'hedge-warden', { hp: 4 });              // Guard, battle-worn
  place(game, 'player', 'astral-smith');                         // Ward bubble

  hold(game, 'player', ['ember-lance', 'spark-acolyte', 'moonpool', 'seedmother', 'gilded-phoenix', 'starlight-rite']);
  hold(game, 'ai', ['ash-duellist', 'cinderfall', 'briar-squire', 'oracle-of-dusk', 'comet-juggler']);

  log(game, '— Your turn · 7 energy —', 'turn');
  log(game, 'Old King Cinder plays Thornback Tortoise (2/7).', 'foe');
  log(game, 'Riptide Serpent drinks deep — You, the Gilded restore 6 life.', 'good');
  log(game, 'Magma Brute clashes with Hedge Warden (2/4). A Ward pops!', 'clash');
  log(game, '◆ Relics: Ember Heart, Star Compass.', 'info');
  log(game, 'You play Forge Hound (4/3). Combo ×2!', 'good');
  log(game, 'Forge Hound is ready — the Guard wall blocks the way!', 'info');
  log(game, '⚠ Intent: breakthrough — ♥9 swings through next turn.', 'hurt');
  return { game, selectedUid: hound.uid };
}

const SHOT_PROGRESS = {
  beaten: { wren: true, courtier: true, vex: true },
  wins: 5, losses: 1,
  relics: ['ember-heart', 'star-compass'],
  drafted: { wren: true, vex: true },
};

export function shotState(shot, seed) {
  if (shot === 'start') {
    const game = createGame(seed, { rivalId: 'courtier', deckId: 'balanced', relics: SHOT_PROGRESS.relics });
    // Candles lit and relics drafted, so the title shows campaign progress.
    return { game, selectedUid: null, progress: SHOT_PROGRESS };
  }
  const { game, selectedUid } = tableau(seed);
  if (shot === 'play') return { game, selectedUid, progress: SHOT_PROGRESS };
  if (shot === 'win') {
    game.ai.life = 0;
    game.phase = 'win';
    game.winner = 'player';
    game.player.cardsPlayed = 16;
    game.player.damageDealt = 39;
    log(game, 'Solstice Dragon strikes Old King Cinder for 9.', 'good');
    log(game, 'Old King Cinder bows, applauding through the smoke. You win!', 'end');
    // The boss was never drafted from: victory offers a fresh 1-of-3.
    return { game, selectedUid: null, progress: SHOT_PROGRESS, draftOffer: draftOffer(SHOT_PROGRESS.relics, 'cinder-king') };
  }
  if (shot === 'loss') {
    game.player.life = 0;
    game.ai.life = 9;
    game.phase = 'loss';
    game.winner = 'ai';
    game.turn = 10;
    game.player.cardsPlayed = 14;
    game.player.damageDealt = 29;
    log(game, 'Magma Brute strikes You, the Gilded for 5.', 'hurt');
    log(game, 'The candles gutter out. King Cinder keeps the gilded cup.', 'end');
    return { game, selectedUid: null, progress: SHOT_PROGRESS };
  }
  return null;
}
