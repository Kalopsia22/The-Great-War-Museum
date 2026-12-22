export type CrossSectionHatchStyle =
  | 'chalk'
  | 'clay'
  | 'concrete'
  | 'water'
  | 'steel'
  | 'sand'
  | 'timber';

export interface CrossSectionStratum {
  label: string;
  depthRatioTop: number;
  depthRatioBottom: number;
  fillHex: string;
  hatchStyle: CrossSectionHatchStyle;
  inkHex: string;
}

export interface CrossSectionCallout {
  number: 1 | 2 | 3;
  nx: number;
  ny: number;
  label: string;
  note: string;
}

export interface CrossSectionFeature {
  kind:
    | 'trench'
    | 'bunker'
    | 'fort_vault'
    | 'radar_cone'
    | 'hull'
    | 'waterline'
    | 'fire_arc'
    | 'minefield'
    | 'seawall'
    | 'duckboard';
  nx: number;
  ny: number;
  width: number;
  height: number;
  label?: string;
}

export interface TacticalCrossSectionDef {
  id: string;
  period: 'ww1' | 'ww2';
  code: string;
  title: string;
  subtitle: string;
  scaleLabel: string;
  datumLabel: string;
  elevationMin: string;
  elevationMax: string;
  profile: readonly [number, number][];
  strata: readonly CrossSectionStratum[];
  features: readonly CrossSectionFeature[];
  callouts: readonly CrossSectionCallout[];
}

