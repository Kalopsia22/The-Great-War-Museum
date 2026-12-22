import type { Model3DType } from '../data/types';

export type HotspotEvidenceTier = 'original' | 'restored' | 'cgi';

export interface ArtefactHotspot {
  id: string;
  number: 1 | 2 | 3 | 4;
  title: string;
  detail: string;
  localPosition: [number, number, number];
  tier: HotspotEvidenceTier;
  cutawayOffset: [number, number, number];
}

const HOTSPOTS_BY_TYPE: Record<Exclude<Model3DType, 'none'>, readonly ArtefactHotspot[]> = {
  brodie_helmet: [
    {
      id: 'brodie-crown',
      number: 1,
      title: 'Manganese Steel Dome',
      detail: 'Single-press Hadfield steel crown engineered to deflect overhead shrapnel bursts inside open trenches.',
      localPosition: [0.0, 0.42, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.04],
    },
    {
      id: 'brodie-brim',
      number: 2,
      title: 'Flared Rim Bead',
      detail: 'Wide angled brim protects shoulders from falling shell fragments and directs rainwater away from the collar.',
      localPosition: [0.34, 0.24, 0.22],
      tier: 'original',
      cutawayOffset: [0.12, 0.02, 0.08],
    },
    {
      id: 'brodie-liner',
      number: 3,
      title: 'Suspension Cradle',
      detail: 'Restored oilcloth liner and cork buffer ring isolating the wearer’s skull from direct blast concussion.',
      localPosition: [-0.26, 0.14, 0.22],
      tier: 'restored',
      cutawayOffset: [-0.08, -0.06, 0.08],
    },
  ],
  field_howitzer_shell: [
    {
      id: 'shell-fuze',
      number: 1,
      title: 'Brass Time Fuze',
      detail: 'Graduated ring fuze calibrated in seconds to trigger airbursts above opposing wire and parapets.',
      localPosition: [0.04, 0.56, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.18, 0.05],
    },
    {
      id: 'shell-band',
      number: 2,
      title: 'Copper Driving Band',
      detail: 'Soft copper girdle machined to bite rifling grooves inside the 155mm barrel for gyroscopic stability.',
      localPosition: [0.22, 0.28, 0.18],
      tier: 'original',
      cutawayOffset: [0.1, 0.04, 0.06],
    },
    {
      id: 'shell-casing',
      number: 3,
      title: 'Drawn Brass Casing',
      detail: 'Thick-walled cartridge case sealing propellant gases at the breech for rapid sustained battery fire.',
      localPosition: [-0.2, 0.14, 0.2],
      tier: 'restored',
      cutawayOffset: [-0.1, -0.04, 0.06],
    },
  ],
  trench_periscope: [
    {
      id: 'peri-hood',
      number: 1,
      title: 'Upper Mirror Hood',
      detail: 'Narrow steel aperture angled at 45 degrees allowing observation above the parapet without exposure.',
      localPosition: [0.06, 0.54, 0.12],
      tier: 'original',
      cutawayOffset: [0.02, 0.16, 0.04],
    },
    {
      id: 'peri-shaft',
      number: 2,
      title: 'Timber Sighting Column',
      detail: 'Field-repaired painted ash shaft matching standard trench loophole timber to defeat sniper optics.',
      localPosition: [-0.14, 0.34, 0.16],
      tier: 'restored',
      cutawayOffset: [-0.08, 0.02, 0.06],
    },
    {
      id: 'peri-eye',
      number: 3,
      title: 'Lower Eyepiece Mirror',
      detail: 'Re-silvered glass reflector framed in brass brackets for crisp daylight horizon contrast.',
      localPosition: [0.14, 0.16, 0.16],
      tier: 'cgi',
      cutawayOffset: [0.08, -0.05, 0.05],
    },
  ],
  mark_iv_tank: [
    {
      id: 'tank-track',
      number: 1,
      title: 'Rhomboidal Track Frame',
      detail: 'High-climbing lozenge silhouette engineered to bridge wide trench lines and crush barbed-wire belts.',
      localPosition: [0.34, 0.28, 0.24],
      tier: 'original',
      cutawayOffset: [0.12, 0.04, 0.1],
    },
    {
      id: 'tank-sponson',
      number: 2,
      title: 'Side Weapon Sponson',
      detail: 'Retractable armored sponson mounting flanking 6-pounder ordnance or Lewis guns for trench enfilade.',
      localPosition: [-0.32, 0.34, 0.22],
      tier: 'restored',
      cutawayOffset: [-0.14, 0.06, 0.08],
    },
    {
      id: 'tank-cab',
      number: 3,
      title: 'Driver Observation Cab',
      detail: 'Riveted plate cupola with narrow vision slits protecting crew against small-arms splash and mud.',
      localPosition: [0.0, 0.48, 0.14],
      tier: 'cgi',
      cutawayOffset: [0, 0.16, 0.06],
    },
  ],
  field_telephone: [
    {
      id: 'tel-handset',
      number: 1,
      title: 'Bakelite & Brass Handset',
      detail: 'Combined transmitter and earpiece seated on forged brass hooks for rapid dugout communication.',
      localPosition: [0.02, 0.46, 0.18],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.06],
    },
    {
      id: 'tel-crank',
      number: 2,
      title: 'Magneto Ring Crank',
      detail: 'Hand-driven AC generator sending ring pulses across miles of muddy, shell-damaged field wire.',
      localPosition: [0.32, 0.22, 0.18],
      tier: 'original',
      cutawayOffset: [0.12, 0.02, 0.06],
    },
    {
      id: 'tel-box',
      number: 3,
      title: 'Hardwood Field Case',
      detail: 'Wax-sealed mahogany housing guarding dry-cell batteries and induction coils from trench damp.',
      localPosition: [-0.26, 0.18, 0.22],
      tier: 'restored',
      cutawayOffset: [-0.1, -0.04, 0.06],
    },
  ],
  naval_rangefinder: [
    {
      id: 'rf-optics',
      number: 1,
      title: 'End Prism Housing',
      detail: 'Wide-baseline objective mirrors triangulate distant capital ship silhouettes across hazy seas.',
      localPosition: [0.36, 0.4, 0.16],
      tier: 'original',
      cutawayOffset: [0.16, 0.06, 0.06],
    },
    {
      id: 'rf-drum',
      number: 2,
      title: 'Coincidence Range Drum',
      detail: 'Micrometer scale converts optical parallax directly into firing-solution yardage for turrets.',
      localPosition: [0.0, 0.48, 0.18],
      tier: 'restored',
      cutawayOffset: [0, 0.16, 0.06],
    },
    {
      id: 'rf-mount',
      number: 3,
      title: 'Gimbal Pedestal Yoke',
      detail: 'Damped bronze pivot stabilizes aiming against rolling North Sea swells during engagement.',
      localPosition: [-0.2, 0.18, 0.18],
      tier: 'cgi',
      cutawayOffset: [-0.08, -0.05, 0.05],
    },
  ],
  gallipoli_signal_heliograph: [
    {
      id: 'helio-mirror',
      number: 1,
      title: 'Dual Optical Mirrors',
      detail: 'Silvered glass reflectors relay sunlight Morse flashes miles between exposed ridge observation posts.',
      localPosition: [0.04, 0.5, 0.16],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.06],
    },
    {
      id: 'helio-vane',
      number: 2,
      title: 'Sighting Vane & Arm',
      detail: 'Aligned brass vane keeps the solar beam locked onto the receiving station as the sun tracks west.',
      localPosition: [0.28, 0.34, 0.18],
      tier: 'restored',
      cutawayOffset: [0.12, 0.04, 0.06],
    },
    {
      id: 'helio-tripod',
      number: 3,
      title: 'Braced Timber Tripod',
      detail: 'Weighted hardwood legs resist steep Aegean ridge winds without disturbing optical alignment.',
      localPosition: [-0.22, 0.16, 0.18],
      tier: 'original',
      cutawayOffset: [-0.1, -0.04, 0.06],
    },
  ],
  enigma_cipher: [
    {
      id: 'enigma-rotors',
      number: 1,
      title: 'Stepping Cipher Rotors',
      detail: 'Three interchangeable wired wheels permute each keypress across thousands of daily key settings.',
      localPosition: [0.0, 0.44, 0.16],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.04],
    },
    {
      id: 'enigma-lamp',
      number: 2,
      title: 'Backlit Lampboard',
      detail: 'Illuminated letter apertures display the enciphered character in dim command bunkers and U-boats.',
      localPosition: [0.26, 0.28, 0.22],
      tier: 'restored',
      cutawayOffset: [0.1, 0.04, 0.08],
    },
    {
      id: 'enigma-plug',
      number: 3,
      title: 'Steckerbrett Plugboard',
      detail: 'Front patch cables swap letter pairs before rotor entry, exponentially multiplying code complexity.',
      localPosition: [-0.24, 0.16, 0.24],
      tier: 'cgi',
      cutawayOffset: [-0.1, -0.04, 0.08],
    },
  ],
  spitfire_wing: [
    {
      id: 'spit-skin',
      number: 1,
      title: 'Elliptical Alclad Skin',
      detail: 'Flush-riveted stressed-skin contour minimizes induced drag across high-altitude turning climbs.',
      localPosition: [0.0, 0.42, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.04],
    },
    {
      id: 'spit-spar',
      number: 2,
      title: 'Main Tubular Spar',
      detail: 'Box-section alloy spar bears high-G pull-out loads while leaving space for eight wing machine guns.',
      localPosition: [0.3, 0.24, 0.18],
      tier: 'restored',
      cutawayOffset: [0.14, 0.04, 0.06],
    },
    {
      id: 'spit-tip',
      number: 3,
      title: 'Rounded Wingtip Rib',
      detail: 'Signature airfoil taper prevents tip stalling and gives pilots early buffeting feedback.',
      localPosition: [-0.3, 0.22, 0.18],
      tier: 'cgi',
      cutawayOffset: [-0.12, -0.04, 0.06],
    },
  ],
  naval_sextant: [
    {
      id: 'sex-arc',
      number: 1,
      title: 'Graduated Brass Arc',
      detail: 'Inlaid silver vernier scale reads celestial altitudes within arc-seconds for mid-ocean convoy fixes.',
      localPosition: [0.0, 0.18, 0.22],
      tier: 'original',
      cutawayOffset: [0, -0.04, 0.08],
    },
    {
      id: 'sex-index',
      number: 2,
      title: 'Index Mirror Arm',
      detail: 'Micrometer tangent screw aligns the reflected sun or star disc precisely onto the horizon line.',
      localPosition: [0.22, 0.42, 0.16],
      tier: 'original',
      cutawayOffset: [0.1, 0.14, 0.06],
    },
    {
      id: 'sex-scope',
      number: 3,
      title: 'Horizon Sighting Scope',
      detail: 'Anti-glare colored shade filters enable safe noon solar readings across bright Atlantic swells.',
      localPosition: [-0.26, 0.34, 0.16],
      tier: 'restored',
      cutawayOffset: [-0.12, 0.04, 0.06],
    },
  ],
  dispatch_case: [
    {
      id: 'disp-map',
      number: 1,
      title: 'Annotated Sector Folio',
      detail: 'Waterproofed linen map sleeve holding grease-pencil frontline boundaries and artillery grids.',
      localPosition: [0.0, 0.44, 0.16],
      tier: 'original',
      cutawayOffset: [0, 0.14, 0.05],
    },
    {
      id: 'disp-clasp',
      number: 2,
      title: 'Brass Locking Clasps',
      detail: 'Tarnished solid brass buckles keep sensitive operational dispatches sealed during courier rides.',
      localPosition: [0.28, 0.26, 0.2],
      tier: 'original',
      cutawayOffset: [0.1, 0.02, 0.06],
    },
    {
      id: 'disp-strap',
      number: 3,
      title: 'Bridle Leather Case',
      detail: 'Wax-dressed saddle leather reinforced at corners against mud, rain, and motorcycle vibration.',
      localPosition: [-0.26, 0.18, 0.2],
      tier: 'restored',
      cutawayOffset: [-0.1, -0.04, 0.06],
    },
  ],
  chain_home_radar: [
    {
      id: 'rdf-dipole',
      number: 1,
      title: 'VHF Dipole Array',
      detail: 'Crossed receiver elements triangulate incoming aircraft range, bearing, and altitude over the Channel.',
      localPosition: [0.02, 0.54, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.18, 0.04],
    },
    {
      id: 'rdf-crt',
      number: 2,
      title: 'Oscilloscope Trace Dial',
      detail: 'Green phosphor blips let WAAF operators plot raid strength minutes before visual spotters.',
      localPosition: [0.22, 0.28, 0.2],
      tier: 'restored',
      cutawayOffset: [0.1, 0.04, 0.08],
    },
    {
      id: 'rdf-chassis',
      number: 3,
      title: 'Radio Rack Cabinet',
      detail: 'Shielded steel receiver housing isolating high-frequency valve amplifiers from coastal interference.',
      localPosition: [-0.24, 0.18, 0.2],
      tier: 'cgi',
      cutawayOffset: [-0.1, -0.04, 0.06],
    },
  ],
  stalingrad_field_mortar: [
    {
      id: 'mort-tube',
      number: 1,
      title: 'Smoothbore Firing Tube',
      detail: 'High-angle steel barrel drops plunging shells cleanly behind urban rubble and cellar strongpoints.',
      localPosition: [0.06, 0.5, 0.14],
      tier: 'original',
      cutawayOffset: [0.04, 0.16, 0.04],
    },
    {
      id: 'mort-bipod',
      number: 2,
      title: 'Elevation Screw Bipod',
      detail: 'Fine-thread traversing collars allow rapid bracket corrections across ruined street blocks.',
      localPosition: [0.26, 0.28, 0.18],
      tier: 'restored',
      cutawayOffset: [0.1, 0.02, 0.06],
    },
    {
      id: 'mort-plate',
      number: 3,
      title: 'Ribbed Steel Baseplate',
      detail: 'Broad ground spade anchors recoil force even inside frozen winter silt and brick debris.',
      localPosition: [-0.22, 0.12, 0.2],
      tier: 'original',
      cutawayOffset: [-0.08, -0.05, 0.06],
    },
  ],
  normandy_landing_craft: [
    {
      id: 'lcvp-ramp',
      number: 1,
      title: 'Armored Bow Ramp',
      detail: 'Steel drop-door lowers directly into shallow surf for rapid infantry disembarkation under fire.',
      localPosition: [0.34, 0.24, 0.22],
      tier: 'original',
      cutawayOffset: [0.14, 0.04, 0.08],
    },
    {
      id: 'lcvp-hull',
      number: 2,
      title: 'Plywood Shallow Hull',
      detail: 'Marine mahogany hull draws less than three feet of water to clear submerged beach obstacles.',
      localPosition: [-0.06, 0.18, 0.26],
      tier: 'restored',
      cutawayOffset: [0, -0.04, 0.08],
    },
    {
      id: 'lcvp-stern',
      number: 3,
      title: 'Coxswain Armored Pit',
      detail: 'Raised stern shield houses helm controls and twin .30-caliber gun mounts overlooking the beach.',
      localPosition: [-0.32, 0.34, 0.16],
      tier: 'cgi',
      cutawayOffset: [-0.14, 0.1, 0.04],
    },
  ],
  desert_sun_compass: [
    {
      id: 'sun-gnomon',
      number: 1,
      title: 'Solar Shadow Gnomon',
      detail: 'Vertical steel pin casts crisp sun-bearing angles immune to iron-rich armor and engine magnetism.',
      localPosition: [0.0, 0.44, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.04],
    },
    {
      id: 'sun-dial',
      number: 2,
      title: 'Rotating Time Ring',
      detail: 'Graduated 24-hour bezel adjusts shadow readings hourly to hold true heading across blank desert.',
      localPosition: [0.24, 0.22, 0.2],
      tier: 'restored',
      cutawayOffset: [0.1, 0.02, 0.06],
    },
    {
      id: 'sun-base',
      number: 3,
      title: 'Dashboard Gimbal Base',
      detail: 'Bolt-down bronze bracket mounts straight onto Long Range Desert Group patrol trucks.',
      localPosition: [-0.24, 0.14, 0.2],
      tier: 'original',
      cutawayOffset: [-0.1, -0.05, 0.06],
    },
  ],
  tank_periscope_sight: [
    {
      id: 'tsight-prism',
      number: 1,
      title: 'Armored Upper Prism',
      detail: 'Thick laminated optical block shielded behind angled steel brow resists machine-gun spalling.',
      localPosition: [0.0, 0.52, 0.14],
      tier: 'original',
      cutawayOffset: [0, 0.16, 0.05],
    },
    {
      id: 'tsight-body',
      number: 2,
      title: 'Cast Housing Channel',
      detail: 'Quick-swap mounting body allows crews to replace cracked glass prisms from inside the turret.',
      localPosition: [0.22, 0.3, 0.16],
      tier: 'restored',
      cutawayOffset: [0.1, 0.02, 0.06],
    },
    {
      id: 'tsight-reticle',
      number: 3,
      title: 'Range Reticle Optics',
      detail: 'Etched stadiametric crosshair calibrates armored silhouette range instantly in dust and smoke.',
      localPosition: [-0.2, 0.16, 0.18],
      tier: 'cgi',
      cutawayOffset: [-0.08, -0.05, 0.06],
    },
  ],
};

