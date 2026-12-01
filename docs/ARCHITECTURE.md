# Architecture

## Runtime

- `src/main.js` owns the canvas, display scaling, input, audio, settings, the
  fixed-step loop and scene changes. It wraps update/render in error recovery so
  a thrown frame never leaves a permanently blank canvas.
- Scenes are plain objects with `enter`, `update`, `draw`, optional `exit`.
  Transitions are fade or 8×8 pixel dissolve, implemented by the shell.
- Internal resolution is fixed at 384×216. The canvas is upscaled with integer
  CSS scaling and `image-rendering: pixelated`.

## Modules

| Area | Files | Responsibility |
| --- | --- | --- |
| Core | `core/loop.js`, `input.js`, `audio.js`, `save.js`, `settings.js`, `rng.js` | timing, semantic input, synthesized audio, persistence, deterministic noise |
| Art | `art/palette.js`, `font.js`, `font-data.js`, `pixel.js` | one palette, original bitmap font, pixel primitives |
| World | `game/rooms/*`, `room.js`, `props.js` | deck maps, collision, procedural environment rendering |
| Actors | `player.js`, `pip.js` | movement, collision response, sprite composition, companion behaviour |
| Narrative | `dialogue.js`, `data/script.js`, `screens/discovery.js` | typed dialogue, portraits, choices, evidence cards |
| Memory | `data/signals.js`, `screens/journal.js` | restored waveform records, memory links, journal SIGNALS tab |
| Network | `data/network.js`, `data/investigations.js` | facilities, unlocks, research levels, achievements, deterministic field work |
| Progression | `missions.js`, `game.js` | mission predicates, door locks, objectives, save triggers |
| Puzzles | `puzzles/base.js`, `pulse.js`, `compare.js`, `rhythm.js` | terminal chrome and three interactive mechanics |
| Voice | `core/speech.js`, `core/audio.js` | robotic speech synthesis plus a formant fallback |
| Screens | `title.js`, `settings.js`, `info.js`, `journal.js`, `network.js`, `ending.js` | menus, network preview, field journal, finale |
| Economy | `challenges.js`, `screens/challenges.js`, `screens/shop.js` | thirty challenge decks, SUDO/gem payouts, requisitions |

## Game loop and state

- 60 Hz fixed updates via `core/loop.js`; variable render.
- Input actions (`up`, `interact`, `advance`, `confirm`, `hint`, `archive`,
  `pause`, `run`, `play`, `reset`) are mapped from physical keys once. Edge
  presses are cleared at the end of each update.
- The player owns position/velocity, a 9×6 foot collision box, four-direction
  sprite with idle/walk/interact/inspect/react poses.
- Rooms parse ASCII shells into walkable/solid tiles and prop solid rectangles.
  Collision is axis-separated with sub-stepping.
- Camera follows with facing look-ahead, clamped to room bounds and pixel-snapped.

## Save schema

`signal07.save.v1`:

```json
{
  "version": 1,
  "createdAt": 0, "updatedAt": 0, "playtime": 0,
  "player": { "room": "airlock", "x": 192, "y": 176, "facing": "up" },
  "mission": "m1",
  "flags": {},
  "puzzles": {},
  "evidence": [],
  "discovered": [],
  "notes": [],
  "ending": null,
  "counter": { "hints": 0, "scans": 0, "reads": 0 },
  "research": { "xp": 0, "credits": 0 },
  "contracts": { "seed": 12345, "active": null, "done": [] },
  "upgrades": [],
  "achievements": [],
  "transmissions": []
}
```

Validation clamps coordinates, whitelists rooms/facings/missions, sanitizes
flags and arrays, and rejects internally inconsistent progress (for example a
save claiming mission 3 without the M2 flag). Network fields are optional and
legacy v1 saves receive safe defaults; active contracts are whitelisted field by
field so malformed offers are dropped. Room travel uses the same fade, autosave
and room-trigger path as physical doors. Settings live separately under
`signal07.settings.v1`.

Progress flags of note: `pulse_restored`, `compare_restored`,
`rhythm_restored`, `ending`, `ending_restore` / `ending_silence`, plus per-room
`visited_*` and per-mission briefing flags.

## Rendering order

1. room base: floor plates, ambient occlusion, decals, walls, doors, light pools
2. props, player and PIP sorted by base Y, with contact shadows
3. air motes and overhead cables
4. vignette and atmospheric tint
5. HUD, room/mission cards
6. active overlay (dialogue / puzzle / journal / pause / discovery)
7. scene transition and custom pixel cursor

## Audio

`core/audio.js` lazily creates an AudioContext on the first gesture. It builds a
master compressor, separate music/SFX buses, a damped music delay and a dedicated
effect echo on the SFX bus. A lookahead scheduler renders an original ambient
score from chord tables; every effect is synthesized from oscillator envelopes,
filtered noise, inharmonic metallic partials, sub-bass impacts and risers.

The engine adds:

- **Ambience beds** — per-room noise colour plus a low electrical hum with a slow
  LFO. Profiles include station, signal lab, bio lab, archive, reactor, storm,
  core and brighter `_awake` variants used after the first signal is restored.
- **Spatial panning** — doors, footsteps, interactions, puzzle locks and ambient
  events are placed left/right by world position or alternating foot.
- **Music ducking** — big restoration/discovery cues briefly lower the score.
- **Signal language** — tune, scan, lock, phase, beat, filter, restore,
  resonance and wake cues give the analysis terminals a recognizable voice.
- **Random station life** — distant creaks, clanks and pings scheduled between
  music and ambience.

All of it is optional: if WebAudio is blocked the game stays fully playable and
silent, and every cue is governed by the SFX/music/master settings.

## QA hooks

`window.__SIGNAL07__` exposes the current scene. With `?qa` in the URL it also
exposes deterministic helpers used by tests: `debug.state()`, `debug.teleport()`,
`debug.goRoom()`, `debug.setFlag()` and `debug.addEvidence()`. These are absent
in normal play. `debug.state()` also exposes the active puzzle's hint stage and
whether the resonance sequence is running.
