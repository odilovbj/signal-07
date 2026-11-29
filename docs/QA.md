# Quality assurance

## Automated suites

| Suite | Command | Coverage | Result |
| --- | --- | --- | --- |
| Static check | `npm run check` | 46 JS files parsed, local imports resolve, 107 font glyphs validated, 8 room maps/doors/spawns validated | pass |
| Unit tests | `npm test` | Save schema/validation/corruption, settings clamps/persistence, mission graph/doors/objectives, signal-memory derivation, network unlocks, deterministic investigations, achievements, all three puzzle algorithms | 36/36 |
| UI e2e | `npm run test:e2e:ui` | Title, settings, controls, pause, journal, signal-memory tab, three-tier hints, puzzle hint affordance, 16:9 scaling, transmission mode, live signal demo, network title preview, continue, new-game confirmation, corrupt save, audio context, frame pacing | 35/35 |
| Playthrough | `npm run test:e2e:play` | New game → real door traversal → puzzle hint tiers → three puzzles solved → First Resonance transmission → all evidence → signal-memory archive → ending → credits → reload → Continue | 19/19 |
| Network | `npm run test:e2e:network` | Network travel to both remote decks, remote records, scanner purchase, JOBS acceptance, seeded survey completion, scanner-filter benefit, one-time rewards, transmission recovery, refresh persistence | 13/13 |
| Smoke | `npm run smoke` | Boot, title, new game, walk airlock → ops → signal lab, screenshots | pass |

`npm run test:e2e` starts the static server when needed and runs the UI,
playthrough and network suites in headless Chromium. Screenshots are written to
`tests/e2e/shots/` for visual review.

## Defects found during QA and fixed

- Puzzle completion callbacks were cleared by `finish()`, blocking mission
  progression even after a correct solve.
- Pulse lock coherence used fractional sample indices, producing `NaN`; locking
  now searches the local burst and centres on its weighted peak.
- Rhythm cells reused the base class numeric `flash` field as a `Set`, throwing
  every frame after the first beat playback.
- Journal close nulled its own reference and then dereferenced it, throwing on
  exit.
- Settings screen referenced an unimported `radialLight`, blanking the frame.
- Space was mapped to both "filter" and "confirm", so filtering could also lock
  or commit a puzzle; secondary actions now use the dedicated advance binding.
- Room/mission cards and objective toasts stacked on top of each other and on
  door labels; layering and placement were corrected.
- New game after an existing save skipped the assignment briefing; new games are
  always fresh and now ask for confirmation before overwriting.
- Continue was not preselected when a save existed; it is now the default item.
- Saves could spawn the player inside furniture after a content change; spawn
  positions now fall back to a safe point.
- A transient render error used to freeze the game permanently; the shell now
  retries after four seconds and logs the original stack.
- The puzzle hint strip was drawn before the waveform and was covered by it;
  hints now render as a final overlay with a clear `HINT n/3` header.
- Hints had a cooldown that made repeated presses feel unresponsive; tiers now
  advance immediately after the previous hint is dismissed.

## Manual checks performed

- Full playthrough in Chromium at 1152×648 and 900×600.
- Door transitions both directions; locked doors and their PIP lines.
- All eight rooms loaded, all interactables responded with either flavour,
  evidence, power routing, a puzzle or the finale.
- Pause/resume, save feedback, manual save, return to title, Continue, new game
  confirmation, settings persistence across reloads.
- Reduced motion and high-contrast modes; text speed variations; volume sliders.
- All three hint tiers in the field and inside a live puzzle; resonance sequence
  completion; unknown transmission panel and message; awake ambience after M1;
  spatial door/step/interaction audio.
- Journal tabs (mission/evidence/signals/network/jobs/controls), all three
  signal-memory cards in locked and restored states, memory-link summary, network
  travel to both remote decks, scanner purchase, investigation board, seeded
  survey completion, transmission recovery, achievement toasts.
- Both new facilities: Biosphere and Observatory movement, collisions, uplinks,
  flavour interactions and E08/E09 records.
- Transmission Mode: all six scenes reachable, presenter notes, exit to title,
  button placement and save preservation.
- PIP: robotic dialogue voice routing, world-space mood annotation, emotion
  changes and speaking waveform.
- Ending: both options reachable; chosen ending persisted with E07; credits and
  return to title.
- Corrupted save disabled Continue and displayed a warning.
- Console is free of errors on the tested flows.

## Known limitations

- Keyboard and mouse only; no touch/mobile adaptation is claimed.
- Progress is stored in this browser profile's `localStorage`; clearing site data
  erases it. There is no cloud save.
- Fullscreen must be toggled from Settings after a user gesture (browser policy);
  the stored preference is not auto-applied on load.
- The audio engine depends on WebAudio; when blocked, the game runs silently by
  design.
- Automated coverage uses Chromium. Firefox is expected to work (standard Canvas
  2D/WebAudio APIs) but should be spot-checked before a public release.

## Release checklist

- [x] Title, Continue and new-game confirmation
- [x] All missions and endings reachable
- [x] Save/load round-trip and corrupt-save handling
- [x] No console errors in automated flows
- [x] Volume, motion, contrast and text-speed settings
- [x] Layered SFX, per-room ambience, spatial cues, music ducking
- [x] Static build served over HTTP
- [x] Original assets and documented licenses
- [ ] Cross-browser spot check (Firefox/Safari) before public launch
- [ ] Human playtest notes incorporated after external testing
