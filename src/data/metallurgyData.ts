import type { Model3DType } from './types';

export interface MetallurgicalElement {
  symbol: string;
  name: string;
  percent: number;
  role: string;
  color: string;
}

export interface ArtefactMetallurgyProfile {
  modelType: Exclude<Model3DType, 'none'>;
  alloyDesignation: string;
  materialClass: string;
  elements: MetallurgicalElement[];
  manufacturingMethod: string;
  hardnessOrStrength: string;
  densityLabel: string;
  surfaceFinish: string;
  conservationState: string;
  patinaNote: string;
  originFoundry: string;
  xrfNote: string;
}

/**
 * Historically grounded metallurgical and material composition profiles
 * for all 16 3D museum relic models. Element percentages sum to 100.0%.
 */
export const ARTEFACT_METALLURGY: Record<Exclude<Model3DType, 'none'>, ArtefactMetallurgyProfile> = {
  brodie_helmet: {
    modelType: 'brodie_helmet',
    alloyDesignation: 'Hadfield Austenitic Manganese Steel (~12% Mn)',
    materialClass: 'Non-Magnetic Ballistic Steel',
    elements: [
      { symbol: 'Fe', name: 'Iron', percent: 85.4, role: 'Structural matrix', color: '#8A949E' },
      { symbol: 'Mn', name: 'Manganese', percent: 12.2, role: 'Work-hardening toughness', color: '#C9A769' },
      { symbol: 'C', name: 'Carbon', percent: 1.2, role: 'Carbide hardness', color: '#50565E' },
      { symbol: 'Si', name: 'Silicon', percent: 0.7, role: 'Deoxidiser', color: '#7D98A1' },
      { symbol: 'Other', name: 'Trace (S, P, Ni)', percent: 0.5, role: 'Smelting residuals', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Single-stage hydraulic deep-draw stamping from 0.9 mm rolled sheet',
    hardnessOrStrength: '200 HBW (rising >450 HBW on shrapnel impact)',
    densityLabel: '7.87 g/cm³ · ~1.18 kg shell',
    surfaceFinish: 'Matte khaki-olive textured paint with fine sand/sawdust anti-glint grit',
    conservationState: 'Stable shell; organic chinstrap & felt liner replaced',
    patinaNote: 'Shallow iron-oxide pitting along rolled rim seam where acidic Flanders chalk mud pooled.',
    originFoundry: 'Sheffield & Staffordshire Steelworks (Hadfields Ltd. license)',
    xrfNote: 'Non-destructive XRF scan on crown exterior confirms high-Mn non-magnetic signature typical of 1916 Mk I production lots.',
  },
  enigma_cipher: {
    modelType: 'enigma_cipher',
    alloyDesignation: 'Alpha-Beta Brass, Phenolic Bakelite & Steel Frame',
    materialClass: 'Precision Electromechanical Assembly',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 42.0, role: 'Rotor contacts & brass gears', color: '#C2744D' },
      { symbol: 'Fe', name: 'Iron / Steel', percent: 26.5, role: 'Chassis, plugboard & shafts', color: '#8A949E' },
      { symbol: 'Zn', name: 'Zinc', percent: 21.0, role: 'Machined brass alloying', color: '#C9A769' },
      { symbol: 'C', name: 'Phenolic Resin / Oak', percent: 8.5, role: 'Insulated rotors & transit case', color: '#6B523B' },
      { symbol: 'Other', name: 'Sn, Pb, Ag contacts', percent: 2.0, role: 'Solder & wiper plating', color: '#B8C4CC' },
    ],
    manufacturingMethod: 'Precision lathe-turned brass discs mated to compression-moulded Bakelite cores',
    hardnessOrStrength: '95–120 HBW (brass contact rings)',
    densityLabel: '8.47 g/cm³ (brass assembly) · ~12 kg cased',
    surfaceFinish: 'Black wrinkle-enamel steel bezel, oiled English oak transit cabinet',
    conservationState: 'Mechanically intact; cloth jumper leads stabilized for display',
    patinaNote: 'Light cuprite darkening and micro-scratching across numbered rotor thumbwheels from field indexing.',
    originFoundry: 'Chiffriermaschinen AG / Heimsoeth & Rinke, Berlin',
    xrfNote: 'XRF spot-check distinguishes 67/33 cartridge-grade rotor brass from silver-flashed spring-loaded contact pins.',
  },
  trench_periscope: {
    modelType: 'trench_periscope',
    alloyDesignation: 'CuZn30 Cartridge Brass & Silvered Crown Glass',
    materialClass: 'Optical Brass Instrument',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 66.5, role: 'Corrosion-resistant tube body', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 28.5, role: 'Tensile stiffness & machinability', color: '#C9A769' },
      { symbol: 'SiO₂', name: 'Optical Glass', percent: 3.2, role: '45° angled upper/lower mirrors', color: '#86A6B5' },
      { symbol: 'Sn', name: 'Tin', percent: 1.1, role: 'Marine solder & collar fittings', color: '#A5B0B8' },
      { symbol: 'Other', name: 'Pb, Ag mirror film', percent: 0.7, role: 'Free-machining & reflective coat', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Cold-drawn seamless brass tubing with knurled collar threads',
    hardnessOrStrength: '115 HV (half-hard drawn tube)',
    densityLabel: '8.53 g/cm³ (brass body) · ~0.64 kg total',
    surfaceFinish: 'Chemically blackened oxide finish to suppress parapet sunlight glint',
    conservationState: 'Optics clear with minor edge foxing; hardwood grip stabilized',
    patinaNote: 'Rubbed brass highlights exposed along locking collar ridges where sentries braced the tube on sandbags.',
    originFoundry: 'British Optical Instrument Contractors, London & Birmingham',
    xrfNote: 'Trace tin-lead solder along mirror frame mitres confirms wartime field-service re-silvering.',
  },
  mark_iv_tank: {
    modelType: 'mark_iv_tank',
    alloyDesignation: 'Rolled Homogeneous Nickel-Chromium Armour Plate',
    materialClass: 'Riveted Ballistic Armour Steel',
    elements: [
      { symbol: 'Fe', name: 'Iron', percent: 91.6, role: 'Structural plate matrix', color: '#8A949E' },
      { symbol: 'Ni', name: 'Nickel', percent: 3.4, role: 'Impact toughness vs. spalling', color: '#B4BEC4' },
      { symbol: 'Cr', name: 'Chromium', percent: 1.6, role: 'Hardening & wear resistance', color: '#7D98A1' },
      { symbol: 'Mn', name: 'Manganese', percent: 0.9, role: 'Hardenability balance', color: '#C9A769' },
      { symbol: 'Other', name: 'C (0.4%), Si, Mo trace', percent: 2.5, role: 'Strength & weld/rivet ductility', color: '#5A554C' },
    ],
    manufacturingMethod: 'Heat-treated 6–12 mm plates joined via hot-driven dome rivets to angle frames',
    hardnessOrStrength: '360–420 HBW (face-hardened side plates)',
    densityLabel: '7.85 g/cm³ · 28-ton full vehicle hull',
    surfaceFinish: 'Drab slate-brown anti-rust primer over mill scale',
    conservationState: 'Scale hull reference verified against Bovington & IWM plate surveys',
    patinaNote: 'Flaked paint and active rust halos around rivet heads reflecting damp soil recovery.',
    originFoundry: 'William Foster & Co., Lincoln / Metropolitan Carriage, Birmingham',
    xrfNote: 'Reference alloy chemistry corresponds to 1917 Admiralty ballistic plate specifications resisting reversed-bullet K-ammo.',
  },
  spitfire_wing: {
    modelType: 'spitfire_wing',
    alloyDesignation: 'Alclad 2024 (Duralumin) Stressed-Skin Sheet',
    materialClass: 'Clad Aerospace Aluminium Alloy',
    elements: [
      { symbol: 'Al', name: 'Aluminium', percent: 91.8, role: 'Lightweight airframe matrix', color: '#BCC5CC' },
      { symbol: 'Cu', name: 'Copper', percent: 4.3, role: 'Precipitation hardening', color: '#C2744D' },
      { symbol: 'Mg', name: 'Magnesium', percent: 1.5, role: 'Age-hardening strength', color: '#C9A769' },
      { symbol: 'Mn', name: 'Manganese', percent: 0.6, role: 'Grain structure control', color: '#7D98A1' },
      { symbol: 'Other', name: 'Pure Al cladding, Si, Fe', percent: 1.8, role: 'Corrosion barrier skin', color: '#6E7A82' },
    ],
    manufacturingMethod: 'Flush-riveted stressed-skin monocoque over extruded tubular wing spars',
    hardnessOrStrength: '420–470 MPa tensile strength (T3 temper)',
    densityLabel: '2.78 g/cm³ · ultra-low wing mass',
    surfaceFinish: 'Pure-aluminium clad barrier beneath RAF Dark Green / Dark Earth lacquer',
    conservationState: 'Structural ribs intact; museum-finish roundel coat applied',
    patinaNote: 'Minimal atmospheric dulling thanks to thin pure-aluminium sacrificial cladding layer.',
    originFoundry: 'Supermarine Aviation Works, Woolston / Castle Bromwich',
    xrfNote: 'Dual-depth alloy assay distinguishes surface pure-Al cladding (~5% thickness) from copper-rich Duralumin core.',
  },
  naval_sextant: {
    modelType: 'naval_sextant',
    alloyDesignation: 'Admiralty Gunmetal Bronze & Sterling Vernier Arc',
    materialClass: 'Marine Precision Bronze',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 84.5, role: 'Marine corrosion-proof frame', color: '#C2744D' },
      { symbol: 'Sn', name: 'Tin', percent: 9.2, role: 'Casting rigidity & zero warp', color: '#A5B0B8' },
      { symbol: 'Zn', name: 'Zinc', percent: 3.1, role: 'Fluidity in lattice casting', color: '#C9A769' },
      { symbol: 'Ag', name: 'Silver', percent: 1.8, role: 'Engraved vernier degree arc', color: '#E0E6EA' },
      { symbol: 'Other', name: 'Pb, Optical Glass', percent: 1.4, role: 'Thread bearings & shades', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Stress-relieved sand-cast A-frame limb with engine-divided silver scale',
    hardnessOrStrength: '85–100 HBW (stable against thermal drift)',
    densityLabel: '8.72 g/cm³ · ~1.45 kg instrument',
    surfaceFinish: 'Stoved matte-black frame lacquer with bright burnished brass micrometer drum',
    conservationState: 'Mirrors and shades recalibrated; mahogany grip French-polished',
    patinaNote: 'Salt-spray bronze verdigris traces cleared from limb screw sockets; faint silver tarnish along degree ticks.',
    originFoundry: 'Henry Hughes & Son (Husun), Barkingside, Essex',
    xrfNote: 'Silver-inlaid arc confirmed at >92% Ag fineness to retain crisp readability under low red bridge lamps.',
  },
  dispatch_case: {
    modelType: 'dispatch_case',
    alloyDesignation: 'Free-Machining Brass Hardware & Tanned Hide',
    materialClass: 'Composite Staff Officer Instrument Set',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 55.2, role: 'Divider legs, buckles & rule', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 34.4, role: 'Crisp engraved bevel scales', color: '#C9A769' },
      { symbol: 'C', name: 'Vegetable-Tanned Leather', percent: 6.5, role: 'Weatherproof folio shell', color: '#7D5A40' },
      { symbol: 'Fe', name: 'Steel', percent: 2.6, role: 'Compass needle points & pins', color: '#8A949E' },
      { symbol: 'Other', name: 'Pb, Sn trace', percent: 1.3, role: 'Machining & solder joints', color: '#5A554C' },
    ],
    manufacturingMethod: 'Drop-forged brass caliper arms paired with hand-stitched saddle leather',
    hardnessOrStrength: '130 HV (brass instrument arms)',
    densityLabel: '8.49 g/cm³ (metal parts) · ~1.9 kg folio',
    surfaceFinish: 'Unlacquered burnished brass hardware; beeswaxed russet cowhide',
    conservationState: 'Leather corner straps reinforced; map linen stabilized',
    patinaNote: 'Warm honey-brown hand patina over divider hinge pivots from repetitive staff plotting.',
    originFoundry: 'W.F. Stanley & Co., London',
    xrfNote: 'Iron-carbon steel divider tips register distinct magnetic signature separate from non-ferrous brass legs.',
  },
  field_howitzer_shell: {
    modelType: 'field_howitzer_shell',
    alloyDesignation: 'CuZn30 Spun Cartridge Brass & Pure Copper Band',
    materialClass: 'Artillery Ordnance Metallurgy',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 70.8, role: 'Ductile gas-seal expansion', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 25.4, role: 'High-strength cartridge case', color: '#C9A769' },
      { symbol: 'Fe', name: 'Steel', percent: 2.9, role: 'Inert display adapter collar', color: '#8A949E' },
      { symbol: 'Sn', name: 'Tin', percent: 0.5, role: 'Fuze ring bearing alloy', color: '#A5B0B8' },
      { symbol: 'Other', name: 'Pb, trace oxides', percent: 0.4, role: 'Headstamp lot forging', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Multi-pass hydraulic cup drawing & annealing of brass disc; swaged copper band',
    hardnessOrStrength: '140–175 HV (base rim) / 95 HV (mouth)',
    densityLabel: '8.53 g/cm³ · ~9.4 kg inert casing',
    surfaceFinish: 'Desalinated satin bronze with preserved lot headstamps',
    conservationState: 'Fully inert; stabilised against dezincification bronze disease',
    patinaNote: 'Deep olive-brown trench patina interrupted by bright rifling grooves cut into the copper driving band.',
    originFoundry: 'Atelier de Construction de Puteaux / French State Arsenals',
    xrfNote: 'Pure electrolytic copper driving band (>99% Cu) ensured tight rifling engraving without premature barrel wear.',
  },
  gallipoli_signal_heliograph: {
    modelType: 'gallipoli_signal_heliograph',
    alloyDesignation: 'Naval Brass, Cast Bronze & Crown Mirror Glass',
    materialClass: 'Optical Field Telegraphy',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 62.8, role: 'Mirror bezel & tangent worm', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 26.2, role: 'Rigid tripod yoke casting', color: '#C9A769' },
      { symbol: 'SiO₂', name: 'Optical Crown Glass', percent: 7.5, role: '5-inch signalling mirror disc', color: '#86A6B5' },
      { symbol: 'Sn', name: 'Tin', percent: 2.4, role: 'Corrosion-proof sea air gear', color: '#A5B0B8' },
      { symbol: 'Other', name: 'Pb, Ag backing', percent: 1.1, role: 'Mirror reflective coating', color: '#CFD6DC' },
    ],
    manufacturingMethod: 'Turned brass mirror cell with precision-hobbed bronze worm gearing',
    hardnessOrStrength: '105 HBW (yoke & base collar)',
    densityLabel: '8.45 g/cm³ (brass assembly) · ~2.1 kg head',
    surfaceFinish: 'Satin anti-salt lacquered brass with oiled mahogany tripod mount',
    conservationState: 'Primary mirror professionally resilvered; worm gear smooth',
    patinaNote: 'Aegean coastal salt crystallization cleaned from knurled slow-motion adjustment screws.',
    originFoundry: 'R. & J. Beck Ltd. / Cooke, Troughton & Simms',
    xrfNote: 'High copper-tin bronze yoke confirmed to resist binding under fine Mediterranean dust and heat.',
  },
  chain_home_radar: {
    modelType: 'chain_home_radar',
    alloyDesignation: 'Tinned Steel Chassis, Brass Dials & Borosilicate CRT',
    materialClass: 'Early Radio-Frequency Electronics',
    elements: [
      { symbol: 'Fe', name: 'Mild / Tinned Steel', percent: 54.0, role: 'RF shielded receiver chassis', color: '#8A949E' },
      { symbol: 'Cu', name: 'Copper', percent: 22.5, role: 'Tuning coils, buses & dipoles', color: '#C2744D' },
      { symbol: 'SiO₂', name: 'Borosilicate Glass', percent: 12.0, role: 'Cathode-ray & valve envelopes', color: '#86A6B5' },
      { symbol: 'Zn', name: 'Zinc', percent: 7.8, role: 'Vernier tuning dial brass', color: '#C9A769' },
      { symbol: 'Other', name: 'Sn, Pb solder, W filaments', percent: 3.7, role: 'Thermionic cathodes & joints', color: '#B4BEC4' },
    ],
    manufacturingMethod: 'Folded sheet-steel rack cabinet with hand-laced waxed harness wiring',
    hardnessOrStrength: '125 HBW (structural steel frame)',
    densityLabel: '7.85 g/cm³ (chassis) · ~28 kg receiver unit',
    surfaceFinish: 'RAF slate-grey crinkle enamel over cadmium-tinned sheet steel',
    conservationState: 'External coaxial jacks stabilized; display non-energized',
    patinaNote: 'Oxidized zinc solder dulling on internal bus bars; brass vernier ticks crisp and legible.',
    originFoundry: 'A.C. Cossor Ltd. / Bawdsey Research Station Specification',
    xrfNote: 'Spectrometry notes lead-tin 60/40 hand soldering across variable air-dielectric capacitor plates.',
  },
  stalingrad_field_mortar: {
    modelType: 'stalingrad_field_mortar',
    alloyDesignation: 'Seamless Medium-Carbon Ordnance Steel (82mm PM-37)',
    materialClass: 'Heavy Forged Infantry Ordnance',
    elements: [
      { symbol: 'Fe', name: 'Iron', percent: 95.8, role: 'High-pressure barrel & plate', color: '#8A949E' },
      { symbol: 'Mn', name: 'Manganese', percent: 1.4, role: 'Cold-weather fracture safety', color: '#C9A769' },
      { symbol: 'Cr', name: 'Chromium', percent: 1.1, role: 'Bore erosion resistance', color: '#7D98A1' },
      { symbol: 'C', name: 'Carbon', percent: 0.48, role: 'Yield strength under recoil', color: '#50565E' },
      { symbol: 'Other', name: 'Si, Cu clinometer trace', percent: 1.22, role: 'Deoxidiser & sight housing', color: '#B87B50' },
    ],
    manufacturingMethod: 'Seamless drawn steel tube paired with stamped ribbed octagonal baseplate',
    hardnessOrStrength: '240–270 HBW (barrel wall)',
    densityLabel: '7.85 g/cm³ · ~56 kg complete assembly',
    surfaceFinish: 'Wartime 4BO Russian green oil paint over raw forging scale',
    conservationState: 'Excavated barrel neutralized and microcrystalline-wax sealed',
    patinaNote: 'Deep uniform winter corrosion crust on recessed baseplate ribs; faint original green paint beneath collar.',
    originFoundry: 'State Plant No. 535 (Tula) / Siberian Wartime Relocation Works',
    xrfNote: 'Elevated manganese content improved ductile performance in −30 °C Volga steppe winter firing.',
  },
  normandy_landing_craft: {
    modelType: 'normandy_landing_craft',
    alloyDesignation: 'Galvanized Mild Steel Ramp & Marine Plywood Chine',
    materialClass: 'Naval Amphibious Composite',
    elements: [
      { symbol: 'Fe', name: 'Steel Plate', percent: 62.5, role: 'Armoured bow ramp & keel', color: '#8A949E' },
      { symbol: 'C', name: 'Douglas Fir Plywood', percent: 26.0, role: 'Lightweight buoyant hull', color: '#8B6847' },
      { symbol: 'Zn', name: 'Zinc Galvanising', percent: 5.8, role: 'Saltwater immersion protection', color: '#B6C4CE' },
      { symbol: 'Cu', name: 'Bronze Fasteners', percent: 3.9, role: 'Anti-rot hull screws & props', color: '#C2744D' },
      { symbol: 'Other', name: 'Pb paint, Mn steel traces', percent: 1.8, role: 'Anti-fouling marine finish', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Arc-welded steel drop-ramp mounted to resin-bonded hardwood frames',
    hardnessOrStrength: '410 MPa yield (bow ramp armour plate)',
    densityLabel: '7.85 g/cm³ (ramp steel) · ~8.2 tons vessel',
    surfaceFinish: 'U.S. Navy Haze Grey marine enamel with dark red hull anti-fouling below waterline',
    conservationState: 'Scaled study faithful to Bureau of Ships LCVP Hull Plans',
    patinaNote: 'Weathered salt-line tide staining modeled across lower steel bow hinge pins.',
    originFoundry: 'Higgins Industries, New Orleans, Louisiana',
    xrfNote: 'Silicon-bronze marine screws resisted galvanic corrosion when submerged alongside hot-dip galvanized ramp steel.',
  },
  field_telephone: {
    modelType: 'field_telephone',
    alloyDesignation: 'Magnetic Soft-Iron Magneto, Brass & Seasoned Oak',
    materialClass: 'Field Telephony Hardware',
    elements: [
      { symbol: 'Fe', name: 'Soft / Magnet Steel', percent: 49.0, role: 'Hand-cranked magneto & bell', color: '#8A949E' },
      { symbol: 'Cu', name: 'Copper', percent: 29.0, role: 'Enamelled coil windings & posts', color: '#C2744D' },
      { symbol: 'Zn', name: 'Brass Alloy', percent: 13.5, role: 'Terminal knurls & hinges', color: '#C9A769' },
      { symbol: 'C', name: 'Oak / Ebonite', percent: 7.0, role: 'Insulated handset & case', color: '#6B523B' },
      { symbol: 'Other', name: 'W, Ni, Sn traces', percent: 1.5, role: 'Permanent magnet hardening', color: '#B4BEC4' },
    ],
    manufacturingMethod: 'Dovetailed joinery housing laminated steel magneto armatures & wound coils',
    hardnessOrStrength: '58 HRC (hardened horseshoe generator magnets)',
    densityLabel: '7.87 g/cm³ (magneto core) · ~3.4 kg unit',
    surfaceFinish: 'Shellacked quarter-sawn oak box with matte japanned bell dome',
    conservationState: 'Receiver cloth cord re-braided; binding posts intact',
    patinaNote: 'Natural oxide darkening around thumb-crank handle and chalk call-sign wear on inner lid.',
    originFoundry: 'Siemens Brothers & Co., Woolwich / French PTT Works',
    xrfNote: 'Tungsten-alloyed steel magnets detected—standard 1914–1917 design for sustaining ringing voltage over damp wire.',
  },
  naval_rangefinder: {
    modelType: 'naval_rangefinder',
    alloyDesignation: 'Admiralty Brass Tube, Gunmetal Cradle & Optical Glass',
    materialClass: 'Heavy Maritime Optical Alloy',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 68.5, role: 'Low-distortion optical beam', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 21.0, role: 'Tubular structural strength', color: '#C9A769' },
      { symbol: 'SiO₂', name: 'Flint & Crown Prisms', percent: 6.2, role: 'Coincidence split-beam optics', color: '#86A6B5' },
      { symbol: 'Sn', name: 'Tin', percent: 3.1, role: 'Naval gunmetal elevation gear', color: '#A5B0B8' },
      { symbol: 'Other', name: 'Pb, Ni scale rings', percent: 1.2, role: 'Micrometer bearings', color: '#6A5B4B' },
    ],
    manufacturingMethod: 'Double-walled thermally isolated brass bar with precision-ground prisms',
    hardnessOrStrength: '110 HBW (stress-relieved housing)',
    densityLabel: '8.58 g/cm³ (bar metal) · ~34 kg head',
    surfaceFinish: 'Royal Navy grey over lacquered brass with black anodized end shields',
    conservationState: 'Yardage micrometer ring freely turning; prism mount verified',
    patinaNote: 'Slight brass show-through along turret spotting-top clamping collars.',
    originFoundry: 'Barr & Stroud Ltd., Anniesland, Glasgow',
    xrfNote: 'Nickel-silver micrometer ring resisted thermal expansion shifts between North Atlantic squalls and turret heat.',
  },
  desert_sun_compass: {
    modelType: 'desert_sun_compass',
    alloyDesignation: 'Machined Naval Brass (CuZn37Pb) & Hardened Gnomon',
    materialClass: 'Precision Desert Navigation Alloy',
    elements: [
      { symbol: 'Cu', name: 'Copper', percent: 61.5, role: 'Warp-free azimuth dial plate', color: '#C2744D' },
      { symbol: 'Zn', name: 'Zinc', percent: 35.8, role: 'Fine engraved degree ticks', color: '#C9A769' },
      { symbol: 'Fe', name: 'Hardened Steel', percent: 1.4, role: 'Precision central shadow pin', color: '#8A949E' },
      { symbol: 'Pb', name: 'Lead', percent: 0.9, role: 'Free-turning lathe engraving', color: '#70757A' },
      { symbol: 'Other', name: 'Sn, matte oxide trace', percent: 0.4, role: 'Anti-glare finish trace', color: '#5A554C' },
    ],
    manufacturingMethod: 'CNC-precursor dividing-engine engraving onto turned brass disc',
    hardnessOrStrength: '125 HV (dial face resisting sand abrasion)',
    densityLabel: '8.47 g/cm³ · ~0.48 kg field head',
    surfaceFinish: 'Deeply matte-darkened brass to eliminate Sahara solar glare',
    conservationState: 'Central gnomon pin straightened; latitude collar fully legible',
    patinaNote: 'Micro-burnished quartz sand abrasion across the outer 360° degree bezel.',
    originFoundry: 'Middle East Forces Survey Workshop, Cairo (Bagnold pattern)',
    xrfNote: 'Entirely non-magnetic brass baseplate intentionally eliminated interference with adjacent vehicle steel frames.',
  },
  tank_periscope_sight: {
    modelType: 'tank_periscope_sight',
    alloyDesignation: 'Cast Chrome-Moly Steel Hood & Lead-Flint Optics',
    materialClass: 'Armoured Optical Fire-Control',
    elements: [
      { symbol: 'Fe', name: 'Iron', percent: 87.2, role: 'Fragment-proof armoured hood', color: '#8A949E' },
      { symbol: 'SiO₂', name: 'Optical Prism Glass', percent: 7.4, role: 'Dual-angle armoured periscope', color: '#86A6B5' },
      { symbol: 'Cu', name: 'Copper / Brass', percent: 2.6, role: 'Elevation drum & reticle gear', color: '#C2744D' },
      { symbol: 'Cr', name: 'Chromium', percent: 1.2, role: 'Spall-resistant steel hood', color: '#7D98A1' },
      { symbol: 'Other', name: 'Mo, C, Zn trace', percent: 1.6, role: 'Hardening & brass balance', color: '#5A554C' },
    ],
    manufacturingMethod: 'Sand-cast armoured housing mated to precision brass range-drum threads',
    hardnessOrStrength: '310 HBW (cast outer deflector hood)',
    densityLabel: '7.85 g/cm³ (cast hood) · ~4.2 kg assembly',
    surfaceFinish: 'Heat-resistant matte olive-slate baked enamel over cast texture',
    conservationState: 'Locking wing-nuts freed; rubber brow cushion stabilised',
    patinaNote: 'Steppe dust compaction and slight splash-lead impact gouging along forward brow shield.',
    originFoundry: 'Krasnogorsk / Uralmash Optical-Mechanical Works',
    xrfNote: 'Chromium-molybdenum casting trace aligns with 1943 armoured turret sighting-hood specifications.',
  },
};

export function getArtefactMetallurgy(modelType: Model3DType): ArtefactMetallurgyProfile | null {
  if (modelType === 'none') return null;
  return ARTEFACT_METALLURGY[modelType] ?? null;
}

export function sumElementPercentages(profile: ArtefactMetallurgyProfile): number {
  const total = profile.elements.reduce((acc, el) => acc + el.percent, 0);
  return Math.round(total * 10) / 10;
}
