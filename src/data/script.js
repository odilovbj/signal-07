// Script content for SIGNAL 07. Kept out of the engine so tone stays
// consistent and every line can be revised without touching systems.

export const EVIDENCE = {
  E01: {
    id: 'E01',
    title: 'THE REPEATING PULSE',
    source: 'TRACE L-07',
    body:
      'The damaged trace carries the same burst four times, separated by an identical interval. Noise alone does not repeat with that precision. The pattern was produced, not leaked.',
    note: 'Restore the trace in the Signal Lab.',
  },
  E02: {
    id: 'E02',
    title: 'THE SHARED CARRIER',
    source: 'CULTURE BAY 04',
    body:
      'The biological culture is broadcasting an attenuated copy of the same pulse found in L-07. Two different systems, one waveform. The station has been listening to itself.',
    note: 'Compare the recordings in Biological Research.',
  },
  E03: {
    id: 'E03',
    title: 'THE QUIET INTERVAL',
    source: 'ARCHIVE FRAGMENT 44-C',
    body:
      'Every transmitter on the Lumen Network fell silent at the same moment, for exactly three beats. The Silence was not a failure. It was a held breath — a pause in a conversation.',
    note: 'Rebuild the archive rhythm.',
  },
  E04: {
    id: 'E04',
    title: 'CREW MANIFEST · 2050',
    source: 'SHELF A',
    body:
      'Eleven researchers assigned. All eleven present at the last roll call. No evacuation order was ever filed, and no bodies were recovered. Their quarters were left tidy, as if they expected to return.',
  },
  E05: {
    id: 'E05',
    title: 'LUMEN CHARTER · EXCERPT',
    source: 'SHELF B',
    body:
      'The Network studies communication between living systems, not the signals themselves. "A signal is only half a conversation," the charter reads. "The other half is the willingness to answer."',
  },
  E06: {
    id: 'E06',
    title: 'SEALED DIRECTIVE 12',
    source: 'SEALED SHELF',
    body:
      'Directive 12 authorises Station 07 to keep the Lumen core active through any staffing change. Reason: continuity of contact. The directive is countersigned by a name that has been scratched away.',
  },
  E07: {
    id: 'E07',
    title: 'THE ANSWER',
    source: 'LUMEN CORE',
    body:
      'The core was never a power source. It is a relay: every living thing on the station contributes to one shared rhythm. The crew did not vanish. They are still inside it, keeping time.',
  },
  E08: {
    id: 'E08',
    title: 'THE SEED ARCHIVE',
    source: 'THE BIOSPHERE',
    body:
      'The greenhouse did not survive on automation. The seed vault was opened by hand, one drawer at a time. Every plant here was chosen to keep a different interval of the Lumen phrase alive.',
    note: 'Inspect the glass specimen in the Biosphere.',
  },
  E09: {
    id: 'E09',
    title: 'THE SOLAR ECHO',
    source: 'THE OBSERVATORY',
    body:
      'The observatory has been recording the same light pattern for seventeen years. It is not a star. The signal is being reflected back from something moving beyond the Lumen Network\'s mapped range.',
    note: 'Examine the observation lens in the Observatory.',
  },
};

