export type MedalEra = 'ww1' | 'ww2' | 'both';
export type MedalTier = 'gallantry' | 'distinguished' | 'service';
export type MedalShape = 'cross_pattee' | 'maltese' | 'star' | 'disk' | 'cross_fleury';
export type RibbonDevice = 'none' | 'vc_mini' | 'stars_5' | 'bronze_palm' | 'silver_rosette' | 'crown';

export interface RibbonStripe {
  color: string;
  /** Percentage width (0-100) across the ribbon bar. */
  widthPct: number;
}

export interface MedalRecipient {
  id: string;
  name: string;
  rank: string;
  unit: string;
  theater: string;
  actionDate: string;
  war: 'ww1' | 'ww2';
  citationExcerpt: string;
  battleId?: string;
}

export interface CitationBreakdown {
  standard: string;
  authority: string;
  gazetteNote: string;
  posthumousRule: string;
  motto: string;
}

export interface MedalDecoration {
  id: string;
  name: string;
  shortCode: string;
  nation: string;
  era: MedalEra;
  foundedYear: number;
  precedenceRank: number;
  tier: MedalTier;
  shape: MedalShape;
  alloy: string;
  dimensions: string;
  metalPrimary: string;
  metalSecondary: string;
  enamelColor?: string;
  centerText: string;
  summary: string;
  ribbonOrientation: 'vertical' | 'diagonal';
  ribbonStripes: RibbonStripe[];
  ribbonDevice: RibbonDevice;
  citation: CitationBreakdown;
  recipients: MedalRecipient[];
}

