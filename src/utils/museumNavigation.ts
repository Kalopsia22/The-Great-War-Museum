import type { ArtefactRecord, BattleRecord, MuseumGallery } from '../data/types';

export type SpatialViewMode =
  | 'exterior'
  | 'rotunda'
  | 'chamber'
  | 'amphitheatre'
  | 'wing_atlas'
  | 'wing_aviation'
  | 'wing_remembrance'
  | 'wing_auditorium'
  | 'vestibule_ww1'
  | 'room_ww1_battles'
  | 'vestibule_ww2'
  | 'room_ww2_battles';

export const WING_CHAMBER_CONFIG: Record<
  'wing_atlas' | 'wing_aviation' | 'wing_remembrance' | 'wing_auditorium',
  {
    angle: number;
    title: string;
    subtitle: string;
    wingId: 'atlas' | 'aviation' | 'timeline' | 'films';
    route: string;
  }
> = {
  wing_atlas: {
    angle: -Math.PI * 0.728,
    title: 'Cartographic Atlas Wing',
    subtitle: 'Obsidian Meridian Table & Frontline Relief Hall',
    wingId: 'atlas',
    route: '/atlas',
  },
  wing_aviation: {
    angle: -Math.PI * 0.576,
    title: 'Aviation & Maritime Engineering Hall',
    subtitle: 'Suspended Spitfire Mk I Airframe, Chain Home Radar & Amphibious Relics',
    wingId: 'aviation',
    route: '/museum?view=wing_aviation',
  },
  wing_remembrance: {
    angle: -Math.PI * 0.424,
    title: 'Hall of Remembrance & Testimony',
    subtitle: 'Memorial Light Slits, ICRC Tracing Stele & Community Voices',
    wingId: 'timeline',
    route: '/life',
  },
  wing_auditorium: {
    angle: -Math.PI * 0.272,
    title: 'Imperial Documentary Auditorium',
    subtitle: 'Stepped Mahogany Screening Vestibule & Archival Reels',
    wingId: 'films',
    route: '/films',
  },
};

export interface AviationHallStation {
  artefactId: string;
  shortLabel: string;
  title: string;
  engineeringNote: string;
  plinthPosition: [number, number, number];
  rotationY: number;
  cameraFocusPosition: [number, number, number];
  cameraFocusTarget: [number, number, number];
}

export const AVIATION_HALL_STATIONS: readonly AviationHallStation[] = [
  {
    artefactId: 'art-spitfire-study',
    shortLabel: 'Spitfire Mk I',
    title: 'Supermarine Spitfire Mk I Airframe Study',
    engineeringNote: 'Elliptical stressed-skin Alclad wing & Rolls-Royce Merlin aerodynamic profile (1938–1941)',
    plinthPosition: [-3.4, 0, -2.0],
    rotationY: 0.26,
    cameraFocusPosition: [-2.05, 2.25, 1.85],
    cameraFocusTarget: [-3.4, 1.28, -2.0],
  },
  {
    artefactId: 'art-chain-home-radar',
    shortLabel: 'Chain Home RDF',
    title: 'Chain Home RDF Receiver & Dipole Array',
    engineeringNote: 'Early-warning coastal VHF radio direction-finding console for Fighter Command sectors (1940)',
    plinthPosition: [-1.15, 0, -2.85],
    rotationY: 0.1,
    cameraFocusPosition: [-0.75, 2.2, 1.15],
    cameraFocusTarget: [-1.15, 1.28, -2.85],
  },
  {
    artefactId: 'art-naval-sextant',
    shortLabel: 'Admiralty Sextant',
    title: 'Admiralty Pattern Marine Navigation Sextant',
    engineeringNote: 'Micrometer drum celestial navigation instrument sustaining radio-silent Atlantic convoys',
    plinthPosition: [1.15, 0, -2.85],
    rotationY: -0.1,
    cameraFocusPosition: [0.75, 2.2, 1.15],
    cameraFocusTarget: [1.15, 1.28, -2.85],
  },
  {
    artefactId: 'art-normandy-lcvp',
    shortLabel: 'Higgins LCVP',
    title: 'Higgins LCVP Amphibious Drop-Ramp Craft',
    engineeringNote: 'Shallow-draft plywood hull & steel bow ramp engineered for Omaha & Utah landings (June 1944)',
    plinthPosition: [3.4, 0, -2.0],
    rotationY: -0.26,
    cameraFocusPosition: [2.05, 2.25, 1.85],
    cameraFocusTarget: [3.4, 1.28, -2.0],
  },
];

export interface BattleVestibuleDef {
  vestibuleMode: 'vestibule_ww1' | 'vestibule_ww2';
  roomMode: 'room_ww1_battles' | 'room_ww2_battles';
  period: 'ww1' | 'ww2';
  galleryId: string;
  title: string;
  subtitle: string;
  roomTitle: string;
  roomSubtitle: string;
  portalAngle: number;
  centerpieceImageKey: string;
  centerpieceTitle: string;
  flankArtefactIds: string[];
  slabColorHex: string;
}

export const BATTLE_VESTIBULE_CONFIG: Record<
  'vestibule_ww1' | 'vestibule_ww2',
  BattleVestibuleDef
> = {
  vestibule_ww1: {
    vestibuleMode: 'vestibule_ww1',
    roomMode: 'room_ww1_battles',
    period: 'ww1',
    galleryId: 'gal-12',
    title: 'WWI Battles Vestibule',
    subtitle: 'Honed Limestone & Burmese Teak Foyer · Gateway to All Nine 1914–1918 Campaigns',
    roomTitle: 'Room I · WWI Battles Exhibition Hall (1914–1918)',
    roomSubtitle: 'Verdun · Marne · Somme · Gallipoli · Tannenberg · Jutland · Passchendaele · Caporetto · Hundred Days',
    portalAngle: -Math.PI * 0.88,
    centerpieceImageKey: 'ww1WesternFront',
    centerpieceTitle: 'Western, Naval & Alpine Fronts (1914–1918)',
    flankArtefactIds: ['art-brodie-helmet', 'art-verdun-shell', 'art-marne-telephone', 'art-jutland-rangefinder'],
    slabColorHex: '#E5DFD2',
  },
  vestibule_ww2: {
    vestibuleMode: 'vestibule_ww2',
    roomMode: 'room_ww2_battles',
    period: 'ww2',
    galleryId: 'gal-13',
    title: 'WWII Battles Vestibule',
    subtitle: 'Honed Limestone & Burmese Teak Foyer · Gateway to All Eight 1939–1945 Campaigns',
    roomTitle: 'Room II · WWII Battles Exhibition Hall (1939–1945)',
    roomSubtitle: 'Britain · Atlantic · Stalingrad · Midway · El Alamein · Kursk · Normandy · Ardennes Bulge',
    portalAngle: -Math.PI * 0.12,
    centerpieceImageKey: 'ww2NormandyCoast',
    centerpieceTitle: 'Global Coalitions, Desert & Steppe (1939–1945)',
    flankArtefactIds: ['art-enigma-m3', 'art-chain-home-radar', 'art-alamein-compass', 'art-kursk-optics'],
    slabColorHex: '#DED7C8',
  },
};

export interface BattleHallStation {
  battle: BattleRecord;
  artefact: ArtefactRecord;
  displayKind: 'relic3d' | 'photoframe';
  index: number;
  plinthPosition: [number, number, number];
  plinthVariant: 'hexagon' | 'cylinder' | 'slab';
  rotationY: number;
  cameraFocusPosition: [number, number, number];
  cameraFocusTarget: [number, number, number];
}

export const BATTLE_PRIMARY_ARTEFACT: Record<string, string> = {
  'battle-verdun': 'art-verdun-shell',
  'battle-marne': 'art-marne-telephone',
  'battle-somme': 'art-brodie-helmet',
  'battle-gallipoli': 'art-gallipoli-heliograph',
  'battle-tannenberg': 'art-trench-periscope',
  'battle-jutland': 'art-jutland-rangefinder',
  'battle-passchendaele': 'art-passchendaele-duckboard',
  'battle-caporetto': 'art-caporetto-photoframe',
  'battle-hundred-days': 'art-mark-iv-tank',
  'battle-britain': 'art-chain-home-radar',
  'battle-atlantic': 'art-enigma-m3',
  'battle-stalingrad': 'art-stalingrad-mortar',
  'battle-midway': 'art-naval-sextant',
  'battle-el-alamein': 'art-alamein-compass',
  'battle-kursk': 'art-kursk-optics',
  'battle-normandy': 'art-normandy-lcvp',
  'battle-bulge': 'art-bulge-photoframe',
};

