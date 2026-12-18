// Gilded Ember — relics. Beat a rival and you draft one relic from a choice
// of three; it is kept (localStorage, see main.js) and bends every duel after
// it. Nine relics, each a small permanent rule the engine actually enforces
// (see the relic hooks in engine.js) — no cosmetic-only trinkets.

export const RELICS = [
  { id: 'ember-heart',  name: 'Ember Heart',  glyph: '♥', text: 'Start every duel with +4 life (34).' },
  { id: 'lantern-oil',  name: 'Lantern Oil',  glyph: '✦', text: 'Start every duel with 4 energy instead of 3.' },
  { id: 'star-compass', name: 'Star Compass', glyph: '★', text: 'Draw one extra opening card (6 in hand).' },
  { id: 'tide-chalice', name: 'Tide Chalice', glyph: '≈', text: 'Restore 1 life at the start of each of your turns.' },
  { id: 'thorn-crown',  name: 'Thorn Crown',  glyph: '♣', text: 'Guard creatures you play gain +0/+2.' },
  { id: 'ward-locket',  name: 'Ward Locket',  glyph: '◍', text: 'The first creature you play each duel gains Ward.' },
  { id: 'cinder-banner', name: 'Cinder Banner', glyph: '▲', text: 'Rush creatures you play gain +1 attack.' },
  { id: 'moon-fang',    name: 'Moon Fang',    glyph: '☾', text: 'Lifesteal restores 1 extra life.' },
  { id: 'gilded-purse', name: 'Gilded Purse', glyph: '♦', text: 'A kindled combo grants +2 energy instead of +1.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// The draft after beating `rivalId`: three distinct relics you do not own
// yet, chosen deterministically from the rival and how many you already hold
// (so the offer is stable if you reload the victory screen).
export function draftOffer(ownedIds = [], rivalId = '') {
  const owned = new Set(ownedIds);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  if (pool.length <= 3) return pool.map((r) => r.id);
  let h = 7;
  for (const ch of `${rivalId}:${owned.size}`) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const start = Math.abs(h) % pool.length;
  const step = 1 + (Math.abs(h >> 3) % (pool.length - 1));
  const offer = [];
  for (let i = 0; offer.length < 3 && i < pool.length * 2; i++) {
    const pick = pool[(start + i * step) % pool.length];
    if (!offer.includes(pick.id)) offer.push(pick.id);
  }
  return offer;
}
