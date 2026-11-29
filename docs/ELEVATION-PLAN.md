# SIGNAL 07 — CREATIVE AND GAMEPLAY ELEVATION PLAN

## 1. Strongest existing ideas

- **One visual world.** A single palette, procedural pixel art and a bespoke
  bitmap font make the station feel authored rather than assembled.
- **The signal terminal is a real instrument.** Three distinct mechanics (phase
  gating, carrier isolation/alignment, rhythm reconstruction) ask the player to
  look, listen and reason rather than answer a quiz.
- **PIP is characterful.** Moods, portrait expressions, contextual lines and a
  hint voice give the station a companion instead of a tutorial popup.
- **A complete, tested loop.** Movement, interaction, missions, evidence, save,
  settings and two endings all work and are covered by automated QA.
- **A coherent mystery.** The crew, the Silence and the core form a chain of
  discoveries that pays off earlier evidence.

## 2. Weaknesses in the current build

- The **signal is trapped in the terminal**. Outside puzzles, the world barely
  acknowledges that a living signal exists.
- **Sound is functional, not iconic.** Synths are clean but thin; the game lacks
  a recognisable audio signature and room-specific ambience.
- The **first restoration** is satisfying but not unforgettable: it produces a
  card, not a station-wide event.
- **Hints are one-step.** They explain the mechanic but do not escalate from
  observation to precise guidance.
- Rooms share a construction grammar; their identities rely on props and
  palettes rather than architecture and behaviour.
- The opening takes slightly too long to reach the first hands-on interaction.

## 3. Highest-value originality opportunities

1. Make signals **persist in the world** after restoration: lights, monitors,
   cultures and the core react to the pulse rhythm.
2. Stage a **signature cinematic restoration** ("The First Resonance") where the
   player's solved waveform physically spreads through Station 07.
3. Give sound a **signal language**: pings, clicks, resonances and station hum
   that players can recognise and describe.
4. Turn hints into **three escalating tiers** so the player can ask PIP for an
   observation, a direction, or explicit reasoning without losing agency.
5. Let earlier **signal motifs return** as clues: the 7-beat rhythm from M1 is
   literally the archive fragment rebuilt in M3.

## 4. Three candidate signature mechanics

### A. Living Signals + Environmental Resonance
Restored signals persist as a station rhythm. Lights breathe, monitors display
the motif, cultures pulse in time; the first restoration sweeps through the deck
with light, particles and a dedicated audio bloom. Later puzzles reuse the motif.

### B. Signal Memory comparison suite
A growing library of restored traces can be overlaid, filtered and diffed to
unlock deductions. Strong for analysis; weak as a moment-to-moment fantasy and
largely overlaps the existing compare puzzle.

### C. Evidence connection board
The player pins records and connects them to form hypotheses. Thematically rich,
but UI-heavy; risks turning the game into a desktop board rather than a place.

## 5. Recommendation

**Implement A, with a light touch of C.** Living Signals/Environmental Resonance
is native to the existing engine (rooms, props, lights, audio, state flags),
produces a memorable first-five-minutes moment, and makes every subsequent room
feel changed by the player's work. Evidence already chains through the archive;
PIP can call out connections instead of adding a board.

## 6. First five minutes (target)

- **0:00–0:20** — Title: rain, station silhouette, pulsing beacon, live trace,
  a distant sonar ping; menu resolves cleanly.
- **0:20–0:55** — Airlock: short assignment card, PIP wakes with a servo chirp,
  layered station ambience begins; movement and interaction taught in-world.
- **0:55–1:45** — Ops: hologram, evidence-rich props, locked doors, PIP hints.
- **1:45–2:40** — Signal Lab: terminal boots with a data-chatter flourish; the
  trace appears noisy and alive; filter and gate interactions sound musical.
- **2:40–4:00** — Solve the pulse. The room dims, the station inhales, and **The
  First Resonance** spreads light and signal through the lab; PIP reacts; the
  discovery card lands on a music-ducked, sub-heavy bloom.
- **4:00–5:00** — Return to Ops: consoles are awake, the ambience is warmer, the
  east bulkhead opens, and the second signal motif is planted in the journal.

## 7. Art-direction improvements

- Art bible additions: light hierarchy (one dominant pool per room), signal
  light as a distinct semantic colour, persistent "awake" variants of rooms.
- Resonance FX: expanding pixel rings, converging motes, scan sweep, letterbox,
  light flares. No blur, no gradients that break pixel scale.
- Stronger locational silhouettes: distinct ceiling fixtures and signature
  centrepieces (holo table, culture tanks, archive reader, core column).
- More contact shadows and floor markings so props sit in the room.

## 8. Animation improvements

- Player: keep four-direction idle/walk/interact/inspect/react; add material
  footstep timing and subtle coat/backpack motion on turns.
- PIP: reaction dash during resonance, worry/surprise beats after discoveries,
  sleep/low-power when idle in dark rooms.
- World: monitors, servos, tank bubbles and core rings react to the station
  rhythm after a signal is restored.
- UI: terminal boot flicker, discovery reveals, stable typewriter wrapping.

## 9. Narrative improvements

- Keep the evidence chain; sharpen the M2/M3 beats so each puzzle answers a
  question the previous one raised.
- PIP observes relationships ("the culture is humming the same phrase") so the
  science is explained through character, not lecture.
- The resonance sequence makes the station itself a witness and an actor.
- The finale choice remains the emotional centre; the restored rhythm should be
  audible before the choice.