const CROSS_SECTIONS: Record<string, TacticalCrossSectionDef> = {
  'battle-verdun': {
    id: 'battle-verdun',
    period: 'ww1',
    code: 'PLATE I-A · MEUSE HEIGHTS',
    title: 'Fort Douaumont Subterranean Section',
    subtitle: 'Reinforced concrete carapace over Meuse limestone galleries',
    scaleLabel: 'SCALE 1 : 450 · SECTION A–A′',
    datumLabel: '388m ASL CREST',
    elevationMin: '-18m',
    elevationMax: '+14m',
    profile: [
      [0.0, 0.56],
      [0.14, 0.52],
      [0.24, 0.43],
      [0.36, 0.34],
      [0.48, 0.30],
      [0.62, 0.33],
      [0.74, 0.41],
      [0.86, 0.50],
      [1.0, 0.55],
    ],
    strata: [
      {
        label: 'SHELL-CRATERED TOPSOIL',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.24,
        fillHex: '#C9B896',
        hatchStyle: 'clay',
        inkHex: '#594832',
      },
      {
        label: 'REINFORCED CONCRETE CARAPACE (2.5m)',
        depthRatioTop: 0.24,
        depthRatioBottom: 0.48,
        fillHex: '#B6B1A6',
        hatchStyle: 'concrete',
        inkHex: '#3B3934',
      },
      {
        label: 'MEUSE LIMESTONE BEDROCK',
        depthRatioTop: 0.48,
        depthRatioBottom: 1.0,
        fillHex: '#D7CDB6',
        hatchStyle: 'chalk',
        inkHex: '#4E4638',
      },
    ],
    features: [
      { kind: 'fort_vault', nx: 0.48, ny: 0.52, width: 0.24, height: 0.16, label: 'LOWER CASEMATE' },
      { kind: 'bunker', nx: 0.28, ny: 0.41, width: 0.08, height: 0.07, label: 'OBSERVATION CUPOLA' },
      { kind: 'fire_arc', nx: 0.56, ny: 0.27, width: 0.32, height: 0.2, label: '155mm TRAJECTORY' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.28,
        ny: 0.33,
        label: 'Steel Observation Cupola',
        note: 'Retractable turret spotting artillery bursts across the Ravine of Death.',
      },
      {
        number: 2,
        nx: 0.49,
        ny: 0.47,
        label: '2.5m Sand-Cushion Vault',
        note: 'Layered sand mattress and masonry arches absorbed 420mm siege shells.',
      },
      {
        number: 3,
        nx: 0.72,
        ny: 0.56,
        label: 'Counterscarp Gallery',
        note: 'Deep limestone flanking tunnels linked by rail carts and ventilation shafts.',
      },
    ],
  },
  'battle-somme': {
    id: 'battle-somme',
    period: 'ww1',
    code: 'PLATE I-B · PICARDY CHALK',
    title: 'Somme Ridge Trench & Dugout Profile',
    subtitle: 'Three-tier Allied assault line facing deep German chalk dugouts',
    scaleLabel: 'SCALE 1 : 600 · SECTION B–B′',
    datumLabel: 'NO MAN’S LAND (180m)',
    elevationMin: '-12m',
    elevationMax: '+8m',
    profile: [
      [0.0, 0.52],
      [0.12, 0.50],
      [0.16, 0.62],
      [0.24, 0.62],
      [0.29, 0.48],
      [0.54, 0.46],
      [0.70, 0.38],
      [0.74, 0.52],
      [0.82, 0.52],
      [0.87, 0.36],
      [1.0, 0.34],
    ],
    strata: [
      {
        label: 'CHURNED LOAM & WIRE APRONS',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.22,
        fillHex: '#BDA985',
        hatchStyle: 'clay',
        inkHex: '#4E3E2A',
      },
      {
        label: 'UPPER PICARDY CHALK',
        depthRatioTop: 0.22,
        depthRatioBottom: 0.58,
        fillHex: '#DFDACD',
        hatchStyle: 'chalk',
        inkHex: '#4D4B44',
      },
      {
        label: 'DEEP CHALK BED (DUGOUT ZONE)',
        depthRatioTop: 0.58,
        depthRatioBottom: 1.0,
        fillHex: '#CBC4B4',
        hatchStyle: 'chalk',
        inkHex: '#3D3B35',
      },
    ],
    features: [
      { kind: 'trench', nx: 0.20, ny: 0.58, width: 0.09, height: 0.1, label: 'FIRE BAY' },
      { kind: 'trench', nx: 0.78, ny: 0.48, width: 0.09, height: 0.1, label: 'FRONT TRENCH' },
      { kind: 'fort_vault', nx: 0.85, ny: 0.70, width: 0.16, height: 0.12, label: '9m DUGOUT' },
      { kind: 'duckboard', nx: 0.20, ny: 0.62, width: 0.07, height: 0.02 },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.20,
        ny: 0.46,
        label: 'Sandbag Parapet & Fire-Step',
        note: 'Timber revetments and duckboards kept storming infantry above seepage.',
      },
      {
        number: 2,
        nx: 0.51,
        ny: 0.40,
        label: 'Barbed-Wire Belt',
        note: 'Dense double-apron concertina wire anchored on corkscrew pickets.',
      },
      {
        number: 3,
        nx: 0.85,
        ny: 0.64,
        label: '9m Chalk Dugout',
        note: 'Timber-shored shelters protected machine-gun crews during week-long barrages.',
      },
    ],
  },
  'battle-gallipoli': {
    id: 'battle-gallipoli',
    period: 'ww1',
    code: 'PLATE I-C · ANZAC COVE',
    title: 'Anzac Cove Coastal Escarpment',
    subtitle: 'Aegean shoreline to Sari Bair ridge line-of-fire profile',
    scaleLabel: 'SCALE 1 : 900 · SECTION C–C′',
    datumLabel: 'AEGEAN SEA LEVEL (0m)',
    elevationMin: '-6m',
    elevationMax: '+140m',
    profile: [
      [0.0, 0.70],
      [0.24, 0.70],
      [0.36, 0.66],
      [0.48, 0.56],
      [0.62, 0.43],
      [0.74, 0.36],
      [0.86, 0.28],
      [1.0, 0.26],
    ],
    strata: [
      {
        label: 'SHALE & SCRUB SLOPE',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.35,
        fillHex: '#C9B38C',
        hatchStyle: 'sand',
        inkHex: '#5C4A2F',
      },
      {
        label: 'SANDSTONE ESCARPMENT',
        depthRatioTop: 0.35,
        depthRatioBottom: 1.0,
        fillHex: '#B6A07E',
        hatchStyle: 'chalk',
        inkHex: '#463A28',
      },
    ],
    features: [
      { kind: 'waterline', nx: 0.14, ny: 0.70, width: 0.28, height: 0.24, label: 'AEGEAN SEA' },
      { kind: 'trench', nx: 0.66, ny: 0.40, width: 0.08, height: 0.06, label: 'QUINN’S POST' },
      { kind: 'bunker', nx: 0.85, ny: 0.29, width: 0.08, height: 0.06, label: 'RIDGE BATTERY' },
      { kind: 'fire_arc', nx: 0.52, ny: 0.42, width: 0.44, height: 0.24 },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.22,
        ny: 0.63,
        label: 'Shingle Landing Beach',
        note: 'Exposed narrow foreshore directly beneath Ottoman ridge observers.',
      },
      {
        number: 2,
        nx: 0.64,
        ny: 0.37,
        label: 'Periscope Trench Line',
        note: 'Opposing lines clung within 15m of cliff crests, reliant on trench periscopes.',
      },
      {
        number: 3,
        nx: 0.86,
        ny: 0.25,
        label: 'Sari Bair Crestline',
        note: 'Commanding heights dominating every water supply trail from the beachhead.',
      },
    ],
  },
  'battle-passchendaele': {
    id: 'battle-passchendaele',
    period: 'ww1',
    code: 'PLATE I-D · YPRES SALIENT',
    title: 'Passchendaele Waterlogged Strata',
    subtitle: 'Shattered clay drainage basin, duckboard tracks & pillboxes',
    scaleLabel: 'SCALE 1 : 400 · SECTION D–D′',
    datumLabel: 'WATER TABLE (+0.4m)',
    elevationMin: '-4m',
    elevationMax: '+6m',
    profile: [
      [0.0, 0.52],
      [0.18, 0.54],
      [0.32, 0.60],
      [0.46, 0.56],
      [0.58, 0.61],
      [0.74, 0.50],
      [0.86, 0.46],
      [1.0, 0.48],
    ],
    strata: [
      {
        label: 'FLOODED SHELL MUD',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.32,
        fillHex: '#9A907A',
        hatchStyle: 'water',
        inkHex: '#3A3A33',
      },
      {
        label: 'BLUE FLANDERS CLAY',
        depthRatioTop: 0.32,
        depthRatioBottom: 1.0,
        fillHex: '#8E9694',
        hatchStyle: 'clay',
        inkHex: '#2F3635',
      },
    ],
    features: [
      { kind: 'duckboard', nx: 0.36, ny: 0.53, width: 0.28, height: 0.025, label: 'DUCKBOARD TRACK' },
      { kind: 'bunker', nx: 0.78, ny: 0.47, width: 0.14, height: 0.09, label: 'MEBU PILLBOX' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.34,
        ny: 0.48,
        label: 'Elevated Duckboard Causeway',
        note: 'Single narrow timber tracks prevented pack teams from sinking into craters.',
      },
      {
        number: 2,
        nx: 0.54,
        ny: 0.61,
        label: 'Impermeable Clay Pan',
        note: 'Artillery shattered drainage culverts, turning topsoil into impassable mire.',
      },
      {
        number: 3,
        nx: 0.78,
        ny: 0.41,
        label: 'Reinforced Concrete Pillbox',
        note: 'Surface fortifications replaced flooded deep dugouts along the ridge crest.',
      },
    ],
  },
  'battle-jutland': {
    id: 'battle-jutland',
    period: 'ww1',
    code: 'PLATE I-E · NORTH SEA',
    title: 'Dreadnought Belt & Magazine Section',
    subtitle: 'Armored turret barbette, flash-tight hoists & torpedo bulkhead',
    scaleLabel: 'SCALE 1 : 220 · MIDSHIP SECTION',
    datumLabel: 'LOAD WATERLINE',
    elevationMin: '-9m',
    elevationMax: '+14m',
    profile: [
      [0.0, 0.56],
      [0.24, 0.56],
      [0.32, 0.46],
      [0.44, 0.42],
      [0.56, 0.42],
      [0.68, 0.46],
      [0.76, 0.56],
      [1.0, 0.56],
    ],
    strata: [
      {
        label: 'NORTH SEA WATERLINE',
        depthRatioTop: 0.0,
        depthRatioBottom: 1.0,
        fillHex: '#A7BAC6',
        hatchStyle: 'water',
        inkHex: '#2B3F4D',
      },
    ],
    features: [
      { kind: 'hull', nx: 0.50, ny: 0.56, width: 0.44, height: 0.28, label: 'MAIN ARMOR BELT' },
      { kind: 'bunker', nx: 0.50, ny: 0.36, width: 0.18, height: 0.09, label: '15-IN. TURRET' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.50,
        ny: 0.31,
        label: 'Turret Roof & Barbette',
        note: '11-inch cemented steel shielding optical sights and twin gun breeches.',
      },
      {
        number: 2,
        nx: 0.36,
        ny: 0.54,
        label: '330mm Krupp Armor Belt',
        note: 'Thickened amidships to resist flat-trajectory armor-piercing shells.',
      },
      {
        number: 3,
        nx: 0.50,
        ny: 0.66,
        label: 'Deep Cordite Magazine',
        note: 'Below-waterline stowage requiring flash-tight scuttles to halt chain ignition.',
      },
    ],
  },
  'battle-britain': {
    id: 'battle-britain',
    period: 'ww2',
    code: 'PLATE II-A · DOWDING SYSTEM',
    title: 'Chain Home Radar & Airspace Section',
    subtitle: 'Coastal radio-direction mast envelope linked to Fighter Command sectors',
    scaleLabel: 'SCALE 1 : 250,000 · VERTICAL PROFILE',
    datumLabel: 'ENGLISH CHANNEL (0m)',
    elevationMin: '0m',
    elevationMax: '11,000m',
    profile: [
      [0.0, 0.72],
      [0.44, 0.72],
      [0.52, 0.62],
      [0.72, 0.60],
      [1.0, 0.58],
    ],
    strata: [
      {
        label: 'SOUTH DOWNS CHALK CLIFFS',
        depthRatioTop: 0.0,
        depthRatioBottom: 1.0,
        fillHex: '#D9D3C3',
        hatchStyle: 'chalk',
        inkHex: '#4A463E',
      },
    ],
    features: [
      { kind: 'waterline', nx: 0.22, ny: 0.72, width: 0.44, height: 0.22, label: 'CHANNEL' },
      { kind: 'radar_cone', nx: 0.56, ny: 0.54, width: 0.48, height: 0.38, label: 'RDF BEAM LOBE' },
      { kind: 'bunker', nx: 0.78, ny: 0.63, width: 0.14, height: 0.07, label: 'FILTER BUNKER' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.30,
        ny: 0.40,
        label: 'Inbound Raid Detection Envelope',
        note: 'High-frequency coastal lobes detected formations 80–120 miles offshore.',
      },
      {
        number: 2,
        nx: 0.56,
        ny: 0.53,
        label: '110m Chain Home Mast',
        note: 'Crossed dipole arrays calculated bearing, height, and estimated raid strength.',
      },
      {
        number: 3,
        nx: 0.78,
        ny: 0.65,
        label: 'Underground Sector Bunker',
        note: 'Protected plotting rooms vectored Spitfire and Hurricane squadrons rapidly.',
      },
    ],
  },
  'battle-atlantic': {
    id: 'battle-atlantic',
    period: 'ww2',
    code: 'PLATE II-B · NORTH ATLANTIC',
    title: 'Convoy Escrow & U-Boat Depth Profile',
    subtitle: 'ASDIC sonar cone, surface escort silhouette & thermal dive strata',
    scaleLabel: 'SCALE 1 : 1,200 · OCEAN SECTION',
    datumLabel: 'SEA SURFACE (0m)',
    elevationMin: '-220m',
    elevationMax: '+20m',
    profile: [
      [0.0, 0.36],
      [1.0, 0.36],
    ],
    strata: [
      {
        label: 'SURFACE MIXED LAYER (0–70m)',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.36,
        fillHex: '#BED0DB',
        hatchStyle: 'water',
        inkHex: '#2F4858',
      },
      {
        label: 'THERMOCLINE ZONE (70–160m)',
        depthRatioTop: 0.36,
        depthRatioBottom: 0.72,
        fillHex: '#93ABB9',
        hatchStyle: 'water',
        inkHex: '#223542',
      },
      {
        label: 'CRUSH-DEPTH APPROACH (>180m)',
        depthRatioTop: 0.72,
        depthRatioBottom: 1.0,
        fillHex: '#6F8696',
        hatchStyle: 'water',
        inkHex: '#1B2832',
      },
    ],
    features: [
      { kind: 'radar_cone', nx: 0.34, ny: 0.42, width: 0.34, height: 0.34, label: 'ASDIC PING' },
      { kind: 'hull', nx: 0.34, ny: 0.35, width: 0.2, height: 0.08, label: 'CORVETTE' },
      { kind: 'hull', nx: 0.68, ny: 0.68, width: 0.22, height: 0.07, label: 'TYPE VIIC' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.34,
        ny: 0.28,
        label: 'Flower-Class Escort & HF/DF',
        note: 'Masthead radio direction finders fixed U-boat wolfpack transmissions above water.',
      },
      {
        number: 2,
        nx: 0.46,
        ny: 0.50,
        label: 'Active ASDIC Sonar Arc',
        note: 'Acoustic pings lost clarity below sharp temperature gradients.',
      },
      {
        number: 3,
        nx: 0.68,
        ny: 0.74,
        label: 'Deep Thermocline Evasion',
        note: 'Submarines trimmed beneath density layers to evade Hedgehog and depth charges.',
      },
    ],
  },
  'battle-stalingrad': {
    id: 'battle-stalingrad',
    period: 'ww2',
    code: 'PLATE II-C · VOLGA WEST BANK',
    title: 'Stalingrad Urban Cellar & Bank Section',
    subtitle: 'Reinforced brick cellars, rubble glacis & exposed Volga ferry slope',
    scaleLabel: 'SCALE 1 : 500 · RIVER SECTION',
    datumLabel: 'VOLGA RIVER LEVEL',
    elevationMin: '-6m',
    elevationMax: '+28m',
    profile: [
      [0.0, 0.58],
      [0.24, 0.52],
      [0.36, 0.46],
      [0.52, 0.44],
      [0.64, 0.48],
      [0.74, 0.68],
      [1.0, 0.68],
    ],
    strata: [
      {
        label: 'BRICK RUBBLE & BLAST OVERBURDEN',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.28,
        fillHex: '#B79C84',
        hatchStyle: 'concrete',
        inkHex: '#4A3628',
      },
      {
        label: 'CELLAR MASONRY & LOESS BANK',
        depthRatioTop: 0.28,
        depthRatioBottom: 1.0,
        fillHex: '#CBB99B',
        hatchStyle: 'clay',
        inkHex: '#4B3E2D',
      },
    ],
    features: [
      { kind: 'waterline', nx: 0.87, ny: 0.68, width: 0.26, height: 0.24, label: 'VOLGA' },
      { kind: 'fort_vault', nx: 0.38, ny: 0.58, width: 0.18, height: 0.12, label: 'BASEMENT HQ' },
      { kind: 'bunker', nx: 0.56, ny: 0.42, width: 0.1, height: 0.12, label: 'SNIPER RUIN' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.38,
        ny: 0.56,
        label: 'Reinforced Factory Cellar',
        note: 'Steel machinery girders braced underground strongpoints against dive-bombers.',
      },
      {
        number: 2,
        nx: 0.56,
        ny: 0.36,
        label: 'Close-Range Rubble Line',
        note: 'Keeping lines locked within 50m neutralized precision aerial bombardment.',
      },
      {
        number: 3,
        nx: 0.82,
        ny: 0.62,
        label: 'Nocturnal Supply Ferry',
        note: 'Every replacement squad and crate crossed the exposed ice-choked Volga by night.',
      },
    ],
  },
  'battle-normandy': {
    id: 'battle-normandy',
    period: 'ww2',
    code: 'PLATE II-D · OMAHA SECTOR',
    title: 'Normandy Seawall & Bluff Cross-Section',
    subtitle: 'Tidal obstacle belt, seawall defilade & interlocking casemate fire',
    scaleLabel: 'SCALE 1 : 650 · BEACH SECTION',
    datumLabel: 'LOW-TIDE DATUM (0m)',
    elevationMin: '-3m',
    elevationMax: '+32m',
    profile: [
      [0.0, 0.72],
      [0.24, 0.70],
      [0.44, 0.63],
      [0.54, 0.56],
      [0.64, 0.56],
      [0.74, 0.38],
      [0.88, 0.32],
      [1.0, 0.30],
    ],
    strata: [
      {
        label: 'TIDAL SAND & SHINGLE RIDGE',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.30,
        fillHex: '#DBCBA8',
        hatchStyle: 'sand',
        inkHex: '#635238',
      },
      {
        label: 'COASTAL LIMESTONE BLUFF',
        depthRatioTop: 0.30,
        depthRatioBottom: 1.0,
        fillHex: '#C2B7A0',
        hatchStyle: 'chalk',
        inkHex: '#463F33',
      },
    ],
    features: [
      { kind: 'waterline', nx: 0.14, ny: 0.72, width: 0.28, height: 0.2, label: 'CHANNEL' },
      { kind: 'minefield', nx: 0.36, ny: 0.65, width: 0.16, height: 0.06, label: 'HEDGEHOGS' },
      { kind: 'seawall', nx: 0.54, ny: 0.56, width: 0.04, height: 0.1, label: 'SEAWALL' },
      { kind: 'bunker', nx: 0.80, ny: 0.35, width: 0.12, height: 0.08, label: 'WN62 CASEMATE' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.36,
        ny: 0.60,
        label: 'Steel Obstacle & Mine Belt',
        note: 'Timed low-tide landing exposed Czech hedgehogs and ramps for engineer clearance.',
      },
      {
        number: 2,
        nx: 0.54,
        ny: 0.50,
        label: 'Concrete Seawall Defilade',
        note: 'A slender dead-ground shadow let assault teams reorganize before scaling the draw.',
      },
      {
        number: 3,
        nx: 0.80,
        ny: 0.29,
        label: 'Enfilading Bluff Casemate',
        note: 'Flank apertures swept parallel down the sand rather than directly out to sea.',
      },
    ],
  },
  'battle-el-alamein': {
    id: 'battle-el-alamein',
    period: 'ww2',
    code: 'PLATE II-E · QATTARA CORRIDOR',
    title: 'Alamein Devil’s Garden Minefield Belt',
    subtitle: 'Layered anti-tank mine bands between Mediterranean sea and salt marsh',
    scaleLabel: 'SCALE 1 : 800 · CORRIDOR SECTION',
    datumLabel: 'MEDITERRANEAN PLAIN',
    elevationMin: '-60m',
    elevationMax: '+22m',
    profile: [
      [0.0, 0.58],
      [0.26, 0.56],
      [0.44, 0.50],
      [0.64, 0.53],
      [0.84, 0.58],
      [1.0, 0.64],
    ],
    strata: [
      {
        label: 'WIND-BLOWN DESERT SAND',
        depthRatioTop: 0.0,
        depthRatioBottom: 0.34,
        fillHex: '#DEC592',
        hatchStyle: 'sand',
        inkHex: '#68502C',
      },
      {
        label: 'CALCRETE & LIMESTONE PAN',
        depthRatioTop: 0.34,
        depthRatioBottom: 1.0,
        fillHex: '#C7B48E',
        hatchStyle: 'chalk',
        inkHex: '#4E412B',
      },
    ],
    features: [
      { kind: 'minefield', nx: 0.38, ny: 0.52, width: 0.28, height: 0.06, label: 'MINE BELT' },
      { kind: 'bunker', nx: 0.62, ny: 0.51, width: 0.1, height: 0.06, label: '88mm GUN' },
      { kind: 'trench', nx: 0.20, ny: 0.56, width: 0.08, height: 0.06, label: 'SAPPERS' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.20,
        ny: 0.48,
        label: 'Night Mine-Clearing Corridor',
        note: 'Engineers taped cleared armor lanes under artillery flash and dust haze.',
      },
      {
        number: 2,
        nx: 0.42,
        ny: 0.46,
        label: 'Interlocked Anti-Tank Belt',
        note: 'Hundreds of thousands of Teller mines channeled tanks into pre-sighted kill zones.',
      },
      {
        number: 3,
        nx: 0.62,
        ny: 0.45,
        label: 'Hull-Down 88mm Screen',
        note: 'Recessed limestone pits masked muzzle flash against flat desert horizons.',
      },
    ],
  },
  'battle-midway': {
    id: 'battle-midway',
    period: 'ww2',
    code: 'PLATE II-F · PACIFIC ATOL',
    title: 'Carrier Flight Deck & Hangar Section',
    subtitle: 'Armored wooden flight deck, open hangar bay & avgas trunk lines',
    scaleLabel: 'SCALE 1 : 280 · AMIDSHIPS SECTION',
    datumLabel: 'PACIFIC WATERLINE',
    elevationMin: '-9m',
    elevationMax: '+18m',
    profile: [
      [0.0, 0.62],
      [0.28, 0.62],
      [0.34, 0.36],
      [0.66, 0.36],
      [0.72, 0.62],
      [1.0, 0.62],
    ],
    strata: [
      {
        label: 'MID-PACIFIC SWELL',
        depthRatioTop: 0.0,
        depthRatioBottom: 1.0,
        fillHex: '#9EB8C9',
        hatchStyle: 'water',
        inkHex: '#253D4D',
      },
    ],
    features: [
      { kind: 'hull', nx: 0.50, ny: 0.52, width: 0.42, height: 0.30, label: 'OPEN HANGAR BAY' },
      { kind: 'duckboard', nx: 0.50, ny: 0.36, width: 0.38, height: 0.03, label: 'TEAK FLIGHT DECK' },
    ],
    callouts: [
      {
        number: 1,
        nx: 0.50,
        ny: 0.30,
        label: 'Teak Flight Deck Planking',
        note: 'Lightweight decking maximized elevator speed and aircraft sortie tempo.',
      },
      {
        number: 2,
        nx: 0.50,
        ny: 0.48,
        label: 'Re-Arming Hangar Deck',
        note: 'Fueled strike aircraft and ordnance proved fatal when pierced by diving bombs.',
      },
      {
        number: 3,
        nx: 0.62,
        ny: 0.62,
        label: 'Avgas & Bomb Trunk',
        note: 'Volatile fuel lines demanded inert CO₂ purging during active combat alerts.',
      },
    ],
  },
};

