# Changelog

## 4.1.1 — "Machine Register"

PIP stops sounding like a person reading a line.

### Changed
- **Robot voice.** The platform voice runs at a much lower pitch and a flat
  cadence, and now carries a machine layer underneath it: a stepped carrier per
  word, a low chassis buzz with ring modulation, and intercom keying clicks.
- **Formant fallback rebuilt** as a syllable machine: consonants get their own
  noise bursts (sibilants, plosives, fricatives, nasals), vowels get hard-gated
  formant tones on a stepped semitone grid, and a filtered hum runs under the
  line. Pitch never glides, so it reads as hardware rather than a human murmur.

## 4.1.0 — "Chain Protocol"

The voice and challenge-flow pass.

### Fixed
- **PIP now actually speaks.** Page entry never called the voice, so only typing
  blips played. Every PIP page is spoken, the audio context is unlocked first,
  and a 500 ms watchdog swaps to the synthesized formant voice if a platform
  utterance never starts. `TEST PIP VOICE` in settings speaks a sample line.

### Changed
- **Mission variety:** every deck cycles pulse, phase comparison and rhythm, and
  every mission carries its own parameters. Locks climb 3 → 5 with tighter
  tolerance; comparison goes 2 → 3 bands with the clean band shuffled and the
  required coincidence rising 86% → 95%; loops grow 8 → 12 steps and 3 → 5
  beats with fewer surviving beats.
- **Hub flow:** the archive opens focused on the next mission (`E · START NEXT`)
  and the title and pause entries work even without a save.
- **Automatic chain:** finishing a run queues the next mission, and clearing a
  deck launches mission 1 of the next deck. `Esc` stops the chain.
- Mission rows now show their setup (`PULSE 5`, `PHASE 3B`, `LOOP 12S`) and the
  detail pane shows the full brief; the header carries a campaign progress bar.

## 4.0.0 — "SUDO Protocol"

The economy and voice pass.

### Added
- **PIP speaks its lines aloud**: the platform speech synthesiser is driven at a
  low pitch and machine cadence, with a synthesized formant fallback that reads
  word rhythm when no system voice is installed. A `PIP ROBOT VOICE` toggle sits
  in settings and every line stops cleanly on page change or scene exit.
- **Challenge Hub**: thirty decks of five or six missions (160 runs) with
  sequential deck and mission unlocks, star ratings, best times and clear
  progress. Missions launch the real puzzle terminals from the hub screen.
- **SUDO payouts** from base value, speed, accuracy, stars and first clear, plus
  a deck-completion bonus and a 25% amplifier upgrade.
- **Gems**: random mission drops and collectable crystals that spawn in rooms,
  persist their spawn timers, and occasionally appear rare (worth three).
- **Requisitions shop**: skins, PIP chassis, crew outfits and upgrades, bought
  with gems and SUDO, equipped immediately and persisted.
- **Notes and emotions**: world annotations for SUDO, gems, deck clears and
  shop purchases, with proud/excited/surprised PIP reactions.

### Removed
- Transmission Mode, its scene, title entry, keys, tests and documentation.

## 3.4.0 — "PIP Alive"

The companion-performance pass.

### Added
- **Synthesized PIP voice** during typewriter dialogue: a low square-wave
  vocoder blip with a band-pass formant, per-syllable pitch steps and tiny digital
  consonant clicks. Pitch changes by mood; respects SFX volume and mute.
- **In-world PIP annotations**: a compact `PIP · CURIOUS/THINKING/CONCERNED/...`
  status tag above PIP with a speech tail and animated speaking waveform.
- **Emotion animation**: mood-specific eyes and brows for curious, thinking,
  surprised, worried and happy states; head tilt, faster fin motion while
  speaking and side sound-wave ticks.
- Floating question/exclamation marks, worry pixels and pixel musical notes above
  PIP during reactions.
- PIP annotations hide during mission banners, room cards and menus to prevent
  UI collisions.

### Changed
- Dialogue speaker type sounds are replaced by PIP voice chirps for PIP lines;
  other speakers retain terminal typing.
- Version bumped to 3.4.0.

No save or gameplay changes.

## 3.3.3 — "Native Capture"

The final presentation-clarity pass.

### Changed
- Presentation scenes 2–5 now use **full-width game captures** instead of cropped
  windows. At the game's native 3× pixel density the screenshots are displayed
  at 1:1, so HUD and game text stay sharp.
- Headings and captions live in fully opaque letterbox bars above and below the
  capture, eliminating ghosted HUD text and overlap.
- Presentation controls remain one clean row.
- Version/cache key bumped to 3.3.3.

No gameplay or save changes.

## 3.3.2 — "Readable Transmission"

A presentation-layout pass.

### Changed
- Presentation scenes 2–5 now use bright, framed gameplay windows beside a
  dedicated text column instead of dimmed full-screen captures. The actual game
  UI is visible without the text fighting it.
