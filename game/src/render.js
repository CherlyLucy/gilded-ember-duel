// Gilded Ember — rendering. The table is DOM (crisp text, real buttons, screen
// readers can follow the chronicle), and every card's artwork is a small
// layered SVG scene generated here: suit-tinted sky, a celestial disc, hills
// or waves, and a bold emblem motif per card. No image files, no network.

import { CARDS, CARD_BY_ID, RARITY_GEM, SUITS } from './cards.js';
import { defOf, hasKeyword, legalTargets, nameOf } from './engine.js';
import { PLAYER_DECKS, RIVALS } from './rivals.js';
import { rivalIntent } from './ai.js';
import { RELICS, RELIC_BY_ID } from './relics.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Emblem motifs, drawn in a 100x70 viewBox around (50,36). Each is a few
// confident shapes in gold/cream so cards read at thumbnail size.
const MOTIFS = {
  flame: '<path d="M50 8 C58 22 68 28 68 42 a18 16 0 1 1 -36 0 C32 28 42 22 50 8Z" fill="#ffb02e"/><path d="M50 26 C55 34 60 38 60 46 a10 9 0 1 1 -20 0 C40 38 45 34 50 26Z" fill="#fff3c4"/>',
  blade: '<path d="M66 8 L58 44 L46 58 L40 52 L54 40 L60 12Z" fill="#e8ecf2"/><path d="M38 50 L52 64 L46 70 L32 56Z" fill="#e8a63c"/><circle cx="34" cy="60" r="4" fill="#ffd97a"/>',
  hound: '<ellipse cx="48" cy="46" rx="24" ry="13" fill="#3a2415"/><circle cx="72" cy="34" r="11" fill="#3a2415"/><path d="M64 26 L58 12 L72 20Z" fill="#3a2415"/><path d="M26 40 Q10 30 14 16 Q26 26 30 36Z" fill="#ff7a3c"/><circle cx="76" cy="32" r="2.4" fill="#ffd97a"/><path d="M36 56 v10 M60 56 v10" stroke="#3a2415" stroke-width="6" stroke-linecap="round"/>',
  knight: '<path d="M50 8 L68 16 V38 Q68 56 50 66 Q32 56 32 38 V16Z" fill="#8a93a6"/><path d="M50 14 L62 19 V38 Q62 51 50 59 Q38 51 38 38 V19Z" fill="#c7cedd"/><path d="M50 22 V52 M40 32 H60" stroke="#7a2408" stroke-width="5" stroke-linecap="round"/><path d="M50 8 Q44 -2 34 2 Q44 6 46 12Z" fill="#ff7a3c"/>',
  dragon: '<path d="M18 52 Q34 18 58 22 L86 10 L74 30 Q88 34 84 48 Q66 40 54 48 Q38 62 18 52Z" fill="#7a2408"/><path d="M30 48 Q46 28 62 30 L78 22 L68 36 Q76 40 72 46 Q58 40 48 48 Q38 56 30 48Z" fill="#ff7a3c"/><circle cx="70" cy="30" r="3" fill="#fff3c4"/><path d="M84 44 q10 4 6 12 q-8-2-10-8Z" fill="#ffb02e"/>',
  sprite: '<circle cx="50" cy="30" r="12" fill="#bff3ff"/><path d="M38 26 Q18 12 14 30 Q28 38 40 36Z M62 26 Q82 12 86 30 Q72 38 60 36Z" fill="#39c2d7" opacity=".85"/><path d="M42 44 Q50 62 58 44 L54 66 H46Z" fill="#0b6a80"/><circle cx="46" cy="29" r="2" fill="#083845"/><circle cx="54" cy="29" r="2" fill="#083845"/>',
  wave: '<path d="M6 52 Q22 30 40 44 Q56 56 72 40 Q86 28 96 40 L96 70 L6 70Z" fill="#0b6a80"/><path d="M6 44 Q24 24 42 36 Q58 47 74 32 Q88 20 96 30 L96 44 Q82 34 68 46 Q50 60 32 48 Q16 38 6 52Z" fill="#39c2d7"/><path d="M20 30 q6-8 14-4 M58 22 q6-8 14-4" stroke="#bff3ff" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  whale: '<path d="M12 44 Q30 22 62 24 Q88 26 92 40 L84 44 Q88 54 76 56 Q40 64 18 54 Q8 50 12 44Z" fill="#9adcf0" opacity=".92"/><path d="M24 52 Q48 60 78 52 Q60 66 36 62 Q24 58 24 52Z" fill="#e6fbff"/><circle cx="78" cy="38" r="3" fill="#083845"/><path d="M40 24 q-2-10-10-13 M50 23 q0-11-7-15" stroke="#bff3ff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  archer: '<path d="M62 8 Q34 35 62 64" stroke="#e8d9b0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M62 8 L62 64" stroke="#fff" stroke-width="1.6"/><path d="M26 36 H76 M76 36 l-10-6 M76 36 l-10 6" stroke="#ffd97a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="88" cy="16" r="7" fill="#f2ead2"/>',
  tree: '<path d="M46 70 L48 44 H52 L54 70Z" fill="#4a2f18"/><circle cx="50" cy="30" r="21" fill="#2e6b1e"/><circle cx="34" cy="40" r="13" fill="#3f8a2a"/><circle cx="66" cy="40" r="13" fill="#3f8a2a"/><circle cx="42" cy="24" r="3" fill="#ffb02e"/><circle cx="60" cy="34" r="3" fill="#ffb02e"/><circle cx="50" cy="44" r="3" fill="#ffd97a"/>',
  volley: '<path d="M20 62 L44 22 M44 62 L56 18 M68 62 L70 24" stroke="#7ed957" stroke-width="4" stroke-linecap="round"/><path d="M44 22 l-9 2 6 7Z M56 18 l-9 3 7 6Z M70 24 l-8 5 8 4Z" fill="#c9f2a8"/>',
  giant: '<circle cx="50" cy="18" r="11" fill="#8a6a42"/><path d="M34 66 L38 34 Q50 26 62 34 L66 66Z" fill="#5c4630"/><path d="M38 38 L20 54 M62 38 L80 54" stroke="#5c4630" stroke-width="9" stroke-linecap="round"/><path d="M40 12 q10-10 20 0 q-10-4-20 0Z" fill="#3f8a2a"/><circle cx="46" cy="17" r="2" fill="#1d3325"/><circle cx="54" cy="17" r="2" fill="#1d3325"/>',
  star: '<path d="M50 6 L59 30 L84 31 L64 46 L71 70 L50 56 L29 70 L36 46 L16 31 L41 30Z" fill="#ffd97a"/><circle cx="50" cy="40" r="7" fill="#fff6d8"/>',
  oracle: '<ellipse cx="50" cy="38" rx="30" ry="17" fill="#f2ead2"/><circle cx="50" cy="38" r="12" fill="#7a4fd0"/><circle cx="50" cy="38" r="5.5" fill="#1a0f2e"/><path d="M28 20 l-5-8 M50 16 V6 M72 20 l5-8" stroke="#c792ff" stroke-width="3.5" stroke-linecap="round"/>',
  phoenix: '<path d="M50 62 Q30 44 34 24 Q40 34 46 32 Q42 18 54 8 Q54 22 62 28 Q72 18 70 34 Q84 30 80 46 Q68 62 50 62Z" fill="#ff9a3c"/><path d="M50 58 Q40 46 44 32 Q50 40 54 34 Q62 44 56 54 Q53 58 50 58Z" fill="#ffd97a"/><path d="M38 62 q-8 6-16 4 M62 62 q8 6 16 4" stroke="#e8a63c" stroke-width="4" fill="none" stroke-linecap="round"/>',
  map: '<path d="M14 16 L38 10 L62 17 L86 11 V56 L62 62 L38 55 L14 61Z" fill="#e8d9b0"/><path d="M38 10 V55 M62 17 V62" stroke="#b39a5e" stroke-width="2.5"/><path d="M22 44 Q38 30 52 38 Q66 46 78 28" stroke="#7a4fd0" stroke-width="3" fill="none" stroke-dasharray="5 4"/><path d="M78 24 l6 8 M84 24 l-6 8" stroke="#c23b2a" stroke-width="3.5" stroke-linecap="round"/>',
  juggler: '<circle cx="50" cy="44" r="13" fill="#c792ff"/><path d="M40 34 Q50 20 60 34 L56 26 H44Z" fill="#ffd97a"/><circle cx="24" cy="18" r="7" fill="#ff7a3c"/><circle cx="50" cy="10" r="7" fill="#39c2d7"/><circle cx="76" cy="18" r="7" fill="#7ed957"/><path d="M28 26 Q38 40 42 48 M72 26 Q62 40 58 48" stroke="#f2ead2" stroke-width="3" fill="none" stroke-linecap="round"/>',
  mender: '<path d="M50 12 v44 M28 34 h44" stroke="#bff3ff" stroke-width="11" stroke-linecap="round"/><circle cx="50" cy="35" r="27" fill="none" stroke="#39c2d7" stroke-width="3.5" opacity=".7"/>',
  squire: '<path d="M50 10 L66 16 V36 Q66 54 50 63 Q34 54 34 36 V16Z" fill="#7ed957"/><path d="M50 17 L59 20 V36 Q59 48 50 55 Q41 48 41 36 V20Z" fill="#c9f2a8"/><path d="M50 24 v22 M41 33 h18" stroke="#1e4d14" stroke-width="4.5" stroke-linecap="round"/>',
  druid: '<path d="M50 66 V34" stroke="#4a2f18" stroke-width="6" stroke-linecap="round"/><path d="M50 40 Q30 40 24 22 Q44 24 50 40 M50 32 Q70 32 76 14 Q56 16 50 32" fill="#7ed957"/><circle cx="50" cy="16" r="7" fill="#ffd97a"/>',
  singer: '<circle cx="50" cy="26" r="11" fill="#bff3ff"/><path d="M38 44 Q50 34 62 44 L68 66 H32Z" fill="#0b6a80"/><path d="M66 20 q8-6 12 2 M70 30 q9-4 12 4" stroke="#ffd97a" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="80" cy="16" r="3.5" fill="#ffd97a"/><circle cx="84" cy="30" r="3.5" fill="#ffd97a"/>',
  serpent: '<path d="M14 58 Q30 34 48 48 Q66 62 78 38 Q84 26 92 30 L86 44 Q76 66 54 58 Q34 50 24 64Z" fill="#0b6a80"/><path d="M20 54 Q34 38 48 48 Q62 58 74 40" stroke="#39c2d7" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="88" cy="34" r="2.6" fill="#ffd97a"/><path d="M92 30 l8-4 M92 34 l8 1" stroke="#ff7d6b" stroke-width="2.4" stroke-linecap="round"/>',
  tortoise: '<path d="M18 56 Q20 30 50 28 Q80 30 82 56Z" fill="#2e6b1e"/><path d="M32 56 Q34 38 50 36 Q66 38 68 56Z" fill="#7ed957"/><path d="M50 36 V56 M36 44 H64" stroke="#1e4d14" stroke-width="3"/><circle cx="88" cy="50" r="7" fill="#8a6a42"/><path d="M28 56 v8 M70 56 v8" stroke="#5c4630" stroke-width="6" stroke-linecap="round"/><path d="M40 28 l4-9 5 8 M56 28 l5-8 4 9" fill="#c9f2a8"/>',
  seed: '<path d="M50 66 V40" stroke="#4a2f18" stroke-width="6" stroke-linecap="round"/><path d="M50 44 Q28 44 22 24 Q44 26 50 44 M50 36 Q72 36 78 16 Q56 18 50 36" fill="#7ed957"/><ellipse cx="50" cy="58" rx="9" ry="11" fill="#e8a63c"/><path d="M50 50 q4 6 0 14" stroke="#9a5a10" stroke-width="2.5" fill="none"/>',
  smith: '<path d="M28 56 h44 l-6 12 H34Z" fill="#8a93a6"/><path d="M62 14 L76 34 L66 40 L54 22Z" fill="#c7cedd"/><path d="M54 22 L40 46" stroke="#4a2f18" stroke-width="6" stroke-linecap="round"/><path d="M36 30 l-6-8 M30 42 H20 M44 24 l-2-10" stroke="#ffd97a" stroke-width="3" stroke-linecap="round"/>',
  comet: '<circle cx="68" cy="26" r="13" fill="#fff6d8"/><circle cx="68" cy="26" r="8" fill="#ffd97a"/><path d="M60 34 L14 62 M66 38 L28 66 M56 28 L10 44" stroke="#c792ff" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>',
};
const ART_MOTIF = {
  imp: 'flame', lance: 'blade', duellist: 'blade', blade: 'blade', hound: 'hound', knight: 'knight',
  dragon: 'dragon', sprite: 'sprite', mender: 'mender', wave: 'wave', whale: 'whale', archer: 'archer',
  squire: 'squire', warden: 'tree', volley: 'volley', giant: 'giant', druid: 'druid',
  juggler: 'juggler', rite: 'star', oracle: 'oracle', phoenix: 'phoenix', choir: 'star', map: 'map',
  singer: 'singer', serpent: 'serpent', tortoise: 'tortoise', seed: 'seed', smith: 'smith', comet: 'comet',
};

