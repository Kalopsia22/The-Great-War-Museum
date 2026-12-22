import type { ArtefactHotspot } from './battleHallExhibits';

export interface ArchivalHotspotSpec {
  label: string;
  value: string;
}

export interface ArchivalWingHotspot extends ArtefactHotspot {
  wing: 'atlas' | 'auditorium';
  catalogueRef: string;
  era: string;
  subtitle: string;
  overview: string;
  technicalNote: string;
  quote: string;
  quoteAttribution: string;
  specs: readonly ArchivalHotspotSpec[];
  revealCutawayOnSelect?: boolean;
  linkLabel: string;
  linkRoute: string;
}

export const ATLAS_TABLE_HOTSPOTS: readonly ArchivalWingHotspot[] = [
  {
    id: 'atlas-armillary',
    wing: 'atlas',
    number: 1,
    title: 'Meridian Armillary Rings',
    subtitle: 'Counter-angled brass celestial & theatre latitude arcs',
    detail:
      'Dual counter-angled brass meridian hoops aligning campaign latitude arcs directly over the sculpted theatre relief.',
    localPosition: [1.08, 2.28, 0.86],
    tier: 'original',
    cutawayOffset: [0, 0.44, 0.08],
    catalogueRef: 'ARC-MAP-1916-01',
    era: '1916–1945',
    overview:
      'Modeled after naval hydrographic armillary instruments carried aboard Allied command vessels, these twin concentric hoops establish angular bearings across the Western Front, Mediterranean, and North Atlantic relief castings.',
    technicalNote:
      'Machined in low-zinc admiralty brass with beveled degree verniers to resist oxidation under warm gallery spotlights. During cutaway mode the rings rise vertically on calibrated clearance.',
    quote:
      'A commander who cannot read both ridge and meridian reads only half the battlefield.',
    quoteAttribution: 'Field Survey Directorate Memorandum, GHQ France, 1916',
    specs: [
      { label: 'Materials', value: 'Admiralty brass, satin lacquer' },
      { label: 'Ring Diameters', value: '1.62 m outer / 1.34 m inner' },
      { label: 'Angular Marking', value: 'Half-degree latitude graduations' },
      { label: 'Provenance', value: 'Cartographic Wing · Rotunda Archive' },
    ],
    revealCutawayOnSelect: false,
    linkLabel: 'Open Full Geo-Atlas',
    linkRoute: '/atlas',
  },
  {
    id: 'atlas-relief',
    wing: 'atlas',
    number: 2,
    title: 'Sculpted Relief Terrain Plate',
    subtitle: 'Contoured topographic & bathymetric casting',
    detail:
      'Contoured 3D bathymetric and elevation casting switching dynamically between First and Second World War theatre horizons.',
    localPosition: [-0.95, 1.5, 0.56],
    tier: 'restored',
    cutawayOffset: [-0.08, 0.72, 0.06],
    catalogueRef: 'ARC-MAP-1917-02',
    era: '1914–1945',
    overview:
      'Cast from digitized wartime trench survey contour sheets and Admiralty soundings, the plate captures ridge crests at Verdun, the Somme plateau, Passchendaele drainage basins, and coastal approaches used in Normandy and Pacific campaigns.',
    technicalNote:
      'Topography is finished in low-gloss mineral pigment so overhead amber sconces rake sharply across elevation gradients. Clicking any brass campaign beacon switches the active year and theatre relief.',
    quote:
      'Every contour line on plaster was paid for in surveyed yards, wet mud, and forward observation.',
    quoteAttribution: 'Royal Engineers Topographical Section, 1917',
    specs: [
      { label: 'Horizontal Scale', value: '1 : 250,000 theatre synthesis' },
      { label: 'Vertical Exaggeration', value: '3.2× for visual legibility' },
      { label: 'Finish', value: 'Matte mineral gesso & olive wash' },
      { label: 'Active Beacons', value: '7 campaign years (1914–1945)' },
    ],
    revealCutawayOnSelect: true,
    linkLabel: 'Open Full Geo-Atlas',
    linkRoute: '/atlas',
  },
  {
    id: 'atlas-chassis',
    wing: 'atlas',
    number: 3,
    title: 'Brass Datum Grid & Sub-Chassis',
    subtitle: 'Illuminated coordinate truss beneath the relief casting',
    detail:
      'Internal brass coordinate truss, corner rivets, and central compass rose anchoring the campaign beacon pins beneath the relief plate.',
    localPosition: [0.68, 1.18, 0.88],
    tier: 'cgi',
    cutawayOffset: [0.06, 0.14, 0.14],
    catalogueRef: 'ARC-MAP-1918-03',
    era: '1918–1944',
    overview:
      'Hidden beneath the teak frame and hollow brass bezel in assembled mode, this structural datum bed indexes longitudinal grid rails and brass corner stanchions so successive relief plates lock into exact registration.',
    technicalNote:
      'Cross-section cutaway exposes the five meridian rails, three parallel bars, central compass rose ring, and four telescoping brass lift stanchions linking the basalt plinth directly to the terrain underside.',
    quote:
      'Precision below the surface ensures the map remains faithful long after the ink has faded.',
    quoteAttribution: 'Chief Draughtsman, Imperial Cartographic Depot, 1918',
    specs: [
      { label: 'Frame Structure', value: 'Darkened slate bed & brass rails' },
      { label: 'Grid Matrix', value: '5 meridian × 3 parallel bars' },
      { label: 'Alignment Pins', value: '4 corner telescoping stanchions' },
      { label: 'Classification', value: 'Architectural Cutaway Reconstruction' },
    ],
    revealCutawayOnSelect: true,
    linkLabel: 'Open Full Geo-Atlas',
    linkRoute: '/atlas',
  },
  {
    id: 'atlas-plaque',
    wing: 'atlas',
    number: 4,
    title: 'Meridian Register Plaque',
    subtitle: 'Engraved bronze title escutcheon & campaign index',
    detail:
      'Angled bronze curatorial nameplate linking the physical relief table directly to the museum’s year-by-year theatre dossier.',
    localPosition: [0.96, 1.04, 1.38],
    tier: 'original',
    cutawayOffset: [0.02, 0, 0.1],
    catalogueRef: 'ARC-MAP-1944-04',
    era: '1914–1945',
    overview:
      'Mounted along the viewer-facing rail at a 20-degree lectern tilt, the escutcheon updates dynamically between First World War and Second World War theatre designations as visitors step through the 1914–1945 timeline.',
    technicalNote:
      'Sand-cast bronze surround with recessed black enamel lettering for high legibility under low-angle directional lighting. Paired with the gallery’s framed wall plates surveying European and maritime fronts.',
    quote:
      'Names on brass outlast borders drawn in treaty ink.',
    quoteAttribution: 'Museum Curatorial Registry, Catalogue Entry IV',
    specs: [
      { label: 'Materials', value: 'Sand-cast bronze, vitreous enamel' },
      { label: 'Dimensions', value: '1.90 m × 0.44 m angled lectern' },
      { label: 'Mount Angle', value: '20.6° viewer elevation tilt' },
      { label: 'Display Mode', value: 'Dynamic WWI / WWII designation' },
    ],
    revealCutawayOnSelect: false,
    linkLabel: 'Explore 1914–1945 Timeline',
    linkRoute: '/timeline',
  },
];

