# gilded-ember-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/CherlyLucy/gilded-ember-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/CherlyLucy/gilded-ember-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gilded Ember** — a duelling card game against the Ashen Courtier, a very
smug rival who plays to win. Thirty life each, a 30-card deck each, and four
original suits: **Ember ▲** (rush creatures and direct damage), **Tide ≈**
(draw, healing, sturdy bodies), **Thorn ♣** (Guard creatures that must be
attacked first) and **Star ★** (energy tricks and board-wide blessings).
Every card name, suit, effect and piece of artwork is original to this game —
card art is layered SVG generated in code, sound is synthesized with
WebAudio, and there are zero external assets and zero network requests.

- **A real duel, not a demo** — energy starts at 3 and grows by one each
  round (cap 9), creatures rest a turn unless they have **Rush**, **Guard**
  creatures block every attack, spells resolve on the spot, hands cap at
  eight, boards at six, and an empty deck bites with escalating fatigue.
- **An honest AI** — the Courtier uses the same deck and energy curve, never
  sees your hand, times its board wipes and heals, takes favourable trades,
  chews through Guards with its cheapest sufficient attacker, and goes for
  the kill when it can see lethal. Its whole turn is animated play by play.
- **Readable at a glance** — big life totals, energy pips, attack/health
  badges, cost gems, rarity gems, keyword ribbons, a fanned hand with key
  hints, the rival's hand as card backs, and a running chronicle of the duel.
- **Feel** — a candle-lit felt table with drifting embers, card slam/shake
  animations, floating damage numbers, synthesized flips, hits and fanfares,
  full mouse + keyboard play, and win/loss screens with duel statistics.

## How to play

1. Click **Begin the Duel**. You move first with 3 energy and five cards.
2. Play cards from your hand by clicking them (or pressing `1`–`8`). The gold
   gem is the energy cost; ⚔ is attack, ♥ is health.
3. Click a glowing creature, then a rival creature — or the Courtier — to
   attack. Creatures deal damage to each other simultaneously.
4. Press **End Turn** (`Space`/`Enter`) and watch the Courtier answer.
5. Reduce the Courtier from 30 life to 0 before your own candles go out.
   `R` starts a fresh duel, `M` toggles sound, `Esc` cancels a selection.

## The card pool (22 cards, 30-card decks)

| Suit | Cards |
| --- | --- |
| Ember ▲ | Cinder Imp, Ash Duellist, Ember Lance, Forge Hound, Pyre Knight, Solstice Dragon |
| Tide ≈ | Tide Sprite, Harbour Mender, Undertow, Moonlit Archer, Glass Leviathan |
| Thorn ♣ | Briar Squire, Hedge Warden, Thorn Volley, Wildwood Druid, Oakheart Giant |
| Star ★ | Comet Juggler, Starlight Rite, Oracle of Dusk, Void Cartographer, Gilded Phoenix, Aurora Choir |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Plain HTML/CSS/ES modules under `game/` (`src/cards.js`, `src/engine.js`,
`src/ai.js`, `src/render.js`, `src/audio.js`, `src/shots.js`, `src/main.js`);
works offline from any static file server. `?seed=N` reproduces a shuffle,
and `?shot=start|play|win|loss&seed=1` freezes the deterministic tableaux
used for the screenshots.
