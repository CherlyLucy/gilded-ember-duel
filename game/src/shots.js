// Deterministic screenshot tableaux (?shot=start|play|win|loss&seed=1).
// Each state is built through the real engine objects — real cards, real life
// totals, a real chronicle — then frozen mid-duel so screenshots show the
// game as it actually looks in play, never an empty board.

import { createGame, instantiate, log } from './engine.js';

function place(game, side, defId, { hp, atk, exhausted = false } = {}) {
  const inst = instantiate(defId);
  if (hp !== undefined) inst.hp = hp;
  if (atk !== undefined) inst.atk = atk;
  inst.exhausted = exhausted;
  inst.justPlayed = false;
  game[side].board.push(inst);
  return inst;
}

function hold(game, side, defIds) {
  game[side].hand = defIds.map(instantiate);
}

function tableau(seed) {
  const game = createGame(seed);
  game.phase = 'play';
  game.turn = 6;
  game.active = 'player';
  game.log = [];

  // Mid-duel: you are ahead on life, the Courtier hides behind a Guard.
  Object.assign(game.player, { life: 24, energy: 4, maxEnergy: 6, cardsPlayed: 9, damageDealt: 13 });
  Object.assign(game.ai, { life: 17, energy: 2, maxEnergy: 6, cardsPlayed: 8, damageDealt: 6 });
  game.player.deck = game.player.deck.slice(0, 14);
  game.ai.deck = game.ai.deck.slice(0, 15);

  place(game, 'ai', 'briar-squire');                              // Guard — must be fought first
  place(game, 'ai', 'pyre-knight', { hp: 3, exhausted: true });  // wounded last round
  place(game, 'ai', 'moonlit-archer');

  const hound = place(game, 'player', 'forge-hound');            // Rush, ready, selected
  place(game, 'player', 'hedge-warden', { hp: 4 });              // Guard, battle-worn
  place(game, 'player', 'oracle-of-dusk', { atk: 3, hp: 5 });    // blessed by an earlier rite

  hold(game, 'player', ['ember-lance', 'gilded-phoenix', 'tide-sprite', 'aurora-choir', 'comet-juggler']);
  hold(game, 'ai', ['ash-duellist', 'undertow', 'starlight-rite', 'void-cartographer']);

  log(game, '— Your turn · 6 energy —', 'turn');
  log(game, 'You play Forge Hound (4/3).', 'good');
  log(game, 'Ember Lance scorches The Ashen Courtier for 3.', 'good');
  log(game, 'Pyre Knight clashes with Hedge Warden (2/4).', 'clash');
  log(game, 'The Ashen Courtier plays Briar Squire (1/2).', 'foe');
  log(game, 'Forge Hound is ready — the Guard blocks the way!', 'info');
  return { game, selectedUid: hound.uid };
}

export function shotState(shot, seed) {
  if (shot === 'start') {
    const game = createGame(seed);
    return { game, selectedUid: null };
  }
  const { game, selectedUid } = tableau(seed);
  if (shot === 'play') return { game, selectedUid };
  if (shot === 'win') {
    game.ai.life = 0;
    game.phase = 'win';
    game.winner = 'player';
    game.player.cardsPlayed = 14;
    game.player.damageDealt = 31;
    log(game, 'Solstice Dragon strikes The Ashen Courtier for 9.', 'good');
    log(game, 'The Ashen Courtier bows, applauding through the smoke. You win!', 'end');
    return { game, selectedUid: null };
  }
  if (shot === 'loss') {
    game.player.life = 0;
    game.ai.life = 9;
    game.phase = 'loss';
    game.winner = 'ai';
    game.turn = 9;
    game.player.cardsPlayed = 12;
    game.player.damageDealt = 21;
    log(game, 'Pyre Knight strikes You, the Gilded for 6.', 'hurt');
    log(game, 'The candles gutter out. The Courtier keeps the gilded cup.', 'end');
    return { game, selectedUid: null };
  }
  return null;
}