export const AUDITORIUM_HALL_HOTSPOTS: readonly ArchivalWingHotspot[] = [
  {
    id: 'aud-screen',
    wing: 'auditorium',
    number: 1,
    title: 'Archival Screening Canvas',
    subtitle: 'Large-format matte linen wartime newsreel surface',
    detail:
      'Large-format matte linen projection surface framed in brushed brass, calibrated for low-glare wartime newsreel contrast.',
    localPosition: [-1.55, 3.1, 0.44],
    tier: 'original',
    cutawayOffset: [-1.45, 0.08, 0.56],
    catalogueRef: 'ARC-CINE-1916-01',
    era: '1916–1945',
    overview:
      'Woven with fine acoustic micro-perforations so narration and archival sound recordings pass unobstructed from the rear horn chamber directly into the auditorium seating rake.',
    technicalNote:
      'Mounted inside a brushed brass inner bezel and mahogany surround. In cutaway mode the entire screening assembly slides left along its brass track, exposing the hidden sound chamber behind the image.',
    quote:
      'When the lights dimmed in 1916, silent footage made the distant front unmistakably real.',
    quoteAttribution: 'Cinema Projection Journal, London Edition, 1916',
    specs: [
      { label: 'Surface', value: 'Perforated matte archival linen' },
      { label: 'Dimensions', value: '6.05 m × 3.06 m (2:1 proscenium)' },
      { label: 'Frame Trim', value: 'Brushed admiralty brass bezel' },
      { label: 'Gain Factor', value: '1.05 low-glare silvered wash' },
    ],
    revealCutawayOnSelect: false,
    linkLabel: 'Open Full Screening Room',
    linkRoute: '/films',
  },
  {
    id: 'aud-baffles',
    wing: 'auditorium',
    number: 2,
    title: 'Acoustic Baffle & Horn Array',
    subtitle: 'Recessed teak diffusers & twin bronze waveguide horns',
    detail:
      'Recessed teak sound diffusers and twin bronze projection horns positioned directly behind the porous screening cloth.',
    localPosition: [1.4, 3.68, 0.56],
    tier: 'cgi',
    cutawayOffset: [0.06, 0.06, 0.16],
    catalogueRef: 'ARC-CINE-1931-02',
    era: '1931–1945',
    overview:
      'Early wartime documentary screening rooms placed flared bronze acoustic horns directly behind the screen to anchor spoken commentary to the projected film frame while vertical teak baffles prevented booming rear-wall echoes.',
    technicalNote:
      'Exposed cutaway reveals seven vertical teak resonator slats, riveted brass waveguide conduits feeding twin flared bronze horns, and an internal amber inspection glow illuminating the recessed acoustic cavity.',
    quote:
      'Clear voice carries farther through a hall than loud brass ever could.',
    quoteAttribution: 'Imperial Documentary Sound Engineering Notes, 1938',
    specs: [
      { label: 'Horn Assembly', value: 'Twin flared cast-bronze bells' },
      { label: 'Waveguides', value: 'Riveted brass acoustic conduits' },
      { label: 'Baffle Slats', value: '7 vertical teak resonator fins' },
      { label: 'Classification', value: 'Interior Acoustic Cutaway' },
    ],
    revealCutawayOnSelect: true,
    linkLabel: 'Open Full Screening Room',
    linkRoute: '/films',
  },
  {
    id: 'aud-reels',
    wing: 'auditorium',
    number: 3,
    title: '35mm Nitrate Reel Station',
    subtitle: 'Synchronized archival documentary canisters & plinths',
    detail:
      'Synchronized archival reel canisters mounted on bluestone plinths; clicking any spool switches the active screening documentary.',
    localPosition: [0.0, 1.55, 2.55],
    tier: 'restored',
    cutawayOffset: [0, 0.06, 0.2],
    catalogueRef: 'ARC-CINE-1942-03',
    era: '1914–1945',
    overview:
      'Each stage-front brass spool represents one chaptered documentary reel spanning the Western Front (1914–1918), Eastern Front turning points, Normandy (1944), and global strategic memory.',
    technicalNote:
      'Early nitrate film stock demanded sealed metal transit tins and strict fire-dampening projection booths. Clicking any plinth reel in the 3D auditorium rotates the spool and queues that documentary on screen.',
    quote:
      'Preserving one reel of celluloid preserves ten thousand fleeting gestures of history.',
    quoteAttribution: 'National Film Archive Preservation Charter, 1942',
    specs: [
      { label: 'Gauge & Format', value: '35mm archival safety transfer' },
      { label: 'Active Reels', value: '4 chaptered documentary spools' },
      { label: 'Plinth Mounts', value: 'Honed bluestone & brass collars' },
      { label: 'Interaction', value: 'Click any reel to switch film' },
    ],
    revealCutawayOnSelect: false,
    linkLabel: 'Open Full Screening Room',
    linkRoute: '/films',
  },
  {
    id: 'aud-proscenium',
    wing: 'auditorium',
    number: 4,
    title: 'Proscenium Brass Arch & Frieze',
    subtitle: 'Fluted travertine frame & gilded newsreel title fascia',
    detail:
      'Monumental travertine proscenium piers inlaid with polished brass strips and crowned by the illuminated documentary title frieze.',
    localPosition: [2.75, 4.92, 0.62],
    tier: 'original',
    cutawayOffset: [0.08, 0.06, 0.28],
    catalogueRef: 'ARC-CINE-1928-04',
    era: '1928–1945',
    overview:
      'Designed as an architectural threshold between the limestone Rotunda courtyard and the dark amber screening hall, the fluted proscenium frames the luminous documentary plate with restrained civic formality.',
    technicalNote:
      'Vertical brass pilaster inlays catch grazing amber light from side wall sconces while keeping stray reflections away from the projection surface. The title frieze stays anchored cleanly beneath the cornice lintel.',
    quote:
      'Stone gives weight to remembrance; brass draws the eye toward the record.',
    quoteAttribution: 'Rotunda Architectural Specification Book, Sheet 14',
    specs: [
      { label: 'Pier Finish', value: 'Fluted warm honed travertine' },
      { label: 'Trim Inlays', value: 'Polished 45 mm brass fillets' },
      { label: 'Cornice Span', value: '8.40 m clear proscenium width' },
      { label: 'Frieze Plaque', value: 'Dynamic film title & date span' },
    ],
    revealCutawayOnSelect: false,
    linkLabel: 'Explore All Documentaries',
    linkRoute: '/films',
  },
];

