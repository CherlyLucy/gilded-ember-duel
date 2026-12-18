// Gilded Ember — the campaign ladder and the deck lists.
//
// Four rivals, four temperaments. Each rival brings their own 30-card deck
// (built from the same 34-card pool, weighted toward their favoured suits),
// their own life total, and their own AI personality: how hard they push for
// the hero (aggression / faceBias), how much they value healing and Guards
// (caution / wall), and how eagerly they spend cards (threshold — the
// Novice holds back, the King does not). Beat a rival to light their candle
// on the title screen; every rival stays selectable for a free duel.
//
// You also choose your own deck: three 30-card lists from the same pool.

import { CARDS } from './cards.js';

// Build a 30-card deck from per-suit quotas. Within a suit we spread picks
// across the cost curve (cheap openers and late legends both show up), then
// add second copies of the cheapest cards if a quota outruns the suit.
export function buildDeck(quotas) {
  const ids = [];
  for (const [suit, quota] of Object.entries(quotas)) {
    const pool = CARDS.filter((c) => c.suit === suit).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    const picks = [];
    const unique = Math.min(quota, pool.length);
    for (let i = 0; i < unique; i++) {
      picks.push(pool[unique === 1 ? 0 : Math.round((i * (pool.length - 1)) / (unique - 1))].id);
    }
    let extra = 0;
    while (picks.length < quota) picks.push(pool[extra++ % pool.length].id);
    ids.push(...picks);
  }
  return ids.slice(0, 30);
}

export const PLAYER_DECKS = [
  {
    id: 'balanced', name: 'Balanced Court', glyph: '✦',
    blurb: 'All four suits, an even curve. The classic duel.',
    quotas: { ember: 8, tide: 7, thorn: 7, star: 8 },
  },
  {
    id: 'ember-rush', name: 'Ember Rush', glyph: '▲',
    blurb: 'Rush creatures and burn. Win fast or glow out.',
    quotas: { ember: 14, star: 7, tide: 5, thorn: 4 },
  },
  {
    id: 'thorn-bulwark', name: 'Thorn Bulwark', glyph: '♣',
    blurb: 'Guards, Wards and healing. Outlast everybody.',
    quotas: { thorn: 13, tide: 9, star: 5, ember: 3 },
  },
];

export const RIVALS = [
  {
    id: 'wren', name: 'Wren, Lantern Novice', short: 'Wren', glyph: '♟',
    title: 'first candle of the court', life: 24, tier: 'Novice',
    blurb: 'Tide & Thorn. Gentle, healing, still learning.',
    quotas: { tide: 10, thorn: 10, star: 5, ember: 5 },
    ai: { aggression: 0.55, caution: 1.25, wall: 1.1, threshold: 2.4, faceBias: -4 },
  },
  {
    id: 'courtier', name: 'The Ashen Courtier', short: 'Courtier', glyph: '♞',
    title: 'duellist of the ashen court', life: 30, tier: 'Courtier',
    blurb: 'All four suits. Smug, balanced, plays to win.',
    quotas: { ember: 8, tide: 7, thorn: 7, star: 8 },
    ai: { aggression: 1.0, caution: 1.0, wall: 1.0, threshold: 0.5, faceBias: 0 },
  },
  {
    id: 'vex', name: 'Madame Vex, Ember Duelist', short: 'Madame Vex', glyph: '♜',
    title: 'she duels at dawn, always', life: 32, tier: 'Duelist',
    blurb: 'Ember & Star. Rush, burn, relentless face damage.',
    quotas: { ember: 14, star: 8, tide: 4, thorn: 4 },
    ai: { aggression: 1.65, caution: 0.55, wall: 0.6, threshold: 0.25, faceBias: 4.5 },
  },
  {
    id: 'cinder-king', name: 'Old King Cinder', short: 'King Cinder', glyph: '♚',
    title: 'the last candle, still burning', life: 38, tier: 'Boss',
    blurb: 'Thorn & Ember. A wall of Guards behind 38 life.',
    quotas: { thorn: 12, ember: 10, tide: 4, star: 4 },
    ai: { aggression: 1.2, caution: 1.3, wall: 1.7, threshold: 0.15, faceBias: 1 },
  },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r]));
export const DECK_BY_ID = Object.fromEntries(PLAYER_DECKS.map((d) => [d.id, d]));

// The daily duel: same seed and rival for everyone, all day, from the date.
export function dailyDuel(date = new Date()) {
  const stamp = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return { seed: stamp, rivalId: RIVALS[stamp % RIVALS.length].id, stamp };
}