const FALLBACK_HOTSPOTS: readonly ArtefactHotspot[] = [
  {
    id: 'gen-crown',
    number: 1,
    title: 'Primary Structural Shell',
    detail: 'Original period fabrication inspected under raking conservation lighting.',
    localPosition: [0, 0.44, 0.16],
    tier: 'original',
    cutawayOffset: [0, 0.15, 0.05],
  },
  {
    id: 'gen-detail',
    number: 2,
    title: 'Mechanical Assembly',
    detail: 'Documented sub-component restored for spatial study and historical comparison.',
    localPosition: [0.26, 0.26, 0.18],
    tier: 'restored',
    cutawayOffset: [0.1, 0.03, 0.06],
  },
  {
    id: 'gen-base',
    number: 3,
    title: 'Mounting & Insignia',
    detail: 'Archival reconstruction referencing surviving depot drawings and photographs.',
    localPosition: [-0.24, 0.16, 0.18],
    tier: 'cgi',
    cutawayOffset: [-0.1, -0.04, 0.06],
  },
];

export function getArtefactHotspots(model3DType: Model3DType): readonly ArtefactHotspot[] {
  if (model3DType === 'none') return FALLBACK_HOTSPOTS;
  return HOTSPOTS_BY_TYPE[model3DType] ?? FALLBACK_HOTSPOTS;
}

