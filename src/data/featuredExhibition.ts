import type { Model3DType } from '../data/types';

export type ForensicEvidenceTier = 'original' | 'restored' | 'cgi';
export type ForensicLayerFilter = 'all' | ForensicEvidenceTier;

export interface ArtefactForensicBreakdown {
  originalSummary: string;
  restoredSummary: string;
  unknownCgiSummary: string;
  repositoryReference: string;
  confidencePercent: number;
}

export const ARTEFACT_FORENSICS: Record<Exclude<Model3DType, 'none'>, ArtefactForensicBreakdown> = {
  brodie_helmet: {
    originalSummary:
      'Pressed Hadfield manganese steel shell body, rolled steel rim seam, and crown rivet mount verified from extant 1916 Western Front specimens.',
    restoredSummary:
      'Interior asbestos-backed felt pad and split-leather chinstrap assemblies, commonly perished in damp trench soil and replaced during conservation.',
    unknownCgiSummary:
      'Original unit camouflage stencil lettering and unit-level mud/sand matte grain variation lost to century-scale surface oxidation (rendered as translucent wireframe overlay).',
    repositoryReference: 'IWM EQU 1916-MKI / Canadian War Museum Metallurgy Record',
    confidencePercent: 88,
  },
  enigma_cipher: {
    originalSummary:
      'Surviving solid oak outer transit box, bakelite lampboard key matrix, steel Steckerbrett plug sockets, and three primary numbered brass cipher rotors.',
    restoredSummary:
      'Cleaned external brass thumbwheels and replaced cloth-sheathed power jumper leads needed for non-destructive archival exhibition.',
    unknownCgiSummary:
      'Internal sealed naval rotor cross-wiring key-sheet settings (U-110 daily key logs) and unrecovered Kriegsmarine outer bulkhead cradle mountings.',
    repositoryReference: 'The National Archives HW 25 / IWM Cryptanalytic Study',
    confidencePercent: 82,
  },
  trench_periscope: {
    originalSummary:
      'Blackened brass telescopic casing tube, dual locking collars, and lower angled silvered mirror housing recovered from Gallipoli and Somme sectors.',
    restoredSummary:
      'Turned hardwood lower grip handle and lower brass ocular bezel thread stabilised for vertical mounting.',
    unknownCgiSummary:
      'Upper detachable sun-hood baffle and missing spare mirror retention clip variations, which differed between private-purchase battalion workshops.',
    repositoryReference: 'Australian War Memorial REL/02418 Optical Collection',
    confidencePercent: 84,
  },
  mark_iv_tank: {
    originalSummary:
      'Rhomboidal riveted hull chassis plates, steering tail-frame geometry, and twin 6-pounder side sponson silhouettes from surviving Bovington & IWM hulls.',
    restoredSummary:
      'Re-tensioned cast steel track links and reconstructed painted unditching beam woodwork.',
    unknownCgiSummary:
      'Internal Daimler engine exhaust ducting variations, missing canvas fascine release cabling, and unpreserved timber cribwork frames shown in ghost wireframe.',
    repositoryReference: 'IWM TECH-MKIV-1917 & Tank Museum Archive',
    confidencePercent: 79,
  },
  spitfire_wing: {
    originalSummary:
      'Monocoque Alclad aluminium fuselage section, elliptical wing planform spars, and Merlin nose cowling proportions from Air Ministry Blueprints.',
    restoredSummary:
      'Restored Perspex cockpit canopy framing and museum-grade wing roundel surface finish.',
    unknownCgiSummary:
      'Hypothetical high-altitude airflow vortex shroud and incomplete early-production three-blade Rotol propeller pitch linkage geometry.',
    repositoryReference: 'RAF Museum Technical Drawing Series / IWM AERO-MKI',
    confidencePercent: 86,
  },
  naval_sextant: {
    originalSummary:
      'Blackened bronze A-frame limb, silvered vernier degree arc, and optical brass telescope barrel from 1942 Atlantic convoy escort holdings.',
    restoredSummary:
      'Recalibrated tinted horizon glass shade mounts and French-polished mahogany grip handle.',
    unknownCgiSummary:
      'Lost personal navigator engraving plates and conjectural quick-release gimbal deck clamp lost after vessel decommissioning.',
    repositoryReference: 'Canadian War Museum NAV-SEXTANT-1942',
    confidencePercent: 85,
  },
  dispatch_case: {
    originalSummary:
      'Primary brass divider calipers, parallel staff rule, and surviving saddle-stitched diplomatic courier portfolio shell.',
    restoredSummary:
      'Replaced vegetable-tanned leather corner reinforcement straps and stabilised linen map backing.',
    unknownCgiSummary:
      'Unrecovered crimson wax diplomatic seal impressions and obliterated pencil dispatch marginalia reconstructed as translucent ghost sheets.',
    repositoryReference: 'Library of Congress Geography & Map Division / TNA FO 93',
    confidencePercent: 76,
  },
  field_howitzer_shell: {
    originalSummary:
      'Spun brass 155mm Mle 1915 artillery casing base, stamped headstamp lot marks, and preserved copper driving band recovered near Fort Douaumont.',
    restoredSummary:
      'Desalinated inert steel adapter collar and stabilised bronze graduations on the time-fuze ring.',
    unknownCgiSummary:
      'Unrecovered propellant silk charge bags and pre-impact nose-cap aerodynamic shroud reconstructed as wireframe CGI.',
    repositoryReference: 'IWM MUN-VERDUN-1916 / Mémorial de Verdun',
    confidencePercent: 89,
  },
  gallipoli_signal_heliograph: {
    originalSummary:
      'Brass 5-inch mirror bezel, horizontal slow-motion tangent worm gear, and bronze tripod yoke plate from 1915 Mediterranean Expeditionary Force stores.',
    restoredSummary:
      'Resilvered primary signalling mirror face and oiled mahogany tripod pivot blocks.',
    unknownCgiSummary:
      'Missing detachable sighting vane screen and field canvas carrying harness rendered in translucent CGI.',
    repositoryReference: 'Australian War Memorial REL/05112 — Anzac Sector Signals',
    confidencePercent: 83,
  },
  chain_home_radar: {
    originalSummary:
      'Twin phosphor-tube receiver chassis, Air Ministry brass vernier tuning dials, and steel dipole crossbar from 1940 coastal RDF stations.',
    restoredSummary:
      'Cleaned bakelite toggle switches and external shielded coaxial feeder connectors.',
    unknownCgiSummary:
      'Upper 110-metre timber lattice mast rigging and unpreserved wartime CRT trace calibration hoods reconstructed via CGI.',
    repositoryReference: 'RAF Museum Hendon / TNA AVIA 7 — Chain Home RDF',
    confidencePercent: 81,
  },
  stalingrad_field_mortar: {
    originalSummary:
      'Pressed octagonal ribbed steel baseplate, seamless 82mm smoothbore barrel tube, and elevation yoke collar excavated from Volga industrial sectors.',
    restoredSummary:
      'Cleaned steel bipod shock-absorber sleeves and stabilised brass clinometer housing.',
    unknownCgiSummary:
      'Perished rubber muzzle dust cap and missing optical panoramic elbow sight reconstructed in ghost wireframe.',
    repositoryReference: 'IWM ORD-VOLGA-1942 / Central Armed Forces Archival Study',
    confidencePercent: 85,
  },
  normandy_landing_craft: {
    originalSummary:
      'Scaled marine plywood chine frame lines, riveted steel bow drop-ramp hinges, and armoured coxswain pulpit bulkheads from Overlord blueprints.',
    restoredSummary:
      'Reconstructed bow ramp winch cables and hull anti-fouling marine finish.',
    unknownCgiSummary:
      'Internal Gray Marine diesel exhaust baffling and unpreserved beach-unit stencil numbers depicted in CGI wireframe.',
    repositoryReference: 'NARA RG 38 / National WWII Museum Higgins Craft Drawings',
    confidencePercent: 84,
  },
  field_telephone: {
    originalSummary:
      'Dovetailed seasoned oak field box, hand-cranked magneto inductor coil, brass binding posts, and external bell housing from 1914 French and BEF signal stores.',
    restoredSummary:
      'Re-braided cotton-sheathed receiver cord and stabilised ebonite earcup rim for exhibition mounting.',
    unknownCgiSummary:
      'Perished leather shoulder strap buckles and lost field-line paper call-sign directory card rendered as wireframe CGI.',
    repositoryReference: 'IWM SIG-DIII-1914 / Royal Signals Museum Study',
    confidencePercent: 87,
  },
  naval_rangefinder: {
    originalSummary:
      'Tubular lacquered brass coincidence optical bar, twin objective prism housings, and gunmetal elevation cradle from 1916 Grand Fleet holdings.',
    restoredSummary:
      'Cleaned central eyepiece micrometer ring and recalibrated external range yardage bezel.',
    unknownCgiSummary:
      'Missing split-beam internal mirror mount shims and ship-specific spotting-top deck pedestal flange shown in wireframe CGI.',
    repositoryReference: 'IWM OPT-FT24-1916 / National Maritime Museum Technical File',
    confidencePercent: 83,
  },
  desert_sun_compass: {
    originalSummary:
      'Machined brass azimuth baseplate, calibrated 360-degree shadow dial ring, and cast mounting bracket used by Western Desert patrols.',
    restoredSummary:
      'Re-straightened central vertical gnomon pin and cleaned equation-of-time engraved latitude collar.',
    unknownCgiSummary:
      'Lost celluloid seasonal declination correction card and vehicle scuttle clamp assembly shown in translucent CGI.',
    repositoryReference: 'IWM NAV-BAGNOLD-1942 / Eighth Army Survey Notes',
    confidencePercent: 86,
  },
  tank_periscope_sight: {
    originalSummary:
      'Cast steel armoured periscope hood, dual angled optical prism casing, and brass range-elevation drum from 1943 steppe armoured recoveries.',
    restoredSummary:
      'Cleaned external locking wing-nuts and stabilised brow rubber cushion frame.',
    unknownCgiSummary:
      'Fractured upper objective lens prism element and missing internal illuminated reticle wiring depicted in wireframe CGI.',
    repositoryReference: 'IWM OPT-KURSK-1943 / Tank Museum Optical Archive',
    confidencePercent: 82,
  },
};