export interface AtlasTableCutawayOffsets {
  armillaryY: number;
  reliefY: number;
  bezelY: number;
  teakFrameY: number;
  gridOpacity: number;
}

export function computeAtlasTableCutawayOffsets(spread: number): AtlasTableCutawayOffsets {
  const s = Math.max(0, Math.min(1, spread));
  return {
    armillaryY: s * 0.44,
    reliefY: s * 0.72,
    bezelY: s * 0.34,
    teakFrameY: s * 0.14,
    gridOpacity: s * 0.94,
  };
}

export interface AuditoriumStageCutawayOffsets {
  screenZ: number;
  bezelZ: number;
  surroundZ: number;
  friezeY: number;
  baffleReveal: number;
}

export function computeAuditoriumStageCutawayOffsets(
  spread: number
): AuditoriumStageCutawayOffsets {
  const s = Math.max(0, Math.min(1, spread));
  return {
    screenZ: s * 1.18,
    bezelZ: s * 0.78,
    surroundZ: s * 0.42,
    friezeY: s * 0.34,
    baffleReveal: s,
  };
}

export function getAtlasHotspotById(id: string | null | undefined): ArchivalWingHotspot | null {
  if (!id) return null;
  return ATLAS_TABLE_HOTSPOTS.find((h) => h.id === id) ?? null;
}

export function getAuditoriumHotspotById(
  id: string | null | undefined
): ArchivalWingHotspot | null {
  if (!id) return null;
  return AUDITORIUM_HALL_HOTSPOTS.find((h) => h.id === id) ?? null;
}

export function getAdjacentWingHotspot(
  wing: 'atlas' | 'auditorium',
  currentId: string | null | undefined,
  delta: 1 | -1
): ArchivalWingHotspot {
  const list = wing === 'atlas' ? ATLAS_TABLE_HOTSPOTS : AUDITORIUM_HALL_HOTSPOTS;
  const idx = list.findIndex((h) => h.id === currentId);
  if (idx === -1) return list[0];
  return list[(idx + delta + list.length) % list.length];
}

export function shouldAutoOpenCutawayForHotspot(
  hotspot: ArchivalWingHotspot | null | undefined
): boolean {
  return Boolean(hotspot?.revealCutawayOnSelect);
}