export function stepCutawaySpread(current: number, target: number, deltaSec: number): number {
  const dt = Math.max(0, Math.min(0.1, Number.isFinite(deltaSec) ? deltaSec : 0));
  const clampedTarget = Math.max(0, Math.min(1, Number.isFinite(target) ? target : 0));
  const clampedCurrent = Math.max(0, Math.min(1, Number.isFinite(current) ? current : 0));
  const diff = clampedTarget - clampedCurrent;
  if (Math.abs(diff) < 0.002) return clampedTarget;
  const factor = 1 - Math.exp(-5.4 * dt);
  return Math.max(0, Math.min(1, clampedCurrent + diff * factor));
}

export function getHotspotWorldOffset(
  hotspot: ArtefactHotspot,
  spread: number
): [number, number, number] {
  const s = Math.max(0, Math.min(1, Number.isFinite(spread) ? spread : 0));
  return [
    hotspot.localPosition[0] + hotspot.cutawayOffset[0] * s,
    hotspot.localPosition[1] + hotspot.cutawayOffset[1] * s,
    hotspot.localPosition[2] + hotspot.cutawayOffset[2] * s,
  ];
}

export function getMapTablePlaqueCopy(period: 'ww1' | 'ww2'): {
  eyebrow: string;
  title: string;
} {
  if (period === 'ww1') {
    return {
      eyebrow: 'RELIEF MAP · 1914–1918',
      title: 'WESTERN, EASTERN & MEDITERRANEAN FRONTS',
    };
  }
  return {
    eyebrow: 'RELIEF MAP · 1939–1945',
    title: 'EUROPEAN, ATLANTIC & PACIFIC THEATRES',
  };
}