export function computeBattleHallStations(
  period: 'ww1' | 'ww2',
  battles: BattleRecord[],
  artefacts: ArtefactRecord[]
): BattleHallStation[] {
  const periodBattles = battles.filter((b) => b.period === period);
  const artefactMap = new Map(artefacts.map((a) => [a.id, a]));
  const fallbackArtefacts = artefacts.filter((a) => a.period === period);

  const ww1Slots: Array<{ pos: [number, number, number]; variant: 'hexagon' | 'cylinder' | 'slab'; rot: number }> = [
    { pos: [-6.15, 0, -0.35], variant: 'hexagon', rot: 0.3 },
    { pos: [-4.15, 0, -2.05], variant: 'cylinder', rot: 0.2 },
    { pos: [-2.15, 0, 0.25], variant: 'slab', rot: 0.12 },
    { pos: [-0.25, 0, -1.85], variant: 'hexagon', rot: 0.04 },
    { pos: [1.65, 0, 0.35], variant: 'cylinder', rot: -0.04 },
    { pos: [3.45, 0, -2.05], variant: 'slab', rot: -0.14 },
    { pos: [5.25, 0, 0.15], variant: 'hexagon', rot: -0.22 },
    { pos: [6.85, 0, -1.75], variant: 'cylinder', rot: -0.28 },
    { pos: [8.45, 0, -0.15], variant: 'slab', rot: -0.34 },
  ];

  const ww2Slots: Array<{ pos: [number, number, number]; variant: 'hexagon' | 'cylinder' | 'slab'; rot: number }> = [
    { pos: [-5.85, 0, -0.35], variant: 'hexagon', rot: 0.28 },
    { pos: [-3.75, 0, -2.0], variant: 'slab', rot: 0.18 },
    { pos: [-1.55, 0, 0.25], variant: 'cylinder', rot: 0.08 },
    { pos: [0.55, 0, -1.85], variant: 'hexagon', rot: -0.02 },
    { pos: [2.55, 0, 0.32], variant: 'slab', rot: -0.12 },
    { pos: [4.55, 0, -1.95], variant: 'cylinder', rot: -0.2 },
    { pos: [6.35, 0, 0.15], variant: 'hexagon', rot: -0.28 },
    { pos: [8.15, 0, -1.55], variant: 'slab', rot: -0.34 },
  ];

  const slots = period === 'ww1' ? ww1Slots : ww2Slots;

  return periodBattles.map((battle, idx) => {
    const mappedId = BATTLE_PRIMARY_ARTEFACT[battle.id];
    const matched =
      (mappedId ? artefactMap.get(mappedId) : undefined) ??
      artefacts.find((a) => a.relatedBattleIds.includes(battle.id)) ??
      fallbackArtefacts[idx % Math.max(1, fallbackArtefacts.length)] ??
      artefacts[0];

    const displayKind: 'relic3d' | 'photoframe' =
      matched.model3DType === 'none' ? 'photoframe' : 'relic3d';

    const slot = slots[idx] ?? {
      pos: [-5.5 + idx * 1.9, 0, idx % 2 === 0 ? 0.15 : -1.75] as [number, number, number],
      variant: 'hexagon' as const,
      rot: 0,
    };

    return {
      battle,
      artefact: matched,
      displayKind,
      index: idx,
      plinthPosition: slot.pos,
      plinthVariant: slot.variant,
      rotationY: slot.rot,
      cameraFocusPosition: [
        Number((slot.pos[0] * 0.72).toFixed(3)),
        2.15,
        Number((slot.pos[2] + 4.25).toFixed(3)),
      ],
      cameraFocusTarget: [
        slot.pos[0],
        1.25,
        slot.pos[2],
      ],
    };
  });
}

export interface FloorplanNode {
  galleryId: string;
  number: string;
  title: string;
  periodLabel: string;
  x: number; // SVG coordinate in 0..360 viewBox
  y: number;
  angleRad: number;
  ringRadius: number;
}

