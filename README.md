# gilded-ember-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/CherlyLucy/gilded-ember-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/CherlyLucy/gilded-ember-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gilded Ember** — a duelling card game up a candle-lit campaign ladder of
**four rivals**, each with their own deck, life total and AI personality:
**Wren, Lantern Novice** (♥24, gentle Tide/Thorn), **The Ashen Courtier**
(♥30, balanced and smug), **Madame Vex, Ember Duelist** (♥32, relentless
face damage) and **Old King Cinder** (♥38, a Guard-stacking boss). You bring
30 life and one of **three decks** (Balanced Court, Ember Rush, Thorn
Bulwark) built from a **34-card pool** across four original suits:
**Ember ▲** (rush creatures and direct damage), **Tide ≈** (draw, healing,
sturdy bodies), **Thorn ♣** (Guard creatures that must be attacked first)
and **Star ★** (energy tricks and board-wide blessings). Every card name,
suit, effect and piece of artwork is original to this game — card art is
layered SVG generated in code, sound is synthesized with WebAudio, and there
are zero external assets and zero network requests.

- **A real duel, not a demo** — energy starts at 3 and grows by one each
  round (cap 9), creatures rest a turn unless they have **Rush**, **Guard**
  creatures block every attack, **Ward** pops to prevent the first hit a
  creature would take, **Lifesteal** restores life as it deals damage,
  spells resolve on the spot (board wipes, summons, board mends), hands cap
  at eight, boards at six, and an empty deck bites with escalating fatigue.
- **Four honest AIs, telegraphed** — every rival uses the same energy curve
  and never sees your hand, but Wren holds cards back and heals, the
  Courtier trades and times its wipes, Vex races your hero, and the King
  walls up behind Guards. Each times board wipes and heals, chews through
  Guards with its cheapest sufficient attacker, pops Wards cheaply, and goes
  for the kill when it can see lethal. Its whole turn is animated play by
  play — and during your turn the **Rival Intent** panel previews its next
  swing from the board alone (simulated through your Guards and their Wards:
  *FACE RUSH*, *BREAKTHROUGH ♥9 incoming*, *HELD BY YOUR GUARD*, or
  *☠ LETHAL NEXT TURN*), with next turn's energy and unseen-card count. It
  never peeks at the rival's hand, so planning around it is a real decision:
  trade now, wall up, or race.
- **Combos** — three actions in one turn (plays + attacks, counted live as
  **COMBO ×N**) kindle **+1 energy**, once per turn, for either duellist.
- **Campaign + relic draft + collection + daily** — beat a rival to light
  their candle *and* **draft 1 of 3 relics** from a pool of **nine**
  (Ember Heart +4 life, Lantern Oil 4 starting energy, Star Compass a sixth
  opening card, Tide Chalice, Thorn Crown, Ward Locket, Cinder Banner, Moon
  Fang, Gilded Purse), kept in localStorage and bending every duel after;
  then face the next rival up the ladder. Browse all 34 cards or all 9
  relics in their galleries, or take the seeded **Daily Duel** — same seed
  and rival for everyone, all day.
- **Readable at a glance** — big life totals, energy pips, attack/health
  badges, cost gems, rarity gems, keyword ribbons, Ward bubbles, the intent
  panel, combo counter and relic chips, a fanned hand with key hints, the
  rival's hand as card backs, and a running chronicle of the duel.
- **Feel** — a candle-lit felt table with drifting embers, card slam/shake
  animations, floating damage numbers, synthesized flips, hits and fanfares,
  full mouse + keyboard play, and win/loss screens with duel statistics.

## How to play

1. Pick a rival and a deck on the title screen, then click **Begin the Duel**.
   You move first with 3 energy and five cards.
2. Play cards from your hand by clicking them (or pressing `1`–`8`). The gold
   gem is the energy cost; ⚔ is attack, ♥ is health.
3. Click a glowing creature, then a rival creature — or the rival — to
   attack. Creatures deal damage to each other simultaneously.
4. Read the **Rival Intent** panel before you commit: it simulates the
   rival's next swing through your Guards. Three actions kindle a combo.
5. Press **End Turn** (`Space`/`Enter`) and watch the rival answer.
6. Reduce the rival to 0 life before your own candles go out — then draft
   1 of 3 relics (`1`–`3` or click) and face the next rival.
   `R` starts a fresh duel, `M` toggles sound, `Esc` cancels a selection.

## The card pool (34 cards, 30-card decks)

| Suit | Cards |
| --- | --- |
| Ember ▲ | Cinder Imp, Spark Acolyte, Ash Duellist, Ember Lance, Forge Hound, Magma Brute, Cinderfall, Pyre Knight, Solstice Dragon |
| Tide ≈ | Tide Sprite, Harbour Mender, Mistral Singer, Moonpool, Undertow, Moonlit Archer, Riptide Serpent, Glass Leviathan |
| Thorn ♣ | Briar Squire, Thorn Volley, Hedge Warden, Seedmother, Thornback Tortoise, Wildwood Druid, Grove Matriarch, Oakheart Giant |
| Star ★ | Starlight Rite, Astral Smith, Comet Juggler, Oracle of Dusk, Eclipse Duellist, Aurora Choir, Void Cartographer, Gilded Phoenix, Cometfall |

Keywords: **Guard** (must be attacked first), **Rush** (attacks the turn it
arrives), **Ward** (first damage prevented, shield pops), **Lifesteal**
(damage dealt restores your life).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Plain HTML/CSS/ES modules under `game/` (`src/cards.js`, `src/rivals.js`,
`src/relics.js`, `src/engine.js`, `src/ai.js`, `src/render.js`,
`src/audio.js`, `src/shots.js`, `src/main.js`); works offline from any
static file server. The pure engine/AI/relic modules are exercised headlessly
(full AI-vs-AI simulations against all four rivals, every relic hook, combo
and intent cases) by the test script kept beside this entry.
`?seed=N` reproduces a shuffle, `?rival=vex&deck=ember-rush` preselects a
ladder rung and deck, `?view=collection` opens the gallery, and
`?shot=start|play|win|loss&seed=1` freezes the deterministic tableaux used
for the screenshots.