export const MEDAL_CATALOG: readonly MedalDecoration[] = [
  {
    id: 'victoria-cross',
    name: 'Victoria Cross',
    shortCode: 'VC',
    nation: 'British Empire & Commonwealth',
    era: 'both',
    foundedYear: 1856,
    precedenceRank: 1,
    tier: 'gallantry',
    shape: 'cross_pattee',
    alloy: 'Gunmetal bronze (traditionally cast from Sevastopol cannon cascade)',
    dimensions: '41 × 36 mm · 27 g',
    metalPrimary: '#7C5835',
    metalSecondary: '#4A311C',
    centerText: 'FOR VALOUR',
    summary:
      'The highest military decoration awarded for valour "in the presence of the enemy" to members of the British and Commonwealth armed forces.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [{ color: '#7A1622', widthPct: 100 }],
    ribbonDevice: 'vc_mini',
    citation: {
      standard: 'Most conspicuous bravery, or some daring or pre-eminent act of valour or self-sacrifice.',
      authority: 'The Sovereign, on recommendation of the War Office / Admiralty & Cabinet.',
      gazetteNote: 'Published in The London Gazette with full narrative of the action and date.',
      posthumousRule: 'Formally authorised for posthumous award from 1902 onward.',
      motto: 'FOR VALOUR',
    },
    recipients: [
      {
        id: 'vc-chavasse',
        name: 'Noel Godfrey Chavasse',
        rank: 'Captain (Medical Officer)',
        unit: '1/10th (Scottish) Bn, King’s Liverpool Regiment (RAMC)',
        theater: 'Western Front — Guillemont & Passchendaele',
        actionDate: '9 Aug 1916 & 31 Jul–2 Aug 1917',
        war: 'ww1',
        citationExcerpt:
          'Though severely wounded in the head, he repeatedly went out into heavy fire to rescue wounded men in no-man’s-land, earning one of only three VC and Bar awards.',
        battleId: 'battle-somme',
      },
      {
        id: 'vc-upham',
        name: 'Charles Hazlitt Upham',
        rank: 'Captain',
        unit: '20th Battalion, 2nd New Zealand Expeditionary Force',
        theater: 'Mediterranean — Crete & El Alamein',
        actionDate: 'May 1941 & July 1942',
        war: 'ww2',
        citationExcerpt:
          'The only combatant soldier ever awarded the Victoria Cross twice, honoured for fearless leadership under mortar and machine-gun fire on Crete and Ruweisat Ridge.',
      },
    ],
  },
  {
    id: 'medal-of-honor',
    name: 'Medal of Honor',
    shortCode: 'MOH',
    nation: 'United States',
    era: 'both',
    foundedYear: 1861,
    precedenceRank: 2,
    tier: 'gallantry',
    shape: 'star',
    alloy: 'Gilded bronze with green-enamel laurel wreath',
    dimensions: '49 mm star span · 32 g',
    metalPrimary: '#D4B05D',
    metalSecondary: '#8B6826',
    enamelColor: '#2B5B3B',
    centerText: 'VALOR',
    summary:
      'The United States Armed Forces’ highest and most prestigious personal military decoration, bestowed for acts of valor beyond the call of duty.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [{ color: '#3E7EB2', widthPct: 100 }],
    ribbonDevice: 'stars_5',
    citation: {
      standard: 'Conspicuous gallantry and intrepidity at the risk of life above and beyond the call of duty.',
      authority: 'President of the United States in the name of the U.S. Congress.',
      gazetteNote: 'Entered into War Department General Orders and Congressional Record.',
      posthumousRule: 'Eligible posthumously; requires sworn eyewitness corroboration.',
      motto: 'VALOR',
    },
    recipients: [
      {
        id: 'moh-york',
        name: 'Alvin Cullum York',
        rank: 'Corporal',
        unit: '328th Infantry Regiment, 82nd Division (AEF)',
        theater: 'Western Front — Meuse–Argonne',
        actionDate: '8 October 1918',
        war: 'ww1',
        citationExcerpt:
          'After his platoon suffered heavy casualties in the Argonne Forest, he took command and silenced a German machine-gun nest, capturing 132 prisoners.',
      },
      {
        id: 'moh-inoue',
        name: 'Daniel Ken Inouye',
        rank: 'Second Lieutenant',
        unit: '442nd Regimental Combat Team',
        theater: 'Italian Campaign — San Terenzo',
        actionDate: '21 April 1945',
        war: 'ww2',
        citationExcerpt:
          'Despite suffering severe wounds while assaulting a heavily fortified ridge, he led his platoon forward to destroy three entrenched machine-gun nests.',
      },
    ],
  },
  {
    id: 'croix-de-guerre',
    name: 'Croix de Guerre',
    shortCode: 'CdG',
    nation: 'France',
    era: 'both',
    foundedYear: 1915,
    precedenceRank: 3,
    tier: 'gallantry',
    shape: 'cross_pattee',
    alloy: 'Florentine bronze with crossed swords',
    dimensions: '37 × 37 mm · 21 g',
    metalPrimary: '#A37A48',
    metalSecondary: '#5B4021',
    centerText: '1914–18',
    summary:
      'Instituted in April 1915 to recognise individual mentions in dispatches during wartime, distinguished by bronze or silver stars and palms on the ribbon.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#A32128', widthPct: 11 },
      { color: '#2F6638', widthPct: 10 },
      { color: '#A32128', widthPct: 6 },
      { color: '#2F6638', widthPct: 10 },
      { color: '#A32128', widthPct: 6 },
      { color: '#2F6638', widthPct: 14 },
      { color: '#A32128', widthPct: 6 },
      { color: '#2F6638', widthPct: 10 },
      { color: '#A32128', widthPct: 6 },
      { color: '#2F6638', widthPct: 10 },
      { color: '#A32128', widthPct: 11 },
    ],
    ribbonDevice: 'bronze_palm',
    citation: {
      standard: 'Mention in dispatches for courageous conduct from regimental up to army-level orders.',
      authority: 'French Ministry of War and commanding officers of cited formations.',
      gazetteNote: 'Level of citation indicated by ribbon device: bronze star (regiment) to bronze palm (army).',
      posthumousRule: 'Frequently conferred posthumously to soldiers and entire decorated towns (e.g. Verdun).',
      motto: 'RÉPUBLIQUE FRANÇAISE',
    },
    recipients: [
      {
        id: 'cdg-johnson',
        name: 'Henry Johnson',
        rank: 'Sergeant',
        unit: '369th Infantry Regiment ("Harlem Hellfighters")',
        theater: 'Western Front — Champagne / Argonne',
        actionDate: '14–15 May 1918',
        war: 'ww1',
        citationExcerpt:
          'Single-handedly repulsed a German raiding party of more than twenty soldiers during night sentry duty, becoming the first American to receive the Croix de Guerre with Gold Palm.',
      },
      {
        id: 'cdg-wake',
        name: 'Nancy Wake',
        rank: 'Ensign (SOE / Maquis)',
        unit: 'Special Operations Executive, Freelance Circuit',
        theater: 'Occupied France — Auvergne',
        actionDate: '1944',
        war: 'ww2',
        citationExcerpt:
          'Awarded the Croix de Guerre with two Palms and a Star for coordinating Resistance supply drops and leading raids ahead of the Allied landings.',
      },
    ],
  },
  {
    id: 'iron-cross-ww1',
    name: 'Iron Cross (Eisernes Kreuz 1914)',
    shortCode: 'EK',
    nation: 'German Empire',
    era: 'ww1',
    foundedYear: 1914,
    precedenceRank: 4,
    tier: 'gallantry',
    shape: 'cross_pattee',
    alloy: 'Blackened cast iron core within 800-silver beading',
    dimensions: '43 × 43 mm · 18 g',
    metalPrimary: '#24262A',
    metalSecondary: '#C8CED4',
    centerText: '1914',
    summary:
      'Re-instituted by Kaiser Wilhelm II on 5 August 1914, the First and Second Class Iron Cross recognised wartime bravery without restriction to aristocratic rank.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#1B1C20', widthPct: 18 },
      { color: '#EAE8E2', widthPct: 18 },
      { color: '#1B1C20', widthPct: 28 },
      { color: '#EAE8E2', widthPct: 18 },
      { color: '#1B1C20', widthPct: 18 },
    ],
    ribbonDevice: 'none',
    citation: {
      standard: 'Demonstrated battlefield bravery or exceptional tactical contribution under fire.',
      authority: 'German Emperor and delegated corps/divisional command staffs.',
      gazetteNote: 'Logged in regimental Verlustlisten and official possession certificates (Besitzzeugnis).',
      posthumousRule: 'Conferred posthumously; families retained the cross and stamped certificate.',
      motto: 'W · 1914',
    },
    recipients: [
      {
        id: 'ek-richthofen',
        name: 'Manfred von Richthofen',
        rank: 'Rittmeister',
        unit: 'Jagdgeschwader I (Imperial German Air Service)',
        theater: 'Western Front — Somme & Arras',
        actionDate: 'September 1914 & 1916',
        war: 'ww1',
        citationExcerpt:
          'Received the Iron Cross Second Class during cavalry reconnaissance in 1914, followed by First Class before rising to command the famed "Flying Circus".',
      },
      {
        id: 'ek-junger',
        name: 'Ernst Jünger',
        rank: 'Leutnant',
        unit: '73rd Fusilier Regiment (Hanover)',
        theater: 'Western Front — Somme & Cambrai',
        actionDate: '1916–1918',
        war: 'ww1',
        citationExcerpt:
          'Wounded fourteen times leading storm-troop actions, awarded the Iron Cross First Class prior to his memoir documenting trench warfare.',
      },
    ],
  },
  {
    id: 'legion-dhonneur',
    name: "Légion d'honneur (Chevalier)",
    shortCode: 'LH',
    nation: 'France',
    era: 'both',
    foundedYear: 1802,
    precedenceRank: 5,
    tier: 'distinguished',
    shape: 'maltese',
    alloy: 'Silver and gilt bronze with opaque white enamel',
    dimensions: '40 mm diameter · 25 g',
    metalPrimary: '#EDEBE6',
    metalSecondary: '#C8A552',
    enamelColor: '#2E6240',
    centerText: 'HONNEUR',
    summary:
      'France’s premier order of merit, conferred upon both military commanders and heroic civilians including nurses, resistance couriers, and war correspondents.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [{ color: '#9E1E2B', widthPct: 100 }],
    ribbonDevice: 'silver_rosette',
    citation: {
      standard: 'Eminent military or civil merit rendered to the French Republic over years or a singular act of distinction.',
      authority: 'Grand Chancellery of the Legion of Honour and President of the Republic.',
      gazetteNote: 'Decreed in the Journal officiel de la République française.',
      posthumousRule: 'Permitted posthumously when cited in wartime orders for mortal sacrifice.',
      motto: 'HONNEUR ET PATRIE',
    },
    recipients: [
      {
        id: 'lh-cavell-peer',
        name: 'Marie-Léonie Vanhoutte',
        rank: 'Intelligence Agent ("Charlotte")',
        unit: 'Réseau Alice (Franco-British Network)',
        theater: 'Occupied Northern France — Lille',
        actionDate: '1915–1918',
        war: 'ww1',
        citationExcerpt:
          'Imprisoned for guiding Allied fugitives across occupied borders; honoured after the Armistice for steadfast silence under interrogation.',
      },
      {
        id: 'lh-moulin',
        name: 'Jean Moulin',
        rank: 'Prefect / Resistance Delegate',
        unit: 'Conseil National de la Résistance',
        theater: 'Free & Occupied France',
        actionDate: '1942–1943',
        war: 'ww2',
        citationExcerpt:
          'Unified disparate Resistance networks under immense personal peril before his capture in Lyon in June 1943.',
      },
    ],
  },
  {
    id: 'dso',
    name: 'Distinguished Service Order',
    shortCode: 'DSO',
    nation: 'British Empire & Commonwealth',
    era: 'both',
    foundedYear: 1886,
    precedenceRank: 6,
    tier: 'distinguished',
    shape: 'cross_pattee',
    alloy: 'Silver-gilt with white enamel & green laurel wreath',
    dimensions: '41 × 41 mm · 28 g',
    metalPrimary: '#EFECE6',
    metalSecondary: '#C8A552',
    enamelColor: '#2B5B3B',
    centerText: 'DSO',
    summary:
      'Awarded primarily to commissioned officers for meritorious or distinguished service in wartime — typically in actual combat or decisive command operations.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#1B2A4A', widthPct: 16 },
      { color: '#8C1D2A', widthPct: 68 },
      { color: '#1B2A4A', widthPct: 16 },
    ],
    ribbonDevice: 'crown',
    citation: {
      standard: 'Distinguished command, resolution, and gallantry during active wartime operations.',
      authority: 'The Sovereign on Admiralty, War Office, or Air Ministry submission.',
      gazetteNote: 'Second and subsequent awards indicated by plain silver bars worn across the ribbon.',
      posthumousRule: 'Restricted to living officers during the wars (later amended for posthumous awards).',
      motto: 'IN SERVICE OF THE CROWN',
    },
    recipients: [
      {
        id: 'dso-allenby-staff',
        name: 'Bernard Cyril Freyberg',
        rank: 'Brigadier-General',
        unit: 'Royal Naval Division / 189th Brigade',
        theater: 'Gallipoli & Western Front',
        actionDate: '1915–1918',
        war: 'ww1',
        citationExcerpt:
          'Earned the Victoria Cross and three DSOs across Gallipoli, the Somme, and Passchendaele before commanding New Zealand forces in WWII.',
        battleId: 'battle-gallipoli',
      },
      {
        id: 'dso-bader',
        name: 'Douglas Bader',
        rank: 'Wing Commander',
        unit: 'No. 242 Squadron / Tangmere Wing, RAF',
        theater: 'Battle of Britain',
        actionDate: '1940–1941',
        war: 'ww2',
        citationExcerpt:
          'Led fighter wings over southern England after overcoming double amputation, receiving both the DSO and Bar for inspiring tactical leadership.',
      },
    ],
  },
  {
    id: 'dfc-raf',
    name: 'Distinguished Flying Cross',
    shortCode: 'DFC',
    nation: 'Royal Air Force & Commonwealth',
    era: 'both',
    foundedYear: 1918,
    precedenceRank: 7,
    tier: 'distinguished',
    shape: 'cross_fleury',
    alloy: 'Hallmarked sterling silver',
    dimensions: '54 × 54 mm · 24 g',
    metalPrimary: '#CFD5DC',
    metalSecondary: '#7F8A96',
    centerText: 'RAF',
    summary:
      'Instituted on 3 June 1918 alongside the Royal Air Force to honour officers and warrant officers for exceptional valour, courage, or devotion to duty while flying in active operations.',
    ribbonOrientation: 'diagonal',
    ribbonStripes: [
      { color: '#5A2D6E', widthPct: 12.5 },
      { color: '#F0ECE2', widthPct: 12.5 },
      { color: '#5A2D6E', widthPct: 12.5 },
      { color: '#F0ECE2', widthPct: 12.5 },
      { color: '#5A2D6E', widthPct: 12.5 },
      { color: '#F0ECE2', widthPct: 12.5 },
      { color: '#5A2D6E', widthPct: 12.5 },
      { color: '#F0ECE2', widthPct: 12.5 },
    ],
    ribbonDevice: 'silver_rosette',
    citation: {
      standard: 'An act or acts of valour, courage or devotion to duty whilst flying in active operations against the enemy.',
      authority: 'Air Ministry & Buckingham Palace.',
      gazetteNote: 'Original 1918 ribbon had horizontal stripes; diagonal 45° purple-and-white stripes adopted in 1919.',
      posthumousRule: 'Bars denote repeated distinguished flying citations.',
      motto: 'PER ARDUA AD ASTRA',
    },
    recipients: [
      {
        id: 'dfc-mannock',
        name: 'Edward "Mick" Mannock',
        rank: 'Major',
        unit: 'No. 74 & No. 85 Squadrons, RAF',
        theater: 'Western Front — Flanders',
        actionDate: 'July 1918',
        war: 'ww1',
        citationExcerpt:
          'Famed squadron leader and aerial tactician credited with mentoring young pilots before his death in action over Lestrem.',
      },
      {
        id: 'dfc-bader-tuck',
        name: 'Robert Stanford Tuck',
        rank: 'Wing Commander',
        unit: 'No. 92 & No. 257 Squadrons, RAF',
        theater: 'Dunkirk & Battle of Britain',
        actionDate: '1940–1941',
        war: 'ww2',
        citationExcerpt:
          'Awarded the DFC and two Bars during the Battle of Britain for sustained defensive interceptions in Spitfire and Hurricane sorties.',
      },
    ],
  },
  {
    id: 'silver-star',
    name: 'Silver Star',
    shortCode: 'SS',
    nation: 'United States',
    era: 'both',
    foundedYear: 1918,
    precedenceRank: 8,
    tier: 'gallantry',
    shape: 'star',
    alloy: 'Gilded bronze star with sterling silver inset star',
    dimensions: '38 mm star span · 22 g',
    metalPrimary: '#D2B165',
    metalSecondary: '#D8DDE2',
    centerText: 'GALLANTRY',
    summary:
      'Evolved from the 1918 "Citation Star" worn on WWI campaign ribbons, the Silver Star honours gallantry in action against an enemy of the United States.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#274C7D', widthPct: 10 },
      { color: '#F0EDE6', widthPct: 24 },
      { color: '#274C7D', widthPct: 10 },
      { color: '#F0EDE6', widthPct: 4 },
      { color: '#9E1F2A', widthPct: 14 },
      { color: '#F0EDE6', widthPct: 4 },
      { color: '#274C7D', widthPct: 10 },
      { color: '#F0EDE6', widthPct: 24 },
      { color: '#274C7D', widthPct: 10 },
    ],
    ribbonDevice: 'none',
    citation: {
      standard: 'Gallantry in action against an armed enemy, lower only to the Medal of Honor and Service Crosses.',
      authority: 'U.S. War Department / Navy Department & Theatre Commanders.',
      gazetteNote: 'Converted automatically in 1932 from WWI silver Citation Stars.',
      posthumousRule: 'Authorised posthumously with oak leaf clusters or gold stars for repeat awards.',
      motto: 'FOR GALLANTRY IN ACTION',
    },
    recipients: [
      {
        id: 'ss-patton',
        name: 'George S. Patton Jr.',
        rank: 'Colonel',
        unit: 'U.S. Tank Corps (304th Brigade)',
        theater: 'Western Front — Saint-Mihiel & Meuse–Argonne',
        actionDate: 'September 1918',
        war: 'ww1',
        citationExcerpt:
          'Recognised for directing early Renault FT tank assaults under artillery fire near Cheppy before later leading Third Army across Europe.',
      },
      {
        id: 'ss-kapaun',
        name: 'Margaret Utinsky',
        rank: 'Civilian Nurse (Medal of Freedom / Cited)',
        unit: 'Philippine Underground Aid Network',
        theater: 'Pacific — Manila & Luzon',
        actionDate: '1942–1945',
        war: 'ww2',
        citationExcerpt:
          'Honoured alongside frontline corpsmen for smuggling quinine, field notes, and rations past guards into prisoner-of-war camps.',
      },
    ],
  },
  {
    id: 'cross-of-st-george',
    name: 'Cross of St. George',
    shortCode: 'StG',
    nation: 'Russian Empire',
    era: 'ww1',
    foundedYear: 1807,
    precedenceRank: 9,
    tier: 'gallantry',
    shape: 'cross_pattee',
    alloy: 'Silver (1st–4th Class grades) with stamped serial number',
    dimensions: '34 × 34 mm · 11 g',
    metalPrimary: '#D2D6DC',
    metalSecondary: '#8B919A',
    centerText: 'StG',
    summary:
      'Russia’s foremost soldier-rank gallantry cross of the First World War, suspended from the unmistakable orange-and-black striped ribbon of Saint George.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#D47B1B', widthPct: 20 },
      { color: '#1B1917', widthPct: 20 },
      { color: '#D47B1B', widthPct: 20 },
      { color: '#1B1917', widthPct: 20 },
      { color: '#D47B1B', widthPct: 20 },
    ],
    ribbonDevice: 'none',
    citation: {
      standard: 'Undaunted personal courage by non-commissioned officers and enlisted soldiers in battle.',
      authority: 'Imperial Russian High Command & Army Corps Orders.',
      gazetteNote: 'Individually die-stamped serial number recorded in Imperial Chapter Ledgers.',
      posthumousRule: 'Awarded to next of kin when soldiers fell in the cited action.',
      motto: 'FOR SERVICE AND BRAVERY',
    },
    recipients: [
      {
        id: 'stg-bochkareva',
        name: 'Maria Bochkareva',
        rank: 'Senior Non-Commissioned Officer',
        unit: '28th Polotsk Regiment / 1st Women’s Battalion of Death',
        theater: 'Eastern Front — Belarus',
        actionDate: '1915–1917',
        war: 'ww1',
        citationExcerpt:
          'Wounded repeatedly rescuing fallen comrades from barbed wire between lines; became one of the most decorated Russian women soldiers of the Great War.',
      },
    ],
  },
  {
    id: 'military-cross',
    name: 'Military Cross',
    shortCode: 'MC',
    nation: 'British Empire & Commonwealth',
    era: 'both',
    foundedYear: 1914,
    precedenceRank: 10,
    tier: 'service',
    shape: 'cross_pattee',
    alloy: 'Hallmarked silver with imperial cipher',
    dimensions: '44 × 44 mm · 23 g',
    metalPrimary: '#D8DCE0',
    metalSecondary: '#868C94',
    centerText: 'MC',
    summary:
      'Created on 28 December 1914 specifically for junior officers and warrant officers who demonstrated exemplary gallantry during active operations against the enemy.',
    ribbonOrientation: 'vertical',
    ribbonStripes: [
      { color: '#F0ECE2', widthPct: 33.3 },
      { color: '#583A73', widthPct: 33.4 },
      { color: '#F0ECE2', widthPct: 33.3 },
    ],
    ribbonDevice: 'silver_rosette',
    citation: {
      standard: 'An act or acts of exemplary gallantry during active operations against the enemy on land.',
      authority: 'The Sovereign on recommendation of field army headquarters.',
      gazetteNote: 'Nearly 37,000 Military Crosses conferred during the First World War alone.',
      posthumousRule: 'Bars awarded for subsequent citations; silver rosette worn on undress ribbon bar.',
      motto: 'FOR EXEMPLARY GALLANTRY',
    },
    recipients: [
      {
        id: 'mc-owen',
        name: 'Wilfred Owen',
        rank: 'Second Lieutenant',
        unit: '2nd Battalion, Manchester Regiment',
        theater: 'Western Front — Joncourt',
        actionDate: '1–2 October 1918',
        war: 'ww1',
        citationExcerpt:
          'Awarded for conspicuous gallantry storming enemy strongpoints near the Beaurevoir–Fonsomme line, capturing a machine gun and prisoners shortly before his death.',
      },
      {
        id: 'mc-neave',
        name: 'Airey Neave',
        rank: 'Captain',
        unit: 'Royal Artillery / MI9 Escape Network',
        theater: 'Colditz & Occupied Europe',
        actionDate: '1942',
        war: 'ww2',
        citationExcerpt:
          'Became the first British officer to escape Oflag IV-C (Colditz Castle) during WWII, later organizing Allied airmen escape lines.',
      },
    ],
  },
];

export const MEDAL_NATIONS: readonly string[] = Array.from(
  new Set(MEDAL_CATALOG.map((m) => m.nation))
).sort((a, b) => a.localeCompare(b));