function hashCode(str) { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }

export function cardArt(def) {
  const suit = SUITS[def.suit];
  const h = hashCode(def.id);
  const stars = Array.from({ length: 14 }, (_, i) => {
    const x = (h >> (i % 12)) % 96 + 2;
    const y = ((h >> ((i + 5) % 12)) % 40) + 3;
    const r = (i % 3) * 0.55 + 0.7;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d8" opacity="${0.35 + (i % 4) * 0.16}"/>`;
  }).join('');
  const sunX = 22 + (h % 56);
  const motif = MOTIFS[ART_MOTIF[def.art] ?? 'star'];
  return `<svg viewBox="0 3 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky-${def.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.deep}"/><stop offset="0.62" stop-color="${suit.hue}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#120b1c"/></linearGradient></defs>
    <rect width="100" height="70" fill="url(#sky-${def.id})"/>
    ${stars}
    <circle cx="${sunX}" cy="17" r="10" fill="#fff3c4" opacity="0.9"/>
    <circle cx="${sunX}" cy="17" r="15" fill="#ffd97a" opacity="0.22"/>
    <path d="M0 56 Q26 44 50 54 Q76 64 100 50 L100 70 L0 70Z" fill="#0d0916" opacity="0.72"/>
    ${motif}
  </svg>`;
}

