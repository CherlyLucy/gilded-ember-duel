// The rival brain — a small, honest duelling brain with a personality.
//
// It is not random and it does not cheat (no peeking at your hand, same
// energy curve; each rival's deck and life come from rivals.js). The
// personality knobs (aggression, caution, wall, threshold, faceBias) make
// Wren gentle and heal-happy, Madame Vex a face-rushing duelist, and Old
// King Cinder a Guard-stacking wall. Each of its turns it:
//   1. plays cards greedily by value while energy lasts — removal/heal/draw
//      spells are timed (board wipes only into a real board, heals only when
//      hurt, energy rites only when they unlock a bigger play);
//   2. attacks with every ready creature — taking favourable trades, clearing
//      Guards with the cheapest sufficient attacker, and going for the hero
//      when ahead or when it can see lethal;
//   3. concedes nothing and never idles a playable turn away.
// `planAiTurn` returns the list of actions so the UI can animate them one by
// one; the headless tests apply the same plan instantly.

import { attack, defOf, hasKeyword, legalTargets, playBlocker, playCard, readyAttackers } from './engine.js';

function cardValue(game, inst) {
  const def = defOf(inst);
  const me = game.ai;
  const foe = game.player;
  const mind = game.rival.ai;
  let v = def.cost; // baseline: spend energy efficiently
  if (def.kind === 'creature') {
    v += inst.atk * 0.9 * mind.aggression + inst.hp * 0.7;
    if (hasKeyword(inst, 'guard')) v += (foe.board.length >= 2 ? 2.2 : 1.2) * mind.wall;
    if (hasKeyword(inst, 'rush')) v += 1.4 * mind.aggression;
    if (hasKeyword(inst, 'ward')) v += 1.6;
    if (hasKeyword(inst, 'lifesteal')) v += inst.atk * 0.55;
  }
  const fx = [def.effect, def.effect2].filter(Boolean);
  for (const e of fx) {
    if (e.type === 'damageHero') v += e.amount * (foe.life <= 10 ? 2.4 : 1.5) * mind.aggression;
    if (e.type === 'healHero') v += (me.life <= me.maxLife * 0.5 ? e.amount * 1.1 : e.amount * 0.25) * mind.caution;
    if (e.type === 'draw') v += e.amount * 1.6;
    if (e.type === 'damageBoard') {
      const kills = foe.board.filter((c) => c.hp <= e.amount).length;
      v += foe.board.length * e.amount * 0.8 + kills * 2;
      if (foe.board.length === 0) v -= 6; // never waste a wipe on air
    }
    if (e.type === 'buffBoard') v += me.board.length * (e.atk + e.hp) * 0.9 - (me.board.length === 0 ? 6 : 0);
    if (e.type === 'healBoard') {
      const mended = me.board.reduce((sum, c) => sum + Math.min(e.amount, c.maxHp - c.hp), 0);
      v += mended * 0.8 * mind.caution - (mended === 0 ? 3 : 0);
    }
    if (e.type === 'summon') v += me.board.length < 6 ? 3.4 : -6;
    if (e.type === 'gainEnergy') {
      const unlocks = me.hand.some((h) => h !== inst && defOf(h).cost > me.energy && defOf(h).cost <= me.energy + e.amount - def.cost);
      v += unlocks ? 3 : -4;
    }
  }
  return v;
}

// Choose the next card to play (index into the AI hand), or -1 to stop.
export function choosePlay(game) {
  let best = -1;
  let bestValue = game.rival.ai.threshold; // personality: Wren holds back, the King spends
  game.ai.hand.forEach((inst, i) => {
    if (playBlocker(game, 'ai', i)) return;
    const v = cardValue(game, inst);
    if (v > bestValue) { bestValue = v; best = i; }
  });
  return best;
}

// Choose one attack for a ready attacker. Returns { uid, target } or null.
export function chooseAttack(game, attacker) {
  const foe = game.player;
  const legal = legalTargets(game, 'ai');
  const readyDamage = readyAttackers(game, 'ai').reduce((sum, c) => sum + c.atk, 0);

  if (legal.hero && readyDamage >= foe.life) return { uid: attacker.uid, target: { hero: true } };

  // Score every legal creature target: a clean kill that survives is best,
  // then a trade that removes a bigger threat, then chipping a Guard down.
  let best = null;
  let bestScore = -Infinity;
  for (const defender of legal.creatures) {
    const kills = !defender.ward && attacker.atk >= defender.hp;
    const survives = attacker.ward || attacker.hp > defender.atk;
    let score = 0;
    if (kills && survives) score = 10 + defender.atk;
    else if (kills && defender.atk >= attacker.atk) score = 6 + defender.atk - attacker.atk;
    else if (hasKeyword(defender, 'guard')) score = 3 + attacker.atk * 0.5; // must chew through
    else if (defender.atk >= 5) score = 2; // soften a monster
    else score = -2; // bad trade — prefer the hero
    if (score > bestScore) { bestScore = score; best = defender; }
  }

  const behind = game.ai.life < foe.life - 6 && foe.board.length > game.ai.board.length;
  // Face bias: Vex races the hero, Wren trades and hides. Popping a Ward is
  // worth a little, but never as much as a clean kill.
  if (best?.ward) bestScore += 0.8;
  if (best && (bestScore >= 3 + game.rival.ai.faceBias || !legal.hero || behind)) {
    return { uid: attacker.uid, target: { uid: best.uid } };
  }
  if (legal.hero) return { uid: attacker.uid, target: { hero: true } };
  return best ? { uid: attacker.uid, target: { uid: best.uid } } : null;
}

// Play the Courtier's whole turn instantly (tests, fast-forward). The browser
// UI instead steps choosePlay/chooseAttack with pauses so you can watch.
export function takeAiTurn(game) {
  const actions = [];
  let guard = 0;
  while (!game.winner && guard++ < 40) {
    const index = choosePlay(game);
    if (index === -1) break;
    const name = defOf(game.ai.hand[index]).name;
    const res = playCard(game, 'ai', index);
    if (!res.ok) break;
    actions.push(`play ${name}`);
  }
  for (const attacker of [...readyAttackers(game, 'ai')]) {
    if (game.winner) break;
    if (!game.ai.board.some((c) => c.uid === attacker.uid) || attacker.exhausted) continue;
    const move = chooseAttack(game, attacker);
    if (!move) continue;
    const res = attack(game, 'ai', move.uid, move.target);
    if (res.ok) actions.push(`attack with ${defOf(attacker).name}`);
  }
  return actions;
}