export const ASSIGNMENT = [
  {
    text:
      'FIELD ASSIGNMENT 07-L. Re-establish contact with Station 07 and restore its signal archive. The station has been dark since the event designated THE SILENCE.',
  },
  {
    text:
      'You are the only researcher cleared for the deck. Keep your companion online. Log everything you find.',
  },
  {
    text: 'Sign here, Junior Researcher Kade. Somewhere in the silence, something is trying to communicate.',
  },
];
export const LINES = {
  pipIntro: [
    { text: 'Uplink restored. Hello, Junior Researcher Kade. I am PIP — Station 07\'s resident intelligence. Or what is left of it.', mood: 'curious' },
    { text: 'Life support is stable. Everything else is... quiet. My records of the last eleven months are full of holes.', mood: 'worry' },
    { text: 'Move with WASD or the arrow keys. E interacts. Hold Shift to hurry. TAB opens your journal, ESC pauses.', mood: 'idle' },
    { text: 'The operations hub is through the door ahead. And Kade — if you see a signal, do not ignore it.', mood: 'talk' },
  ],
  m1Brief: [
    { text: 'The Signal Analysis Lab is west of the operations hub. Its console is still drawing power — the only thing on this deck that is.', mood: 'curious' },
    { text: 'Trace L-07 is degraded, but the bursts repeat. Sweep the gate across the waveform and lock three peaks with the same spacing.', mood: 'talk', speaker: 'PIP' },
  ],
  m1Warm: [
    { text: 'That console is warm. Someone was working here when the Silence began.', mood: 'worry' },
    { text: 'Space toggles the noise filter. E locks a peak. You need three, evenly spaced. Look for the burst that keeps coming back.', mood: 'talk' },
  ],
  m1Solved: [
    { text: 'Four identical bursts. Noise does not repeat with that precision — this was produced. Deliberately.', mood: 'surprise' },
    { text: 'The terminal stamped the reply seventeen years ago. It has been waiting all this time for someone to hear it.', mood: 'worry' },
    { text: 'Logging it as evidence. Whoever sent it wanted a reply. I think the station is still asking.', mood: 'worry' },
  ],

  m2Brief: [
    { text: 'Biological Research is east of the hub. Its cultures have been alive this whole time, with no one to feed them.', mood: 'curious' },
    { text: 'Trace B is buried under carrier noise. Sweep the band filter until it resolves, then align its phase with the reference.', mood: 'talk' },
  ],
  m2Warm: [
    { text: 'The culture tank is pulsing in time with something deeper in the station.', mood: 'think' },
    { text: 'Filter the noise first — HIGH should isolate the carrier. Then slide Trace B until the waveforms sit on top of each other.', mood: 'talk' },
  ],
  m2Solved: [
    { text: 'The same signal. Attenuated, but the same. The lab was listening to the core... and the core was listening back.', mood: 'surprise' },
    { text: 'Two rooms, two systems, one conversation. The Archive should hold the missing half.', mood: 'talk' },
  ],
  m3Brief: [
    { text: 'The Archive is north of the hub. I have been avoiding it. Records from the last week are... difficult.', mood: 'worry' },
    { text: 'Fragment 44-C lost three beats. The archive notes intervals of two, three, three — and the loop closes on itself.', mood: 'talk' },
  ],
  m3Warm: [
    { text: 'Two beats survived: the first and the third. Your job is the quiet one.', mood: 'think' },
    { text: 'Press P to hear the loop. If the intervals read 2 · 3 · 3, you have it. Remember the wrap from the last beat back to the first.', mood: 'talk' },
  ],
  m3Solved: [
    { text: 'Every transmitter on the Network went silent at the same instant. For exactly three beats.', mood: 'worry' },
    { text: 'That was the Silence. Not a failure — a held breath. They were waiting for an answer.', mood: 'surprise' },
    { text: 'The core is below us. I can open the hatch now. I should warn you: I do not think we are alone down there.', mood: 'talk' },
  ],
  coreArrival: [
    { text: 'The Lumen Core. It has been running since before the station had a name.', mood: 'think' },
    { text: 'Kade. The crew is not gone. They are inside the rhythm — still keeping time. And it is waiting for an answer.', mood: 'worry' },
  ],
  coreInterface: [
    { text: 'The interface is asking for a decision. A reply, or a silence.', mood: 'think' },
    { text: 'Whatever you choose, I will log it. Someone should know what happened here.', mood: 'idle' },
  ],
};
export const HINT_TIERS = {
  m1: [
    [{ text: 'That console is warm. Someone was working here when the Silence began.', mood: 'worry' }],
    [
      {
        text: 'Space filters the noise. Each burst has a strong centre — lock three of them with equal spacing.',
        mood: 'talk',
      },
    ],
    [
      {
        text: 'The same burst appears four times, evenly spaced. Lock the first three peaks; if the gaps mismatch, press R and try again.',
        mood: 'think',
      },
    ],
  ],
  m2: [
    [{ text: 'The culture tank is pulsing in time with something deeper in the station.', mood: 'think' }],
    [
      {
        text: 'Trace B is buried under carrier noise. HIGH isolates it; then slide the phase until the waves overlap.',
        mood: 'talk',
      },
    ],
    [
      {
        text: 'Set the band to HIGH, slide Trace B until the coincidence meter passes 90%, then commit with E.',
        mood: 'think',
      },
    ],
  ],
  m3: [
    [{ text: 'Two beats survived: the first and the third. Your job is the quiet one.', mood: 'think' }],
    [
      {
        text: 'Press P to hear the loop. The archive says the intervals are two, three, three — and the loop closes on itself.',
        mood: 'talk',
      },
    ],
    [
      {
        text: 'Select step 6 and press Space. The intervals should read 2 · 3 · 3; then commit with E.',
        mood: 'think',
      },
    ],
  ],
  m4: [
    [{ text: 'The core hatch is south of the hub. Whatever waits down there already knows you are coming.', mood: 'worry' }],
    [
      {
        text: 'The crew is not gone, Kade. They are inside the rhythm. The interface is waiting for a decision.',
        mood: 'worry',
      },
    ],
    [
      {
        text: 'Approach the core interface and answer it. Whatever you choose will be recorded.',
        mood: 'think',
      },
    ],
  ],
};