- Long headings and labels shortened so they fit their columns without clipping.
- Presentation footer reduced to one clean row: progress, AUTO/AUDIO, NOTES,
  PREV, NEXT, EXIT. No competing help line.
- Title save record moved to the open top-left strip, clear of the logo,
  tagline, menu, station art and bottom buttons.
- Version/cache key bumped to 3.3.2.

No gameplay or save changes.

## 3.3.1 — "Clear Readout"

A layout-only polish pass before judging.

### Changed
- Title save record moved to the open top-left strip; it no longer crosses the
  logo, subtitle, tagline, station art or bottom controls.
- Title menu shifted up, transmission button enlarged and given clean line
  spacing; audio hint moved into its own right-side line.
- Transmission Mode footer rebuilt as two distinct rows: large click targets
  (`NOTES / PREV / NEXT / EXIT`) and a separate keyboard-help row.
- Presentation gaps and overlays tightened for scene readability.
- Version/cache key bumped to 3.3.1.

No gameplay or save changes.

## 3.3.0 — "Live Transmission"

The interactive presentation pass.

### Added
- **Playable scene 4 demo**: press `E` in the gameplay scene to launch the actual
  L-07 pulse-survey mechanic inside Transmission Mode. Sweep, filter, lock three
  peaks, use hints, then return to the presentation with `Esc`. It never touches
  the story save.
- A clear `LIVE PLAYABLE DEMO · ACTUAL GAME MECHANIC` banner and a prominent
  `E · PLAY LIVE SIGNAL DEMO` prompt.
- Presentation tests now cover six scenes, presenter notes, entering/exiting the
  live demo and returning to title.

### Changed
- The title footer was re-laid out: save record moved above the menu, audio hint
  to the right, transmission button given its own clear row. No more overlapping
  text.
- Version bumped to 3.3.0 and cache key updated.
- UI suite expanded to 35 checks.

All suites green: 36 unit, 35 UI, 19 playthrough, 13 network, static check.

## 3.2.0 — "Transmission Mode"


The live judge-facing presentation sprint.

### Added
- **TRANSMISSION MODE** at the bottom of the title screen: a distinctive,
  clickable terminal button with animated signal bars and the label
  `3-MINUTE PROJECT PRESENTATION`.
- **Six-scene in-engine presentation** lasting ~180 seconds:
  incoming transmission, why science should be experiential, the Lumen Network
  and PIP, real gameplay captures, replayability, and the final restored signal.
- Uses actual captures from Station 07, the Biosphere, the Observatory, the pulse
  survey, PIP hints, the First Resonance, the network map, JOBS and SIGNAL memory.
- Presenter notes, auto/manual advance, prev/next, restart, mute, fullscreen,
  scene progress and clean title return.
- Keyboard controls: `T` start, arrows/Space scenes, `N` notes, `O` auto, `M`
  mute, `F` fullscreen, `R` restart, `Esc` exit. Mouse controls for
  prev/next/notes/exit.
- Presentation never reads or writes the story save.

### Changed
- Version bumped to 3.2.0; main-module cache key updated.
- UI suite expanded to 32 checks including all six presentation scenes.

All suites green: 36 unit, 32 UI, 19 playthrough, 13 network, static check.

## 3.0.1 — "Open Network"


A visibility and cache pass so the expansion is obvious before the first room.

### Added
- **LUMEN NETWORK** entry on the title screen opens a read-only network overview
  built from the current save: eight facilities, sealed/unlocked status, current
  location, research level/XP/credits, evidence, restored signals, field work and
  achievement count. With no save it explains how to begin.
- UI coverage for opening and returning from the title preview.
- `src/main.js?v=3.0.1` cache-busting entry to reduce stale-module confusion.

### Changed
- Title tagline now reads **FIND THE SIGNAL. RESTORE THE NETWORK.**
- Version bumped to 3.0.1; screenshots refreshed. All suites green.

## 3.0.0 — "The Infinite Frontier"


The first living-network expansion: new facilities, travel, repeatable field
investigations, research progression, remote records and persistent achievements.

### Added
- **The Biosphere** and **The Observatory**: two fully explorable remote decks
  built from the existing procedural art system, each with unique ambience,
  lighting, props, multiple flavour interactions and a new evidence record
  (**E08 — The Seed Archive**, **E09 — The Solar Echo**).
- **The Lumen Network**: a NETWORK journal tab with all eight facilities, story-
  gated travel, a current-location marker, active-survey marker, visited state
  and sealed-location hints. Travel changes the actual room and autosaves.
- **Repeatable field investigations**: a deterministic JOBS board with four
  mission categories (signal analysis, facility repair, bio investigation,
  archive recovery), varied seeded targets, difficulty, rewards and stable
  accepted contracts. Every investigation launches a real seeded pulse survey;
  completion awards research XP and credits exactly once.
