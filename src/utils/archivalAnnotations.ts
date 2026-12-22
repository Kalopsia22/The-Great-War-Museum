import type { PrimarySourceEntry, PrimarySourceKind } from '../data/primarySources';

export interface DossierMarginNote {
  chapter: 'prelude' | 'doctrine' | 'human' | 'historiography';
  marker: string;
  label: string;
  note: string;
  citation?: string;
}

export interface PrimarySourceCensorAnnotation {
  marginNote: string;
  folioStamp: string;
  redaction?: {
    stampText: string;
    placeholderLabel: string;
    declassifiedNote: string;
    classificationContext: string;
  };
}

const BATTLE_MARGIN_NOTES: Record<string, DossierMarginNote[]> = {
  'battle-verdun': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'N.B. Topography',
      note: 'High chalk ridges north of the Meuse commanded every approach into the fortified basin.',
      citation: 'cf. SHD 19 N 322',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Logistics Ledger',
      note: 'La Voie Sacrée averaged ~3,000–3,900 trucks daily — roughly one vehicle every 14–22 seconds.',
      citation: 'SHD Carton 26 N 604',
    },
    {
      chapter: 'human',
      marker: 'fol. 42v',
      label: 'Noria Rotation',
      note: 'Three-quarters of the French Army eventually rotated through Verdun during 1916.',
      citation: 'IWM Western Front Archive',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Post-War Revision',
      note: 'Historians continue to debate whether Falkenhayn intended “bleeding white” from the opening barrage.',
      citation: 'BARCH-RH 61',
    },
  ],
  'battle-somme': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Allied Timing',
      note: 'Offensives on the Somme were accelerated to relieve pressure on French divisions at Verdun.',
      citation: 'TNA CAB 45',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Shell Shortage',
      note: 'Roughly 30% of the 1.5M preliminary shells failed to detonate or cut deep German wire.',
      citation: 'TNA WO 95 (Fourth Army)',
    },
    {
      chapter: 'human',
      marker: 'fol. 19r',
      label: '1 July Toll',
      note: '57,470 British Empire casualties recorded on the opening morning — 19,240 killed.',
      citation: 'IWM / CWGC Roll',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Learning Curve',
      note: 'Later phases debuted Mark I tanks and creeping barrages later perfected in 1918.',
    },
  ],
  'battle-gallipoli': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Straits Objective',
      note: 'Forcing the Dardanelles aimed to knock out the Ottoman Empire and open a Black Sea lane to Russia.',
      citation: 'TNA CAB 19',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Hydrography Note',
      note: 'Uncharted Turkish minefields inside Erenköy Bay sank three Allied battleships on 18 March.',
      citation: 'ADM 137 / AWM-OH',
    },
    {
      chapter: 'human',
      marker: 'fol. 11v',
      label: 'Water Rations',
      note: 'Summer heat and dysentery routinely incapacitated more troops than shrapnel along Anzac ridges.',
      citation: 'AWM Official History',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Evacuation Paradox',
      note: 'The December–January withdrawal succeeded with minimal casualties — stark contrast to the landings.',
    },
  ],
  'battle-normandy': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Deception Cover',
      note: 'Operation Fortitude convinced OKW the primary assault would strike Pas-de-Calais.',
      citation: 'TNA WO 219',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Supply Throughput',
      note: 'Red Ball Express trucks later moved ~12,500 tons/day from Cherbourg and St-Lô toward the Rhine.',
      citation: 'NARA RG 498',
    },
    {
      chapter: 'human',
      marker: 'fol. 88r',
      label: 'Bocage Terrain',
      note: 'Dense Norman hedgerows turned small fields into fortified killing zones requiring improvised “Rhino” tanks.',
      citation: 'CWM / NARA RG 407',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Coalition Strategy',
      note: 'Debate endures over Montgomery’s Caen attrition tying down panzers versus breakout speed.',
    },
  ],
  'battle-stalingrad': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Volga Artery',
      note: 'Case Blue sought to sever Caucasus oil and Volga river transport into northern Russia.',
      citation: 'BARCH-RH 2',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Airbridge Shortfall',
      note: 'Luftwaffe airlifts delivered roughly one-quarter of the minimum 300–500 tons needed daily inside Der Kessel.',
      citation: 'BARCH-RL 2',
    },
    {
      chapter: 'human',
      marker: 'fol. 63v',
      label: 'Rattenkrieg',
      note: 'Close-quarters combat reduced Soviet riflemen’s frontline expectancy to days inside central ruins.',
      citation: 'IWM Archival Summary',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Strategic Pivot',
      note: 'Encirclement at Kalach permanently transferred strategic initiative on the Eastern Front.',
    },
  ],
  'battle-atlantic': [
    {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Lifeline Stakes',
      note: 'Britain imported roughly two-thirds of its food and fuel by ocean convoy throughout 1939–1945.',
      citation: 'TNA ADM 199',
    },
    {
      chapter: 'doctrine',
      marker: '†',
      label: 'Air Gap Closure',
      note: 'Long-range Liberators and escort carriers sealed the Mid-Atlantic gap during May 1943.',
      citation: 'CWM-ARCH / NARA RG 38',
    },
    {
      chapter: 'human',
      marker: 'fol. 31r',
      label: 'Merchant Losses',
      note: 'Nearly 3,500 Allied merchant vessels and ~36,000 sailors were lost in the North Atlantic.',
      citation: 'TNA / CWM Roll',
    },
    {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Signals & Escorts',
      note: 'Bletchley Park Ultra intercepts proved decisive alongside HF/DF radar and convoy discipline.',
    },
  ],
};