## 10. Audio improvements (priority)

- Layered, designed SFX rather than single beeps: transient + body + tail.
- Spatial panning for doors, objects, footsteps and ambient events.
- Per-room ambience beds (noise colour + electrical hum + random distant life).
- A **signal language**: tune/scan/lock/phase/beat/restore/resonance cues.
- Informative failure sounds (detune/wobble), not punishment buzzers.
- Music ducking under major discoveries; warmer ambience after restoration.
- Title storm layer; reactor sub pressure; archive quiet; lab electrical chatter.
- All still synthesized; no external assets, no dependencies.

## 11. Technical requirements

- Extend `AudioEngine` with an ambience bus, panner routing, music ducking,
  layered impact/chime/riser helpers and new cues while preserving the public
  `sfx(name, opts)` API used across the game.
- Add a GameScene `resonance` state machine with update/draw sequence steps.
- Add persistent "awake" variants selected from save flags on room entry.
- Add three-tier hints for missions and live puzzles.
- Keep the save schema compatible; use existing flags only.
- Extend automated tests: hint progression, resonance completes, ending and
  save unaffected, no console errors.

## 12. Competition demonstration plan

A five-minute live demo: title → airlock → PIP → ops → signal lab → tune/lock →
First Resonance → evidence → east door → bio-lab tease. Everything shown must be
playable; the automated playthrough is the backup, never a substitute for the
running game.

## 13. Prioritized implementation roadmap

1. **Audio v2** — layered SFX, ambience, panning, ducking, signal language.
2. **The First Resonance** — cinematic restoration FX + station response.
3. **Living station** — awake ambience and reactive props after restoration.
4. **Three-tier PIP hints** for missions and live puzzles.
5. **Polish and QA** — tests, screenshots, docs, performance.

## 14. Measurable acceptance criteria

- Every meaningful action (door, step, UI, terminal, filter, lock, beat, solve,
  evidence, hint, discovery) has a distinct, non-fatiguing sound.
- The first solve triggers a timed 2.5–3.5 s resonance sequence with light,
  particles, letterbox and layered audio; tests confirm it completes.
- After M1, rooms select awake ambience and consoles visibly react.
- `H` opens hint tier 1; repeated presses escalate to tiers 2 and 3 with an
  on-screen level indicator. Tiers reset per mission and per puzzle.
- No new console errors; unit, static and e2e suites pass; full playthrough and
  Continue still work.
- No external audio or art assets; no change to the runtime dependency graph.

## Implementation status — v3.3.0 "Live Transmission"

- [x] Clean title footer: save record, audio hint and transmission button no
  longer overlap.
- [x] Title-screen transmission button with click/keyboard access.
- [x] Six-scene ~3-minute in-engine presentation using actual game captures.
- [x] Playable scene 4: actual L-07 pulse survey, hints and exit back to the
  presentation.
- [x] Presenter notes, auto/manual advance, prev/next, restart, mute, fullscreen,
  progress indicator and clean title return.
- [x] No story save reads or writes; UI suite expanded to 35 checks.

## Implementation status — v3.0.0 "The Infinite Frontier"


- [x] Two remote explorable decks: Biosphere and Observatory, each with unique
  ambience, lighting, interactions and a new evidence record.
- [x] Lumen Network map with eight facilities, story-gated travel, visited state,
  sealed hints and active-survey markers.
- [x] JOBS board with four deterministic investigation categories, seeded pulse
  surveys, difficulty, one-time rewards, transmissions and stable saved offers.
- [x] Research XP/levels/credits, scanner upgrade and five persistent achievements.
- [x] Optional network fields in save v1; legacy saves migrate without loss.
- [x] Integrated QA: 36/36 unit, 35/35 UI, 19/19 playthrough, 13/13 network,


  static check.

## Implementation status — v1.2.0 "Signal Memory"


- [x] Journal SIGNALS tab with three derived waveform records, locked/restored
  states, memory links and a completion thesis.
- [x] First Resonance transmission reveal: unknown source, seventeen-year date,
  unexpected-response status and the typed message "WE HEARD YOU."
- [x] Comparator continuity: Trace A is labelled L-07 MEMORY.
- [x] SIGNAL MEMORY UPDATED affordance after each restoration; HUD footer says
  ASK PIP rather than HINT.
- [x] Regression QA: 27/27 unit, 26/26 UI, 19/19 full playthrough, static check.


## Implementation status — v1.1.0 "Resonance"


- [x] Audio v2: layered SFX, spatial panning, ambience beds, ducking, ambient
  events, signal cue language, storm/core profiles.
- [x] The First Resonance: 3.1 s cinematic restoration, room-light flares,
  letterbox, rings, motes, scan sweep, title, layered restore/resonance/wake
  audio; discovery card follows automatically.
- [x] Living station: awake light pools and ambience after M1, a slow station
  pulse ring, and a PIP observation on returning to Ops.
- [x] Three-tier hints in the field and inside puzzles with a visible level
  indicator.
- [x] Regression QA: 23/23 unit, 25/25 UI, 17/17 full playthrough, static check
  and walking smoke test; no console errors.
- [ ] External human playtests and Firefox/Safari spot checks remain (tracked in
  `docs/QA.md`).

## 15. Scope guard

This plan deliberately adds three systems (audio v2, resonance, hint tiers) and
no new rooms, maps, currencies, NPCs or progression bars. Priority 1 quality is
already met; each addition is chosen because it deepens the existing signal
fantasy and is demonstrable in the first five minutes.
