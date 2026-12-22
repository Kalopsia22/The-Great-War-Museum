export type TrenchStratumId = 'parapet' | 'revetment' | 'subsoil';

export interface TrenchStratumSpec {
  id: TrenchStratumId;
  order: number;
  code: string;
  title: string;
  depthRange: string;
  materialComposition: string;
  engineeringRole: string;
  baseYOffset: number;
  explodeLift: number;
  swatchHex: string;
}

export interface TrenchCameraPreset {
  id: 'isometric' | 'parapet' | 'firestep' | 'dugout' | 'subsoil';
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  description: string;
}

export interface TrenchGearAnnotation {
  id: string;
  code: string;
  name: string;
  year: string;
  stratumId: TrenchStratumId;
  category: string;
  soldierRole: string;
  materials: string;
  dimensions: string;
  weight: string;
  archivalReference: string;
  linkedArtefactId?: string;
  /** Position in local diorama coordinates (meters scaled to diorama units) */
  anchorPos: [number, number, number];
  /** Camera position + look target when user clicks this annotation */
  focusCameraPos: [number, number, number];
  focusTargetOffset: [number, number, number];
  summary: string;
  tacticalNote: string;
  conservationNote: string;
}

export const TRENCH_STRATA: TrenchStratumSpec[] = [
  {
    id: 'parapet',
    order: 1,
    code: 'STRATUM I · CREST',
    title: 'Parapet, Sandbags & No-Man’s-Land Berm',
    depthRange: '+0.65m to +1.45m above trench datum',
    materialComposition: 'Jute-burlap earth-filled sandbags, timber berm stakes, coiled barbed wire on iron corkscrew pickets, riveted steel loophole plates',
    engineeringRole: 'Absorbs small-arms grazing fire and shrapnel bursts while screening infantry movement along the forward fire bay.',
    baseYOffset: 0,
    explodeLift: 2.35,
    swatchHex: '#A68D6A',
  },
  {
    id: 'revetment',
    order: 2,
    code: 'STRATUM II · DEFENCE',
    title: 'Fire-Step, Corrugated Revetment & Timber Framing',
    depthRange: '-0.85m to +0.65m mid-wall zone',
    materialComposition: 'Galvanised corrugated iron sheets, pit-prop spruce upright frames, bolted elbow-height firing step, slotted ammunition niches',
    engineeringRole: 'Prevents rain-soaked trench walls from collapsing inward while positioning riflemen safely below the crest until ordered to stand-to.',
    baseYOffset: 0,
    explodeLift: 1.05,
    swatchHex: '#7A6758',
  },
  {
    id: 'subsoil',
    order: 3,
    code: 'STRATUM III · GEOLOGY',
    title: 'Subsoil Stratigraphy, Sump Drain & Timber Dugout',
    depthRange: '-2.30m to -0.85m subterranean floor',
    materialComposition: 'Topsoil humus over Flanders yellow clay and Upper Cretaceous chalk bedrock, oak-slatted duckboards over a French gravel sump drain, shored dugout shelter',
    engineeringRole: 'Channels seepage water beneath raised duckboards to prevent trench foot while anchoring deep acoustic and splinter-proof shelters.',
    baseYOffset: 0,
    explodeLift: -0.65,
    swatchHex: '#634E42',
  },
];

export const TRENCH_CAMERA_PRESETS: TrenchCameraPreset[] = [
  {
    id: 'isometric',
    label: 'Cutaway Isometric',
    position: [7.6, 5.4, 8.2],
    target: [0, 0.2, 0],
    description: 'Full cross-sectional elevation showing subsoil geology, timber revetment, and parapet.',
  },
  {
    id: 'parapet',
    label: 'Parapet & Wire',
    position: [4.2, 4.6, 5.6],
    target: [-1.1, 1.35, -0.8],
    description: 'Elevated angle overlooking sandbag firing crest, armoured loophole, and wire entanglements.',
  },
  {
    id: 'firestep',
    label: 'Fire-Step Bay',
    position: [3.8, 2.4, 4.6],
    target: [0.1, 0.45, 0.1],
    description: 'Close interior view of the sentry position, periscope mount, respirator, and munitions recess.',
  },
  {
    id: 'dugout',
    label: 'Dugout Shelter',
    position: [5.1, 1.45, 4.1],
    target: [1.35, -0.35, 0.35],
    description: 'Inside the timber-shored dugout alcove housing field signal wires and bunk framing.',
  },
  {
    id: 'subsoil',
    label: 'Subsoil & Sump',
    position: [6.4, 1.15, 7.1],
    target: [0, -0.85, 0],
    description: 'Stratigraphic slice exposing chalk bedrock, clay seepage barrier, and duckboard drainage channel.',
  },
];