// One card face. `opts`: classes, data attrs, key hint, tilt for fan layouts.
export function cardHtml(inst, opts = {}) {
  const def = typeof inst === 'string' ? CARD_BY_ID[inst] : defOf(inst);
  const suit = SUITS[def.suit];
  const atk = typeof inst === 'string' ? def.atk : inst.atk;
  const hp = typeof inst === 'string' ? def.hp : inst.hp;
  const hurt = typeof inst !== 'string' && def.kind === 'creature' && hp < inst.maxHp;
  const KW_LABEL = { guard: 'GUARD', rush: 'RUSH', ward: 'WARD', lifesteal: 'LIFESTEAL' };
  const kw = def.keywords.map((k) =>
    `<span class="kw ${k}">${KW_LABEL[k] ?? k.toUpperCase()}</span>`).join('');
  const wardBubble = typeof inst !== 'string' && inst.ward
    ? '<span class="ward-bubble" title="Ward: the first damage to this creature is prevented">◍</span>' : '';
  const stats = def.kind === 'creature'
    ? `<span class="badge atk" title="Attack">⚔ ${atk}</span><span class="badge hp${hurt ? ' hurt' : ''}" title="Health">♥ ${hp}</span>`
    : `<span class="badge spell">✦ SPELL</span><span class="badge spell" title="${suit.name} suit">${suit.glyph}</span>`;
  const style = opts.tilt !== undefined ? ` style="--tilt:${opts.tilt}deg;--dip:${opts.dip ?? 0}px"` : '';
  return `<article class="card suit-${def.suit} ${opts.classes ?? ''}" ${opts.attrs ?? ''}${style}
      role="button" tabindex="-1" aria-label="${esc(def.name)}, ${suit.name}, cost ${def.cost}${def.kind === 'creature' ? `, attack ${atk}, health ${hp}` : ''}. ${esc(def.text)}">
    <span class="cost" title="Energy cost">${def.cost}</span>
    <div class="inner">
      <div class="cname">${esc(def.name)}</div>
      <div class="art">${cardArt(def)}</div>
      <div class="suitline"><span class="glyph">${suit.glyph}</span>${suit.name}
        <span class="gem" style="background:${RARITY_GEM[def.rarity]};color:${RARITY_GEM[def.rarity]}" title="${def.rarity}"></span>${kw}</div>
      <p class="ctext">${esc(def.text)}</p>
      <div class="stats">${stats}</div>
    </div>${wardBubble}${opts.key ? `<span class="key">${opts.key}</span>` : ''}</article>`;
}