export interface HelicalGalleryStation {
  galleryId: string;
  index: number;
  number: string;
  title: string;
  periodLabel: string;
  angleRad: number;
  elevationY: number;
  plinthPosition: [number, number, number];
  plinthRotationY: number;
  muralPosition: [number, number, number];
  muralRotationY: number;
  waypointPosition: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface PlinthPlacement {
  artefactId: string;
  position: [number, number, number];
  rotationY: number;
  waypointPosition: [number, number, number];
}

export interface CameraFraming {
  position: [number, number, number];
  target: [number, number, number];
}

export interface GuidedTourStop {
  id: string;
  stepNumber: number;
  galleryId: string;
  artefactId: string;
  viewMode: SpatialViewMode;
  roomLabel: string;
  headline: string;
  curatorialNarration: string;
  archivalWitnessNote: string;
}

export interface ExhibitionTrail {
  id: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  estimatedMinutes: number;
  badgeId: string;
  stops: GuidedTourStop[];
}

export interface CompletionBadgeDef {
  id: string;
  title: string;
  subtitle: string;
  criteriaLabel: string;
  accentHex: string;
}

export const HELICAL_RAMP_START_ANGLE = Math.PI * 0.64;
export const HELICAL_RAMP_TOTAL_SWEEP = Math.PI * 1.72; // Unobstructed 310° ascending spiral clearing the South Sanctuary Portal
export const HELICAL_RAMP_CENTER_RADIUS = 8.4;
export const HELICAL_RAMP_WIDTH = 2.5;
export const HELICAL_RAMP_BASE_Y = 0.55;
export const HELICAL_RAMP_RISE_Y = 6.95;

export const GUIDED_TOUR_STOPS: GuidedTourStop[] = [
  {
    id: 'tour-01',
    stepNumber: 1,
    galleryId: 'gal-02',
    artefactId: 'art-brodie-helmet',
    viewMode: 'rotunda',
    roomLabel: 'Main Rotunda Courtyard',
    headline: 'Industrialised Warfare & the Steel Helmet (1915)',
    curatorialNarration:
      'Begin in the sunlit limestone Rotunda before gliding through the surrounding wings. On the Western Front, airburst shrapnel forced armies to redesign soldiers’ basic protection within months of trench deadlock.',
    archivalWitnessNote:
      'Documented in Imperial War Museums equipment trials and War Office medical returns (1915–1916).',
  },
  {
    id: 'tour-02',
    stepNumber: 2,
    galleryId: 'gal-12',
    artefactId: 'art-verdun-shell',
    viewMode: 'room_ww1_battles',
    roomLabel: 'Room I · WWI Battles Hall',
    headline: 'Verdun & Material Attrition (1916)',
    curatorialNarration:
      'Glide straight into the First World War Campaign Hall. Across the Meuse hills and Somme chalkdowns, millions of brass cartridge cases marked the transformation of battle into continuous industrial supply.',
    archivalWitnessNote:
      'Service Historique de la Défense artillery logs and Verdun sector maps (February–December 1916).',
  },
  {
    id: 'tour-03',
    stepNumber: 3,
    galleryId: 'gal-03',
    artefactId: 'art-versailles-folio',
    viewMode: 'wing_atlas',
    roomLabel: 'Cartographic Atlas Wing',
    headline: 'Shifting Borders & Strategic Cartography (1919–1944)',
    curatorialNarration:
      'Step across the Obsidian Meridian Table to trace how frontlines, naval blockades, and treaty boundaries redrew Europe and the Pacific between 1914 and 1945.',
    archivalWitnessNote:
      'Foreign Office cartographic folios and SHAEF operational relief plates.',
  },
  {
    id: 'tour-04',
    stepNumber: 4,
    galleryId: 'gal-08',
    artefactId: 'art-spitfire-study',
    viewMode: 'wing_aviation',
    roomLabel: 'Aviation & Maritime Engineering Hall',
    headline: 'Elliptical Wings & Integrated Air Defence (1940)',
    curatorialNarration:
      'Enter the skylit steel-truss hall beneath the suspended Supermarine Spitfire Mk I. Paired with coastal Chain Home radar, aerodynamic engineering turned early warning into coordinated interception.',
    archivalWitnessNote:
      'RAF Fighter Command Operational Record Books (AIR 24/25) and IWM aeronautical trials.',
  },
  {
    id: 'tour-05',
    stepNumber: 5,
    galleryId: 'gal-13',
    artefactId: 'art-enigma-m3',
    viewMode: 'room_ww2_battles',
    roomLabel: 'Room II · WWII Battles Hall',
    headline: 'Signals Intelligence & Combined Operations (1939–1945)',
    curatorialNarration:
      'Move into the Second World War Campaign Hall, where rotor cipher breaking, desert navigation, and amphibious landings converged across global theatres.',
    archivalWitnessNote:
      'Declassified Government Code & Cypher School (GC&CS) archives at The National Archives (HW series).',
  },
  {
    id: 'tour-06',
    stepNumber: 6,
    galleryId: 'gal-10',
    artefactId: 'art-icrc-index',
    viewMode: 'wing_remembrance',
    roomLabel: 'Hall of Remembrance & Testimony',
    headline: 'Humanitarian Tracing & Civilian Memory',
    curatorialNarration:
      'Pause beneath the tall daylight slits of the Memorial Hall. Millions of handwritten Prisoner of War and displaced-family cards preserved human identity amid global catastrophe.',
    archivalWitnessNote:
      'International Committee of the Red Cross Central Prisoners of War Agency ledgers (Geneva).',
  },
  {
    id: 'tour-07',
    stepNumber: 7,
    galleryId: 'gal-11',
    artefactId: 'art-dispatch-folio',
    viewMode: 'wing_auditorium',
    roomLabel: 'Imperial Documentary Auditorium',
    headline: 'Archival Reels & the Road to Peace (1945)',
    curatorialNarration:
      'Conclude in the stepped mahogany screening hall—uniting thirty-one years of field dispatches, naval logs, and eyewitness film reels into reflection and civic peace.',
    archivalWitnessNote:
      'SHAEF operational directives and 1945 diplomatic charters preserved in public archives.',
  },
];

export const EXHIBITION_TRAILS: readonly ExhibitionTrail[] = [
  {
    id: 'trail-grand-tour',
    title: 'Grand Museum Survey (1914–1945)',
    shortLabel: 'Grand Survey',
    subtitle: 'Seven-room spatial journey across the Rotunda, Campaign Halls, Atlas, Aviation & Remembrance',
    estimatedMinutes: 8,
    badgeId: 'badge-grand-survey-fellow',
    stops: GUIDED_TOUR_STOPS,
  },
  {
    id: 'trail-sky-and-sea',
    title: 'War in the Sky & at Sea',
    shortLabel: 'Sky & Sea',
    subtitle: 'Aeronautical, radar, celestial navigation & Normandy amphibious engineering trail',
    estimatedMinutes: 5,
    badgeId: 'badge-sky-maritime-engineer',
    stops: [
      {
        id: 'sky-01',
        stepNumber: 1,
        galleryId: 'gal-08',
        artefactId: 'art-spitfire-study',
        viewMode: 'wing_aviation',
        roomLabel: 'Aviation & Maritime Engineering Hall',
        headline: 'Supermarine Spitfire Mk I & Stressed-Skin Aerodynamics',
        curatorialNarration:
          'Examine the suspended Spitfire airframe and elliptical wing geometry engineered to balance high dive speeds with tight turning agility over southern England.',
        archivalWitnessNote:
          'Supermarine wind-tunnel blueprints & Fighter Command maintenance logs (1938–1940).',
      },
      {
        id: 'sky-02',
        stepNumber: 2,
        galleryId: 'gal-15',
        artefactId: 'art-chain-home-radar',
        viewMode: 'wing_aviation',
        roomLabel: 'Aviation & Maritime Engineering Hall',
        headline: 'Chain Home RDF & Dowding Control Networks',
        curatorialNarration:
          'Coastal steel towers measured incoming raid altitude and bearing across the Channel, feeding live vector plots directly to sector squadrons.',
        archivalWitnessNote:
          'Bawdsey Research Station RDF trials & Sector Filter Room logs.',
      },
      {
        id: 'sky-03',
        stepNumber: 3,
        galleryId: 'gal-07',
        artefactId: 'art-naval-sextant',
        viewMode: 'wing_aviation',
        roomLabel: 'Aviation & Maritime Engineering Hall',
        headline: 'Admiralty Sextants & North Atlantic Convoys',
        curatorialNarration:
          'When wireless silence forbade radio beacons, escort captains took horizon and star sights to hold merchant formations intact against U-boat wolfpacks.',
        archivalWitnessNote:
          'Admiralty Atlantic convoy logs & Canadian War Museum maritime holdings.',
      },
      {
        id: 'sky-04',
        stepNumber: 4,
        galleryId: 'gal-13',
        artefactId: 'art-normandy-lcvp',
        viewMode: 'room_ww2_battles',
        roomLabel: 'Room II · WWII Battles Hall',
        headline: 'Higgins LCVP & Operation Overlord Landing Beaches',
        curatorialNarration:
          'Cross into the WWII Campaign Hall to view the Normandy beachhead relief alongside the shallow-draft drop-ramp craft that bridged sea and shore.',
        archivalWitnessNote:
          'Combined Operations landing tables for Omaha & Gold sectors (June 6, 1944).',
      },
    ],
  },
  {
    id: 'trail-1914-1945-arc',
    title: 'The 1914–1945 Crucible & Testimony',
    shortLabel: '1914–1945 Arc',
    subtitle: 'From the first trench periscopes to interwar diplomacy, human tracing & documentary memory',
    estimatedMinutes: 6,
    badgeId: 'badge-crucible-archivist',
    stops: [
      {
        id: 'arc-01',
        stepNumber: 1,
        galleryId: 'gal-12',
        artefactId: 'art-trench-periscope',
        viewMode: 'vestibule_ww1',
        roomLabel: 'WWI Battles Vestibule',
        headline: 'Sightlines from Below Ground (1915)',
        curatorialNarration:
          'Begin in the WWI Limestone Vestibule where twin-mirror trench periscopes allowed observers to scan parapets without exposing themselves to sniper fire.',
        archivalWitnessNote:
          'Commonwealth field engineering inventories from the Somme & Ypres salients.',
      },
      {
        id: 'arc-02',
        stepNumber: 2,
        galleryId: 'gal-06',
        artefactId: 'art-mark-iv-tank',
        viewMode: 'room_ww1_battles',
        roomLabel: 'Room I · WWI Battles Hall',
        headline: 'Rhomboidal Armour at Cambrai (1917)',
        curatorialNarration:
          'Step beside the First World War terrain table as armoured tracks first crossed wide trench belts in massed surprise.',
        archivalWitnessNote:
          'Operational diaries of the Tank Corps at Cambrai (November 1917).',
      },
      {
        id: 'arc-03',
        stepNumber: 3,
        galleryId: 'gal-03',
        artefactId: 'art-versailles-folio',
        viewMode: 'wing_atlas',
        roomLabel: 'Cartographic Atlas Wing',
        headline: 'Versailles Boundaries & Fractured Peace (1919–1938)',
        curatorialNarration:
          'Explore the relief table across the interwar decades as treaties dissolved and new strategic fault lines emerged.',
        archivalWitnessNote:
          'League of Nations border commission cartographic plates.',
      },
      {
        id: 'arc-04',
        stepNumber: 4,
        galleryId: 'gal-10',
        artefactId: 'art-icrc-index',
        viewMode: 'wing_remembrance',
        roomLabel: 'Hall of Remembrance & Testimony',
        headline: 'Letters, Parcels & ICRC Tracing Ledgers',
        curatorialNarration:
          'Step into the quiet daylight sanctuary dedicated to civilians, medics, and millions of missing persons traced across borders.',
        archivalWitnessNote:
          'International Committee of the Red Cross archives, Geneva.',
      },
      {
        id: 'arc-05',
        stepNumber: 5,
        galleryId: 'gal-11',
        artefactId: 'art-dispatch-folio',
        viewMode: 'wing_auditorium',
        roomLabel: 'Imperial Documentary Auditorium',
        headline: 'Preserving Testimony on Archival Film',
        curatorialNarration:
          'Take a seat in the mahogany auditorium to examine curated campaign chapters and oral histories preserved for future generations.',
        archivalWitnessNote:
          'Public Broadcasting & National Film Archive restoration reels.',
      },
    ],
  },
];

export const COMPLETION_BADGES: readonly CompletionBadgeDef[] = [
  {
    id: 'badge-rotunda-wayfinder',
    title: 'Rotunda Wayfinder',
    subtitle: 'Explore at least 3 distinct museum galleries or architectural wings.',
    criteriaLabel: '3+ Galleries or Wings Visited',
    accentHex: '#C5A059',
  },
  {
    id: 'badge-grand-survey-fellow',
    title: 'Grand Survey Fellow',
    subtitle: 'Complete every stop along the 7-room Grand Museum Survey trail.',
    criteriaLabel: 'Grand Survey Trail (7/7)',
    accentHex: '#D8B154',
  },
  {
    id: 'badge-sky-maritime-engineer',
    title: 'Sky & Sea Engineer',
    subtitle: 'Complete the War in the Sky & at Sea trail through the Aviation & Maritime Hall.',
    criteriaLabel: 'Sky & Sea Trail (4/4)',
    accentHex: '#6893B5',
  },
  {
    id: 'badge-crucible-archivist',
    title: 'Archive & Testimony Fellow',
    subtitle: 'Complete the 1914–1945 Crucible & Testimony trail from the Somme to Geneva.',
    criteriaLabel: '1914–1945 Arc Trail (5/5)',
    accentHex: '#9C7B47',
  },
  {
    id: 'badge-museum-curator',
    title: 'Senior Museum Docent',
    subtitle: 'Complete all 3 spatial exhibition trails and bookmark 3 or more artefacts.',
    criteriaLabel: 'All 3 Trails + 3 Saved Relics',
    accentHex: '#EAE0C8',
  },
];

export function getExhibitionTrailById(trailId: string): ExhibitionTrail {
  return EXHIBITION_TRAILS.find((t) => t.id === trailId) ?? EXHIBITION_TRAILS[0];
}

export function computeTrailProgress(
  trail: ExhibitionTrail,
  visitedStopIds: readonly string[]
): {
  completedCount: number;
  totalStops: number;
  percent: number;
  isComplete: boolean;
} {
  const visitedSet = new Set(visitedStopIds);
  const totalStops = trail.stops.length;
  const completedCount = trail.stops.filter((stop) => visitedSet.has(stop.id)).length;
  const percent = totalStops === 0 ? 0 : Math.round((completedCount / totalStops) * 100);
  return {
    completedCount,
    totalStops,
    percent,
    isComplete: totalStops > 0 && completedCount === totalStops,
  };
}

export function resolveUnlockedBadges(input: {
  visitedStopIds: readonly string[];
  visitedGalleryIds: readonly string[];
  completedTrailIds?: readonly string[];
  savedArtefactIds: readonly string[];
}): { completedTrailIds: string[]; earnedBadgeIds: string[] } {
  const completedSet = new Set(input.completedTrailIds ?? []);
  for (const trail of EXHIBITION_TRAILS) {
    if (computeTrailProgress(trail, input.visitedStopIds).isComplete) {
      completedSet.add(trail.id);
    }
  }

  const earnedSet = new Set<string>();
  if (input.visitedGalleryIds.length >= 3 || input.visitedStopIds.length >= 3) {
    earnedSet.add('badge-rotunda-wayfinder');
  }
  for (const trail of EXHIBITION_TRAILS) {
    if (completedSet.has(trail.id)) {
      earnedSet.add(trail.badgeId);
    }
  }
  if (
    EXHIBITION_TRAILS.every((trail) => completedSet.has(trail.id)) &&
    input.savedArtefactIds.length >= 3
  ) {
    earnedSet.add('badge-museum-curator');
  }

  return {
    completedTrailIds: EXHIBITION_TRAILS.map((t) => t.id).filter((id) => completedSet.has(id)),
    earnedBadgeIds: COMPLETION_BADGES.map((b) => b.id).filter((id) => earnedSet.has(id)),
  };
}

/**
 * Allows touchpad two-finger scroll and pinch-to-zoom (ctrlKey/metaKey) to zoom OrbitControls
 * cleanly inside the Rotunda Courtyard without hijacking the camera onto the ascending ramp.
 */
export function shouldWheelAdvanceSpiralRamp(input: {
  enteredMuseum: boolean;
  viewMode: SpatialViewMode;
  rotundaExploreMode: 'courtyard' | 'spiral';
  vrMode: string;
  ctrlKey: boolean;
  metaKey: boolean;
}): boolean {
  if (!input.enteredMuseum) return false;
  if (input.viewMode !== 'rotunda') return false;
  if (input.rotundaExploreMode !== 'spiral') return false;
  if (input.vrMode === 'stereoscopic') return false;
  if (input.ctrlKey || input.metaKey) return false;
  return true;
}

const GALLERY_VISUAL_KEYS: Record<string, string> = {
  'gal-01': 'parchmentDispatch',
  'gal-02': 'relicBrodieHelmet',
  'gal-03': 'museumCartographyWing',
  'gal-04': 'relicEnigmaM3',
  'gal-05': 'museumVitrineWW2',
  'gal-06': 'relicMarkIvTank',
  'gal-07': 'relicNavalSextant',
  'gal-08': 'relicSpitfireStudy',
  'gal-09': 'homefrontHall',
  'gal-10': 'memorialLightwell',
  'gal-11': 'museumAuditorium',
  'gal-12': 'relicHowitzerShell',
  'gal-13': 'relicFieldMortar',
  'gal-14': 'relicSignalHeliograph',
  'gal-15': 'relicChainHomeRadar',
};

export function getGalleryPreferredSpatialMode(galleryId: string): SpatialViewMode | null {
  if (galleryId === 'gal-12') return 'vestibule_ww1';
  if (galleryId === 'gal-13') return 'vestibule_ww2';
  return null;
}

export function getGalleryVisualKey(galleryId: string): string {
  return GALLERY_VISUAL_KEYS[galleryId] ?? 'heroAtrium';
}

export function computeRelicParallaxTilt(
  normX: number,
  normY: number,
  maxDeg = 7,
  reducedMotion = false
): { rotateX: number; rotateY: number; shiftX: number; shiftY: number } {
  if (reducedMotion) {
    return { rotateX: 0, rotateY: 0, shiftX: 0, shiftY: 0 };
  }
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-cy * maxDeg).toFixed(3)),
    rotateY: Number((cx * maxDeg).toFixed(3)),
    shiftX: Number((-cx * 10).toFixed(2)),
    shiftY: Number((-cy * 8).toFixed(2)),
  };
}