function makeFallbackSection(period: 'ww1' | 'ww2', battleId: string): TacticalCrossSectionDef {
  if (period === 'ww1') {
    return {
      ...CROSS_SECTIONS['battle-somme'],
      id: battleId,
      code: 'PLATE I · FIELD ENGINEERING',
      title: 'Western Front Defense-in-Depth Section',
      subtitle: 'Representative chalk trench revetment, wire belt & reserve shelter',
    };
  }
  return {
    ...CROSS_SECTIONS['battle-normandy'],
    id: battleId,
    code: 'PLATE II · COMBINED ARMS',
    title: 'Fortified Strongpoint & Approach Section',
    subtitle: 'Representative obstacle belt, anti-tank ditch & reinforced casemate',
  };
}

export function getBattleTacticalCrossSection(
  battleId: string,
  period: 'ww1' | 'ww2'
): TacticalCrossSectionDef {
  return CROSS_SECTIONS[battleId] ?? makeFallbackSection(period, battleId);
}

export function getRegisteredCrossSectionIds(): string[] {
  return Object.keys(CROSS_SECTIONS);
}

/**
 * Deterministic seeded PRNG for subtle hand-drawn dip-pen wobble.
 */
export function seededSketchOffset(seed: number, step: number, amplitude: number): number {
  const s = Math.sin(seed * 12.9898 + step * 78.233) * 43758.5453;
  const frac = s - Math.floor(s);
  return (frac * 2 - 1) * amplitude;
}