function pips(side) {
  let out = '<span class="lab">ENERGY</span>';
  for (let i = 0; i < side.maxEnergy; i++) out += `<span class="pip${i < side.energy ? ' on' : ''}"></span>`;
  return `<div class="pips" aria-label="${side.energy} of ${side.maxEnergy} energy">${out}</div>`;
}

export function heroHtml(game, side, ui) {
  const s = game[side];
  const foe = side === 'ai';
  const targetable = foe && ui.selectedUid && legalTargets(game, 'player').hero && game.phase === 'play';
  return `<div class="hero ${foe ? 'foe' : ''} ${game.active === side && game.phase === 'play' ? 'active' : ''} ${targetable ? 'targetable' : ''}"
      ${foe ? 'data-action="attack-hero"' : ''} aria-label="${nameOf(game, side)}, ${s.life} life">
    <div class="portrait" aria-hidden="true">${foe ? game.rival.glyph : '♛'}</div>
    <div class="who"><div class="name">${nameOf(game, side)}</div>
      <div class="title">${foe ? game.rival.title : 'keeper of the gilded ember'}</div>
      ${pips(s)}</div>
    <div class="deckinfo">deck<br><b>${s.deck.length}</b><br>hand <b>${s.hand.length}</b></div>
    <div class="life ${s.life <= 8 ? 'low' : ''}"><div class="num">♥ ${s.life}</div><div class="lab">LIFE</div></div>
  </div>`;
}