export const TRENCH_GEAR_ANNOTATIONS: TrenchGearAnnotation[] = [
  {
    id: 'gear-brodie-helmet',
    code: 'EX-TR-01',
    name: 'Mk I Brodie Manganese Steel Helmet',
    year: '1916',
    stratumId: 'parapet',
    category: 'Personal Armour',
    soldierRole: 'Forward Sentry / Rifleman',
    materials: 'Pressed 12% Hadfield manganese steel shell, khaki textured non-reflective sand paint, oilcloth-lined cork pad liner',
    dimensions: '31.5 × 29.0 × 11.4 cm',
    weight: '1.08 kg',
    archivalReference: 'IWM-UNI-1916-44B · Western Front',
    linkedArtefactId: 'art-brodie-helmet',
    anchorPos: [-1.55, 1.48, -0.65],
    focusCameraPos: [-0.25, 2.75, 2.55],
    focusTargetOffset: [-1.55, 1.48, -0.65],
    summary: 'Shallow wide-brimmed steel helmet resting on the inner sandbag ledge beside the forward sentry bay.',
    tacticalNote: 'Designed specifically for vertical overhead artillery airbursts and falling shrapnel balls—its wide rolled rim shielded neck and shoulders inside deep fire bays.',
    conservationNote: 'Rough sawdust-mixed olive-khaki finish prevented sunlight specular glints from revealing sentry positions to opposing observers.',
  },
  {
    id: 'gear-smle-rifle',
    code: 'EX-TR-02',
    name: 'SMLE No. 1 Mk III* Service Rifle & Armoured Loophole',
    year: '1916',
    stratumId: 'parapet',
    category: 'Infantry Small Arms',
    soldierRole: 'Fire-Bay Marksman',
    materials: 'Walnut stock, blued ordnance steel receiver and 10-round magazine, riveted 9mm chrome-nickel loophole shield',
    dimensions: '113.2 cm overall length (.303 British calibre)',
    weight: '3.96 kg',
    archivalReference: 'NAM-ARM-1916-019 · Somme Sector',
    anchorPos: [-1.15, 1.44, 0.85],
    focusCameraPos: [0.95, 2.55, 3.15],
    focusTargetOffset: [-1.15, 1.42, 0.85],
    summary: 'Bolt-action service rifle positioned along a bevelled sandbag loophole plate trained across the forward wire apron.',
    tacticalNote: 'Armoured steel loophole shields let snipers observe or return fire without silhouetting their helmet above the parapet skyline.',
    conservationNote: 'Canvas breech covers were routinely laced over the action in rain to keep chalk slurry out of the Lee bolt lugs.',
  },
  {
    id: 'gear-periscope',
    code: 'EX-TR-03',
    name: 'No. 9 Folding Brass Box Trench Periscope',
    year: '1916',
    stratumId: 'revetment',
    category: 'Optical Reconnaissance',
    soldierRole: 'Daylight Trench Observer',
    materials: 'Stamped blackened sheet brass housing, twin angled silvered plate mirrors, oak clamp spike',
    dimensions: '54.0 cm extended height × 6.4 cm cross-section',
    weight: '0.84 kg',
    archivalReference: 'NAM-OPT-1916-089 · Ypres Salient',
    linkedArtefactId: 'art-trench-periscope',
    anchorPos: [-0.92, 1.28, -0.15],
    focusCameraPos: [1.35, 2.15, 2.15],
    focusTargetOffset: [-0.92, 1.15, -0.15],
    summary: 'Vertical mirrored observation periscope lashed to an oak timber upright beside the fire-step.',
    tacticalNote: 'By raising the line of sight 45 cm above the soldier’s eye level, observers tracked enemy parapet repairs and shell-hole movement from cover.',
    conservationNote: 'Both mirrors are mounted inside sliding brass channels so shattered glass panes could be swapped within minutes in the line.',
  },
  {
    id: 'gear-gas-respirator',
    code: 'EX-TR-04',
    name: 'Small Box Respirator (SBR) Satchel & Filter Canister',
    year: '1917',
    stratumId: 'revetment',
    category: 'Chemical Defence',
    soldierRole: 'All Frontline Personnel',
    materials: 'Waterproofed khaki duck satchel, pleated rubberised fabric hose, soda-lime and charcoal filter tin, Triplex glass eyepieces',
    dimensions: '24.5 × 20.0 × 9.5 cm satchel',
    weight: '1.52 kg',
    archivalReference: 'IWM-EQP-1917-204 · Flanders Sector',
    anchorPos: [-0.55, 0.42, -1.22],
    focusCameraPos: [1.65, 1.35, 1.55],
    focusTargetOffset: [-0.55, 0.35, -1.22],
    summary: 'Slung at high-chest alert position along the revetment peg rail for rapid donning during phosgene or mustard barrages.',
    tacticalNote: 'Standing orders mandated that troops in the forward zone could drill into an airtight seal within six seconds of the Strombos horn or brass rattle alarm.',
    conservationNote: 'Inside the tin canister, alternating granules of charcoal and permanganate oxidised chlorine and phosgene gases safely.',
  },
  {
    id: 'gear-munitions-niche',
    code: 'EX-TR-05',
    name: 'Mills No. 5 Fragmentation Bombs & Brass Gas Rattle',
    year: '1916',
    stratumId: 'revetment',
    category: 'Close-Quarter Munitions & Warning',
    soldierRole: 'Bombing Section / Platoon Runner',
    materials: 'Segmented cast-iron grenade bodies with brass base plugs, hardwood and sheet-steel gas warning clacker, stamped ammunition box',
    dimensions: 'Box: 36 × 22 × 18 cm',
    weight: '6.80 kg loaded',
    archivalReference: 'CWM-ORD-1917-012 · Vimy Ridge Sector',
    anchorPos: [0.35, 0.32, -1.45],
    focusCameraPos: [1.85, 1.4, 1.35],
    focusTargetOffset: [0.35, 0.28, -1.45],
    summary: 'Timber-framed wall recess keeping dry fragmentation grenades, signal flares, and the gas alarm rattle within reach above seepage level.',
    tacticalNote: 'Recessing explosives into dry wall niches kept dampness out of 4-second detonator fuses while keeping grenades clear of crowded fire bays.',
    conservationNote: 'The weighted wooden rattle produced a sharp ratcheting clatter audible across artillery barrage roar when windborne gas drifted across lines.',
  },
  {
    id: 'gear-field-telephone',
    code: 'EX-TR-06',
    name: 'Mk I D.III Buzzer Field Telephone & Twisted Line',
    year: '1916',
    stratumId: 'subsoil',
    category: 'Battlefield Communications',
    soldierRole: 'Company Signaller',
    materials: 'Varnished mahogany case, Bakelite handset, brass vibrating buzzer coil, leather carry harness',
    dimensions: '22.0 × 15.0 × 17.5 cm',
    weight: '3.60 kg',
    archivalReference: 'IWM-SIG-1916-041 · Marne–Somme Signal Net',
    linkedArtefactId: 'art-marne-telephone',
    anchorPos: [1.48, -0.39, 0.52],
    focusCameraPos: [3.95, 1.15, 3.65],
    focusTargetOffset: [1.48, -0.39, 0.52],
    summary: 'Battery-powered voice and Morse buzzer set sheltered inside the shored dugout bench alongside buried twisted-pair lines.',
    tacticalNote: 'Because single earth-return wires were easily tapped by enemy listening posts, signallers buried double-insulated twisted copper conduit beneath floorboards.',
    conservationNote: 'When voice lines frayed under shellfire, the high-pitched buzzer still pushed Morse dots and dashes through partially damaged cable.',
  },
  {
    id: 'gear-duckboard-sump',
    code: 'EX-TR-07',
    name: 'A-Frame Timber Revetment, Duckboard & Gravel Sump',
    year: '1917',
    stratumId: 'subsoil',
    category: 'Trench Civil Engineering',
    soldierRole: 'Royal Engineers Pioneer Company',
    materials: 'Prefitted 4x3-inch creosoted pine A-frames, slatted elm duckboard walkways, hand-cranked diaphragm sump basin',
    dimensions: 'Bay width 1.35 m × Sump depth 0.55 m',
    weight: '42.0 kg per duckboard section',
    archivalReference: 'RE-ENG-1917-077 · Passchendaele Sector',
    anchorPos: [-0.05, -0.58, 0.45],
    focusCameraPos: [3.2, 1.35, 3.8],
    focusTargetOffset: [-0.05, -0.58, 0.45],
    summary: 'Load-bearing timber A-frames suspending dry slatted walkways above a 55 cm deep drainage channel cut through waterlogged clay.',
    tacticalNote: 'Raised duckboards separated boots from standing groundwater—vital protection against non-freezing cold injury (trench foot).',
    conservationNote: 'Notice the layered stratigraphic cross-section directly beneath: porous topsoil, yellow clay aquitard, and fractured chalk bedrock.',
  },
];
