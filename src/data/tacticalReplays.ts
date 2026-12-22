export type ReplaySide = 'primary' | 'secondary';

export type UnitEchelon = 'army' | 'corps' | 'division' | 'fleet' | 'air';

export type UnitRole =
  | 'infantry'
  | 'armour'
  | 'artillery'
  | 'airborne'
  | 'naval'
  | 'air'
  | 'cavalry';

export interface ReplayWaypoint {
  /** Normalized replay progress in [0, 1]. */
  t: number;
  /** Normalized tactical chart X coordinate in [0, 100]. */
  x: number;
  /** Normalized tactical chart Y coordinate in [0, 100]. */
  y: number;
  /** Optional status label active near this waypoint. */
  action?: string;
}

export interface TacticalUnitToken {
  id: string;
  label: string;
  code: string;
  side: ReplaySide;
  echelon: UnitEchelon;
  role: UnitRole;
  commander?: string;
  strengthNote: string;
  objective: string;
  waypoints: ReplayWaypoint[];
}

export interface TacticalFrontlineKeyframe {
  t: number;
  points: Array<[number, number]>;
}

export interface TacticalZoneAnnotation {
  id: string;
  label: string;
  x: number;
  y: number;
  tStart: number;
  tEnd: number;
  kind: 'fort' | 'objective' | 'salient' | 'pocket' | 'beachhead' | 'city' | 'river' | 'carrier';
}

export interface TacticalMilestone {
  t: number;
  dateLabel: string;
  title: string;
  phaseIndex: number;
  summary: string;
}

export interface TacticalFeatureLine {
  id: string;
  label: string;
  kind: 'river' | 'coast' | 'ridge' | 'rail' | 'border';
  points: Array<[number, number]>;
}

export interface BattleTacticalReplay {
  battleId: string;
  title: string;
  terrainLabel: string;
  gridScaleLabel: string;
  compassLabel: string;
  sides: {
    primaryLabel: string;
    primaryShort: string;
    secondaryLabel: string;
    secondaryShort: string;
  };
  durationSeconds: number;
  features: TacticalFeatureLine[];
  zones: TacticalZoneAnnotation[];
  frontlines: TacticalFrontlineKeyframe[];
  units: TacticalUnitToken[];
  milestones: TacticalMilestone[];
  /** Which side controls the area to the "left/lower" side of the frontline polyline. */
  primaryTerritorySide?: 'west' | 'east' | 'north' | 'south';
}