function boardHtml(game, side, ui) {
  const cards = game[side].board.map((inst) => {
    const classes = [];
    if (side === 'player' && game.phase === 'play' && game.active === 'player' && !inst.exhausted && inst.atk > 0 && !ui.aiThinking) classes.push('ready');
    if (inst.uid === ui.selectedUid) classes.push('selected');
    if (side === 'ai' && ui.selectedUid && legalTargets(game, 'player').creatures.some((c) => c.uid === inst.uid)) classes.push('targetable');
    if (inst.exhausted && game.phase === 'play') classes.push('exhausted');
    if (inst.justPlayed) classes.push('just-played');
    if (ui.shakeUid === inst.uid) classes.push('shake');
    return cardHtml(inst, { classes: classes.join(' '), attrs: `data-action="board-card" data-side="${side}" data-uid="${inst.uid}"` });
  });
  const slots = Array.from({ length: Math.max(0, 5 - cards.length) }, () => '<div class="slot" aria-hidden="true"></div>');
  return [...cards, ...slots].join('');
}

function handHtml(game, ui) {
  const n = game.player.hand.length;
  return game.player.hand.map((inst, i) => {
    const def = defOf(inst);
    const mid = (n - 1) / 2;
    const tilt = (i - mid) * 3.4;
    const dip = Math.abs(i - mid) * 5;
    const afford = def.cost <= game.player.energy && game.active === 'player' && game.phase === 'play';
    return cardHtml(inst, {
      classes: afford ? '' : 'unaffordable',
      attrs: `data-action="hand-card" data-index="${i}"`,
      key: i + 1, tilt: tilt.toFixed(1), dip,
    });
  }).join('');
}

function oppHandHtml(game) {
  const n = game.ai.hand.length;
  const mid = (n - 1) / 2;
  return `<div class="opp-hand" aria-label="Rival holds ${n} cards">${game.ai.hand.map((_, i) =>
    `<div class="card-back" style="--tilt:${((i - mid) * 4).toFixed(1)}deg;--dip:${Math.abs(i - mid) * 3}px"></div>`).join('')}</div>`;
}