export const ENTRANCE_PORTAL_IMAGE = '/assets/aistudio/im3_2b775486.jpeg';

export function computeEntranceParallaxState(
  normX: number,
  normY: number,
  elapsedSec: number,
  reducedMotion = false
): {
  scale: number;
  panX: number;
  panY: number;
  rotateX: number;
  rotateY: number;
  portalGlow: number;
} {
  if (reducedMotion) {
    return {
      scale: 1.03,
      panX: 0,
      panY: 0,
      rotateX: 0,
      rotateY: 0,
      portalGlow: 0.65,
    };
  }
  const t = Math.max(0, elapsedSec);
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  const breath = Math.sin(t * 0.42);
  const driftX = Math.sin(t * 0.27) * 6.5;
  const driftY = Math.cos(t * 0.31) * 4.5;

  return {
    scale: Number((1.055 + breath * 0.022).toFixed(4)),
    panX: Number((-cx * 14 + driftX).toFixed(2)),
    panY: Number((-cy * 9 + driftY).toFixed(2)),
    rotateX: Number((-cy * 2.4).toFixed(3)),
    rotateY: Number((cx * 3.0).toFixed(3)),
    portalGlow: Number((0.68 + 0.28 * (0.5 + 0.5 * Math.sin(t * 1.15))).toFixed(4)),
  };
}

export interface EntranceBootParams {
  showEntranceThreshold?: boolean;
  introParam?: boolean;
  autostart?: boolean;
  viewParam?: string | null;
  galleryParam?: string | null;
  artefactParam?: string | null;
  tourParam?: boolean;
  floorplanParam?: boolean;
}

export function shouldShowEntranceOnBoot(options: EntranceBootParams): boolean {
  const {
    showEntranceThreshold = false,
    introParam = false,
    autostart = false,
    viewParam = null,
    galleryParam = null,
    artefactParam = null,
    tourParam = false,
    floorplanParam = false,
  } = options;

  if (!showEntranceThreshold && !introParam) return false;
  if (autostart || tourParam || floorplanParam) return false;
  if (galleryParam || artefactParam) return false;
  if (viewParam) return false;
  return true;
}

export function computeRelicSpotlightPhase(
  elapsedSec: number,
  reducedMotion = false
): { beamPos: number; zoomScale: number; glowStrength: number } {
  if (reducedMotion) {
    return { beamPos: 0.5, zoomScale: 1, glowStrength: 0.35 };
  }
  const t = Math.max(0, elapsedSec);
  const beamPos = 0.5 + 0.42 * Math.sin(t * 0.72);
  const zoomScale = 1.035 + 0.025 * Math.sin(t * 0.45);
  const glowStrength = 0.48 + 0.22 * (0.5 + 0.5 * Math.cos(t * 0.9));
  return {
    beamPos: Number(beamPos.toFixed(4)),
    zoomScale: Number(zoomScale.toFixed(4)),
    glowStrength: Number(glowStrength.toFixed(4)),
  };
}

/**
 * Computes deterministic 3D helical ramp coordinates (elevation, plinth pedestal,
 * curved gallery bay mural, and unobstructed camera framing) for all 11 galleries.
 */
export function computeHelicalGalleryStations(
  galleries: MuseumGallery[]
): HelicalGalleryStation[] {
  if (galleries.length === 0) return [];
  const total = galleries.length;

  return galleries.map((gal, idx) => {
    const t = total === 1 ? 0 : idx / (total - 1);
    const angleRad = HELICAL_RAMP_START_ANGLE + t * HELICAL_RAMP_TOTAL_SWEEP;
    const elevationY = Number((HELICAL_RAMP_BASE_Y + t * HELICAL_RAMP_RISE_Y).toFixed(3));

    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    // Pedestal rests squarely near the outer-middle of the 2.5m spiral ramp deck
    const plinthR = 8.85;
    const px = Number((cosA * plinthR).toFixed(3));
    const pz = Number((sinA * plinthR).toFixed(3));
    const plinthRotationY = Number((-angleRad - Math.PI / 2).toFixed(3));

    // Curved bay mural framed comfortably inside the outer colonnade shell wall
    const muralR = 9.82;
    const mx = Number((cosA * muralR).toFixed(3));
    const mz = Number((sinA * muralR).toFixed(3));

    // Walk waypoint right in front of the vitrine along the inner ramp track
    const wpR = 7.75;
    const wx = Number((cosA * wpR).toFixed(3));
    const wz = Number((sinA * wpR).toFixed(3));

    // Eye-level camera positioned inside the balustrade so frame and plaque clear the top navbar
    const camAngle = angleRad - 0.14;
    const camR = 4.88;
    const cx = Number((Math.cos(camAngle) * camR).toFixed(3));
    const cz = Number((Math.sin(camAngle) * camR).toFixed(3));

    return {
      galleryId: gal.id,
      index: idx,
      number: gal.number,
      title: gal.title,
      periodLabel: gal.periodLabel,
      angleRad: Number(angleRad.toFixed(4)),
      elevationY,
      plinthPosition: [px, elevationY, pz],
      plinthRotationY,
      muralPosition: [mx, elevationY, mz],
      muralRotationY: plinthRotationY,
      waypointPosition: [wx, Number((elevationY + 0.03).toFixed(3)), wz],
      cameraPosition: [cx, Number((elevationY + 2.08).toFixed(3)), cz],
      cameraTarget: [px, Number((elevationY + 2.02).toFixed(3)), pz],
    };
  });
}

/**
 * Smoothly interpolates camera position and look target along the continuous Francis Kéré
 * helical ramp for scroll-wheel spatial progression (progress in [0, 1]).
 */
export function computeCameraOnHelicalRamp(progress: number): CameraFraming {
  const t = Math.max(0, Math.min(1, progress));
  const angleRad = HELICAL_RAMP_START_ANGLE + t * HELICAL_RAMP_TOTAL_SWEEP;
  const elevationY = HELICAL_RAMP_BASE_Y + t * HELICAL_RAMP_RISE_Y;

  const camAngle = angleRad - 0.14;
  const camR = 4.88;
  const plinthR = 8.78;

  return {
    position: [
      Number((Math.cos(camAngle) * camR).toFixed(3)),
      Number((elevationY + 2.08).toFixed(3)),
      Number((Math.sin(camAngle) * camR).toFixed(3)),
    ],
    target: [
      Number((Math.cos(angleRad) * plinthR).toFixed(3)),
      Number((elevationY + 2.02).toFixed(3)),
      Number((Math.sin(angleRad) * plinthR).toFixed(3)),
    ],
  };
}

export function progressToNearestGalleryIndex(progress: number, totalGalleries: number): number {
  if (totalGalleries <= 1) return 0;
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.round(clamped * (totalGalleries - 1));
}


/**
 * Computes radial spiral positions for all 11 museum galleries on a 360x360
 * architectural floorplan blueprint centered on the rotunda oculus (180, 180).
 */
export function computeRotundaFloorplanNodes(galleries: MuseumGallery[]): FloorplanNode[] {
  if (galleries.length === 0) return [];
  const cx = 180;
  const cy = 180;
  const startAngle = -Math.PI * 0.85;
  const totalSweep = Math.PI * 1.85;

  return galleries.map((gal, idx) => {
    const t = galleries.length === 1 ? 0 : idx / (galleries.length - 1);
    const angleRad = startAngle + t * totalSweep;
    const ringRadius = 74 + t * 58;
    const x = Number((cx + Math.cos(angleRad) * ringRadius).toFixed(2));
    const y = Number((cy + Math.sin(angleRad) * ringRadius).toFixed(2));
    return {
      galleryId: gal.id,
      number: gal.number,
      title: gal.title,
      periodLabel: gal.periodLabel,
      x,
      y,
      angleRad,
      ringRadius,
    };
  });
}

export interface WingOverviewMarker {
  mode:
    | 'wing_atlas'
    | 'wing_aviation'
    | 'wing_remembrance'
    | 'wing_auditorium'
    | 'vestibule_ww1'
    | 'vestibule_ww2';
  wingId: 'atlas' | 'aviation' | 'timeline' | 'films' | 'battles';
  shortLabel: string;
  title: string;
  subtitle: string;
  route: string;
  angleRad: number;
  position3D: [number, number, number];
  svgX: number;
  svgY: number;
}