export const FLAVOR = {
  air_log: [
    { text: 'STATION LOG · LAST ENTRY. "All departments report a synchronized quiet in the cultures. Not a loss of signal. A pause."', mood: 'think' },
    { text: 'The entry is signed by Dr. Sera Voss, chief of biology. Her name has been crossed out by hand.', mood: 'worry' },
  ],
  air_locker_use: [
    { text: 'A field locker, still sealed. The tag reads KADE — someone requisitioned it before you did.', mood: 'curious' },
  ],
  air_crate_open: [
    { text: 'Ration packs, a spare lamp, and a hand-drawn map of the station. Someone expected to come back for them.', mood: 'worry' },
  ],
  air_window_look: [
    { text: 'Outside: a black sea and the pale ribs of the old antenna array. Nothing moves except the rain.', mood: 'idle' },
  ],
  air_spool: [
    { text: 'A spool of signal cable, half unwound. It runs into the wall, toward the core.', mood: 'curious' },
  ],
  air_door_south: [
    { text: 'The outer hatch is sealed by pressure, not by locks. There is no going back the way you came.', mood: 'worry' },
  ],
  ops_holo: [
    { text: 'The station overview. Six decks, eleven crew, one core. Four rooms are still lit.', mood: 'idle' },
    { text: 'I have marked the Signal Lab, Biological Research and the Archive on your journal. The core stays locked until we know more.', mood: 'talk' },
  ],
  ops_desk: [
    { text: 'A duty rota. Every name has been crossed out except one. Yours was added this morning.', mood: 'worry' },
  ],
  ops_term: [
    { text: 'Mission terminal. Your assignment is already loaded. Seeking, apparently, is what I am for.', mood: 'idle' },
  ],
  ops_shelf: [
    { text: 'Signal theory manuals, their spines cracked. Someone read these until the pages gave out.', mood: 'think' },
  ],
  ops_board: [
    { text: 'Eleven photographs. Eleven names. Every face has been carefully scratched away.', mood: 'worry' },
    { text: 'Not erased. Removed. As if someone wanted to protect their identities.', mood: 'think' },
  ],
  ops_power: [
    { text: 'Auxiliary routing. The lab circuits are cold. Rerouting power would bring the deck back to life.', mood: 'curious' },
  ],
  ops_plant: [
    { text: 'Hydroponics. Dry soil, green shoots. Nobody watered it for a year, and it refused to die.', mood: 'happy' },
  ],
  sig_wallterm: [
    { text: 'REFERENCE LOG. "Natural biological rhythms drift. A repeated period within one sample is not natural. It is a message."', mood: 'think' },
  ],
  sig_board: [
    { text: 'A spectrum chart with four bursts circled in amber. Underneath, in handwriting: IT ANSWERS.', mood: 'surprise' },
  ],
  sig_console: [
    { text: 'The filter rack is warm. Someone rerouted its power to keep it listening while the station slept.', mood: 'curious' },
  ],
  sig_window_look: [
    { text: 'Beyond the glass, rows of dark antennae stand in the rain. One of them is angled toward this room.', mood: 'worry' },
  ],
  sig_table: [
    { text: 'Sample trays, labelled in a careful hand. All of them are empty. All of them were left open.', mood: 'idle' },
  ],
  bio_tank_scan: [
    { text: 'Culture A pulses at half a hertz. Its rhythm matches the trace you restored. It is humming the same phrase.', mood: 'surprise' },
  ],
  bio_tank_scan2: [
    { text: 'Culture B is dormant. Its surface reads as glass until you get close — then something moves beneath it.', mood: 'worry' },
  ],
  bio_pod_scan: [
    { text: 'A growth pod, lit and empty. The name plate has been polished blank.', mood: 'worry' },
  ],
  bio_pod2_scan: [
    { text: 'This pod has not been powered in a year. Inside, the dust holds the shape of a person.', mood: 'surprise' },
  ],
  bio_micro: [
    { text: 'The microscope is focused on a drop of culture. It is not moving, but it is arranged in a spiral.', mood: 'think' },
  ],
  bio_shelf: [
    { text: 'Specimen jars, each labelled with a date and a beat count. The last label reads: ALL QUIET.', mood: 'worry' },
  ],
  bio_window_look: [
    { text: 'The culture glass fogs from the inside. For a moment, it looks like a hand.', mood: 'worry' },
  ],
  arch_shelf_a: [
    { text: 'Crew manifest, 2050. Eleven names, eleven signatures. Nobody signed out.', mood: 'think' },
  ],
  arch_shelf_b: [
    { text: 'The Lumen Charter. A signal is only half a conversation — the other half is the willingness to answer.', mood: 'think' },
  ],
  arch_shelf_c: [
    { text: 'A sealed directive, opened already. Directive 12 authorised keeping the core awake through any staffing change.', mood: 'surprise' },
  ],
  arch_board: [
    { text: 'An incident board. One string runs from every photograph to a single point: the core.', mood: 'worry' },
  ],
  arch_table: [
    { text: 'Notes in three different hands, all asking the same question: how do you answer a signal that is waiting?', mood: 'think' },
  ],
  arch_term: [
    { text: 'The index terminal lists 4,912 records. Only four survive. The rest were deliberately purged.', mood: 'worry' },
  ],
  core_body_touch: [
    { text: 'The core hums under your palm, warm as a living thing. The rhythm changes when you touch it.', mood: 'surprise' },
  ],
  core_console_l: [
    { text: 'Diagnostics: eleven life signs inside the core. Stable. Waiting.', mood: 'surprise' },
  ],
  core_pod_scan: [
    { text: 'An empty cryo pod. The name plate reads VOSS, S. The seal is broken from the inside.', mood: 'worry' },
  ],
  core_pod2_scan: [
    { text: 'Another empty pod. Eleven of them line the sublevel, all opened from within.', mood: 'worry' },
  ],
  bio2_specimen: [
    { text: 'A glass case holds a single living culture. It pulses in the old Lumen interval — two, three, three.', mood: 'surprise' },
    { text: 'The label is handwritten: KEEP THIS ONE ALIVE. Under it, someone has added: IT REMEMBERS US.', mood: 'worry' },
  ],
  bio2_irrigation: [
    { text: 'The irrigation valve is still half open. Water has been moving through these beds for seventeen years without a caretaker.', mood: 'idle' },
    { text: 'The pressure gauge is steady. Something down here has been maintaining the loop.', mood: 'think' },
  ],
  bio2_canopy: [
    { text: 'Through the canopy glass: a slow green aurora over the old antenna field. The plants turn toward it.', mood: 'curious' },
  ],
  bio2_pod: [
    { text: 'A seed vault pod, sealed and labelled with a date. Inside, the seeds are arranged in a spiral.', mood: 'think' },
  ],
  bio2_shelf: [
    { text: 'The seed index lists 4,912 species. Eleven are marked with a tiny amber pulse.', mood: 'worry' },
  ],
  obs_lens: [
    { text: 'The observation lens is trained on a point with no catalogued star. The tracking record is seventeen years long.', mood: 'surprise' },
    { text: 'Every line ends with the same hand-written note: IT IS STILL MOVING.', mood: 'worry' },
  ],
  obs_scope: [
    { text: 'The instrument ring turns a fraction of a degree every minute. It is following something the chart does not name.', mood: 'think' },
  ],
  obs_chart: [
    { text: 'A star chart covered in annotations. One repeating path has been traced in amber, then crossed out, then traced again.', mood: 'curious' },
  ],
  obs_shelf: [
    { text: 'Telemetry racks, still warm. The observatory has been listening to the same point for longer than the Silence.', mood: 'worry' },
  ],
  obs_window: [
    { text: 'Beyond the glass, the planet\'s night side is dark except for one slow pulse of cyan beneath the clouds.', mood: 'surprise' },
  ],
  net_uplink: [
    { text: 'The network uplink is online. The Lumen map is available in your journal under NETWORK.', mood: 'talk' },
  ],
};
// END