- **Research progression**: XP, levels every 80 XP, credits and a persistent HUD
  readout.
- **Signal Scanner upgrade**: costs 3 credits in the NETWORK tab and starts
  repeatable surveys with the noise filter engaged.
- **Transmission archive**: completed surveys recover deterministic message
  fragments, shown in JOBS and counted on NETWORK; saved across refreshes.
- **Achievements**: First Contact, Beyond Station 07, Signal Hunter, Perfect
  Restoration and Network Cartographer, with toast feedback and persistent
  unlock state.
- **PIP contextual beats** for both new facilities, investigation acceptance and
  field reports; new room ambience profiles for the Observatory.
- New unit coverage for network unlocks, research, deterministic offers and save
  migration; new 13-check network e2e suite covering travel, records, scanner,
  contract completion and persistence.

### Changed
- Journal tabs are now MISSION · EVIDENCE · SIGNALS · NETWORK · JOBS · CONTROLS.
- Save schema remains version 1: new fields are optional and legacy saves receive
  safe defaults without losing progress.
- Version bumped to 3.0.0.

### Fixed
- Network-map statistics and scanner prompt no longer overlap.
- Contract transmission IDs use a stable seeded tag rather than an empty suffix.

All suites green: 36 unit, 26 UI, 19 playthrough, 13 network, static check.


## 1.2.0 — "Signal Memory"


The competition-polish pass: the restored signals become a persistent record,
and the first restoration finally says something back.

### Added
- **Signal Memory tab in the field journal.** Three original waveforms are drawn
  from progress flags: L-07's four bursts, B-04's shared carrier, and the 2 · 3 · 3
  archive loop. Locked records appear as flatlines; restored records animate and
  carry a memory link. With all three, the journal states the thesis: **one
  phrase, three carriers, one conversation.**
- **The transmission inside The First Resonance.** As the pulse resolves, an
  unknown terminal resolves over the room: source unknown, transmission date
  seventeen years ago, status unexpected response, and the typed message
  **“WE HEARD YOU.”** It is supported by a delayed terminal/data cue and a new
  PIP reaction line.
- **Explicit continuity in the comparator.** Trace A is labelled **L-07 MEMORY**,
  so the M2 puzzle reads as recognition rather than a new, unrelated task.
- **“ASK PIP”** replaces the generic hint label in the HUD footer, and every live
  puzzle terminal shows `[H] ASK PIP` in its chrome.

- Four unit tests for signal-memory derivation and three new e2e checks.



### Changed
- Journal tabs are now MISSION · EVIDENCE · SIGNALS · CONTROLS.
- Version bumped to 1.2.0.

### Fixed
- The signal-memory detail card reserves space for body, memory link and summary
  without clipping or separator overlap.

All prior suites remain green: 27 unit, 26 UI, 19 full-playthrough, static check.


## 1.1.0 — "Resonance"


The Phase 2 elevation pass: sound, signature presentation and player guidance.

### Added
- **Designed sound-effects language.** Layered transient/body/tail synthesis for
  tuning, scanning, locking, filtering, phase alignment, rhythm beats, terminal
  boot, doors, discoveries, restoration, resonance and UI. New sub-bass impacts,
  inharmonic chimes, risers and filters; all original and generated at runtime.
- **Spatial audio.** Left/right panning for doors, footsteps, interactions,
  puzzle locks and ambient events; material-aware footsteps on grate floors.
- **Per-room ambience beds** with electrical hum, ventilation noise and random
  distant station life; `_awake` variants after the first restoration.
- **Music ducking** under restoration, discovery and ending cues.
- **The First Resonance.** Restoring a signal now triggers a cinematic station
  response: letterbox, expanding signal rings, converging motes, scan sweep,
  room-light flares, a sub-heavy restoration cue and music ducking before the
  evidence card. The station then stays awake: brighter light pools, warmer
  ambience, a slow signal pulse in rooms, and a PIP observation in Ops.
- **Three-tier PIP hints** in the field (`HINT 1/3 … 3/3`) and inside every live
  puzzle, with dedicated observation/direction/answer text and a visible header.
- QA hooks for hint stage and resonance; automated checks for both.

### Changed
- Title screen uses a storm ambience bed and distant sonar pulses.
- Puzzle hint overlay now renders above the waveform instead of being hidden
  beneath it.
- Version bumped to 1.1.0; docs, screenshots and QA reports updated.

### Fixed
- Hint tier presses no longer feel blocked by a cooldown.
- Ambience is routed through the music bus so music and master volume apply.
- The hint strip no longer collides with the puzzle subtitle and plot.
- All previous regression suites remain green (23 unit, 25 UI, 17 playthrough).

## 1.0.0

First complete release: three missions, two endings, six rooms, three signal
puzzles, PIP, evidence archive, journal/map, save/continue, settings,
accessibility, procedural art and synthesized score.