export const WING_OVERVIEW_MARKERS: WingOverviewMarker[] = [
  ...(['wing_atlas', 'wing_aviation', 'wing_remembrance', 'wing_auditorium'] as const).map((mode) => {
    const cfg = WING_CHAMBER_CONFIG[mode];
    const r3D = 12.6;
    const rSvg = 148;
    const shortLabel =
      mode === 'wing_atlas'
        ? 'Atlas Wing'
        : mode === 'wing_aviation'
        ? 'Aviation'
        : mode === 'wing_remembrance'
        ? 'Remembrance'
        : 'Auditorium';
    return {
      mode,
      wingId: cfg.wingId,
      shortLabel,
      title: cfg.title,
      subtitle: cfg.subtitle,
      route: cfg.route,
      angleRad: cfg.angle,
      position3D: [
        Number((Math.cos(cfg.angle) * r3D).toFixed(3)),
        0.85,
        Number((Math.sin(cfg.angle) * r3D).toFixed(3)),
      ] as [number, number, number],
      svgX: Number((180 + Math.cos(cfg.angle) * rSvg).toFixed(2)),
      svgY: Number((180 + Math.sin(cfg.angle) * rSvg).toFixed(2)),
    };
  }),
  ...(['vestibule_ww1', 'vestibule_ww2'] as const).map((mode) => {
    const cfg = BATTLE_VESTIBULE_CONFIG[mode];
    const r3D = 12.9;
    const rSvg = 152;
    const shortLabel = mode === 'vestibule_ww1' ? 'WWI Hall' : 'WWII Hall';
    return {
      mode,
      wingId: 'battles' as const,
      shortLabel,
      title: `${cfg.title} → ${cfg.roomTitle}`,
      subtitle: cfg.roomSubtitle,
      route: `/museum?view=${mode}`,
      angleRad: cfg.portalAngle,
      position3D: [
        Number((Math.cos(cfg.portalAngle) * r3D).toFixed(3)),
        0.85,
        Number((Math.sin(cfg.portalAngle) * r3D).toFixed(3)),
      ] as [number, number, number],
      svgX: Number((180 + Math.cos(cfg.portalAngle) * rSvg).toFixed(2)),
      svgY: Number((180 + Math.sin(cfg.portalAngle) * rSvg).toFixed(2)),
    };
  }),
];

export interface FloorplanOverviewStation {
  galleryId: string;
  index: number;
  number: string;
  title: string;
  periodLabel: string;
  architecturalMood: string;
  summary: string;
  artefactCount: number;
  progress: number;
  ascentPercent: number;
  elevationMeters: number;
  angleRad: number;
  position3D: [number, number, number];
  svgX: number;
  svgY: number;
}

/**
 * Generates unified 2D schematic & 3D maquette station metadata synchronized directly
 * to the helical ramp azimuths and elevations of the Francis Kere rotunda.
 */
export function computeArchitecturalOverview(
  galleries: MuseumGallery[]
): FloorplanOverviewStation[] {
  if (galleries.length === 0) return [];
  const stations3D = computeHelicalGalleryStations(galleries);
  const total = galleries.length;

  return galleries.map((gal, idx) => {
    const t = total === 1 ? 0 : idx / (total - 1);
    const st = stations3D[idx];
    const svgRadius = 78 + t * 44;
    const svgX = Number((180 + Math.cos(st.angleRad) * svgRadius).toFixed(2));
    const svgY = Number((180 + Math.sin(st.angleRad) * svgRadius).toFixed(2));

    return {
      galleryId: gal.id,
      index: idx,
      number: gal.number,
      title: gal.title,
      periodLabel: gal.periodLabel,
      architecturalMood: gal.architecturalMood,
      summary: gal.summary,
      artefactCount: gal.artefactIds.length,
      progress: Number(t.toFixed(4)),
      ascentPercent: Math.round(t * 100),
      elevationMeters: st.elevationY,
      angleRad: st.angleRad,
      position3D: st.plinthPosition,
      svgX,
      svgY,
    };
  });
}

/**
 * Arranges cylindrical exhibition plinths symmetrically inside the central
 * stepped amphitheatre arc for the active room preview or sanctuary entrance.
 */
export function computeGalleryPlinthLayout(artefacts: ArtefactRecord[]): PlinthPlacement[] {
  const displayItems = artefacts.filter((a) => a.model3DType !== 'none').slice(0, 5);
  if (displayItems.length === 0) return [];

  if (displayItems.length === 1) {
    return [
      {
        artefactId: displayItems[0].id,
        position: [0, 0, -2.5],
        rotationY: 0,
        waypointPosition: [0, 0.03, -0.35],
      },
    ];
  }

  const arcRadius = 4.4;
  const totalSpread = Math.min(Math.PI * 0.68, (displayItems.length - 1) * 0.42);
  const startTheta = -totalSpread / 2;

  return displayItems.map((art, idx) => {
    const t = idx / (displayItems.length - 1);
    const theta = startTheta + t * totalSpread;
    const x = Number((Math.sin(theta) * arcRadius).toFixed(3));
    const z = Number((-Math.cos(theta) * arcRadius + 0.6).toFixed(3));
    const rotationY = Number((-theta).toFixed(3));
    const wpRadius = arcRadius - 1.7;
    const wx = Number((Math.sin(theta) * wpRadius).toFixed(3));
    const wz = Number((-Math.cos(theta) * wpRadius + 0.6).toFixed(3));

    return {
      artefactId: art.id,
      position: [x, 0, z],
      rotationY,
      waypointPosition: [wx, 0.03, wz],
    };
  });
}

export interface RotundaGatewayDef {
  id: 'ww1' | 'artefacts' | 'ww2';
  angle: number;
  label: string;
  friezeTitle: string;
  friezeDates: string;
  hoverText: string;
  route: string;
  wingMode: SpatialViewMode;
  galleryId: string;
  imageKey: string;
  glowColor: string;
  accentWallColor: string;
}

export const ROTUNDA_START_GATEWAYS: ReadonlyArray<RotundaGatewayDef> = [
  {
    id: 'ww1',
    angle: -Math.PI * 0.78,
    label: 'First World War',
    friezeTitle: 'FIRST WORLD WAR',
    friezeDates: '1914 – 1918 · BATTLES',
    hoverText: 'Enter First World War Gateway → WWI Battles & Vestibule',
    route: '/museum?view=vestibule_ww1',
    wingMode: 'vestibule_ww1',
    galleryId: 'gal-12',
    imageKey: 'ww1WesternFront',
    glowColor: '#FAF5EC',
    accentWallColor: '#E5DFD2',
  },
  {
    id: 'artefacts',
    angle: -Math.PI * 0.5,
    label: 'Artefacts & Relics',
    friezeTitle: 'ARTEFACTS & RELICS',
    friezeDates: 'ARCHIVE GALLERY · 1914–1945',
    hoverText: 'Enter Artefacts & Relics Gateway → Sculpted Relics & Photoframes',
    route: '/museum?view=amphitheatre',
    wingMode: 'amphitheatre',
    galleryId: 'gal-02',
    imageKey: 'relicBrodieHelmet',
    glowColor: '#FDFBF7',
    accentWallColor: '#EDEAE0',
  },
  {
    id: 'ww2',
    angle: -Math.PI * 0.22,
    label: 'Second World War',
    friezeTitle: 'SECOND WORLD WAR',
    friezeDates: '1939 – 1945 · BATTLES',
    hoverText: 'Enter Second World War Gateway → WWII Battles & Vestibule',
    route: '/museum?view=vestibule_ww2',
    wingMode: 'vestibule_ww2',
    galleryId: 'gal-13',
    imageKey: 'ww2NormandyCoast',
    glowColor: '#FAF5EC',
    accentWallColor: '#DFD8C8',
  },
];

export interface RoomDoorwayDef {
  id: string;
  targetMode: SpatialViewMode;
  eyebrow: string;
  label: string;
  subtitle: string;
  position: [number, number, number];
  rotationY: number;
  variant?: 'courtyard' | 'pavilion' | 'vestibule' | 'rotunda' | 'chamber';
}