export function render(game, ui) {
  document.getElementById('opp-row').innerHTML = heroHtml(game, 'ai', ui) + oppHandHtml(game);
  document.getElementById('opp-board').innerHTML = boardHtml(game, 'ai', ui);
  document.getElementById('player-board').innerHTML = boardHtml(game, 'player', ui);
  document.getElementById('player-row').innerHTML =
    heroHtml(game, 'player', ui) + `<div class="hand" aria-label="Your hand">${handHtml(game, ui)}</div>`;

  const banner = document.getElementById('banner');
  if (game.phase === 'play') {
    const yours = game.active === 'player';
    banner.innerHTML = `Round ${game.turn} — ${yours ? 'Your Turn' : `${game.rival.short}’s Turn`}
      <span class="sub">${ui.hint ?? (yours
        ? (ui.selectedUid ? `Choose a target — a rival creature, or ${game.rival.short}.` : 'Play cards, then attack with glowing creatures.')
        : `${game.rival.name} is plotting…`)}</span>`;
  } else {
    banner.innerHTML = `Gilded Ember<span class="sub">${game.phase === 'title' ? '34 cards · 4 rivals · intent · relics · combos' : 'the duel is decided'}</span>`;
  }

  document.getElementById('scoreboard').innerHTML = `
    <div class="side"><div class="who">You</div><div class="big">♥ ${game.player.life}</div></div>
    <div class="vs">vs</div>
    <div class="side"><div class="who">${game.rival.short}</div><div class="big">♥ ${game.ai.life}</div></div>`;

  const intentEl = document.getElementById('intent');
  if (intentEl) {
    const intent = game.winner
      ? { kind: 'developing', label: '✦ THE DUEL IS DECIDED',
          detail: game.winner === 'player'
            ? 'Draft your relic, then face the next rival up the ladder.'
            : 'Your relics stay in your keeping for the rematch.' }
      : rivalIntent(game);
    const combo = game.player.combo ?? 0;
    const comboNote = game.player.kindled
      ? 'kindled — bonus energy banked'
      : combo === 2 ? 'one more action kindles +1 energy'
      : '3 actions in a turn kindle +1 energy';
    const relicChips = (game.relics ?? []).length
      ? game.relics.map((id) => `<span class="relic-chip" title="${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].glyph} ${esc(RELIC_BY_ID[id].name)}</span>`).join('')
      : '<span class="relic-none">none yet — beat a rival to draft 1 of 3</span>';
    intentEl.innerHTML = `<h2>⚠ Rival Intent · Next Turn</h2>
      <div class="intent-label ${intent.kind}">${esc(intent.label)}</div>
      <div class="intent-detail">${esc(intent.detail)}</div>
      <div class="combo-row"><span class="combo-chip${combo >= 2 ? ' hot' : ''}">COMBO ×${combo}</span>
        <span>${comboNote}</span></div>
      <div class="relic-row"><span class="relic-lab">◆ RELICS</span>${relicChips}</div>`;
  }

  const logEl = document.getElementById('log');
  logEl.innerHTML = game.log.slice(-26).map((e) => `<div class="entry ${e.kind}">${esc(e.text)}</div>`).join('');
  logEl.scrollTop = logEl.scrollHeight;

  const endBtn = document.getElementById('end-turn');
  endBtn.disabled = !(game.phase === 'play' && game.active === 'player' && !ui.aiThinking);
  endBtn.textContent = ui.aiThinking ? `${game.rival.short} plotting…` : 'End Turn ⏎';

  document.getElementById('status').textContent =
    `Round ${game.turn}. You ${game.player.life} life, ${game.rival.short} ${game.ai.life} life. ` +
    (game.log.length ? game.log[game.log.length - 1].text : '');

  renderOverlay(game, ui);
}

const TITLE_FAN = ['solstice-dragon', 'eclipse-duellist', 'glass-leviathan', 'oakheart-giant', 'gilded-phoenix'];

function rivalPicker(game, ui) {
  const beaten = ui.progress?.beaten ?? {};
  const chosen = ui.rivalId ?? game.rival.id;
  return `<div class="rival-row" role="group" aria-label="Choose your rival">${RIVALS.map((r) => `
    <button class="rival-card ${r.id === chosen ? 'chosen' : ''}" data-action="rival" data-id="${r.id}" aria-pressed="${r.id === chosen}">
      <span class="rival-glyph">${r.glyph}</span>
      <span class="rival-name">${r.name}</span>
      <span class="rival-meta">${r.tier} · ♥ ${r.life}${beaten[r.id] ? ' · 🕯 beaten' : ''}</span>
      <span class="rival-blurb">${r.blurb}</span>
    </button>`).join('')}</div>`;
}

