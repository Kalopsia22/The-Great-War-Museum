export type AudioArchiveCategory = 'oral_history' | 'wartime_broadcast';

export interface TranscriptCue {
  id: string;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
  editorialNote?: string;
}

export interface WartimeAudioRecord {
  id: string;
  category: AudioArchiveCategory;
  period: 'ww1' | 'ww2';
  code: string;
  title: string;
  stationOrArchive: string;
  frequencyLabel: string;
  frequencyMhz: number;
  dateLabel: string;
  location: string;
  speakerName: string;
  speakerRole: string;
  durationSec: number;
  ambientProfile: 'shortwave_ww2' | 'phonograph_ww1' | 'roof_broadcast';
  summary: string;
  archivalReference: string;
  cues: TranscriptCue[];
}

export const WARTIME_AUDIO_ARCHIVE: WartimeAudioRecord[] = [
  {
    id: 'audio-somme-veteran',
    category: 'oral_history',
    period: 'ww1',
    code: 'IWM-OH-4182',
    title: 'Before Zero Hour at Beaumont-Hamel',
    stationOrArchive: 'Imperial War Museum Sound Archive',
    frequencyLabel: 'Reel 03 · 78 RPM Acetate Master',
    frequencyMhz: 5.45,
    dateLabel: '1 July 1916 (Recorded 1974)',
    location: 'Somme Sector, Picardy, France',
    speakerName: 'Private Arthur Halstead',
    speakerRole: '1st Battalion, Lancashire Fusiliers',
    durationSec: 46,
    ambientProfile: 'phonograph_ww1',
    summary: 'Veteran oral testimony recalling the seven-day artillery bombardment, duckboard congestion, and eerie stillness when the mines blew beneath Hawthorn Ridge at 07:20.',
    archivalReference: 'IWM Sound Catalogue 4182 · Tape 2',
    cues: [
      {
        id: 'somme-1',
        startSec: 0,
        endSec: 11,
        speaker: 'Pte. A. Halstead',
        text: 'For six straight nights the howitzers never stopped. Your ribs vibrated against the chalk parapet even when you tried to sleep on the fire-step.',
        editorialNote: 'Refers to the preliminary British artillery barrage, 24–30 June 1916.',
      },
      {
        id: 'somme-2',
        startSec: 11,
        endSec: 23,
        speaker: 'Pte. A. Halstead',
        text: 'At twenty past seven the ground heaved like a ship’s deck. A vast plume of white chalk lifted out of Hawthorn Redoubt, and for one uncanny minute the guns seemed to draw breath.',
        editorialNote: 'Hawthorn Ridge mine detonation — 40,000 lb ammonal charge fired ten minutes before infantry assault.',
      },
      {
        id: 'somme-3',
        startSec: 23,
        endSec: 35,
        speaker: 'Pte. A. Halstead',
        text: 'We checked our sixty-pound packs, buckled the box respirators high on our chests, and waited for the sergeant’s brass whistle along the duckboards.',
      },
      {
        id: 'somme-4',
        startSec: 35,
        endSec: 46,
        speaker: 'Pte. A. Halstead',
        text: 'Even on the quietest summer morning now, when larks go up over wet clover, I hear that one minute of silence before the whistles blew.',
      },
    ],
  },
  {
    id: 'audio-christmas-truce',
    category: 'oral_history',
    period: 'ww1',
    code: 'CWM-OH-1914',
    title: 'Lanterns Across Frozen Mud at Ploegsteert Wood',
    stationOrArchive: 'Great War Veterans Oral Collection',
    frequencyLabel: 'Reel 01 · Field Oral Memoir',
    frequencyMhz: 5.92,
    dateLabel: '25 December 1914 (Recorded 1964)',
    location: 'Ypres Salient, Belgium',
    speakerName: 'Corporal Thomas Clements',
    speakerRole: 'Royal Warwickshire Regiment',
    durationSec: 42,
    ambientProfile: 'phonograph_ww1',
    summary: 'Personal memory of hard frost freezing the clay parapets solid on Christmas Eve 1914, followed by lantern signals and carols across No-Man’s-Land.',
    archivalReference: 'GWA Oral Record 1914-C · Tape 1',
    cues: [
      {
        id: 'truce-1',
        startSec: 0,
        endSec: 12,
        speaker: 'Cpl. T. Clements',
        text: 'After weeks of ankle-deep Flanders mud, the frost came down sharp on Christmas Eve and turned every shell hole crisp as biscuit china.',
      },
      {
        id: 'truce-2',
        startSec: 12,
        endSec: 25,
        speaker: 'Cpl. T. Clements',
        text: 'Opposite our sector, little paper lanterns appeared along the German parapet. Nobody fired. Someone lifted Stille Nacht into the freezing air.',
        editorialNote: 'Spontaneous informal truces occurred across roughly two-thirds of British–German sectors around Ypres.',
      },
      {
        id: 'truce-3',
        startSec: 25,
        endSec: 42,
        speaker: 'Cpl. T. Clements',
        text: 'At dawn both sides climbed out to bury the dead lying between the wire. We swapped plum pudding tins for brass uniform buttons before the artillery officers ordered us back down.',
      },
    ],
  },
  {
    id: 'audio-murrow-blitz',
    category: 'wartime_broadcast',
    period: 'ww2',
    code: 'CBS-LON-1940',
    title: 'London Is Burning — Rooftop Blitz Dispatch',
    stationOrArchive: 'CBS Shortwave Relay · London',
    frequencyLabel: '9.58 MHz Shortwave (31m Band)',
    frequencyMhz: 9.58,
    dateLabel: '21 September 1940',
    location: 'Langham Place Rooftop, London',
    speakerName: 'Edward R. Murrow',
    speakerRole: 'European Bureau Correspondent',
    durationSec: 45,
    ambientProfile: 'roof_broadcast',
    summary: 'Live wartime wireless dispatch transmitted across the Atlantic while German incendiary raids illuminated the Thames bend and anti-aircraft batteries fired from Hyde Park.',
    archivalReference: 'CBS Wartime Wireless Transcription 1940-09-21',
    cues: [
      {
        id: 'murrow-1',
        startSec: 0,
        endSec: 12,
        speaker: 'E. R. Murrow (Wireless)',
        text: 'This is London. I am standing again on a rooftop looking out over the blackout toward St. Paul’s Dome.',
      },
      {
        id: 'murrow-2',
        startSec: 12,
        endSec: 24,
        speaker: 'E. R. Murrow (Wireless)',
        text: 'Overhead, searchlight beams criss-cross low cloud like silver scissors, and down along the Thames the docks glow dull copper against the fog.',
        editorialNote: 'Transmitted via Post Office landline to Rugby shortwave transmitters for live US relay.',
      },
      {
        id: 'murrow-3',
        startSec: 24,
        endSec: 36,
        speaker: 'E. R. Murrow (Wireless)',
        text: 'You can hear the steady footsteps of wardens along the pavement below—ordinary men and women in tin helmets carrying sand buckets toward the sparks.',
      },
      {
        id: 'murrow-4',
        startSec: 36,
        endSec: 45,
        speaker: 'E. R. Murrow (Wireless)',
        text: 'The city has no illusions about tomorrow night, yet London holds its breath and answers the raid.',
      },
    ],
  },
  {
    id: 'audio-bbc-dday',
    category: 'wartime_broadcast',
    period: 'ww2',
    code: 'BBC-SHAEF-44',
    title: 'Allied Communiqué No. 1 — Landings in Normandy',
    stationOrArchive: 'BBC Home Service & Forces Programme',
    frequencyLabel: '6.18 MHz Shortwave / 877 kHz MW',
    frequencyMhz: 6.18,
    dateLabel: '6 June 1944 · 09:32 BST',
    location: 'Broadcasting House, London',
    speakerName: 'John Snagge',
    speakerRole: 'BBC Chief Continuity Announcer',
    durationSec: 44,
    ambientProfile: 'shortwave_ww2',
    summary: 'Historic morning bulletin announcing Operation Overlord to households across Britain and occupied Europe, preceded by the Beethoven fifth-symphony "V" call-sign.',
    archivalReference: 'BBC Sound Archive SHAEF Bulletin 06-06-44',
    cues: [
      {
        id: 'dday-1',
        startSec: 0,
        endSec: 11,
        speaker: 'BBC Announcer (J. Snagge)',
        text: 'D-Day morning, 09:32 Greenwich time. This is London calling on the Home and Allied Expeditionary Forces wavebands.',
        editorialNote: 'Preceded by the rhythmic Morse "V for Victory" drum signature used across BBC European broadcasts.',
      },
      {
        id: 'dday-2',
        startSec: 11,
        endSec: 23,
        speaker: 'BBC Announcer (J. Snagge)',
        text: 'Under the command of General Eisenhower, Allied naval forces, supported by strong air forces, began landing Allied armies this morning on the northern coast of France.',
      },
      {
        id: 'dday-3',
        startSec: 23,
        endSec: 34,
        speaker: 'BBC Announcer (J. Snagge)',
        text: 'Resistance networks across Normandy and Brittany have been alerted by coded personal messages carried on the BBC French Service.',
        editorialNote: 'Verlaine couplet messages transmitted the previous evening triggered rail sabotage behind German lines.',
      },
      {
        id: 'dday-4',
        startSec: 34,
        endSec: 44,
        speaker: 'BBC Announcer (J. Snagge)',
        text: 'Further dispatches from our amphibious correspondents will follow as beachheads between Cherbourg and Caen are secured.',
      },
    ],
  },
  {
    id: 'audio-nursing-oral',
    category: 'oral_history',
    period: 'ww2',
    code: 'IWM-OH-9811',
    title: 'Field Casualty Clearing Station Under Canvas',
    stationOrArchive: 'Allied Medical Corps Oral Record',
    frequencyLabel: 'Reel 07 · Archival Field Tape',
    frequencyMhz: 7.26,
    dateLabel: 'July 1944 (Recorded 1982)',
    location: 'Bayeux Mobile CCS No. 14, Normandy',
    speakerName: 'Sister Evelyn Carmichael',
    speakerRole: 'Queen Alexandra’s Imperial Military Nursing Service',
    durationSec: 40,
    ambientProfile: 'phonograph_ww1',
    summary: 'First-hand account of triage lighting inside canvas operating tents near Bayeux, penicillin distribution, and convoy evacuations.',
    archivalReference: 'IWM Oral History 9811 · Medical Wing',
    cues: [
      {
        id: 'nurse-1',
        startSec: 0,
        endSec: 13,
        speaker: 'Sr. E. Carmichael',
        text: 'We pitched forty-bed hospital tents in an orchard three miles behind Gold Beach. Petrol pressure lamps hung from the ridge poles all night under blackout hoods.',
      },
      {
        id: 'nurse-2',
        startSec: 13,
        endSec: 27,
        speaker: 'Sr. E. Carmichael',
        text: 'Every four hours we boiled syringes on spirit stoves to administer the new amber penicillin phials—miraculous compared with what my aunt remembered from the Somme.',
        editorialNote: 'Mass production of penicillin halved wound-infection mortality in Allied 1944 campaigns.',
      },
      {
        id: 'nurse-3',
        startSec: 27,
        endSec: 40,
        speaker: 'Sr. E. Carmichael',
        text: 'Before dawn, ambulance Dakotas landed on wire-mesh airstrips to carry stabilised boys back to Portsmouth before midday.',
      },
    ],
  },
];