export const ROOM_DOORWAY_ROUTES: Record<SpatialViewMode, RoomDoorwayDef[]> = {
  exterior: [],
  rotunda: [
    {
      id: 'rotunda-door-gallery',
      targetMode: 'amphitheatre',
      eyebrow: 'EAST PAVILION ARCH',
      label: 'Artefacts & Relics Hall',
      subtitle: 'Enter Mist-Lit Vaulted Relics Hall',
      position: [10.89, 0.02, 2.36],
      rotationY: -Math.PI * 0.568,
      variant: 'chamber',
    },
  ],
  vestibule_ww1: [
    {
      id: 'vest1-enter-room',
      targetMode: 'room_ww1_battles',
      eyebrow: 'INNER EXHIBITION ARCH',
      label: 'Enter Room I · WWI Battles',
      subtitle: 'All Nine 1914–1918 Campaign Plinths',
      position: [5.32, 0.02, -13.64],
      rotationY: -0.382,
      variant: 'chamber',
    },
    {
      id: 'vest1-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'SANCTUARY ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Ascending Ramp',
      position: [-5.32, 0.02, -13.64],
      rotationY: 0.382,
      variant: 'rotunda',
    },
    {
      id: 'vest1-to-ww2-vestibule',
      targetMode: 'vestibule_ww2',
      eyebrow: 'SIBLING CAMPAIGN FOYER',
      label: 'Cross to WWII Vestibule',
      subtitle: '1939–1945 Memorial Archway',
      position: [-12.5, 0.02, -7.15],
      rotationY: 1.082,
      variant: 'vestibule',
    },
  ],
  vestibule_ww2: [
    {
      id: 'vest2-enter-room',
      targetMode: 'room_ww2_battles',
      eyebrow: 'INNER EXHIBITION ARCH',
      label: 'Enter Room II · WWII Battles',
      subtitle: 'All Eight 1939–1945 Campaign Plinths',
      position: [5.32, 0.02, -13.64],
      rotationY: -0.382,
      variant: 'chamber',
    },
    {
      id: 'vest2-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'SANCTUARY ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Ascending Ramp',
      position: [-5.32, 0.02, -13.64],
      rotationY: 0.382,
      variant: 'rotunda',
    },
    {
      id: 'vest2-to-ww1-vestibule',
      targetMode: 'vestibule_ww1',
      eyebrow: 'SIBLING CAMPAIGN FOYER',
      label: 'Cross to WWI Vestibule',
      subtitle: '1914–1918 Memorial Archway',
      position: [-12.5, 0.02, -7.15],
      rotationY: 1.082,
      variant: 'vestibule',
    },
  ],
  room_ww1_battles: [
    {
      id: 'room1-to-vestibule',
      targetMode: 'vestibule_ww1',
      eyebrow: 'WEST RETURN PORTAL',
      label: 'Back to WWI Vestibule',
      subtitle: '1914–1918 Limestone Entry Foyer',
      position: [-9.75, 0.02, -12.22],
      rotationY: 0,
      variant: 'vestibule',
    },
    {
      id: 'room1-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'EAST SANCTUARY PORTAL',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Courtyard & All Wings',
      position: [9.75, 0.02, -12.22],
      rotationY: 0,
      variant: 'rotunda',
    },
  ],
  room_ww2_battles: [
    {
      id: 'room2-to-vestibule',
      targetMode: 'vestibule_ww2',
      eyebrow: 'WEST RETURN PORTAL',
      label: 'Back to WWII Vestibule',
      subtitle: '1939–1945 Limestone Entry Foyer',
      position: [-9.75, 0.02, -12.22],
      rotationY: 0,
      variant: 'vestibule',
    },
    {
      id: 'room2-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'EAST SANCTUARY PORTAL',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Courtyard & All Wings',
      position: [9.75, 0.02, -12.22],
      rotationY: 0,
      variant: 'rotunda',
    },
  ],
  amphitheatre: [
    {
      id: 'gallery-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'WEST ROTUNDA PORTAL',
      label: 'Return to Main Rotunda',
      subtitle: 'Helical Galleries & Wings',
      position: [-8.22, 0.02, -7.06],
      rotationY: 0.667,
      variant: 'rotunda',
    },
    {
      id: 'gallery-to-vestibule',
      targetMode: 'vestibule_ww1',
      eyebrow: 'EAST VESTIBULE DOOR',
      label: 'WWI Battles Vestibule',
      subtitle: '1914–1918 Campaign Archways',
      position: [8.22, 0.02, -7.06],
      rotationY: -0.667,
      variant: 'vestibule',
    },
  ],
  chamber: [
    {
      id: 'chamber-to-gallery',
      targetMode: 'amphitheatre',
      eyebrow: 'WEST GALLERY DOOR',
      label: 'Back to Gallery Hall',
      subtitle: 'Vaulted Exhibition Floor',
      position: [-8.22, 0.02, -7.06],
      rotationY: 0.667,
      variant: 'chamber',
    },
    {
      id: 'chamber-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'EAST ROTUNDA DOOR',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary Courtyard',
      position: [8.22, 0.02, -7.06],
      rotationY: -0.667,
      variant: 'rotunda',
    },
  ],
  wing_atlas: [
    {
      id: 'wing-atlas-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'RETURN ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Helical Galleries',
      position: [-4.4, 0.02, -10.62],
      rotationY: 0.393,
      variant: 'rotunda',
    },
    {
      id: 'wing-atlas-to-aviation',
      targetMode: 'wing_aviation',
      eyebrow: 'ENGINEERING PAVILION',
      label: 'Cross to Aviation & Maritime Hall',
      subtitle: 'Suspended Spitfire & Radar Wing',
      position: [4.4, 0.02, -10.62],
      rotationY: -0.393,
      variant: 'chamber',
    },
  ],
  wing_aviation: [
    {
      id: 'wing-aviation-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'RETURN ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Helical Galleries',
      position: [-5.4, 0.02, -8.02],
      rotationY: 0,
      variant: 'rotunda',
    },
    {
      id: 'wing-aviation-to-atlas',
      targetMode: 'wing_atlas',
      eyebrow: 'CARTOGRAPHIC GALLERY',
      label: 'Cross to Cartographic Atlas',
      subtitle: 'Obsidian Meridian Table & Relief',
      position: [5.4, 0.02, -8.02],
      rotationY: 0,
      variant: 'chamber',
    },
  ],
  wing_remembrance: [
    {
      id: 'wing-remembrance-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'RETURN ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Helical Galleries',
      position: [-4.4, 0.02, -10.62],
      rotationY: 0.393,
      variant: 'rotunda',
    },
    {
      id: 'wing-remembrance-to-atlas',
      targetMode: 'wing_atlas',
      eyebrow: 'CARTOGRAPHIC GALLERY',
      label: 'Cross to Cartographic Atlas',
      subtitle: 'Obsidian Meridian Table & Relief',
      position: [4.4, 0.02, -10.62],
      rotationY: -0.393,
      variant: 'chamber',
    },
  ],
  wing_auditorium: [
    {
      id: 'wing-auditorium-to-rotunda',
      targetMode: 'rotunda',
      eyebrow: 'RETURN ARCHWAY',
      label: 'Return to Main Rotunda',
      subtitle: 'Central Sanctuary & Helical Galleries',
      position: [-8.5, 0.02, -8.5],
      rotationY: 0.785,
      variant: 'rotunda',
    },
    {
      id: 'wing-auditorium-to-atlas',
      targetMode: 'wing_atlas',
      eyebrow: 'EAST CARTOGRAPHIC WING',
      label: 'Cross to Cartographic Atlas',
      subtitle: 'Obsidian Meridian Table & Relief',
      position: [8.5, 0.02, -8.5],
      rotationY: -0.785,
      variant: 'chamber',
    },
  ],
};

export function getRoomReturnDoors(mode: SpatialViewMode): RoomDoorwayDef[] {
  return ROOM_DOORWAY_ROUTES[mode] ?? [];
}

