# Asset licenses and provenance

## Summary

All assets in SIGNAL 07 are original to this project and are generated in code at
runtime. The repository contains no third-party images, sprites, textures, fonts,
music, sound effects, or models. There are no external AI services and no remote
asset requests.

## Art

| Asset class | Provenance | License |
| --- | --- | --- |
| Player sprite, PIP drone, portraits | Composed in `src/game/player.js` and `src/game/pip.js` from pixel primitives | Original work, MIT |
| Station furniture, terminals, doors, reactor | `src/game/props.js`, `src/game/room.js` | Original work, MIT |
| Tiles, floors, walls, decals, lights | `src/game/room.js` with authored room maps in `src/game/rooms/` | Original work, MIT |
| Bitmap font (5×7) | `src/art/font-data.js`, hand-authored | Original work, MIT |
| UI frames, icons, particles, title vista | `src/art/pixel.js`, `src/game/screens/*` | Original work, MIT |
| Palette | `src/art/palette.js` | Original work, MIT |

No texture, sprite sheet, or image file is loaded by the game. Everything is
drawn into a 384×216 canvas using integer pixel operations and nearest-neighbour
scaling.

## Audio

All music and effects are synthesized at runtime with the WebAudio API from
original chord tables, oscillator envelopes and filtered noise in
`src/core/audio.js`. There are no audio files, samples, or loops from third
parties.

## Fonts

The game uses its own bitmap glyphs stored as character maps. No system or web
font is embedded or required for the game UI. The surrounding HTML page uses the
system monospace stack only for the brief boot note.

## Software

- Runtime: browser APIs only (Canvas 2D, WebAudio, localStorage). No runtime
  libraries or frameworks.
- Development/test: Node.js and `playwright-core` (Apache-2.0) for automated
  browser testing, and the locally installed Chromium used by the tests. These
  are development tools and are not shipped in the game.
- Inspiration references named in the design brief (Stardew Valley, Celeste,
  Undertale, Eastward, Hyper Light Drifter, A Short Hike, Terraria) are cited for
  design quality only. No characters, maps, music, art, or other protected
  expression from those works is used.

## Science note

Real scientific ideas (biological rhythms, periodicity, phase, signal-to-noise
ratio, synchronization) are presented at a simplified, playful level. The Lumen
Network, Lumen Core, signal restoration terminals and their capabilities are
fictional. The game does not claim that these devices or phenomena exist.

## Project code license

MIT — see `LICENSE`. Copyright (c) 2026 the SIGNAL 07 authors.
