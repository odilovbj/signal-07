# SIGNAL 07 — Design Document

## Vision

A compact, complete pixel-art mystery that feels like a small commercial indie
game: a place you want to explore, a companion you remember, puzzles that ask you
to look and listen, and an ending you earn by playing. The whole experience is
one coherent station rendered in a single palette — never a website, never a
mockup.

## Identity

- **Title:** SIGNAL 07: THE LUMEN MYSTERY
- **Genre:** top-down pixel-art science-fiction mystery with interactive signal
  analysis.
- **Session:** 25–40 minutes for a first playthrough.
- **Tone:** quiet, curious, human. Cold metal, warm amber, teal signal light.

## Pillars

1. **Look closely.** The station rewards attention: a warm console, a scratched
   photograph, a culture that keeps time. Environmental storytelling carries the
   mystery alongside dialogue.
2. **Touch the signal.** Every puzzle is manipulated, not answered. You sweep a
   gate, filter a carrier, align a phase, or rebuild a rhythm and hear it.
3. **PIP is a person.** The companion has moods, timing and opinions. Hints are a
   conversation, never an auto-solver.
4. **A place, not a menu.** Rooms are connected and have reasons to exist. The
   journal, archive and map are field instruments, not web pages.

## Structure

Five acts across the fiction; four playable missions:

| Act | Mission | Location | Question |
| --- | --- | --- | --- |
| I Arrival | THE FIRST PULSE | Signal Lab | Is the signal a message? |
| II Investigation | BENEATH THE NOISE | Bio Lab | Are two systems speaking together? |
| III Connection | THE MISSING RHYTHM | Archive | What happened during the Silence? |
| IV Truth | THE SILENCE | Lumen Core | What does the station want? |
| V Resolution | — | Ending | Answer, or keep the silence? |

### Mission beats

- **M1:** Airlock briefing → Ops hub → Signal Lab → warm-up dialogue → pulse
  puzzle (filter + three evenly spaced locks) → discovery card → PIP reaction →
  east bulkhead opens.
- **M2:** Bio Lab → comparator dialogue → band filter + phase alignment →
  discovery → archive clearance.
- **M3:** Archive → reader dialogue → reconstruct interval 2·3·3 → discovery
  ("the Silence was a held breath") → core hatch opens.
- **Finale:** Core descent → interface dialogue → recorded choice → ending scene
  → credits. The choice and evidence are saved.

## Signature mechanic

The signal terminal is a real instrument. The trace is generated from a seeded
waveform; the player moves a gate, toggles a noise filter and locks peaks. The
game only accepts locks whose spacing matches, and the solved waveform resolves
visually while the room and PIP respond.

The compare puzzle uses a correlation value the player can see and hear; the band
filter gates the clarity independently from alignment, so both actions matter.

The rhythm puzzle exposes the interval arithmetic: changing beats changes the
displayed intervals immediately, and the loop can be played with `P`.

### Signal memory

Every restored trace persists in the journal's SIGNALS tab as an animated,
recognisable waveform. The records are derived from progress flags, not stored
separately: four bursts in L-07, a shared carrier in B-04, and the 2 · 3 · 3 loop
in 44-C. As they accumulate, the journal states the connection explicitly — one
phrase, three carriers, one conversation. The compare terminal labels Trace A as
**L-07 MEMORY**, so Mission 2 is framed as recognition rather than a new task.

## Cast

- **Ryn Kade** — junior field researcher. Warm amber field coat, teal bob, headset,
  backpack lamp. Silent protagonist expressed through body language and the
  player's choices.
- **PIP** — station intelligence in a hovering survey drone. Curious, literal,
  quietly frightened of the dark. Moods: idle, curious, think, talk, surprise,
  worry, happy, sleep.
- **Dr. Sera Voss** — absent chief of biology; present through records and the
  core. Her name is scratched out on the last log.
- **The crew** — eleven life signs in the core. Not ghosts; a network still
  keeping time.

## World and progression

```
airlock ── north ── ops ── north ── archive
                     ├─ west ───── signal lab
                     ├─ east ───── bio lab
                     └─ south ──── reactor core (locked until M3)
```

Doors are diegetic bulkheads with lock lights and floor labels. The hub points at
the current objective with a subtle floor arrow. Autosave fires on every room
change, puzzle completion, record pickup and ending choice.

## The Lumen Network

The field journal's NETWORK tab turns the station into one node of a larger
research network. The six Station 07 decks remain physically connected; the
remote **Biosphere** and **Observatory** are reached by network travel once their
story prerequisites are met. Sealed nodes show a concrete unlock hint rather than
pretending to be playable.

| Facility | Identity | Access |
| --- | --- | --- |
| Biosphere | overgrown greenhouse, seed vault, green/cyan light | after L-07 |
| Observatory | orbital watch, instrument ring, violet/cyan glass | after the shared carrier |
| Reactor | industrial core descent | after 44-C |

The JOBS tab generates three deterministic field investigations from a saved
seed and completion count. Categories change the framing; all four resolve
through the seeded pulse-survey instrument, with difficulty rising and rewards
paid once. Research XP levels every 80 points; credits buy a scanner upgrade
that starts surveys filtered. Accepted missions, offer results, recovered
transmissions and achievements all survive refresh. The main mystery remains the
campaign spine; network work is optional and always returns new evidence or lore.

## Visual direction

- Deep navy/charcoal structures; teal/cyan signal light; amber warmth; violet
  only for the core's unresolved presence.
- 1 px dark outlines, top-left key light, 3–5 step ramps.
- Everything procedural: walls with ribs and conduit trays, worn floor plates,
  animated CRTs, server LEDs, culture bubbles, dust motes, light pools.
- UI is diegetic: terminal frames, perforated record cards, field-journal pages.

## Audio direction

Original WebAudio score with four-chord ambient progressions per area (ops, lab,
bio, archive, reactor, ending), plus layered synthesized effects for footsteps,
doors, terminals, tuning, pulses, solves, discoveries and typewriter ticks. No
external audio files.

## Difficulty and accessibility

Puzzles teach through the terminal's own readouts and can be retried freely;
PIP's hints explain the relationship without giving positions. The player can
reduce motion, disable screen shake, speed up or skip text, raise contrast, and
turn interaction highlights off. Nothing depends on colour alone: locks, doors
and objectives use shape, text and animation as well.

## Completion definition

A first-time player can launch, understand the title screen, learn controls in
play, complete all three missions and the finale, save, close and continue — with
no placeholder interactions and no unreachable content.