export const TACTICAL_REPLAYS: Record<string, BattleTacticalReplay> = {
  'battle-verdun': {
    battleId: 'battle-verdun',
    title: 'Verdun Sector — Meuse Heights',
    terrainLabel: 'River Valley, Fortified Ridges & Ravines',
    gridScaleLabel: '1 Grid ≈ 2.5 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'French Second Army',
      primaryShort: 'France',
      secondaryLabel: 'German Fifth Army',
      secondaryShort: 'Germany',
    },
    primaryTerritorySide: 'south',
    durationSeconds: 18,
    features: [
      {
        id: 'meuse',
        label: 'Meuse River',
        kind: 'river',
        points: [
          [26, 94],
          [32, 74],
          [36, 56],
          [31, 40],
          [27, 22],
          [22, 6],
        ],
      },
      {
        id: 'heights',
        label: 'Meuse Heights',
        kind: 'ridge',
        points: [
          [42, 64],
          [56, 48],
          [71, 37],
          [86, 30],
        ],
      },
    ],
    zones: [
      { id: 'verdun-city', label: 'Verdun Citadel', x: 35, y: 74, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'douaumont', label: 'Ft. Douaumont', x: 60, y: 40, tStart: 0, tEnd: 1, kind: 'fort' },
      { id: 'vaux', label: 'Ft. Vaux', x: 74, y: 50, tStart: 0, tEnd: 1, kind: 'fort' },
      { id: 'mort-homme', label: 'Le Mort-Homme', x: 18, y: 39, tStart: 0.25, tEnd: 1, kind: 'objective' },
      { id: 'souville', label: 'Ft. Souville', x: 61, y: 63, tStart: 0.4, tEnd: 0.9, kind: 'salient' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [6, 26],
          [24, 24],
          [44, 22],
          [64, 20],
          [84, 24],
          [95, 29],
        ],
      },
      {
        t: 0.24,
        points: [
          [6, 29],
          [25, 31],
          [45, 35],
          [61, 43],
          [78, 41],
          [95, 42],
        ],
      },
      {
        t: 0.56,
        points: [
          [6, 38],
          [22, 43],
          [40, 49],
          [59, 60],
          [76, 55],
          [95, 49],
        ],
      },
      {
        t: 0.82,
        points: [
          [6, 35],
          [22, 39],
          [42, 41],
          [60, 41],
          [76, 48],
          [95, 44],
        ],
      },
      {
        t: 1,
        points: [
          [6, 31],
          [23, 33],
          [44, 30],
          [63, 28],
          [80, 34],
          [95, 36],
        ],
      },
    ],
    units: [
      {
        id: 'fr-2a',
        label: 'French XX Corps',
        code: 'XX',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Maurice Balfourier',
        strengthNote: 'Elite reinforcement corps',
        objective: 'Stabilize right-bank line south of Douaumont',
        waypoints: [
          { t: 0, x: 46, y: 72, action: 'Reserve near Verdun' },
          { t: 0.25, x: 52, y: 54, action: 'Counter-line deployment' },
          { t: 0.58, x: 52, y: 63, action: 'Holding Fleury–Souville' },
          { t: 0.84, x: 56, y: 46, action: 'Autumn counter-offensive' },
          { t: 1, x: 59, y: 34, action: 'Douaumont recaptured' },
        ],
      },
      {
        id: 'fr-left',
        label: 'French VII Corps',
        code: 'VII',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Georges de Bazelaire',
        strengthNote: 'West bank flank defense',
        objective: 'Hold Le Mort-Homme and Côte 304',
        waypoints: [
          { t: 0, x: 19, y: 52, action: 'West bank screen' },
          { t: 0.35, x: 20, y: 44, action: 'Heavy attrition defense' },
          { t: 0.65, x: 22, y: 47, action: 'Holding ridge crest' },
          { t: 1, x: 21, y: 39, action: 'Line restored' },
        ],
      },
      {
        id: 'fr-art',
        label: 'Voie Sacrée Artillery Group',
        code: 'ART',
        side: 'primary',
        echelon: 'corps',
        role: 'artillery',
        commander: 'Gen. Philippe Pétain (logistics)',
        strengthNote: 'Heavy rail & truck-supplied batteries',
        objective: 'Interdict German approach corridors',
        waypoints: [
          { t: 0, x: 40, y: 83, action: 'Mobilizing batteries' },
          { t: 0.45, x: 45, y: 74, action: 'Sustained counter-battery fire' },
          { t: 0.85, x: 49, y: 66, action: 'Rolling barrage support' },
          { t: 1, x: 50, y: 60, action: 'Covering Louvemont ridge' },
        ],
      },
      {
        id: 'de-iii',
        label: 'German III Corps (Brandenburg)',
        code: 'III',
        side: 'secondary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Ewald von Lochow',
        strengthNote: 'Shock assault corps',
        objective: 'Breach outer ring and seize Fort Douaumont',
        waypoints: [
          { t: 0, x: 60, y: 14, action: 'Opening barrage' },
          { t: 0.24, x: 60, y: 37, action: 'Assault on Douaumont' },
          { t: 0.56, x: 61, y: 52, action: 'Push toward Souville' },
          { t: 0.84, x: 63, y: 38, action: 'Forced withdrawal' },
          { t: 1, x: 66, y: 23, action: 'Defensive winter line' },
        ],
      },
      {
        id: 'de-xviii',
        label: 'German XVIII Corps',
        code: 'XVIII',
        side: 'secondary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Dedo von Schenck',
        strengthNote: 'Right-bank central push',
        objective: 'Capture Fort Vaux and eastern slopes',
        waypoints: [
          { t: 0, x: 76, y: 16, action: 'Jump-off positions' },
          { t: 0.28, x: 75, y: 33, action: 'Approach to Vaux ravine' },
          { t: 0.58, x: 74, y: 49, action: 'Capture of Fort Vaux' },
          { t: 0.86, x: 76, y: 41, action: 'Retreating north' },
          { t: 1, x: 79, y: 28, action: 'Consolidated line' },
        ],
      },
      {
        id: 'de-west',
        label: 'German VI Reserve Corps',
        code: 'VIR',
        side: 'secondary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Konrad von Goßler',
        strengthNote: 'West bank flanking thrust',
        objective: 'Silence French artillery on Le Mort-Homme',
        waypoints: [
          { t: 0, x: 18, y: 18, action: 'Feint & buildup' },
          { t: 0.35, x: 19, y: 32, action: 'Left-bank offensive' },
          { t: 0.65, x: 20, y: 37, action: 'Stalled under enfilade' },
          { t: 1, x: 20, y: 26, action: 'Withdrawal to start line' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.02,
        dateLabel: '21 Feb 1916',
        title: 'Opening Bombardment',
        phaseIndex: 0,
        summary: 'Over 1,200 German guns open fire across a 13 km front north of Verdun.',
      },
      {
        t: 0.24,
        dateLabel: '25 Feb 1916',
        title: 'Fall of Fort Douaumont',
        phaseIndex: 0,
        summary: 'German III Corps captures under-garrisoned Fort Douaumont; XX Corps stabilizes the ridge.',
      },
      {
        t: 0.56,
        dateLabel: 'Jun 1916',
        title: 'Mort-Homme & Fort Vaux',
        phaseIndex: 1,
        summary: 'Peak German penetration toward Souville before Somme diversions drain reserves.',
      },
      {
        t: 0.84,
        dateLabel: 'Oct–Dec 1916',
        title: 'French Counter-Offensives',
        phaseIndex: 2,
        summary: 'Creeping barrages enable recapture of Douaumont, Vaux, and Louvemont.',
      },
    ],
  },

  'battle-somme': {
    battleId: 'battle-somme',
    title: 'Somme Ridge — Albert to Bapaume',
    terrainLabel: 'Chalk Plateaus, Valleys & Fortified Villages',
    gridScaleLabel: '1 Grid ≈ 3 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'BEF & French Sixth Army',
      primaryShort: 'Allies',
      secondaryLabel: 'German Second Army',
      secondaryShort: 'Germany',
    },
    primaryTerritorySide: 'west',
    durationSeconds: 18,
    features: [
      {
        id: 'somme-river',
        label: 'Somme River',
        kind: 'river',
        points: [
          [8, 76],
          [32, 74],
          [56, 78],
          [82, 82],
          [96, 80],
        ],
      },
      {
        id: 'bapaume-road',
        label: 'Albert–Bapaume Road',
        kind: 'rail',
        points: [
          [16, 48],
          [42, 44],
          [68, 39],
          [90, 34],
        ],
      },
    ],
    zones: [
      { id: 'albert', label: 'Albert', x: 18, y: 50, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'thiepval', label: 'Thiepval', x: 35, y: 31, tStart: 0, tEnd: 1, kind: 'fort' },
      { id: 'pozieres', label: 'Pozières', x: 48, y: 42, tStart: 0.25, tEnd: 1, kind: 'objective' },
      { id: 'flers', label: 'Flers-Courcelette', x: 64, y: 44, tStart: 0.55, tEnd: 1, kind: 'salient' },
      { id: 'peronne', label: 'Péronne', x: 86, y: 78, tStart: 0, tEnd: 1, kind: 'city' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [26, 8],
          [27, 28],
          [29, 48],
          [34, 68],
          [39, 90],
        ],
      },
      {
        t: 0.3,
        points: [
          [28, 8],
          [30, 28],
          [39, 48],
          [48, 69],
          [55, 90],
        ],
      },
      {
        t: 0.65,
        points: [
          [30, 8],
          [36, 27],
          [54, 46],
          [62, 68],
          [66, 90],
        ],
      },
      {
        t: 1,
        points: [
          [33, 8],
          [44, 26],
          [64, 44],
          [71, 67],
          [73, 90],
        ],
      },
    ],
    units: [
      {
        id: 'bef-4a',
        label: 'British Fourth Army',
        code: 'IV',
        side: 'primary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Gen. Sir Henry Rawlinson',
        strengthNote: 'Principal assault army',
        objective: 'Breach German ridge line from Serre to Montauban',
        waypoints: [
          { t: 0, x: 20, y: 42, action: '1 July jump-off' },
          { t: 0.32, x: 34, y: 44, action: 'Bazentin Ridge night attack' },
          { t: 0.68, x: 49, y: 43, action: 'Tank debut at Flers' },
          { t: 1, x: 58, y: 42, action: 'Transloy line reached' },
        ],
      },
      {
        id: 'bef-anzac',
        label: 'I Anzac & Canadian Corps',
        code: 'NZ/CA',
        side: 'primary',
        echelon: 'corps',
        role: 'armour',
        commander: 'Gen. Birdwood / Byng',
        strengthNote: 'Mk I tanks & Dominion infantry',
        objective: 'Capture Pozières, Mouquet Farm & Courcelette',
        waypoints: [
          { t: 0, x: 18, y: 28, action: 'Reserve staging' },
          { t: 0.34, x: 40, y: 38, action: 'Assault on Pozières' },
          { t: 0.68, x: 52, y: 35, action: 'Advance past Courcelette' },
          { t: 1, x: 54, y: 29, action: 'Thiepval flank secured' },
        ],
      },
      {
        id: 'fr-6a',
        label: 'French Sixth Army',
        code: '6e',
        side: 'primary',
        echelon: 'army',
        role: 'artillery',
        commander: 'Gen. Émile Fayolle',
        strengthNote: 'Heavy artillery coordination',
        objective: 'Advance astride Somme River toward Péronne',
        waypoints: [
          { t: 0, x: 28, y: 74, action: 'Heavy barrage' },
          { t: 0.34, x: 45, y: 72, action: 'Rapid initial gains' },
          { t: 0.68, x: 58, y: 74, action: 'Approaching Combles' },
          { t: 1, x: 66, y: 75, action: 'Holding high ground' },
        ],
      },
      {
        id: 'de-2a',
        label: 'German Second Army',
        code: '2A',
        side: 'secondary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Gen. Fritz von Below',
        strengthNote: 'Deep chalk dugout defenses',
        objective: 'Hold fortified ridges & inflict attrition',
        waypoints: [
          { t: 0, x: 40, y: 38, action: 'First trench line' },
          { t: 0.34, x: 54, y: 40, action: 'Second line withdrawal' },
          { t: 0.68, x: 68, y: 42, action: 'Switch line defense' },
          { t: 1, x: 76, y: 41, action: 'Winter fallback prep' },
        ],
      },
      {
        id: 'de-res',
        label: 'German Guard Reserve Corps',
        code: 'GR',
        side: 'secondary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Max von Gallwitz',
        strengthNote: 'Southern bank reinforcement',
        objective: 'Prevent breakthrough toward Péronne',
        waypoints: [
          { t: 0, x: 54, y: 70, action: 'Counter-line' },
          { t: 0.38, x: 66, y: 70, action: 'Reorganizing sector' },
          { t: 0.72, x: 74, y: 72, action: 'Holding Péronne arc' },
          { t: 1, x: 80, y: 72, action: 'Elastic defense' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.02,
        dateLabel: '1 Jul 1916',
        title: 'First Day on the Somme',
        phaseIndex: 0,
        summary: '57,470 British casualties along the northern sector; French gains astride the Somme.',
      },
      {
        t: 0.34,
        dateLabel: '14–23 Jul 1916',
        title: 'Bazentin & Pozières',
        phaseIndex: 1,
        summary: 'Night assault captures Bazentin Ridge; Anzac divisions contest Pozières heights.',
      },
      {
        t: 0.68,
        dateLabel: '15 Sep 1916',
        title: 'Flers-Courcelette',
        phaseIndex: 2,
        summary: 'First deployment of tanks in warfare pushes past the third trench system.',
      },
      {
        t: 0.96,
        dateLabel: 'Nov 1916',
        title: 'Thiepval & Autumn Mud',
        phaseIndex: 2,
        summary: 'Campaign halts in torrential rain after advancing roughly 10 km.',
      },
    ],
  },

  'battle-normandy': {
    battleId: 'battle-normandy',
    title: 'Normandy Landing & Breakout',
    terrainLabel: 'Channel Coast, Bocage Hedgerows & Seine Corridor',
    gridScaleLabel: '1 Grid ≈ 18 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'Allied Expeditionary Force',
      primaryShort: 'Allies',
      secondaryLabel: 'Wehrmacht Army Group B',
      secondaryShort: 'Axis',
    },
    primaryTerritorySide: 'north',
    durationSeconds: 18,
    features: [
      {
        id: 'channel-coast',
        label: 'English Channel',
        kind: 'coast',
        points: [
          [6, 20],
          [18, 20],
          [23, 34],
          [48, 36],
          [72, 32],
          [94, 20],
        ],
      },
      {
        id: 'seine',
        label: 'Seine River',
        kind: 'river',
        points: [
          [76, 30],
          [82, 46],
          [87, 64],
          [95, 76],
        ],
      },
    ],
    zones: [
      { id: 'cherbourg', label: 'Cherbourg', x: 14, y: 20, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'utah-omaha', label: 'Utah / Omaha', x: 30, y: 38, tStart: 0, tEnd: 0.7, kind: 'beachhead' },
      { id: 'caen', label: 'Caen', x: 58, y: 44, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'falaise', label: 'Falaise Pocket', x: 60, y: 66, tStart: 0.65, tEnd: 1, kind: 'pocket' },
      { id: 'paris', label: 'Paris', x: 90, y: 68, tStart: 0.7, tEnd: 1, kind: 'city' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [10, 22],
          [22, 34],
          [48, 37],
          [72, 33],
          [92, 24],
        ],
      },
      {
        t: 0.25,
        points: [
          [12, 32],
          [26, 44],
          [44, 48],
          [60, 44],
          [74, 36],
        ],
      },
      {
        t: 0.56,
        points: [
          [11, 56],
          [32, 57],
          [48, 56],
          [63, 49],
          [76, 38],
        ],
      },
      {
        t: 0.84,
        points: [
          [20, 82],
          [45, 77],
          [62, 68],
          [76, 56],
          [84, 42],
        ],
      },
      {
        t: 1,
        points: [
          [35, 92],
          [62, 86],
          [81, 74],
          [90, 56],
          [94, 34],
        ],
      },
    ],
    units: [
      {
        id: 'us-1a',
        label: 'U.S. First Army',
        code: '1A',
        side: 'primary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Lt. Gen. Omar Bradley',
        strengthNote: 'Utah & Omaha assault + Cobra',
        objective: 'Cut Cotentin Peninsula and break out at St-Lô',
        waypoints: [
          { t: 0, x: 32, y: 18, action: 'Cross-Channel armada' },
          { t: 0.16, x: 29, y: 40, action: 'Omaha/Utah lodgement' },
          { t: 0.42, x: 18, y: 31, action: 'Cherbourg reduction' },
          { t: 0.64, x: 33, y: 58, action: 'Operation Cobra breakout' },
          { t: 0.85, x: 56, y: 71, action: 'Closing Falaise south jaw' },
          { t: 1, x: 85, y: 66, action: 'Approach to Paris' },
        ],
      },
      {
        id: 'us-3a',
        label: 'U.S. Third Army',
        code: '3A',
        side: 'primary',
        echelon: 'army',
        role: 'armour',
        commander: 'Lt. Gen. George S. Patton',
        strengthNote: 'Exploitation armoured spearhead',
        objective: 'Sweep Brittany, pivot east to encircle Falaise',
        waypoints: [
          { t: 0, x: 26, y: 12, action: 'Awaiting activation' },
          { t: 0.48, x: 28, y: 52, action: 'Activated post-Cobra' },
          { t: 0.72, x: 46, y: 74, action: 'Le Mans sweep' },
          { t: 0.86, x: 64, y: 72, action: 'Argentan shoulder' },
          { t: 1, x: 88, y: 76, action: 'Seine crossings' },
        ],
      },
      {
        id: 'cw-21',
        label: 'British Second & Canadian First',
        code: '21AG',
        side: 'primary',
        echelon: 'army',
        role: 'armour',
        commander: 'Gen. Miles Dempsey / Crerar',
        strengthNote: 'Gold, Juno & Sword beaches',
        objective: 'Fix Panzer divisions around Caen and seal Falaise',
        waypoints: [
          { t: 0, x: 56, y: 18, action: 'Assault convoy' },
          { t: 0.16, x: 54, y: 39, action: 'Gold/Juno/Sword landings' },
          { t: 0.46, x: 58, y: 47, action: 'Attrition around Caen' },
          { t: 0.84, x: 62, y: 61, action: 'Falaise north jaw' },
          { t: 1, x: 80, y: 46, action: 'Pursuit to the Seine' },
        ],
      },
      {
        id: 'de-7a',
        label: 'German Seventh Army',
        code: '7A',
        side: 'secondary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Gen. Friedrich Dollmann',
        strengthNote: 'Static coastal + bocage defense',
        objective: 'Contain Allied beachheads inside Normandy',
        waypoints: [
          { t: 0, x: 30, y: 46, action: 'Atlantic Wall garrison' },
          { t: 0.34, x: 34, y: 52, action: 'Bocage defense' },
          { t: 0.68, x: 54, y: 62, action: 'Retreating eastward' },
          { t: 0.86, x: 61, y: 66, action: 'Encircled at Falaise' },
          { t: 1, x: 79, y: 62, action: 'Remnants flee Seine' },
        ],
      },
      {
        id: 'de-pz',
        label: 'Panzer Group West',
        code: 'PzW',
        side: 'secondary',
        echelon: 'corps',
        role: 'armour',
        commander: 'Gen. Leo Geyr von Schweppenburg',
        strengthNote: 'Mobile armoured reserve',
        objective: 'Counter-attack Caen sector and hold hinge',
        waypoints: [
          { t: 0, x: 65, y: 58, action: 'Inland reserve' },
          { t: 0.28, x: 62, y: 47, action: 'Caen counter-attacks' },
          { t: 0.66, x: 64, y: 58, action: 'Fixed by Goodwood/Epsom' },
          { t: 0.88, x: 68, y: 65, action: 'Breakout corridor' },
          { t: 1, x: 86, y: 52, action: 'Retreat across Seine' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.08,
        dateLabel: '6 Jun 1944',
        title: 'Operation Neptune',
        phaseIndex: 0,
        summary: 'Over 156,000 Allied troops land across five Normandy beaches with airborne flank drops.',
      },
      {
        t: 0.42,
        dateLabel: '26 Jun–18 Jul 1944',
        title: 'Cherbourg & Caen Attrition',
        phaseIndex: 1,
        summary: 'Port of Cherbourg falls; Anglo-Canadian operations pin German armour near Caen.',
      },
      {
        t: 0.7,
        dateLabel: '25 Jul 1944',
        title: 'Operation Cobra Breakout',
        phaseIndex: 2,
        summary: 'Carpet-bombed St-Lô corridor bursts open; Patton’s Third Army races east.',
      },
      {
        t: 0.9,
        dateLabel: '21–25 Aug 1944',
        title: 'Falaise & Paris',
        phaseIndex: 2,
        summary: 'Encirclement destroys Army Group B in Normandy; Paris liberated four days later.',
      },
    ],
  },

  'battle-stalingrad': {
    battleId: 'battle-stalingrad',
    title: 'Stalingrad — Operation Uranus',
    terrainLabel: 'Volga Steppe, Industrial Ruins & Encirclement Ring',
    gridScaleLabel: '1 Grid ≈ 22 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'Red Army (Stalingrad / Don / SW Fronts)',
      primaryShort: 'USSR',
      secondaryLabel: 'Axis Sixth Army & Flank Armies',
      secondaryShort: 'Axis',
    },
    primaryTerritorySide: 'east',
    durationSeconds: 18,
    features: [
      {
        id: 'volga',
        label: 'Volga River',
        kind: 'river',
        points: [
          [78, 6],
          [74, 28],
          [69, 48],
          [73, 70],
          [82, 92],
        ],
      },
      {
        id: 'don',
        label: 'Don River',
        kind: 'river',
        points: [
          [12, 16],
          [32, 26],
          [42, 46],
          [28, 66],
          [12, 82],
        ],
      },
    ],
    zones: [
      { id: 'city', label: 'Stalingrad', x: 67, y: 48, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'kalach', label: 'Kalach Bridge', x: 40, y: 48, tStart: 0.45, tEnd: 1, kind: 'objective' },
      { id: 'pocket', label: '6th Army Pocket', x: 56, y: 49, tStart: 0.62, tEnd: 1, kind: 'pocket' },
      { id: 'seraf', label: 'Don Bridgeheads', x: 26, y: 20, tStart: 0, tEnd: 0.6, kind: 'beachhead' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [12, 22],
          [36, 26],
          [62, 42],
          [65, 56],
          [58, 76],
          [48, 92],
        ],
      },
      {
        t: 0.34,
        points: [
          [14, 23],
          [40, 28],
          [67, 46],
          [68, 54],
          [61, 74],
          [50, 92],
        ],
      },
      {
        t: 0.66,
        points: [
          [41, 43],
          [52, 40],
          [65, 44],
          [66, 54],
          [53, 57],
          [41, 43],
        ],
      },
      {
        t: 1,
        points: [
          [61, 46],
          [66, 46],
          [67, 51],
          [62, 52],
          [61, 46],
        ],
      },
    ],
    units: [
      {
        id: 'su-62a',
        label: 'Soviet 62nd Army',
        code: '62A',
        side: 'primary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Lt. Gen. Vasily Chuikov',
        strengthNote: 'City ruin defense inside Volga bend',
        objective: 'Pin German Sixth Army on west bank rubble',
        waypoints: [
          { t: 0, x: 69, y: 48, action: 'Factory district defense' },
          { t: 0.35, x: 70, y: 49, action: 'Holding narrow riverbank' },
          { t: 0.7, x: 68, y: 49, action: 'Pinning inside Kessel' },
          { t: 1, x: 65, y: 49, action: 'Final surrender acceptance' },
        ],
      },
      {
        id: 'su-sw',
        label: 'Southwestern Front (Uranus North)',
        code: 'SWF',
        side: 'primary',
        echelon: 'army',
        role: 'armour',
        commander: 'Gen. Nikolai Vatutin',
        strengthNote: '5th Tank Army spearhead',
        objective: 'Pierce Romanian 3rd Army and seize Kalach',
        waypoints: [
          { t: 0, x: 26, y: 15, action: 'Secret buildup' },
          { t: 0.36, x: 28, y: 20, action: 'Pre-offensive staging' },
          { t: 0.64, x: 39, y: 46, action: 'Link-up at Kalach' },
          { t: 1, x: 28, y: 48, action: 'Outer ring expansion' },
        ],
      },
      {
        id: 'su-sf',
        label: 'Stalingrad Front (Uranus South)',
        code: 'STF',
        side: 'primary',
        echelon: 'army',
        role: 'armour',
        commander: 'Gen. Andrei Yeryomenko',
        strengthNote: '51st & 57th Armies pincer',
        objective: 'Drive northwest behind 6th Army toward Kalach',
        waypoints: [
          { t: 0, x: 74, y: 78, action: 'East bank reserve' },
          { t: 0.38, x: 70, y: 72, action: 'Southern shoulder' },
          { t: 0.64, x: 42, y: 51, action: 'Encirclement closed' },
          { t: 1, x: 36, y: 66, action: 'Blocking Winter Storm' },
        ],
      },
      {
        id: 'de-6a',
        label: 'German Sixth Army',
        code: '6A',
        side: 'secondary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Gen. Friedrich Paulus',
        strengthNote: '250,000+ encircled troops',
        objective: 'Seize Volga crossings; later hold Kessel',
        waypoints: [
          { t: 0, x: 56, y: 46, action: 'City assault' },
          { t: 0.35, x: 64, y: 48, action: 'Barrikady & Tractor works' },
          { t: 0.68, x: 56, y: 49, action: 'Trapped inside pocket' },
          { t: 1, x: 62, y: 49, action: 'Capitulation (2 Feb)' },
        ],
      },
      {
        id: 'ro-3a',
        label: 'Romanian Third & Fourth Armies',
        code: 'RO',
        side: 'secondary',
        echelon: 'army',
        role: 'infantry',
        commander: 'Gen. Petre Dumitrescu',
        strengthNote: 'Overextended Axis flank screens',
        objective: 'Guard Don River northern and southern flanks',
        waypoints: [
          { t: 0, x: 28, y: 27, action: 'Northern flank screen' },
          { t: 0.38, x: 30, y: 29, action: 'Under-equipped defense' },
          { t: 0.64, x: 22, y: 42, action: 'Flank collapse' },
          { t: 1, x: 14, y: 56, action: 'Retreating westward' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.04,
        dateLabel: 'Sep 1942',
        title: 'Factory District Combat',
        phaseIndex: 0,
        summary: 'Luftwaffe destroys central city; Chuikov’s 62nd Army fights block by block.',
      },
      {
        t: 0.36,
        dateLabel: 'Oct–Nov 1942',
        title: 'Peak Axis Penetration',
        phaseIndex: 0,
        summary: 'German forces hold ~90% of ruined city while Soviets mass armour on Axis flanks.',
      },
      {
        t: 0.64,
        dateLabel: '19–23 Nov 1942',
        title: 'Operation Uranus Encirclement',
        phaseIndex: 1,
        summary: 'Twin Soviet pincers meet at Kalach, trapping over 250,000 Axis soldiers.',
      },
      {
        t: 0.96,
        dateLabel: '2 Feb 1943',
        title: 'Winter Storm Fails & Surrender',
        phaseIndex: 2,
        summary: 'Relief attempt halted; Sixth Army remnants capitulate in ruined Stalingrad.',
      },
    ],
  },

  'battle-el-alamein': {
    battleId: 'battle-el-alamein',
    title: 'El Alamein — Coastal Bottle-Neck',
    terrainLabel: 'Mediterranean Coast, Minefields & Qattara Depression',
    gridScaleLabel: '1 Grid ≈ 8 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'British Eighth Army',
      primaryShort: 'Allies',
      secondaryLabel: 'Panzerarmee Afrika',
      secondaryShort: 'Axis',
    },
    primaryTerritorySide: 'east',
    durationSeconds: 16,
    features: [
      {
        id: 'med-coast',
        label: 'Mediterranean Sea',
        kind: 'coast',
        points: [
          [4, 24],
          [32, 22],
          [60, 20],
          [94, 26],
        ],
      },
      {
        id: 'qattara',
        label: 'Qattara Depression',
        kind: 'ridge',
        points: [
          [10, 78],
          [38, 76],
          [68, 82],
          [92, 86],
        ],
      },
    ],
    zones: [
      { id: 'alamein', label: 'El Alamein', x: 74, y: 26, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'gardens', label: 'Devil’s Gardens', x: 52, y: 46, tStart: 0, tEnd: 0.65, kind: 'fort' },
      { id: 'kidney', label: 'Kidney Ridge', x: 46, y: 34, tStart: 0.25, tEnd: 0.9, kind: 'objective' },
      { id: 'aqqaqir', label: 'Tel el Aqqaqir', x: 34, y: 36, tStart: 0.55, tEnd: 1, kind: 'salient' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [56, 22],
          [55, 42],
          [54, 62],
          [53, 79],
        ],
      },
      {
        t: 0.42,
        points: [
          [48, 22],
          [42, 37],
          [48, 56],
          [50, 78],
        ],
      },
      {
        t: 0.78,
        points: [
          [34, 22],
          [28, 36],
          [36, 58],
          [40, 77],
        ],
      },
      {
        t: 1,
        points: [
          [14, 24],
          [12, 42],
          [16, 62],
          [18, 77],
        ],
      },
    ],
    units: [
      {
        id: 'uk-xxx',
        label: 'XXX Corps (Infantry & Engineers)',
        code: 'XXX',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Lt. Gen. Sir Oliver Leese',
        strengthNote: 'Northern mine-clearing corridors',
        objective: 'Clear corridors through the Devil’s Gardens',
        waypoints: [
          { t: 0, x: 64, y: 34, action: 'Op. Lightfoot barrage' },
          { t: 0.42, x: 49, y: 35, action: 'Corridors cleared' },
          { t: 0.8, x: 36, y: 34, action: 'Supercharge breach' },
          { t: 1, x: 22, y: 32, action: 'Coastal pursuit' },
        ],
      },
      {
        id: 'uk-x',
        label: 'X Corps (Armour)',
        code: 'X',
        side: 'primary',
        echelon: 'corps',
        role: 'armour',
        commander: 'Lt. Gen. Herbert Lumsden',
        strengthNote: 'Sherman & Grant armoured divisions',
        objective: 'Break out west past Tel el Aqqaqir',
        waypoints: [
          { t: 0, x: 74, y: 42, action: 'Staging behind XXX Corps' },
          { t: 0.46, x: 46, y: 38, action: 'Crumbling Axis armour' },
          { t: 0.82, x: 31, y: 38, action: 'Breakout into open desert' },
          { t: 1, x: 14, y: 34, action: 'Pursuit west toward Fuka' },
        ],
      },
      {
        id: 'uk-xiii',
        label: 'XIII Corps (Feint)',
        code: 'XIII',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Lt. Gen. Brian Horrocks',
        strengthNote: 'Southern deception & pinning',
        objective: 'Tie down 21st Panzer Division in the south',
        waypoints: [
          { t: 0, x: 64, y: 66, action: 'Operation Bertram feint' },
          { t: 0.5, x: 56, y: 66, action: 'Pinning southern sector' },
          { t: 1, x: 32, y: 64, action: 'Flank sweep' },
        ],
      },
      {
        id: 'ax-dak',
        label: 'Deutsches Afrikakorps',
        code: 'DAK',
        side: 'secondary',
        echelon: 'corps',
        role: 'armour',
        commander: 'FM Erwin Rommel',
        strengthNote: 'Fuel-starved Panzer divisions',
        objective: 'Counter-attack corridors & avoid encirclement',
        waypoints: [
          { t: 0, x: 42, y: 40, action: 'Divided mobile reserve' },
          { t: 0.44, x: 40, y: 36, action: 'Counter-attacks on Kidney Ridge' },
          { t: 0.8, x: 26, y: 38, action: 'Forced retreat' },
          { t: 1, x: 9, y: 36, action: 'Withdrawal toward Tunisia' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.04,
        dateLabel: '23 Oct 1942',
        title: 'Operation Lightfoot',
        phaseIndex: 0,
        summary: '882-gun bombardment opens two northern corridors through dense minefields.',
      },
      {
        t: 0.45,
        dateLabel: '27 Oct 1942',
        title: 'Kidney Ridge Attrition',
        phaseIndex: 0,
        summary: 'Montgomery shifts to crumbling tactics, draining Axis fuel and tank reserves.',
      },
      {
        t: 0.8,
        dateLabel: '2 Nov 1942',
        title: 'Operation Supercharge',
        phaseIndex: 1,
        summary: 'Armoured breakthrough past Tel el Aqqaqir compels Rommel to order full retreat.',
      },
    ],
  },

  'battle-gallipoli': {
    battleId: 'battle-gallipoli',
    title: 'Gallipoli Peninsula & The Narrows',
    terrainLabel: 'Dardanelles Strait, Cliffs & Highland Ridges',
    gridScaleLabel: '1 Grid ≈ 6 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'Mediterranean Expeditionary Force',
      primaryShort: 'Allies',
      secondaryLabel: 'Ottoman Fifth Army',
      secondaryShort: 'Ottoman',
    },
    primaryTerritorySide: 'west',
    durationSeconds: 16,
    features: [
      {
        id: 'strait',
        label: 'Dardanelles Strait',
        kind: 'coast',
        points: [
          [72, 10],
          [66, 36],
          [62, 58],
          [52, 78],
          [38, 92],
        ],
      },
    ],
    zones: [
      { id: 'narrows', label: 'The Narrows', x: 64, y: 54, tStart: 0, tEnd: 1, kind: 'objective' },
      { id: 'helles', label: 'Cape Helles', x: 38, y: 80, tStart: 0.25, tEnd: 1, kind: 'beachhead' },
      { id: 'anzac', label: 'Anzac Cove', x: 40, y: 46, tStart: 0.25, tEnd: 1, kind: 'beachhead' },
      { id: 'suvla', label: 'Suvla Bay', x: 46, y: 24, tStart: 0.55, tEnd: 1, kind: 'beachhead' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [48, 22],
          [44, 44],
          [40, 70],
          [39, 82],
        ],
      },
      {
        t: 0.4,
        points: [
          [49, 24],
          [48, 45],
          [45, 71],
          [42, 79],
        ],
      },
      {
        t: 0.72,
        points: [
          [53, 24],
          [50, 44],
          [46, 70],
          [42, 79],
        ],
      },
      {
        t: 1,
        points: [
          [45, 22],
          [42, 44],
          [38, 70],
          [37, 81],
        ],
      },
    ],
    units: [
      {
        id: 'rn-fleet',
        label: 'Anglo-French Naval Squadron',
        code: 'FLT',
        side: 'primary',
        echelon: 'fleet',
        role: 'naval',
        commander: 'Adm. John de Robeck',
        strengthNote: '18 pre-dreadnought battleships',
        objective: 'Force the Narrows minefields',
        waypoints: [
          { t: 0, x: 24, y: 90, action: 'Outer fort bombardment' },
          { t: 0.2, x: 52, y: 74, action: 'Minefield losses (18 Mar)' },
          { t: 0.65, x: 28, y: 58, action: 'Fire support offshore' },
          { t: 1, x: 18, y: 66, action: 'Evacuation screen' },
        ],
      },
      {
        id: 'anzac-corps',
        label: 'ANZAC Corps',
        code: 'ANZ',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Lt. Gen. William Birdwood',
        strengthNote: 'Australian & New Zealand divisions',
        objective: 'Seize Sari Bair ridge above Anzac Cove',
        waypoints: [
          { t: 0, x: 18, y: 46, action: 'Approaching coast' },
          { t: 0.34, x: 42, y: 46, action: 'Cliffside lodgement' },
          { t: 0.68, x: 47, y: 43, action: 'Lone Pine & Chunuk Bair' },
          { t: 1, x: 18, y: 42, action: 'December evacuation' },
        ],
      },
      {
        id: 'uk-ix',
        label: '29th Div & IX Corps',
        code: 'IX',
        side: 'primary',
        echelon: 'corps',
        role: 'infantry',
        commander: 'Gen. Sir Ian Hamilton',
        strengthNote: 'Helles & Suvla landings',
        objective: 'Advance north from Cape Helles',
        waypoints: [
          { t: 0, x: 24, y: 80, action: 'Staging offshore' },
          { t: 0.36, x: 41, y: 78, action: 'Beachhead at Helles' },
          { t: 0.7, x: 49, y: 26, action: 'August landing at Suvla' },
          { t: 1, x: 22, y: 74, action: 'January withdrawal' },
        ],
      },
      {
        id: 'ot-19',
        label: 'Ottoman 19th Division',
        code: '19D',
        side: 'secondary',
        echelon: 'division',
        role: 'infantry',
        commander: 'Lt. Col. Mustafa Kemal',
        strengthNote: 'Mobile ridge reserve',
        objective: 'Hold Chunuk Bair and contain Anzac landings',
        waypoints: [
          { t: 0, x: 58, y: 46, action: 'Reserve inland' },
          { t: 0.34, x: 50, y: 46, action: 'Immediate counter-attack' },
          { t: 0.72, x: 53, y: 40, action: 'Retaking high ground' },
          { t: 1, x: 50, y: 46, action: 'Reoccupying beaches' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.08,
        dateLabel: '18 Mar 1915',
        title: 'Naval Assault on Narrows',
        phaseIndex: 0,
        summary: 'Three battleships sunk by Ottoman mines; planners pivot to amphibious landings.',
      },
      {
        t: 0.38,
        dateLabel: '25 Apr 1915',
        title: 'Helles & Anzac Landings',
        phaseIndex: 1,
        summary: 'Allied troops establish narrow beachheads under commanding Ottoman cliff fire.',
      },
      {
        t: 0.72,
        dateLabel: 'Aug 1915',
        title: 'Suvla Bay & Sari Bair',
        phaseIndex: 1,
        summary: 'Final Allied breakout effort stalls across the August ridge battles.',
      },
      {
        t: 0.96,
        dateLabel: 'Dec 1915–Jan 1916',
        title: 'Allied Evacuation',
        phaseIndex: 2,
        summary: 'Silent night withdrawals evacuate over 100,000 troops with minimal loss.',
      },
    ],
  },

  'battle-kursk': {
    battleId: 'battle-kursk',
    title: 'Kursk Salient & Prokhorovka',
    terrainLabel: 'Open Steppe, Anti-Tank Belts & River Lines',
    gridScaleLabel: '1 Grid ≈ 24 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'Red Army (Central / Voronezh Fronts)',
      primaryShort: 'USSR',
      secondaryLabel: 'Army Groups Centre & South',
      secondaryShort: 'Axis',
    },
    primaryTerritorySide: 'east',
    durationSeconds: 16,
    features: [
      {
        id: 'kursk-rail',
        label: 'Kursk Rail Hub',
        kind: 'rail',
        points: [
          [56, 10],
          [52, 48],
          [50, 88],
        ],
      },
    ],
    zones: [
      { id: 'kursk', label: 'Kursk', x: 52, y: 48, tStart: 0, tEnd: 1, kind: 'city' },
      { id: 'orel', label: 'Orel Bulge', x: 48, y: 18, tStart: 0, tEnd: 1, kind: 'salient' },
      { id: 'prokhorovka', label: 'Prokhorovka', x: 60, y: 68, tStart: 0.25, tEnd: 0.9, kind: 'objective' },
      { id: 'belgorod', label: 'Belgorod / Kharkov', x: 48, y: 84, tStart: 0.45, tEnd: 1, kind: 'city' },
    ],
    frontlines: [
      {
        t: 0,
        points: [
          [40, 12],
          [32, 34],
          [30, 52],
          [38, 72],
          [52, 86],
        ],
      },
      {
        t: 0.45,
        points: [
          [46, 18],
          [34, 34],
          [32, 52],
          [54, 68],
          [52, 82],
        ],
      },
      {
        t: 1,
        points: [
          [22, 16],
          [26, 36],
          [28, 56],
          [32, 76],
          [28, 92],
        ],
      },
    ],
    units: [
      {
        id: 'su-central',
        label: 'Soviet Central Front',
        code: 'CF',
        side: 'primary',
        echelon: 'army',
        role: 'artillery',
        commander: 'Gen. Konstantin Rokossovsky',
        strengthNote: 'Multi-belt anti-tank defense',
        objective: 'Stop German Ninth Army north of Kursk',
        waypoints: [
          { t: 0, x: 52, y: 28, action: 'Layered defensive belts' },
          { t: 0.44, x: 50, y: 31, action: 'North pincer halted' },
          { t: 1, x: 30, y: 22, action: 'Operation Kutuzov (Orel)' },
        ],
      },
      {
        id: 'su-5gta',
        label: '5th Guards Tank Army',
        code: '5GTA',
        side: 'primary',
        echelon: 'army',
        role: 'armour',
        commander: 'Lt. Gen. Pavel Rotmistrov',
        strengthNote: 'Steppe Front strategic reserve',
        objective: 'Blunt II SS Panzer Corps at Prokhorovka',
        waypoints: [
          { t: 0, x: 78, y: 58, action: 'Steppe reserve' },
          { t: 0.45, x: 60, y: 68, action: 'Clash at Prokhorovka' },
          { t: 1, x: 36, y: 80, action: 'Belgorod–Kharkov drive' },
        ],
      },
      {
        id: 'de-9a',
        label: 'German Ninth Army',
        code: '9A',
        side: 'secondary',
        echelon: 'army',
        role: 'armour',
        commander: 'Gen. Walter Model',
        strengthNote: 'Northern Citadel pincer',
        objective: 'Break south toward Kursk',
        waypoints: [
          { t: 0, x: 44, y: 18, action: 'Assault launch' },
          { t: 0.44, x: 46, y: 26, action: 'Stalled on Ponyri ridge' },
          { t: 1, x: 18, y: 20, action: 'Evacuating Orel bulge' },
        ],
      },
      {
        id: 'de-4pza',
        label: '4th Panzer Army & II SS',
        code: '4PzA',
        side: 'secondary',
        echelon: 'army',
        role: 'armour',
        commander: 'FM Erich von Manstein',
        strengthNote: 'Southern Tiger & Panther spearhead',
        objective: 'Punch through Prokhorovka to Kursk',
        waypoints: [
          { t: 0, x: 44, y: 78, action: 'Belgorod start line' },
          { t: 0.45, x: 56, y: 68, action: 'Prokhorovka tank clash' },
          { t: 1, x: 24, y: 84, action: 'Strategic retreat west' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.04,
        dateLabel: '5 Jul 1943',
        title: 'Operation Citadel Opens',
        phaseIndex: 0,
        summary: 'German pincers hit deeply layered Soviet minefields and anti-tank kill zones.',
      },
      {
        t: 0.45,
        dateLabel: '12 Jul 1943',
        title: 'Clash at Prokhorovka',
        phaseIndex: 0,
        summary: 'Over 1,000 armoured vehicles collide as Soviet reserves blunt the southern drive.',
      },
      {
        t: 0.92,
        dateLabel: 'Aug 1943',
        title: 'Orel & Belgorod Counter-Offensives',
        phaseIndex: 1,
        summary: 'Red Army seizes permanent strategic initiative across the Eastern Front.',
      },
    ],
  },

  'battle-midway': {
    battleId: 'battle-midway',
    title: 'Midway Atoll — Carrier Strike Exchange',
    terrainLabel: 'Central Pacific Ocean, Carriers & Air Strikes',
    gridScaleLabel: '1 Grid ≈ 90 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: 'U.S. Pacific Fleet (TF 16 & TF 17)',
      primaryShort: 'USN',
      secondaryLabel: 'IJN Kidō Butai (1st Air Fleet)',
      secondaryShort: 'IJN',
    },
    primaryTerritorySide: 'east',
    durationSeconds: 16,
    features: [],
    zones: [
      { id: 'midway', label: 'Midway Atoll', x: 52, y: 74, tStart: 0, tEnd: 1, kind: 'objective' },
      { id: 'pt-luck', label: 'Point Luck', x: 76, y: 34, tStart: 0, tEnd: 0.65, kind: 'carrier' },
      { id: 'kido-zone', label: '10:22 Strike Zone', x: 38, y: 40, tStart: 0.35, tEnd: 0.85, kind: 'pocket' },
    ],
    frontlines: [
      { t: 0, points: [[52, 8], [52, 92]] },
      { t: 0.5, points: [[48, 8], [46, 48], [54, 92]] },
      { t: 1, points: [[28, 8], [32, 50], [34, 92]] },
    ],
    units: [
      {
        id: 'us-tf16',
        label: 'Task Force 16 (Enterprise & Hornet)',
        code: 'TF16',
        side: 'primary',
        echelon: 'fleet',
        role: 'naval',
        commander: 'RAdm. Raymond Spruance',
        strengthNote: '2 Fleet Carriers + Escorts',
        objective: 'Ambush Kidō Butai northeast of Midway',
        waypoints: [
          { t: 0, x: 78, y: 32, action: 'Stationed at Point Luck' },
          { t: 0.48, x: 64, y: 36, action: 'Dive bomber launch' },
          { t: 1, x: 52, y: 42, action: 'Holding battlefield' },
        ],
      },
      {
        id: 'us-tf17',
        label: 'Task Force 17 (Yorktown)',
        code: 'TF17',
        side: 'primary',
        echelon: 'fleet',
        role: 'naval',
        commander: 'RAdm. Frank Fletcher',
        strengthNote: 'Patched Yorktown carrier group',
        objective: 'Locate Hiryū and support strike',
        waypoints: [
          { t: 0, x: 72, y: 42, action: 'Point Luck ambush' },
          { t: 0.48, x: 62, y: 46, action: 'VB-3 sinks Sōryū' },
          { t: 0.82, x: 58, y: 50, action: 'Yorktown torpedoed' },
          { t: 1, x: 58, y: 50, action: 'Abandoned (7 Jun)' },
        ],
      },
      {
        id: 'us-sbd',
        label: 'SBD Dauntless Strike Wing',
        code: 'SBD',
        side: 'primary',
        echelon: 'air',
        role: 'air',
        commander: 'Lt. Cdr. Wade McClusky',
        strengthNote: 'Dive bombers at 14,000 ft',
        objective: 'Strike exposed carrier flight decks',
        waypoints: [
          { t: 0, x: 76, y: 34, action: 'Orbiting' },
          { t: 0.48, x: 38, y: 40, action: '5 minutes of ruin (10:22)' },
          { t: 0.84, x: 36, y: 26, action: 'Hiryū disabled' },
          { t: 1, x: 60, y: 40, action: 'RTB recovery' },
        ],
      },
      {
        id: 'ijn-kb',
        label: 'Kidō Butai (4 Carriers)',
        code: '1AF',
        side: 'secondary',
        echelon: 'fleet',
        role: 'naval',
        commander: 'VAdm. Chūichi Nagumo',
        strengthNote: 'Akagi, Kaga, Sōryū, Hiryū',
        objective: 'Neutralize Midway airfields & lure USN',
        waypoints: [
          { t: 0, x: 24, y: 28, action: 'Approaching NW' },
          { t: 0.48, x: 38, y: 40, action: 'Rearming dilemma — 3 hit' },
          { t: 0.84, x: 32, y: 26, action: 'Hiryū counter-strike' },
          { t: 1, x: 16, y: 22, action: 'Yamamoto withdraws' },
        ],
      },
    ],
    milestones: [
      {
        t: 0.1,
        dateLabel: '04:30 · 4 Jun 1942',
        title: 'Japanese Strike on Midway',
        phaseIndex: 0,
        summary: 'First wave strikes Midway; Nagumo hesitates while rearming torpedo bombers.',
      },
      {
        t: 0.48,
        dateLabel: '10:22 · 4 Jun 1942',
        title: 'Five Minutes Over Kidō Butai',
        phaseIndex: 1,
        summary: 'U.S. dive bombers catch Akagi, Kaga, and Sōryū with armed aircraft on deck.',
      },
      {
        t: 0.84,
        dateLabel: '4–6 Jun 1942',
        title: 'Loss of Hiryū & Yorktown',
        phaseIndex: 2,
        summary: 'Hiryū cripples Yorktown before being sunk; Japan loses four fleet carriers.',
      },
    ],
  },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Guaranteed tactical replay lookup for all 17 battles.
 * Returns a bespoke historically authored replay where available, and constructs a
 * clean deterministic phase-synchronized tactical chart from the battle record otherwise.
 */
export function getBattleTacticalReplay(battle: {
  id: string;
  title: string;
  theatre: string;
  period: string;
  participatingNations: string[];
  formations: string[];
  phases: Array<{
    phaseNumber: number;
    dateRange: string;
    title: string;
    description: string;
  }>;
}): BattleTacticalReplay {
  const existing = TACTICAL_REPLAYS[battle.id];
  if (existing) return existing;

  const seed = hashSeed(battle.id);
  const phaseCount = Math.max(1, battle.phases.length);
  const isNaval = battle.theatre === 'Atlantic & Naval' || battle.theatre === 'Pacific & Asia';
  const isAir = battle.id === 'battle-britain';

  const primaryName = battle.participatingNations[0] ?? 'Allied Forces';
  const secondaryName = battle.participatingNations[battle.participatingNations.length - 1] ?? 'Opposing Forces';

  const milestones: TacticalMilestone[] = battle.phases.map((p, idx) => ({
    t: phaseCount === 1 ? 0.2 : Number(((idx / (phaseCount - 1)) * 0.86 + 0.04).toFixed(2)),
    dateLabel: p.dateRange,
    title: p.title,
    phaseIndex: idx,
    summary: p.description.slice(0, 140) + (p.description.length > 140 ? '…' : ''),
  }));

  const frontlines: TacticalFrontlineKeyframe[] = [
    {
      t: 0,
      points: [
        [38, 12],
        [42, 34],
        [40, 56],
        [44, 76],
        [42, 90],
      ],
    },
    {
      t: 0.5,
      points: [
        [48 + (seed % 8), 12],
        [54, 34],
        [50, 56],
        [52, 76],
        [46, 90],
      ],
    },
    {
      t: 1,
      points: [
        [60, 12],
        [66, 36],
        [62, 58],
        [58, 76],
        [56, 90],
      ],
    },
  ];

  const primaryRole: UnitRole = isAir ? 'air' : isNaval ? 'naval' : 'infantry';
  const secondaryRole: UnitRole = isAir ? 'air' : isNaval ? 'naval' : 'armour';

  const formationA = battle.formations[0] ?? `${primaryName} Main Force`;
  const formationB = battle.formations[1] ?? `${primaryName} Flank Corps`;
  const formationC = battle.formations[battle.formations.length - 1] ?? `${secondaryName} Main Force`;

  return {
    battleId: battle.id,
    title: `${battle.title} — Schematic Chart`,
    terrainLabel: isAir
      ? 'Airspace Corridor & Intercept Sectors'
      : isNaval
      ? 'Maritime Approaches & Convoy Lanes'
      : `${battle.theatre} Operational Sector`,
    gridScaleLabel: isNaval ? '1 Grid ≈ 45 km' : '1 Grid ≈ 12 km',
    compassLabel: 'N ↑',
    sides: {
      primaryLabel: primaryName,
      primaryShort: primaryName.split(/[ (]/)[0] || 'Side A',
      secondaryLabel: secondaryName,
      secondaryShort: secondaryName.split(/[ (]/)[0] || 'Side B',
    },
    primaryTerritorySide: 'west',
    durationSeconds: 15,
    features: isNaval
      ? []
      : [
          {
            id: `${battle.id}-axis`,
            label: 'Operational Axis',
            kind: 'ridge',
            points: [
              [14, 52],
              [48, 48],
              [86, 44],
            ],
          },
        ],
    zones: battle.phases.map((p, idx) => ({
      id: `${battle.id}-zone-${idx}`,
      label: p.title.split(/[—&:]/)[0].trim().slice(0, 22),
      x: 34 + idx * (36 / Math.max(1, phaseCount - 1 || 1)),
      y: 36 + ((seed + idx * 17) % 28),
      tStart: idx === 0 ? 0 : idx / phaseCount - 0.1,
      tEnd: 1,
      kind: idx === phaseCount - 1 ? 'objective' : 'salient',
    })),
    frontlines,
    units: [
      {
        id: `${battle.id}-u1`,
        label: formationA,
        code: isAir ? 'SQN' : isNaval ? 'FLT' : 'CORPS',
        side: 'primary',
        echelon: isAir ? 'air' : isNaval ? 'fleet' : 'corps',
        role: primaryRole,
        strengthNote: 'Primary operational formation',
        objective: battle.phases[0]?.title ?? 'Establish sector control',
        waypoints: [
          { t: 0, x: 24, y: 38, action: 'Initial deployment' },
          { t: 0.5, x: 46, y: 40, action: battle.phases[Math.min(1, phaseCount - 1)]?.title },
          { t: 1, x: 58, y: 36, action: 'Final phase line' },
        ],
      },
      {
        id: `${battle.id}-u2`,
        label: formationB,
        code: isAir ? 'WG' : isNaval ? 'TG' : 'DIV',
        side: 'primary',
        echelon: isAir ? 'air' : isNaval ? 'fleet' : 'division',
        role: isAir ? 'air' : isNaval ? 'naval' : 'artillery',
        strengthNote: 'Flank support & exploitation',
        objective: battle.phases[phaseCount - 1]?.title ?? 'Exploit flank opening',
        waypoints: [
          { t: 0, x: 26, y: 66, action: 'Flank assembly' },
          { t: 0.5, x: 44, y: 64, action: 'Coordinated advance' },
          { t: 1, x: 56, y: 60, action: 'Consolidation' },
        ],
      },
      {
        id: `${battle.id}-u3`,
        label: formationC,
        code: isAir ? 'JG' : isNaval ? 'SQD' : 'ARMY',
        side: 'secondary',
        echelon: isAir ? 'air' : isNaval ? 'fleet' : 'army',
        role: secondaryRole,
        strengthNote: 'Opposing theatre command',
        objective: 'Contest operational objective and hold reserve line',
        waypoints: [
          { t: 0, x: 64, y: 48, action: 'Main defensive line' },
          { t: 0.5, x: 70, y: 50, action: 'Contested fallback' },
          { t: 1, x: 78, y: 52, action: 'Secondary line' },
        ],
      },
    ],
    milestones,
  };
}