export interface AmphitheatreLandmarkStop {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  actionMode: SpatialViewMode;
  galleryId: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const AMPHITHEATRE_SANCTUARY_STOPS: AmphitheatreLandmarkStop[] = [
  {
    id: 'artefacts-relics-gateway',
    shortLabel: 'Artefacts & Relics',
    title: 'The Great War Museum Pavilion',
    subtitle: 'Enter the four-tier limestone & glass threshold into original artefacts, helical galleries, and campaign halls',
    ctaLabel: 'Discover',
    actionMode: 'amphitheatre',
    galleryId: 'gal-02',
    position: [0.0, 5.0, 39.0],
    target: [0.0, 7.6, -2.0],
  },
  {
    id: 'ww2-battles-gateway',
    shortLabel: 'Second World War',
    title: 'Second World War (1939–1945)',
    subtitle: 'Pass through the east bronze pavilion portal into the WWII Battles Vestibule and all eight 1939–1945 campaigns',
    ctaLabel: 'Discover',
    actionMode: 'vestibule_ww2',
    galleryId: 'gal-13',
    position: [7.6, 3.65, 26.8],
    target: [7.8, 3.7, -0.8],
  },
  {
    id: 'ww1-battles-gateway',
    shortLabel: 'First World War',
    title: 'First World War (1914–1918)',
    subtitle: 'Pass through the west bronze pavilion portal into the WWI Battles Vestibule and all nine 1914–1918 campaigns',
    ctaLabel: 'Discover',
    actionMode: 'vestibule_ww1',
    galleryId: 'gal-12',
    position: [-7.6, 3.65, 26.8],
    target: [-7.8, 3.7, -0.8],
  },
];

export function getAmphitheatreStopFraming(stopIndex: number): CameraFraming {
  const len = AMPHITHEATRE_SANCTUARY_STOPS.length;
  const idx = ((stopIndex % len) + len) % len;
  const stop = AMPHITHEATRE_SANCTUARY_STOPS[idx];
  return { position: stop.position, target: stop.target };
}

/**
 * Resolves the exterior Rotunda Gateway stop index corresponding to a battle vestibule,
 * so exiting a vestibule via its Gateway Exit door returns the visitor to that exact archway.
 */
export function resolveVestibuleGatewayStopIndex(
  vestibuleMode: 'vestibule_ww1' | 'vestibule_ww2'
): number {
  const idx = AMPHITHEATRE_SANCTUARY_STOPS.findIndex(
    (stop) => stop.actionMode === vestibuleMode
  );
  return idx >= 0 ? idx : 0;
}

export interface CourtyardLandmarkStop {
  id: 'auditorium' | 'galleries' | 'vestibules';
  shortLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  actionTarget: 'wing_auditorium' | 'spiral' | 'vestibule_ww1';
  position: [number, number, number];
  target: [number, number, number];
}

export const ROTUNDA_COURTYARD_STOPS: readonly CourtyardLandmarkStop[] = [
  {
    id: 'auditorium',
    shortLabel: 'Auditorium',
    eyebrow: 'East Arcade · Documentary Wing',
    title: 'Imperial Auditorium',
    subtitle: 'Travertine portal arcade leading into the tiered mahogany screening hall and archival reels',
    ctaLabel: 'Enter Auditorium',
    actionTarget: 'wing_auditorium',
    position: [-1.4, 3.2, 11.4],
    target: [6.97, 2.35, -8.05],
  },
  {
    id: 'galleries',
    shortLabel: 'Sanctuary Galleries',
    eyebrow: 'The Great War Museum · 1914–1945',
    title: 'Memorial Courtyard & Colonnade',
    subtitle: 'Central bronze astrolabe dais ringed by the six-arch travertine arcade, amphitheatre bowl, and colonnade',
    ctaLabel: 'Ascend Galleries',
    actionTarget: 'spiral',
    position: [0.0, 3.15, 13.8],
    target: [0.0, 3.65, -3.2],
  },
  {
    id: 'vestibules',
    shortLabel: 'Battle Vestibules',
    eyebrow: 'Flank Archways · 1914–1945 Campaigns',
    title: 'WWI & WWII Vestibules',
    subtitle: 'Monumental flanking limestone archways leading into the First & Second World War battle halls',
    ctaLabel: 'Enter Vestibules',
    actionTarget: 'vestibule_ww1',
    position: [1.4, 3.2, 11.4],
    target: [-9.9, 2.35, -3.92],
  },
] as const;

export function getRotundaCourtyardStopFraming(stopIndex: number): CameraFraming {
  const len = ROTUNDA_COURTYARD_STOPS.length;
  const idx = ((stopIndex % len) + len) % len;
  const stop = ROTUNDA_COURTYARD_STOPS[idx];
  return { position: stop.position, target: stop.target };
}

/**
 * Returns deterministic camera position and orbit target for each spatial view mode:
 * - exterior: architectural elevation facing the four-tier dusk glass & limestone museum threshold
 * - amphitheatre: mist-lit vaulted gallery hall showcase with oculus sunbeams and staggered plinths
 * - rotunda: standing cleanly inside the spiral-banded gallery cluster at the active bay
 * - chamber: close-up 360° conservation pedestal inspection (in-place or centered)
 */
export function getCameraFramingForMode(
  mode: SpatialViewMode,
  focusedPlinth?: PlinthPlacement,
  activeStation?: HelicalGalleryStation
): CameraFraming {
  if (mode === 'exterior') {
    return getRotundaCourtyardStopFraming(1);
  }

  if (mode === 'chamber') {
    if (focusedPlinth) {
      const [px, py, pz] = focusedPlinth.position;
      const horiz = Math.hypot(px, pz);
      if (horiz > 0.5) {
        const inwardX = px / horiz;
        const inwardZ = pz / horiz;
        return {
          position: [
            Number((px - inwardX * 2.55).toFixed(3)),
            Number((py + 1.85).toFixed(3)),
            Number((pz - inwardZ * 2.55).toFixed(3)),
          ],
          target: [px, Number((py + 1.05).toFixed(3)), pz],
        };
      }
    }
    return {
      position: [2.25, 1.75, 2.75],
      target: [0, 1.05, 0],
    };
  }

  if (mode === 'amphitheatre') {
    return {
      position: [0.6, 2.75, 7.6],
      target: [0.4, 2.15, -2.8],
    };
  }

  if (mode === 'vestibule_ww1' || mode === 'vestibule_ww2') {
    return {
      position: [0, 2.38, 7.65],
      target: [0, 2.25, -1.8],
    };
  }

  if (mode === 'room_ww1_battles' || mode === 'room_ww2_battles') {
    return {
      position: [0.55, 2.55, 8.85],
      target: [0.35, 1.95, -2.6],
    };
  }

  if (mode === 'wing_atlas') {
    return {
      position: [0.0, 2.85, 6.25],
      target: [0.0, 1.05, -1.6],
    };
  }

  if (mode === 'wing_aviation') {
    return {
      position: [0.0, 2.85, 7.15],
      target: [0.0, 2.15, -2.35],
    };
  }

  if (mode === 'wing_auditorium') {
    return {
      position: [0.0, 3.05, 7.65],
      target: [0.0, 2.35, -4.4],
    };
  }

  if (mode === 'wing_remembrance') {
    return {
      position: [0.0, 2.45, 7.25],
      target: [0.0, 1.75, -2.1],
    };
  }

  if (activeStation) {
    return {
      position: activeStation.cameraPosition,
      target: activeStation.cameraTarget,
    };
  }

  if (focusedPlinth) {
    const [px, py, pz] = focusedPlinth.position;
    const [wx, , wz] = focusedPlinth.waypointPosition;
    return {
      position: [wx * 0.85, py + 2.05, wz + 2.45],
      target: [px * 0.75, py + 1.18, pz],
    };
  }

  return {
    position: [0, 2.35, 5.35],
    target: [0, 1.45, -2.2],
  };
}

export function stepGuidedTour(
  currentIndex: number,
  delta: number,
  totalStops = GUIDED_TOUR_STOPS.length
): number {
  if (totalStops <= 0) return 0;
  return (currentIndex + delta + totalStops) % totalStops;
}

export function stepGalleryIndex(
  currentIndex: number,
  delta: number,
  totalGalleries: number
): number {
  if (totalGalleries <= 0) return 0;
  return (currentIndex + delta + totalGalleries) % totalGalleries;
}

export interface WallExhibitDef {
  id: string;
  title: string;
  subtitle: string;
  imageKey: string;
  angle: number;
  linkedWing?: 'atlas' | 'timeline' | 'films';
}

const GALLERY_SECONDARY_VISUALS: Record<string, { secondary: string; third: string }> = {
  'gal-01': { secondary: 'heroAtrium', third: 'museumCartographyWing' },
  'gal-02': { secondary: 'relicTrenchPeriscope', third: 'ww1WesternFront' },
  'gal-03': { secondary: 'parchmentDispatch', third: 'heroAtrium' },
  'gal-04': { secondary: 'museumCartographyWing', third: 'ww2NormandyCoast' },
  'gal-05': { secondary: 'homefrontHall', third: 'memorialLightwell' },
  'gal-06': { secondary: 'relicBrodieHelmet', third: 'ww1WesternFront' },
  'gal-07': { secondary: 'museumVitrineWW2', third: 'ww2NormandyCoast' },
  'gal-08': { secondary: 'museumAviationHall', third: 'homefrontHall' },
  'gal-09': { secondary: 'homefrontHall', third: 'parchmentDispatch' },
  'gal-10': { secondary: 'memorialLightwell', third: 'ww1WesternFront' },
  'gal-11': { secondary: 'museumAuditorium', third: 'heroAtrium' },
  'gal-12': { secondary: 'relicBrodieHelmet', third: 'relicSignalHeliograph' },
  'gal-13': { secondary: 'relicEnigmaM3', third: 'relicLandingCraft' },
  'gal-14': { secondary: 'relicTrenchPeriscope', third: 'ww1WesternFront' },
  'gal-15': { secondary: 'relicChainHomeRadar', third: 'ww2NormandyCoast' },
};

/**
 * Places four gilded curatorial exhibition frames symmetrically for gallery rooms
 * and helical alcove stations.
 */
export function getWallExhibitsForGallery(gallery: MuseumGallery): WallExhibitDef[] {
  const primary = getGalleryVisualKey(gallery.id);
  const pair = GALLERY_SECONDARY_VISUALS[gallery.id] ?? {
    secondary: 'museumCartographyWing',
    third: 'parchmentDispatch',
  };

  return [
    {
      id: `${gallery.id}-wall-nw`,
      title: `${gallery.title}`,
      subtitle: `Gallery ${gallery.number} · ${gallery.periodLabel}`,
      imageKey: primary,
      angle: -Math.PI * 0.875,
      linkedWing: 'timeline',
    },
    {
      id: `${gallery.id}-wall-ncw`,
      title: 'Operational & Frontline Study',
      subtitle: 'Inspect Interactive Cartography',
      imageKey: pair.secondary,
      angle: -Math.PI * 0.625,
      linkedWing: 'atlas',
    },
    {
      id: `${gallery.id}-wall-nce`,
      title: 'Archival Screening & Dossier',
      subtitle: 'Primary Testimony & Films',
      imageKey: pair.third,
      angle: -Math.PI * 0.375,
      linkedWing: 'films',
    },
    {
      id: `${gallery.id}-wall-ne`,
      title: 'Curatorial Provenance & Conservation',
      subtitle: 'Gallery Context & Records',
      imageKey: primary,
      angle: -Math.PI * 0.125,
      linkedWing: 'timeline',
    },
  ];
}

/**
 * Constrains walkable visitor coordinates inside the annular marble sanctuary & ramp zone.
 */
export function clampRotundaWalkPosition(x: number, z: number): { x: number; z: number } {
  const dist = Math.hypot(x, z);
  const minR = 2.65;
  const maxR = 9.85;
  if (dist === 0) {
    return { x: 0, z: minR };
  }
  if (dist < minR) {
    const scale = minR / dist;
    return { x: Number((x * scale).toFixed(4)), z: Number((z * scale).toFixed(4)) };
  }
  if (dist > maxR) {
    const scale = maxR / dist;
    return { x: Number((x * scale).toFixed(4)), z: Number((z * scale).toFixed(4)) };
  }
  return { x, z };
}

export interface AtlasCampaignPinDef {
  year: number;
  label: string;
  theatre: string;
  nx: number;
  nz: number;
  period: 'ww1' | 'ww2';
}

export const ATLAS_CAMPAIGN_PINS: readonly AtlasCampaignPinDef[] = [
  { year: 1914, label: '1914 · Mobilisation & Marne', theatre: 'Western & East Prussian Fronts', nx: -0.68, nz: 0.34, period: 'ww1' },
  { year: 1916, label: '1916 · Verdun, Somme & Jutland', theatre: 'Attrition & North Sea', nx: -0.34, nz: -0.22, period: 'ww1' },
  { year: 1918, label: '1918 · Hundred Days & Armistice', theatre: 'Hindenburg Sector', nx: 0.02, nz: 0.24, period: 'ww1' },
  { year: 1939, label: '1939 · Invasion of Poland & Atlantic', theatre: 'Central Europe & Atlantic', nx: 0.22, nz: -0.36, period: 'ww2' },
  { year: 1942, label: '1942 · Stalingrad, Midway & Alamein', theatre: 'Global Turning Points', nx: 0.56, nz: 0.14, period: 'ww2' },
  { year: 1944, label: '1944 · Overlord & Ardennes', theatre: 'Normandy & Western Europe', nx: -0.46, nz: -0.06, period: 'ww2' },
  { year: 1945, label: '1945 · Liberation & UN Charter', theatre: 'European & Pacific Endgames', nx: 0.72, nz: -0.44, period: 'ww2' },
];

export function isWalkableSpatialMode(mode: SpatialViewMode): boolean {
  return mode !== 'chamber' && mode !== 'exterior';
}

export function resolveWalkBoundaryForMode(
  mode: SpatialViewMode,
  x: number,
  z: number
): { x: number; z: number } {
  if (mode === 'rotunda') {
    return clampRotundaWalkPosition(x, z);
  }

  if (mode === 'wing_atlas' || mode === 'wing_remembrance') {
    const cx = 0;
    const cz = -1.6;
    const maxR = 9.4;
    let outX = x;
    let outZ = z;

    // Keep clear of central Obsidian Meridian Table / Memorial Cenotaph plinth
    const dxCenter = outX - cx;
    const dzCenter = outZ - cz;
    const centerDist = Math.hypot(dxCenter, dzCenter);
    const minCenterClear = 2.45;
    if (centerDist < minCenterClear) {
      if (centerDist < 0.001) {
        outZ = cz + minCenterClear;
      } else {
        outX = cx + (dxCenter / centerDist) * minCenterClear;
        outZ = cz + (dzCenter / centerDist) * minCenterClear;
      }
    }

    const r = Math.hypot(outX, outZ);
    if (r > maxR) {
      const s = maxR / r;
      outX *= s;
      outZ *= s;
    }
    return { x: Number(outX.toFixed(4)), z: Number(outZ.toFixed(4)) };
  }

  if (mode === 'wing_aviation') {
    const clampedZ = Math.max(-5.2, Math.min(8.4, z));
    const clampedX = Math.max(-7.6, Math.min(7.6, x));
    return { x: Number(clampedX.toFixed(4)), z: Number(clampedZ.toFixed(4)) };
  }

  if (mode === 'wing_auditorium') {
    // Allow walking down aisles & back foyer while keeping clear of the stage wall (-4.4)
    const clampedZ = Math.max(-4.35, Math.min(8.6, z));
    const maxHalfW = 8.4;
    const clampedX = Math.max(-maxHalfW, Math.min(maxHalfW, x));
    return { x: Number(clampedX.toFixed(4)), z: Number(clampedZ.toFixed(4)) };
  }

  if (mode === 'vestibule_ww1' || mode === 'vestibule_ww2') {
    return {
      x: Number(Math.max(-6.8, Math.min(6.8, x)).toFixed(4)),
      z: Number(Math.max(-5.2, Math.min(8.8, z)).toFixed(4)),
    };
  }

  if (mode === 'room_ww1_battles' || mode === 'room_ww2_battles') {
    return {
      x: Number(Math.max(-10.4, Math.min(10.4, x)).toFixed(4)),
      z: Number(Math.max(-11.2, Math.min(10.2, z)).toFixed(4)),
    };
  }

  if (mode === 'amphitheatre') {
    return {
      x: Number(Math.max(-8.4, Math.min(8.4, x)).toFixed(4)),
      z: Number(Math.max(-6.8, Math.min(9.2, z)).toFixed(4)),
    };
  }

  return { x: Number(x.toFixed(4)), z: Number(z.toFixed(4)) };
}

const ROTUNDA_APPROACH_DOORS: readonly RoomDoorwayDef[] = [
  {
    id: 'rotunda-west-ww1-vestibule',
    targetMode: 'vestibule_ww1',
    eyebrow: 'WEST FLANK ARCHWAY',
    label: 'Enter WWI Battles Vestibule',
    subtitle: '1914–1918 Campaign Halls',
    position: [
      Number((Math.cos(-Math.PI * 0.88) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(-Math.PI * 0.88) * 10.65).toFixed(3)),
    ],
    rotationY: Math.PI * 0.88 - Math.PI / 2,
    variant: 'vestibule',
  },
  {
    id: 'rotunda-wing-atlas',
    targetMode: 'wing_atlas',
    eyebrow: 'NORTH-WEST CORRIDOR',
    label: 'Enter Cartographic Atlas Wing',
    subtitle: 'Obsidian Meridian Table & Relief',
    position: [
      Number((Math.cos(WING_CHAMBER_CONFIG.wing_atlas.angle) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(WING_CHAMBER_CONFIG.wing_atlas.angle) * 10.65).toFixed(3)),
    ],
    rotationY: -WING_CHAMBER_CONFIG.wing_atlas.angle - Math.PI / 2,
    variant: 'chamber',
  },
  {
    id: 'rotunda-wing-aviation',
    targetMode: 'wing_aviation',
    eyebrow: 'NORTH-WEST ENGINEERING ARCH',
    label: 'Enter Aviation & Maritime Hall',
    subtitle: 'Suspended Spitfire & Radar Wing',
    position: [
      Number((Math.cos(WING_CHAMBER_CONFIG.wing_aviation.angle) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(WING_CHAMBER_CONFIG.wing_aviation.angle) * 10.65).toFixed(3)),
    ],
    rotationY: -WING_CHAMBER_CONFIG.wing_aviation.angle - Math.PI / 2,
    variant: 'chamber',
  },
  {
    id: 'rotunda-wing-remembrance',
    targetMode: 'wing_remembrance',
    eyebrow: 'NORTH-EAST LIGHTWELL ARCH',
    label: 'Enter Hall of Remembrance',
    subtitle: 'Memorial Slits & Testimony',
    position: [
      Number((Math.cos(WING_CHAMBER_CONFIG.wing_remembrance.angle) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(WING_CHAMBER_CONFIG.wing_remembrance.angle) * 10.65).toFixed(3)),
    ],
    rotationY: -WING_CHAMBER_CONFIG.wing_remembrance.angle - Math.PI / 2,
    variant: 'chamber',
  },
  {
    id: 'rotunda-wing-auditorium',
    targetMode: 'wing_auditorium',
    eyebrow: 'NORTH-EAST SCREENING ARCH',
    label: 'Enter Imperial Auditorium',
    subtitle: 'Documentary Theater & Reels',
    position: [
      Number((Math.cos(WING_CHAMBER_CONFIG.wing_auditorium.angle) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(WING_CHAMBER_CONFIG.wing_auditorium.angle) * 10.65).toFixed(3)),
    ],
    rotationY: -WING_CHAMBER_CONFIG.wing_auditorium.angle - Math.PI / 2,
    variant: 'chamber',
  },
  {
    id: 'rotunda-east-ww2-vestibule',
    targetMode: 'vestibule_ww2',
    eyebrow: 'EAST FLANK ARCHWAY',
    label: 'Enter WWII Battles Vestibule',
    subtitle: '1939–1945 Campaign Halls',
    position: [
      Number((Math.cos(-Math.PI * 0.12) * 10.65).toFixed(3)),
      0.02,
      Number((Math.sin(-Math.PI * 0.12) * 10.65).toFixed(3)),
    ],
    rotationY: Math.PI * 0.12 - Math.PI / 2,
    variant: 'vestibule',
  },
];

export function findNearbyWalkDoorway(
  mode: SpatialViewMode,
  x: number,
  z: number,
  threshold = 2.95
): RoomDoorwayDef | null {
  if (!isWalkableSpatialMode(mode)) return null;
  const candidates =
    mode === 'rotunda'
      ? [...ROOM_DOORWAY_ROUTES.rotunda, ...ROTUNDA_APPROACH_DOORS]
      : ROOM_DOORWAY_ROUTES[mode] ?? [];

  const effectiveThreshold = mode === 'rotunda' ? Math.max(threshold, 4.1) : threshold;
  let closest: RoomDoorwayDef | null = null;
  let bestDist = Infinity;

  for (const door of candidates) {
    const dist = Math.hypot(x - door.position[0], z - door.position[2]);
    if (dist <= effectiveThreshold && dist < bestDist) {
      bestDist = dist;
      closest = door;
    }
  }
  return closest;
}

export interface PortalGlideSample {
  position: [number, number, number];
  target: [number, number, number];
  mistAlpha: number;
  phase: 'approach' | 'crossing';
}

/**
 * Computes a smooth camera trajectory advancing straight toward and through a 3D doorway arch
 * oriented by `doorRotationY` (where local -Z points through the doorway threshold).
 */
export function computePortalGlideCameraPath(input: {
  fromPosition: [number, number, number];
  fromTarget: [number, number, number];
  doorPosition: [number, number, number];
  doorRotationY: number;
  progress: number;
}): PortalGlideSample {
  const t = Math.max(0, Math.min(1, input.progress));
  const sinY = Math.sin(input.doorRotationY);
  const cosY = Math.cos(input.doorRotationY);
  // Local +Z faces visitor; local -Z leads straight through the arch
  const throughX = -sinY;
  const throughZ = -cosY;

  const approachPos: [number, number, number] = [
    input.doorPosition[0] - throughX * 2.1,
    1.88,
    input.doorPosition[2] - throughZ * 2.1,
  ];
  const exitPos: [number, number, number] = [
    input.doorPosition[0] + throughX * 1.65,
    1.86,
    input.doorPosition[2] + throughZ * 1.65,
  ];
  const lookThroughTarget: [number, number, number] = [
    input.doorPosition[0] + throughX * 4.9,
    1.8,
    input.doorPosition[2] + throughZ * 4.9,
  ];

  const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
  const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

  if (t < 0.45) {
    const u = easeInOut(t / 0.45);
    return {
      position: [
        Number(lerp(input.fromPosition[0], approachPos[0], u).toFixed(4)),
        Number(lerp(input.fromPosition[1], approachPos[1], u).toFixed(4)),
        Number(lerp(input.fromPosition[2], approachPos[2], u).toFixed(4)),
      ],
      target: [
        Number(lerp(input.fromTarget[0], lookThroughTarget[0], u).toFixed(4)),
        Number(lerp(input.fromTarget[1], lookThroughTarget[1], u).toFixed(4)),
        Number(lerp(input.fromTarget[2], lookThroughTarget[2], u).toFixed(4)),
      ],
      mistAlpha: Number((u * 0.35).toFixed(4)),
      phase: 'approach',
    };
  }

  const u = easeInOut((t - 0.45) / 0.55);
  return {
    position: [
      Number(lerp(approachPos[0], exitPos[0], u).toFixed(4)),
      Number(lerp(approachPos[1], exitPos[1], u).toFixed(4)),
      Number(lerp(approachPos[2], exitPos[2], u).toFixed(4)),
    ],
    target: lookThroughTarget,
    mistAlpha: Number((0.35 + Math.sin(u * Math.PI * 0.5) * 0.45).toFixed(4)),
    phase: 'crossing',
  };
}
