# SIGNAL 07: THE LUMEN MYSTERY

An original 2D pixel-art science-fiction mystery built from scratch as a playable
browser game. Explore the abandoned Lumen Network research station, restore its
damaged biological signals, and discover what "THE SILENCE" really was.

**Find the signal. Restore the truth.**

**v4.0 "SUDO Protocol" update:** PIP speaks its lines aloud in a robotic voice,
annotates its mood above the world and reacts with expressive eye/brow/fin
animation. The station now runs a thirty-challenge simulation archive (five or
six missions each), pays SUDO points based on speed, accuracy and progress,
scatters gems through the decks, and opens a requisitions shop for skins, PIP
chassis, crew outfits and station upgrades. Transmission Mode has been removed.


![SIGNAL 07 title screen](docs/media/title.png)

## Play

**Play online:** [odilovbj.github.io/signal-07](https://odilovbj.github.io/signal-07/)

Or run locally:

```bash
npm start
# open http://localhost:4173
```

The live build is hosted on GitHub Pages from the `main` branch root. Every push
to `main` rebuilds it; `.nojekyll` keeps the ES module layout untouched.


No build step, no runtime dependencies. Serving over HTTP is required because the
game is built from ES modules. Any static file server works. The game is designed
for a desktop browser with a keyboard and mouse; touch controls are not included.

### Controls

| Action | Keys |
| --- | --- |
| Move | `W A S D` / arrow keys |
| Interact / confirm | `E` / `Enter` |
| Hurry | hold `Shift` |
| Puzzle filter / secondary action | `Space` |
| Lock / commit in a puzzle | `E` |
| Play loop (rhythm puzzle) | `P` |
| Clear locks (pulse puzzle) | `R` |
| PIP hint | `H` |
| Journal | `Tab` |
| Pause | `Esc` |
| Menus | arrows + `E`, or mouse |
| Challenge archive / shop | `Esc` → CHALLENGE ARCHIVE / REQUISITIONS, or from the title menu |

## What is in the game

- **Three complete missions** with distinct interactive signal puzzles:
  1. *THE FIRST PULSE* — tune a phase gate, filter noise and lock three evenly
     spaced bursts to prove the signal is a repeating message.
  2. *BENEATH THE NOISE* — isolate a buried carrier with a band filter and align
     two recordings until their phase coincides.
  3. *THE MISSING RHYTHM* — reconstruct a damaged beat pattern from archive
     evidence, hear the loop, and repair it.
- **A finale** at the Lumen Core with a real, recorded decision and two endings.
- **The First Resonance:** solving a signal is a station-wide event — the room
  dims, rings of light spread from the terminal, the score ducks under a sub-heavy
  bloom, and the station stays "awake" afterwards. The first restoration also
  surfaces an unknown transmission dated seventeen years ago: **“WE HEARD YOU.”**
- **Signal Memory:** the journal's SIGNALS tab stores each restored waveform —
  four bursts, a shared carrier, and the 2 · 3 · 3 loop — and links them into one
  phrase as the investigation progresses.
- **The Lumen Network:** a NETWORK journal tab with eight facilities, story-gated
  travel, a current-location marker, active-survey marker, sealed-location hints
  and two new remote decks — **The Biosphere** and **The Observatory**. A
  **LUMEN NETWORK** title-screen entry previews the map and saved progress before
  a run starts.
- **Repeatable field investigations:** a JOBS board with four investigation
  categories, deterministic targets and difficulty, seeded pulse surveys, and
  research XP/credits awarded exactly once. Accepted work survives refresh.
- **The thirty-challenge archive:** a Challenge Hub terminal on Deck 2 — or
  CHALLENGE ARCHIVE on the title and pause menus — opens thirty simulation decks
  (five or six missions each, 160 runs total). Every deck mixes all three puzzle
  kinds, and every mission carries its own parameters, so the archive ramps from
  three locks and two bands to five locks, three bands and twelve-step loops.
  The hub opens focused on your next mission, and clearing a run chains straight
  into the next one, crossing into the next deck automatically.
- **Random gem pickups:** gems spawn in the decks over time as small violet
  crystals with a light halo. Walk over one to collect it; rare gems are worth
  three. The Gem Resonator upgrade doubles spawn frequency.
- **SUDO Requisitions shop:** spend gems and SUDO on six field outfits, five PIP
  chassis skins, four recruitable crew characters and four station upgrades.
  Purchases equip instantly and all of it persists in the save.
- **Research progression:** levels every 80 XP, credits, a scanner upgrade that
  starts surveys filtered, recovered transmission fragments and five persistent
  achievements.

- **A designed sound language:** layered, spatial SFX for tuning, locking,
  filtering, phase alignment, beats, restoration and discoveries, plus per-room
  ambience beds and random distant station life. All synthesized, no audio files.
- **Three-tier PIP hints:** observations first, then direction, then explicit
  reasoning — both in the field and live inside each puzzle terminal, with a
  visible `HINT n/3` indicator.
- **A connected network** of eight hand-authored rooms: the six Station 07 decks
  plus the remote Biosphere and Observatory.
- **PIP**, a floating companion with mood states, a synthesized robotic voice,
  world-space mood annotations, expressive eye/brow/fin reactions, contextual
  hints and dialogue — never a chatbot, always an in-world character.
- **An evidence archive** of nine records, a station map, signal memory, research
  archive and objective tracking in one field journal.
- **Versioned autosave** with corrupted-save handling and a working Continue.
- **Procedural art and audio**: one palette, hand-built sprite animation, animated
  monitors, lights, particles, original synthesized score and effects.
- **Accessibility**: reduced motion, screen-shake toggle, text speed, high
  contrast UI, interaction highlights and independent volume sliders.

## Challenge Hub, SUDO and gems

On Deck 2, the **CHALLENGE HUB** terminal (and the **REQUISITIONS** terminal
beside it) run the post-story economy:

- **30 challenges**, grouped PROTOCOL → DECK ONE → DECK TWO → DEEP ARCHIVE →
  CORE → FINAL FRONTIER. Every deck holds 5 missions; the six-mission final
  decks are longer.
- Every deck cycles through **all three terminal puzzles**, and each mission has
  its own setup: pulse locks climb 3 → 5 with tighter gap tolerance, phase
  comparison goes from two bands to three with the clean band shuffled and the
  required coincidence rising 86% → 95%, and rhythm loops grow 8 → 12 steps and
  3 → 5 beats with fewer surviving beats.
- Missions unlock in order. The hub opens on the next mission with `E · START
  NEXT`, and `E` launches the real puzzle terminal, not a menu mock-up.
- **Automatic campaign chain:** finishing a mission queues the next run, and
  finishing a deck launches mission 1 of the next deck without a trip back to
  the hub. `Esc` inside a puzzle stops the chain.
- **SUDO payout** = base value + speed bonus (decays over the run) + accuracy
  bonus (3-star run) + star bonus + first-clear bonus. Deck completion adds a
  large bonus. The SUDO Amplifier upgrade adds 25%.
- **Gems** drop at random from missions and spawn as collectable crystals in
  rooms; rare crystals are worth three. Gems buy permanent skins and crew.
- Purchases apply immediately: the player sprite, PIP chassis and station
  upgrades are all live in the world.

| | |
| --- | --- |
| ![Operations hub](docs/media/ops.png) | ![Pulse puzzle](docs/media/pulse.png) |
| ![Phase comparison](docs/media/compare.png) | ![Rhythm reconstruction](docs/media/rhythm.png) |
| ![Field journal](docs/media/journal.png) | ![The core decision](docs/media/ending.png) |
| ![The First Resonance](docs/media/resonance.png) | ![Signal memory archive](docs/media/signals.png) |
| ![Three-tier PIP hint](docs/media/hint.png) | ![Lumen Network](docs/media/network.png) |
| ![Network preview](docs/media/network-preview.png) | ![The Observatory](docs/media/observatory.png) |
| ![Investigation board](docs/media/jobs.png) | |

## Technology

- Vanilla JavaScript (ES modules), HTML5 Canvas 2D, WebAudio.
- No frameworks, no external assets, no network services.
- Fixed 384×216 internal resolution, nearest-neighbour integer scaling,
  16 px tiles, 14×22 player sprite.
- Fixed 60 Hz gameplay updates, interpolated camera, dirty-free immediate mode
  canvas rendering tuned for a small pixel surface.

## Project structure

```
index.html                 entry point
server.mjs                 zero-dependency static server
src/
  main.js                  app shell, scene routing, scaling, error recovery
  core/                    loop, input, audio, save, settings, RNG
  art/                     palette, 5×7 bitmap font, pixel primitives
  game/
    game.js                playable scene, missions, interaction, persistence
    room.js                deck renderer + collision
    rooms/                 eight authored deck definitions
    player.js, pip.js      animated characters
    props.js               procedural station furniture and machines
    dialogue.js, hud.js    in-world narrative UI
    puzzles/               pulse, compare, rhythm + terminal chrome
    screens/               title, settings, info, journal, discovery, ending,
                           shop, challenges
  data/script.js           story, evidence, flavour text
  data/signals.js          signal-memory records derived from progress
  data/network.js          facilities, unlocks, research, achievements
  data/investigations.js   deterministic repeatable field work
tests/unit/                save, settings, missions, signals, network, puzzles
tests/e2e/                 browser smoke, UI, playthrough, network contracts
tools/check.mjs            static project check
docs/                      design, elevation plan, architecture, QA, changelog, licenses
```

## Testing

```bash
npm test             # 46 unit tests (Node)
npm run check        # syntax + import + asset checks
npm run test:e2e     # 28 UI + 19 playthrough + 13 network checks in Chromium

npm run test:e2e:ui  # UI flows only
npm run test:e2e:network  # travel, jobs, rewards and persistence
```

The e2e suite uses `playwright-core` as a dev dependency and a locally cached
Chromium. Set `CHROME_PATH` if your browser lives elsewhere.

QA is not decorative: the playthrough test actually solves every puzzle with
keyboard input, reaches the ending, then reloads and continues the save.

## Save data

Progress is stored under `signal07.save.v1`, preferences under
`signal07.settings.v1`. Saves are versioned, validated and clamped; inconsistent
records are rejected rather than loaded into a soft-locked state.

## A note on the science

The game draws on real ideas — biological rhythms, periodicity, signal-to-noise
ratios, phase, synchronization — and explains them through play. The Lumen
Network, its core, and its reconstruction terminals are explicitly fictional
science-fiction technology, not claims about real laboratories.

## Credits and licensing

All code, art, music and sound in this repository are original work created for
this project. Art is generated procedurally at runtime from one palette; audio is
synthesized in the browser. No third-party game assets are used. See
`docs/ASSET-LICENSES.md` and `LICENSE`.
