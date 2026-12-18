// Gilded Ember — the card pool. Every name, suit and effect is original to this game.
//
// Four suits, each with its own temperament:
//   Ember — aggression: rush creatures and direct damage.
//   Tide  — flow: card draw, healing and sturdy bodies.
//   Thorn — defence: Guard creatures that must be attacked first.
//   Star  — wonder: energy tricks and board-wide blessings.
//
// A card definition is plain data. `kind` is 'creature' (stays on the board and
// fights) or 'spell' (resolves the moment it is played). Keywords:
//   guard — enemy attackers must target a Guard creature before anything else.
//   rush  — may attack on the turn it is played (others wait a turn).
//   ward  — the first damage this creature would take is prevented; the
//           shield then pops (shown as a blue bubble on the card).
//   lifesteal — damage this creature deals also restores that much life to
//           its duellist (never above their starting life).
// `effect` is an on-play rider interpreted by the engine:
//   { type: 'damageHero', amount }   { type: 'healHero', amount }
//   { type: 'draw', amount }         { type: 'damageBoard', amount }  (enemy board)
//   { type: 'buffBoard', atk, hp }   { type: 'gainEnergy', amount }
//   { type: 'healBoard', amount }    { type: 'summon', defId }

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', hue: '#ff7a3c', deep: '#7a2408', motto: 'Strike first, glow after.' },
  tide:  { name: 'Tide',  glyph: '≈', hue: '#39c2d7', deep: '#0b4a5c', motto: 'Patience, then the flood.' },
  thorn: { name: 'Thorn', glyph: '♣', hue: '#7ed957', deep: '#1e4d14', motto: 'Every road here is guarded.' },
  star:  { name: 'Star',  glyph: '★', hue: '#c792ff', deep: '#3d1a66', motto: 'Wish carefully. Aim well.' },
};