export function getDossierMarginNotes(
  battleId: string,
  theatre: string,
  startYear: number
): Record<DossierMarginNote['chapter'], DossierMarginNote> {
  const custom = BATTLE_MARGIN_NOTES[battleId];
  const byChapter = new Map<DossierMarginNote['chapter'], DossierMarginNote>();
  if (custom) {
    for (const item of custom) {
      byChapter.set(item.chapter, item);
    }
  }

  return {
    prelude: byChapter.get('prelude') ?? {
      chapter: 'prelude',
      marker: '§ I',
      label: 'Sector Filing',
      note: `Filed under ${theatre} operational ledger (${startYear}). Cross-check against theatre railhead and coastal logistics charts.`,
    },
    doctrine: byChapter.get('doctrine') ?? {
      chapter: 'doctrine',
      marker: '†',
      label: 'Order of Battle',
      note: 'Operational timelines reflect consolidated staff war-diaries rather than post-campaign press communiqués.',
    },
    human: byChapter.get('human') ?? {
      chapter: 'human',
      marker: 'fol. 14r',
      label: 'Archival Condition',
      note: 'Field letters from this sector frequently underwent battalion-level censorship prior to homeward dispatch.',
    },
    historiography: byChapter.get('historiography') ?? {
      chapter: 'historiography',
      marker: 'cf.',
      label: 'Source Scope',
      note: 'Casualty figures vary across national archives depending on missing-in-action and non-battle illness reporting rules.',
    },
  };
}

/**
 * Generates historically grounded archival clerk marginalia and interactive wartime
 * censorship redaction annotations for primary-source leaves. Note: redactions
 * never alter the authentic historical quote itself; they annotate real wartime
 * censorship practices (withheld map grid refs, embarkation ports, cipher tags).
 */
export function getPrimarySourceAnnotation(
  entry: PrimarySourceEntry,
  kind: PrimarySourceKind
): PrimarySourceCensorAnnotation {
  const refTag = entry.referenceCode.trim() || 'UNCAT.';

  if (kind === 'eyewitness') {
    return {
      folioStamp: 'PASSED BY CENSOR',
      marginNote: `Filed ${refTag} · Private correspondence checked for troop location & embarkation dates.`,
    };
  }

  if (kind === 'telegram') {
    const isWW1 = /191[4-8]/.test(entry.dateLabel);
    return {
      folioStamp: isWW1 ? 'SIGNALS CENSOR' : 'DECLASSIFIED COPY',
      marginNote: `Wire logged ${entry.dateLabel} · Original routing headers masked during active operations.`,
      redaction: {
        stampText: 'EXAMINER REDACTION',
        placeholderLabel: isWW1 ? '[MAP GRID / BATTERY REF. WITHHELD]' : '[CIPHER INDICATOR / UNIT CALLSIGN]',
        declassifiedNote: isWW1
          ? `Wartime postal & signal examiners routinely struck battery coordinates and relief times from front-line wires (${entry.location}; ref. ${refTag}).`
          : `Operational ciphers, convoy routing indices, and embarkation docks were excised from circulating copies under wartime security (${entry.location}; ref. ${refTag}).`,
        classificationContext: 'Historical censorship annotation — original quote text above remains intact.',
      },
    };
  }

  return {
    folioStamp: 'REGISTRY STAMP',
    marginNote: `Registry copy · ${refTag} cross-indexed with theatre staff situation map.`,
    redaction: {
      stampText: 'FIELD EXAMINER',
      placeholderLabel: '[RESERVE STRENGTH / EMBARKATION PORT]',
      declassifiedNote: `Official dispatches commonly withheld exact reserve division strength, replenishment tonnage, and port names until post-operation release (${entry.repository}).`,
      classificationContext: 'Historical censorship annotation — archival excerpt above remains unaltered.',
    },
  };
}
