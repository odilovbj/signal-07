# Changelog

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