function deckPicker(game, ui) {
  const chosen = ui.deckId ?? game.deckId;
  return `<div class="deck-row" role="group" aria-label="Choose your deck">${PLAYER_DECKS.map((d) => `
    <button class="deck-pill ${d.id === chosen ? 'chosen' : ''}" data-action="deck" data-id="${d.id}" title="${d.blurb}">${d.glyph} ${d.name}</button>`).join('')}
    <button class="deck-pill" data-action="collection">▦ Collection · ${CARDS.length} cards</button>
    <button class="deck-pill" data-action="relics">◆ Relics · ${RELICS.length}</button>
    <button class="deck-pill" data-action="daily">☀ Daily Duel</button></div>`;
}

function relicShelf(ui) {
  const owned = ui.progress?.relics ?? [];
  if (!owned.length) return '<p class="relic-shelf">◆ Beat a rival to draft <b>1 of 3 relics</b> — kept for every duel after.</p>';
  const chips = owned.map((id) => `<span class="relic-chip" title="${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].glyph} ${esc(RELIC_BY_ID[id].name)}</span>`).join('');
  return `<p class="relic-shelf">◆ Your relics (${owned.length}/${RELICS.length}): ${chips}</p>`;
}

function renderOverlay(game, ui) {
  const el = document.getElementById('overlay');
  if (game.phase === 'play') { el.innerHTML = ''; return; }
  if (game.phase === 'title' && ui.view === 'collection') {
    const filter = ui.filter ?? 'all';
    const shown = CARDS.filter((c) => filter === 'all' || c.suit === filter);
    const filters = ['all', ...Object.keys(SUITS)].map((f) =>
      `<button class="deck-pill ${filter === f ? 'chosen' : ''}" data-action="filter" data-id="${f}">${f === 'all' ? `All ${CARDS.length}` : `${SUITS[f].glyph} ${SUITS[f].name}`}</button>`).join('');
    el.innerHTML = `<div class="overlay"><div class="sheet collection-sheet">
      <div class="kicker">✦ the card collection ✦</div>
      <h1 class="small">34 CARDS · FOUR SUITS</h1>
      <p class="tag">Guard must be fought first · Rush strikes at once · Ward pops · Lifesteal drinks.</p>
      <div class="deck-row">${filters}<button class="deck-pill" data-action="back">← Back to the duel</button></div>
      <div class="collection-grid">${shown.map((c) => cardHtml(c.id)).join('')}</div>
    </div></div>`;
    return;
  }
  if (game.phase === 'title' && ui.view === 'relics') {
    const owned = new Set(ui.progress?.relics ?? []);
    el.innerHTML = `<div class="overlay"><div class="sheet collection-sheet">
      <div class="kicker">✦ relics of the ladder ✦</div>
      <h1 class="small">DRAFT 1 OF 3 · KEEP IT FOREVER</h1>
      <p class="tag">Beat a rival, choose one of three relics, and it bends every duel after — ${owned.size} of ${RELICS.length} collected.</p>
      <div class="deck-row"><button class="deck-pill" data-action="back">← Back to the duel</button></div>
      <div class="relic-grid">${RELICS.map((r) => `
        <div class="relic-card ${owned.has(r.id) ? 'owned' : ''}">
          <span class="relic-glyph">${r.glyph}</span>
          <span class="relic-name">${esc(r.name)}</span>
          <span class="relic-text">${esc(r.text)}</span>
          <span class="relic-state">${owned.has(r.id) ? '◆ in your keeping' : 'not yet drafted'}</span>
        </div>`).join('')}</div>
    </div></div>`;
    return;
  }
  if (game.phase === 'title') {
    const fan = TITLE_FAN.map((id, i) => {
      const mid = (TITLE_FAN.length - 1) / 2;
      return cardHtml(id, { tilt: ((i - mid) * 6).toFixed(1), dip: Math.abs(i - mid) * 9 });
    }).join('');
    const wins = ui.progress?.wins ?? 0;
    const losses = ui.progress?.losses ?? 0;
    el.innerHTML = `<div class="overlay"><div class="sheet">
      <div class="kicker">✦ a duelling card game ✦</div>
      <h1>GILDED EMBER</h1>
      <p class="tag">34 cards. Four rivals. Read their <b>intent</b>, kindle <b>combos</b>, draft <b>relics</b> between duels.${wins + losses ? ` Record: ${wins}W – ${losses}L.` : ''}</p>
      <div class="fan">${fan}</div>
      ${rivalPicker(game, ui)}
      ${deckPicker(game, ui)}
      ${relicShelf(ui)}
      <button class="btn" data-action="start">Begin the Duel</button>
      <p class="controls">Energy grows each round · <kbd>1</kbd>–<kbd>8</kbd> play a card · <kbd>Space</kbd> end turn · <kbd>R</kbd> new duel · <kbd>M</kbd> sound</p>
    </div></div>`;
    return;
  }
  const won = game.phase === 'win';
  const offer = won ? (ui.draftOffer ?? []) : [];
  const rung = RIVALS.findIndex((r) => r.id === game.rival.id);
  const nextRival = won && rung >= 0 && rung < RIVALS.length - 1 ? RIVALS[rung + 1] : null;
  const draftHtml = offer.length ? `
    <div class="draft">
      <div class="draft-head">◆ Draft a relic — pick 1 of 3, kept for every duel after</div>
      <div class="relic-grid draft-grid">${offer.map((id, i) => { const r = RELIC_BY_ID[id]; return `
        <button class="relic-card pick" data-action="relic-pick" data-id="${r.id}">
          <span class="relic-glyph">${r.glyph}</span>
          <span class="relic-name">${esc(r.name)}</span>
          <span class="relic-text">${esc(r.text)}</span>
          <span class="relic-state">press ${i + 1} or click to keep</span>
        </button>`; }).join('')}</div>
    </div>` : '';
  el.innerHTML = `<div class="overlay"><div class="sheet">
    <div class="kicker">${won ? '✦ the gilded cup is yours ✦' : '✦ the candles gutter out ✦'}</div>
    <h1 class="${won ? '' : 'loss'}">${won ? 'VICTORY' : 'DEFEAT'}</h1>
    <p class="tag">${won
      ? `${game.rival.name} bows, applauding through the smoke. Their candle is lit on the ladder.`
      : `${game.rival.short} keeps the cup — this time. The ember still glows for a rematch.`}</p>
    <div class="stats-row">
      <div class="stat"><div class="v">${game.turn}</div><div class="k">Rounds</div></div>
      <div class="stat"><div class="v">${game.player.cardsPlayed}</div><div class="k">Cards played</div></div>
      <div class="stat"><div class="v">${game.player.damageDealt}</div><div class="k">Damage dealt</div></div>
      <div class="stat"><div class="v">♥ ${Math.max(0, game.player.life)}</div><div class="k">Life left</div></div>
    </div>
    ${draftHtml}
    ${relicShelf(ui)}
    <div class="end-btns">
      <button class="btn" data-action="start">${won ? (offer.length ? 'Skip Draft · Duel Again' : 'Duel Again') : 'Demand a Rematch'}</button>
      ${nextRival ? `<button class="btn next" data-action="next-rival">Face ${esc(nextRival.short)} →</button>` : ''}
    </div>
    <p class="controls">Press <kbd>R</kbd> or <kbd>Enter</kbd> for a fresh shuffle · pick a new rival on the title screen</p>
  </div></div>`;
}

export function floatNumber(anchorEl, text, kind = '') {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-num ${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - 18}px`;
  el.style.top = `${rect.top + 6}px`;
  el.style.position = 'fixed';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function spawnEmbers(count = 26) {
  const host = document.getElementById('embers');
  if (!host || host.childElementCount) return;
  for (let i = 0; i < count; i++) {
    const d = document.createElement('span');
    d.className = 'ember-dot';
    const size = 3 + Math.random() * 6;
    d.style.width = d.style.height = `${size}px`;
    d.style.left = `${Math.random() * 100}vw`;
    d.style.bottom = '-12px';
    d.style.animationDuration = `${7 + Math.random() * 9}s`;
    d.style.animationDelay = `${-Math.random() * 12}s`;
    host.appendChild(d);
  }
}

export { hasKeyword };