export const CARDS = [
  // ---- Ember: the aggressive suit -------------------------------------------
  { id: 'cinder-imp',      name: 'Cinder Imp',      suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, rarity: 'common', keywords: ['rush'], art: 'imp',    text: 'Rush. Born mid-spark, already running.' },
  { id: 'ash-duellist',    name: 'Ash Duellist',    suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, rarity: 'common', keywords: [],       art: 'blade',  text: 'She fences with a lit match and wins.' },
  { id: 'ember-lance',     name: 'Ember Lance',     suit: 'ember', kind: 'spell',    cost: 2, rarity: 'common', keywords: [], art: 'lance', text: 'Deal 3 damage to the rival duellist.', effect: { type: 'damageHero', amount: 3 } },
  { id: 'forge-hound',     name: 'Forge Hound',     suit: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 3, rarity: 'rare',   keywords: ['rush'], art: 'hound',  text: 'Rush. Its bark arrives after the bite.' },
  { id: 'pyre-knight',     name: 'Pyre Knight',     suit: 'ember', kind: 'creature', cost: 5, atk: 6, hp: 5, rarity: 'epic',   keywords: [],       art: 'knight', text: 'On play: deal 2 damage to the rival.', effect: { type: 'damageHero', amount: 2 } },
  { id: 'solstice-dragon', name: 'Solstice Dragon', suit: 'ember', kind: 'creature', cost: 8, atk: 9, hp: 8, rarity: 'legend', keywords: ['rush'], art: 'dragon', text: 'Rush. The longest day, given wings.', effect: { type: 'damageBoard', amount: 2 } },

  // ---- Tide: the patient suit ------------------------------------------------
  { id: 'tide-sprite',     name: 'Tide Sprite',     suit: 'tide', kind: 'creature', cost: 1, atk: 1, hp: 3, rarity: 'common', keywords: [],        art: 'sprite', text: 'On play: draw a card.', effect: { type: 'draw', amount: 1 } },
  { id: 'harbour-mender',  name: 'Harbour Mender',  suit: 'tide', kind: 'creature', cost: 2, atk: 2, hp: 3, rarity: 'common', keywords: [],        art: 'mender', text: 'On play: restore 3 life.', effect: { type: 'healHero', amount: 3 } },
  { id: 'undertow', name: 'Undertow',        suit: 'tide', kind: 'spell',    cost: 3, rarity: 'rare',   keywords: [], art: 'wave',   text: 'Deal 2 damage to every rival creature.', effect: { type: 'damageBoard', amount: 2 } },
  { id: 'glass-leviathan', name: 'Glass Leviathan', suit: 'tide', kind: 'creature', cost: 6, atk: 5, hp: 9, rarity: 'epic',   keywords: ['guard'], art: 'whale',  text: 'Guard. You can see the storm inside it.' },
  { id: 'moonlit-archer',  name: 'Moonlit Archer',  suit: 'tide', kind: 'creature', cost: 4, atk: 5, hp: 3, rarity: 'rare',   keywords: [],        art: 'archer', text: 'Arrows that land like quiet rain.' },

  // ---- Thorn: the defensive suit ---------------------------------------------
  { id: 'briar-squire',    name: 'Briar Squire',    suit: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 2, rarity: 'common', keywords: ['guard'], art: 'squire', text: 'Guard. Small shield, enormous opinions.' },
  { id: 'hedge-warden',    name: 'Hedge Warden',    suit: 'thorn', kind: 'creature', cost: 3, atk: 2, hp: 6, rarity: 'common', keywords: ['guard'], art: 'warden', text: 'Guard. The hedge walks. Slowly. Toward you.' },
  { id: 'thorn-volley',    name: 'Thorn Volley',    suit: 'thorn', kind: 'spell',    cost: 2, rarity: 'common', keywords: [], art: 'volley', text: 'Deal 2 damage to the rival and draw a card.', effect: { type: 'damageHero', amount: 2 }, effect2: { type: 'draw', amount: 1 } },
  { id: 'oakheart-giant',  name: 'Oakheart Giant',  suit: 'thorn', kind: 'creature', cost: 7, atk: 7, hp: 9, rarity: 'legend', keywords: ['guard'], art: 'giant',  text: 'Guard. Older than the table. Older than the game.' },
  { id: 'wildwood-druid',  name: 'Wildwood Druid',  suit: 'thorn', kind: 'creature', cost: 4, atk: 3, hp: 5, rarity: 'rare',   keywords: [],        art: 'druid',  text: 'On play: your creatures gain +1/+1.', effect: { type: 'buffBoard', atk: 1, hp: 1 } },

  // ---- Star: the wondrous suit ------------------------------------------------
  { id: 'comet-juggler',   name: 'Comet Juggler',   suit: 'star', kind: 'creature', cost: 2, atk: 2, hp: 2, rarity: 'common', keywords: ['rush'], art: 'juggler', text: 'Rush. Drops nothing. Ever. Smugly.' },
  { id: 'starlight-rite',  name: 'Starlight Rite',  suit: 'star', kind: 'spell',    cost: 1, rarity: 'common', keywords: [], art: 'rite',   text: 'Gain 2 energy this turn.', effect: { type: 'gainEnergy', amount: 2 } },
  { id: 'oracle-of-dusk',  name: 'Oracle of Dusk',  suit: 'star', kind: 'creature', cost: 3, atk: 2, hp: 4, rarity: 'rare',   keywords: [],        art: 'oracle', text: 'On play: draw 2 cards.', effect: { type: 'draw', amount: 2 } },
  { id: 'gilded-phoenix',  name: 'Gilded Phoenix',  suit: 'star', kind: 'creature', cost: 6, atk: 6, hp: 6, rarity: 'epic',   keywords: ['rush'], art: 'phoenix', text: 'Rush. On play: restore 4 life.', effect: { type: 'healHero', amount: 4 } },
  { id: 'aurora-choir',    name: 'Aurora Choir',    suit: 'star', kind: 'spell',    cost: 4, rarity: 'epic',   keywords: [], art: 'choir',  text: 'Your creatures gain +2/+2.', effect: { type: 'buffBoard', atk: 2, hp: 2 } },
  { id: 'void-cartographer', name: 'Void Cartographer', suit: 'star', kind: 'creature', cost: 4, atk: 4, hp: 4, rarity: 'rare', keywords: [], art: 'map', text: 'Maps places that politely do not exist.' },
  // ---- Twelve more, added for the campaign ladder (34-card pool) -------------
  { id: 'spark-acolyte',   name: 'Spark Acolyte',   suit: 'ember', kind: 'creature', cost: 1, atk: 1, hp: 2, rarity: 'common', keywords: ['rush', 'lifesteal'], art: 'flame', text: 'Rush, Lifesteal. Every spark she steals comes home.' },
  { id: 'magma-brute',     name: 'Magma Brute',     suit: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4, rarity: 'rare',   keywords: ['ward'], art: 'giant', text: 'Ward. Obsidian skin over a furnace heart.' },
  { id: 'cinderfall',      name: 'Cinderfall',      suit: 'ember', kind: 'spell',    cost: 5, rarity: 'epic',   keywords: [], art: 'dragon', text: 'Deal 3 damage to every rival creature and 2 to the rival.', effect: { type: 'damageBoard', amount: 3 }, effect2: { type: 'damageHero', amount: 2 } },
  { id: 'mistral-singer',  name: 'Mistral Singer',  suit: 'tide',  kind: 'creature', cost: 3, atk: 2, hp: 4, rarity: 'rare',   keywords: [], art: 'singer', text: 'On play: restore 2 health to your creatures.', effect: { type: 'healBoard', amount: 2 } },
  { id: 'riptide-serpent', name: 'Riptide Serpent', suit: 'tide',  kind: 'creature', cost: 5, atk: 6, hp: 5, rarity: 'rare',   keywords: ['lifesteal'], art: 'serpent', text: 'Lifesteal. It drinks the tide and the duel alike.' },
  { id: 'moonpool',        name: 'Moonpool',        suit: 'tide',  kind: 'spell',    cost: 3, rarity: 'epic',   keywords: [], art: 'wave', text: 'Restore 5 life and draw a card.', effect: { type: 'healHero', amount: 5 }, effect2: { type: 'draw', amount: 1 } },
  { id: 'thornback-tortoise', name: 'Thornback Tortoise', suit: 'thorn', kind: 'creature', cost: 4, atk: 2, hp: 7, rarity: 'rare', keywords: ['guard', 'ward'], art: 'tortoise', text: 'Guard, Ward. A hedge that learned to walk.' },
  { id: 'seedmother',      name: 'Seedmother',      suit: 'thorn', kind: 'creature', cost: 4, atk: 3, hp: 4, rarity: 'epic',   keywords: [], art: 'seed', text: 'On play: summon a Briar Squire.', effect: { type: 'summon', defId: 'briar-squire' } },
  { id: 'grove-matriarch', name: 'Grove Matriarch', suit: 'thorn', kind: 'creature', cost: 6, atk: 5, hp: 8, rarity: 'epic',   keywords: ['guard'], art: 'tree', text: 'Guard. On play: restore 2 health to your creatures.', effect: { type: 'healBoard', amount: 2 } },
  { id: 'astral-smith',    name: 'Astral Smith',    suit: 'star',  kind: 'creature', cost: 2, atk: 2, hp: 3, rarity: 'common', keywords: ['ward'], art: 'smith', text: 'Ward. On play: gain 1 energy.', effect: { type: 'gainEnergy', amount: 1 } },
  { id: 'eclipse-duellist', name: 'Eclipse Duellist', suit: 'star', kind: 'creature', cost: 4, atk: 4, hp: 3, rarity: 'epic', keywords: ['ward', 'lifesteal'], art: 'oracle', text: 'Ward, Lifesteal. She fences in the dark between stars.' },
  { id: 'cometfall',       name: 'Cometfall',       suit: 'star',  kind: 'spell',    cost: 7, rarity: 'legend', keywords: [], art: 'comet', text: 'Deal 3 damage to every rival creature and draw a card.', effect: { type: 'damageBoard', amount: 3 }, effect2: { type: 'draw', amount: 1 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A plain 30-card deck spread across the 34-card pool's cost curve. The
// rival and player deck lists in rivals.js are suit-weighted versions of
// the same idea; this one is the neutral fallback.
export function deckList() {
  const sorted = [...CARDS].sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  return Array.from({ length: 30 }, (_, i) => sorted[Math.round((i * (sorted.length - 1)) / 29)].id);
}

export const RARITY_GEM = { common: '#b8c4ce', rare: '#4db8ff', epic: '#c792ff', legend: '#ffb02e' };