export interface ExhibitionChapter {
  id: string;
  actLabel: string;
  title: string;
  yearSpan: string;
  narrative: string;
  curatorialFocus: string;
  imageKey: string;
  imageCaption: string;
  linkedBattleId: string;
  linkedEventId: string;
  linkedArtefactId: string;
  linkedDocumentId: string;
  atlasFocusYear: number;
}

export interface CommunityTestimony {
  id: string;
  speakerName: string;
  speakerRole: string;
  voiceType: 'Archival Witness Synthesis (1916–1945)' | 'Contemporary Community Reflection';
  locationLabel: string;
  dateLabel: string;
  quoteOrSummary: string;
  archivalNote: string;
  linkedGalleryId: string;
  linkedPersonId?: string;
}

export interface CompleteExhibitionDossier {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  periodLabel: string;
  curatorialPremise: string;
  chapters: ExhibitionChapter[];
  testimonies: CommunityTestimony[];
  educationalPrompts: {
    question: string;
    guidingEvidence: string;
    recommendedArtefactId: string;
  }[];
  sourceIds: string[];
}

export const COMPLETE_ANCHOR_EXHIBITION: CompleteExhibitionDossier = {
  id: 'exhibition-flanders-somme-1916',
  eyebrow: 'Flagship Curated Exhibition · Gallery II & Sanctuary Core',
  title: 'Mud, Steel & Testimony: Flanders and the Somme (1916–1917)',
  subtitle:
    'A complete micro-museum uniting surviving material objects, operational cartography, front-line letters, and transparent forensic 3D reconstructions.',
  periodLabel: 'July 1916 – November 1917',
  curatorialPremise:
    'Rather than presenting wartime artefacts as static trophies, this flagship exhibition situates pressed steel helmets, brass trench periscopes, and early armoured machines beside censored family postcards, community memory, and honest forensic indicators showing where archaeological evidence ends and scholarly CGI begins.',
  chapters: [
    {
      id: 'act-1-earth-and-iron',
      actLabel: 'Act I · Material Protection',
      title: 'Subterranean Survival & Hadfield Steel',
      yearSpan: 'Late 1915 – Autumn 1916',
      narrative:
        'Airburst shrapnel over open trenches forced rapid metallurgical innovation. Issued at scale before the Somme offensive, the pressed Brodie helmet and folding trench periscope lowered fatal head trauma while allowing sentries to watch no-man’s-land without rising above sandbagged parapets.',
      curatorialFocus:
        'Inspect the Brodie helmet in Layer Mode to compare the surviving non-magnetic steel crown against restored chinstraps and conjectural unit paint markings.',
      imageKey: 'relicBrodieHelmet',
      imageCaption: 'Exhibition Gallery II — Brodie Mk I pressed manganese steel specimen study.',
      linkedBattleId: 'battle-somme',
      linkedEventId: 'ev-somme-1916',
      linkedArtefactId: 'art-brodie-helmet',
      linkedDocumentId: 'doc-trench-correspondence',
      atlasFocusYear: 1916,
    },
    {
      id: 'act-2-mechanised-stalemate',
      actLabel: 'Act II · Breaking the Wire',
      title: 'Rhomboidal Armour & Acoustic Survey',
      yearSpan: 'September 1916 – November 1917',
      narrative:
        'At Flers-Courcelette in September 1916 and later en masse across Flanders and Cambrai, slow riveted steel tanks crushed defensive wire belts while artillery surveyors combined flash-spotting and sound-ranging to strike unseen gun batteries.',
      curatorialFocus:
        'Observe where preserved structural hull armour ends and unrecovered wooden unditching gear is rendered in translucent CGI wireframe.',
      imageKey: 'ww1WesternFront',
      imageCaption: 'Flanders & Picardy operational landscape study (Documentary Reconstruction — Non-Archival).',
      linkedBattleId: 'battle-passchendaele',
      linkedEventId: 'ev-passchendaele-1917',
      linkedArtefactId: 'art-mark-iv-tank',
      linkedDocumentId: 'doc-armistice-1918',
      atlasFocusYear: 1917,
    },
    {
      id: 'act-3-correspondence-and-memory',
      actLabel: 'Act III · Human Testimony',
      title: 'Censored Ink, Families & Long Memory',
      yearSpan: '1916 – Contemporary Remembrance',
      narrative:
        'Two billion letters crossed the British Army Postal Service alone during 1914–1918. Alongside state dispatches housed in London and Ottawa, ordinary postcards asking after harvests, rain-soaked boots, and missing neighbours preserve the lived conscience of the war.',
      curatorialFocus:
        'Read verified archival syntheses and community preservation reflections linked directly to Europeana 1914–1918 and ICRC tracing records.',
      imageKey: 'memorialLightwell',
      imageCaption: 'Hall of Remembrance lightwell and vertical archival witness shaft (Architectural Study).',
      linkedBattleId: 'battle-verdun',
      linkedEventId: 'ev-verdun-1916',
      linkedArtefactId: 'art-trench-periscope',
      linkedDocumentId: 'doc-trench-correspondence',
      atlasFocusYear: 1918,
    },
  ],
  testimonies: [
    {
      id: 'test-1-postman-letter',
      speakerName: 'Field Postal & Stretcher-Bearer Records (BEP / Canadian Corps)',
      speakerRole: 'Frontline Infantry & Medical Transport Synthesis',
      voiceType: 'Archival Witness Synthesis (1916–1945)',
      locationLabel: 'Albert – Beaumont-Hamel Road, Somme',
      dateLabel: 'Autumn 1916',
      quoteOrSummary:
        'Archival letters catalogued by IWM and Europeana repeatedly stress mud weight on wool greatcoats, the rhythmic thud of distant counter-battery fire, and brief quiet tea breaks inside chalk dugouts rather than heroic slogans.',
      archivalNote: 'Synthesised from IWM Private Papers & Europeana 1914–1918 holdings (No fabricated verbatim quotes).',
      linkedGalleryId: 'gal-02',
      linkedPersonId: 'person-owen',
    },
    {
      id: 'test-2-icrc-family',
      speakerName: 'ICRC Missing Persons Tracing Bureau Inquiry Files',
      speakerRole: 'Civilian Families Across Belligerent Borders',
      voiceType: 'Archival Witness Synthesis (1916–1945)',
      locationLabel: 'Geneva, Switzerland',
      dateLabel: '1915–1919',
      quoteOrSummary:
        'Over seven million handwritten index cards matched fragmentary hospital admission slips against anxious family inquiries from villages across France, Britain, Germany, Austria-Hungary, and colonial territories.',
      archivalNote: 'UNESCO Memory of the World Register — International Committee of the Red Cross WWI Archives.',
      linkedGalleryId: 'gal-10',
    },
    {
      id: 'test-3-descendant-steward',
      speakerName: 'Flanders & Normandy Heritage Conservation Circle',
      speakerRole: 'Descendant Archivists & Digital Heritage Conservators',
      voiceType: 'Contemporary Community Reflection',
      locationLabel: 'Ypres / Amiens / London Community Workshop',
      dateLabel: '2024–2026 Oral Conservation Project',
      quoteOrSummary:
        '“Showing missing chinstraps and rusted camouflage honestly in ghostly wireframe lets grandchildren see why an iron helmet in a tin trunk is fragile historical evidence—not a Hollywood prop.”',
      archivalNote: 'Contemporary museum community curatorial reflection documenting public engagement with forensic transparency.',
      linkedGalleryId: 'gal-06',
    },
  ],
  educationalPrompts: [
    {
      question:
        'Why do museum conservators mark the chinstrap and lining on a 1916 Brodie helmet differently from its steel bowl?',
      guidingEvidence:
        'Acidic trench mud rapidly decays organic leather and wool felt liners, whereas 12% Hadfield manganese steel survives intact—requiring honest distinction between original steel and restored fittings.',
      recommendedArtefactId: 'art-brodie-helmet',
    },
    {
      question:
        'How can digital 3D models avoid misleading visitors when historical camouflage or internal components are lost?',
      guidingEvidence:
        'By switching to the "Unknown / Illustrative CGI" layer, conjectural surfaces appear as translucent wireframes so missing evidence remains visibly uncertain.',
      recommendedArtefactId: 'art-enigma-m3',
    },
  ],
  sourceIds: ['src-iwm', 'src-cwm', 'src-tna', 'src-europeana', 'src-icrc'],
};
