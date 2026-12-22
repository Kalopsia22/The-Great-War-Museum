export type AftermathTrack =
  | 'all'
  | 'borders'
  | 'justice'
  | 'reconstruction'
  | 'decolonisation';

export type LifeTrack =
  | 'all'
  | 'frontline'
  | 'homefront'
  | 'displacement'
  | 'resistance';

export interface ExhibitionMilestone<TTrack extends string = string> {
  id: string;
  year: number;
  dateLabel: string;
  title: string;
  track: Exclude<TTrack, 'all'>;
  trackLabel: string;
  location: string;
  summary: string;
  historicalDetail: string;
  documentedOutcome: string;
  relatedDocumentId?: string;
  relatedPersonIds?: string[];
  relatedBattleId?: string;
  sourceIds: string[];
}

export interface SettlementComparisonRow {
  dimension: string;
  postWwiLabel: string;
  postWwiDetail: string;
  postWwiiLabel: string;
  postWwiiDetail: string;
}

export const AFTERMATH_TRACK_TABS: Array<{ id: AftermathTrack; label: string }> = [
  { id: 'all', label: 'All Milestones' },
  { id: 'borders', label: 'Borders & Empires' },
  { id: 'justice', label: 'Law & Justice' },
  { id: 'reconstruction', label: 'Reconstruction' },
  { id: 'decolonisation', label: 'Decolonisation' },
];

export const AFTERMATH_MILESTONES: ExhibitionMilestone<AftermathTrack>[] = [
  {
    id: 'aft-m-versailles',
    year: 1919,
    dateLabel: '28 June 1919',
    title: 'Treaty of Versailles Signed',
    track: 'borders',
    trackLabel: 'Borders & Empires',
    location: 'Hall of Mirrors, Versailles, France',
    summary: 'Principal peace settlement ending the state of war between Germany and the Allied Powers.',
    historicalDetail:
      'Negotiated by the "Big Four" without German delegation participation at the conference table, the treaty assigned territorial losses (including Alsace-Lorraine and the Polish Corridor), military limits, reparations, and Article 231 liability clauses while attaching the Covenant of the League of Nations.',
    documentedOutcome: 'Established post-1919 Central European borders and created the League of Nations.',
    relatedDocumentId: 'doc-versailles-1919',
    relatedPersonIds: ['person-wilson', 'person-foch'],
    sourceIds: ['src-loc', 'src-tna'],
  },
  {
    id: 'aft-m-league',
    year: 1920,
    dateLabel: '10 January 1920',
    title: 'League of Nations Enters Into Force',
    track: 'justice',
    trackLabel: 'Law & Justice',
    location: 'Geneva, Switzerland',
    summary: 'First permanent intergovernmental organisation devoted to collective security and dispute arbitration.',
    historicalDetail:
      'Headquartered at Geneva, the League achieved notable early work in refugee repatriation (Nansen Passports), public health standardisation, and labour rights through the ILO. However, the absence of the United States and lack of independent enforcement crippled its response to crises in Manchuria (1931) and Abyssinia (1935).',
    documentedOutcome: 'Pioneered multilateral treaty diplomacy and humanitarian passport systems.',
    relatedPersonIds: ['person-wilson'],
    sourceIds: ['src-un', 'src-loc'],
  },
  {
    id: 'aft-m-lausanne',
    year: 1923,
    dateLabel: '24 July 1923',
    title: 'Treaty of Lausanne & Ottoman Dissolution',
    track: 'borders',
    trackLabel: 'Borders & Empires',
    location: 'Lausanne, Switzerland',
    summary: 'Recognised the sovereignty of the Republic of Turkey and finalised former Ottoman frontiers.',
    historicalDetail:
      'Replacing the unratified Treaty of Sèvres, Lausanne codified the borders of modern Turkey while formalising League of Nations mandates across former Ottoman Arab provinces in the Levant and Mesopotamia. A separate convention oversaw the compulsory population exchange between Greece and Turkey.',
    documentedOutcome: 'Replaced the Ottoman Empire with the Turkish Republic and regional mandate states.',
    sourceIds: ['src-loc', 'src-tna'],
  },
  {
    id: 'aft-m-bretton-woods',
    year: 1944,
    dateLabel: 'July 1944',
    title: 'Bretton Woods Monetary Conference',
    track: 'reconstruction',
    trackLabel: 'Reconstruction',
    location: 'Mount Washington Hotel, New Hampshire, USA',
    summary: '44 Allied nations designed the post-war international monetary and reconstruction framework.',
    historicalDetail:
      'Delegates led by John Maynard Keynes and Harry Dexter White established convertible exchange-rate architecture backed by gold and the U.S. dollar, alongside the International Monetary Fund (IMF) and the International Bank for Reconstruction and Development (World Bank) to prevent 1930s-style beggar-thy-neighbour collapses.',
    documentedOutcome: 'Created the IMF and World Bank to finance post-war stabilisation.',
    relatedPersonIds: ['person-roosevelt'],
    sourceIds: ['src-nara', 'src-loc'],
  },
  {
    id: 'aft-m-potsdam',
    year: 1945,
    dateLabel: '17 July – 2 August 1945',
    title: 'Potsdam Conference & Four-Power Zones',
    track: 'borders',
    trackLabel: 'Borders & Empires',
    location: 'Cecilienhof Palace, Potsdam, Germany',
    summary: 'Allied leaders finalised the occupation administration of Germany and issued surrender terms to Japan.',
    historicalDetail:
      'Confirming agreements drafted at Yalta, the United States, United Kingdom, and Soviet Union partitioned Germany and Berlin into four occupation zones (including France), shifted Poland’s western frontier to the Oder-Neisse line, mandated denazification and demilitarisation, and released the Potsdam Declaration.',
    documentedOutcome: 'Set the territorial and administrative map of post-1945 Central Europe.',
    relatedDocumentId: 'doc-potsdam-1945',
    relatedPersonIds: ['person-churchill', 'person-zhukov'],
    sourceIds: ['src-nara', 'src-tna', 'src-bundesarchiv'],
  },
  {
    id: 'aft-m-un-charter',
    year: 1945,
    dateLabel: '24 October 1945',
    title: 'United Nations Charter Takes Effect',
    track: 'justice',
    trackLabel: 'Law & Justice',
    location: 'San Francisco / New York, USA',
    summary: '51 founding states established the successor collective-security institution to the League of Nations.',
    historicalDetail:
      'Drawing directly on wartime declarations such as the 1941 Atlantic Charter, the UN paired a universal General Assembly with a Security Council empowered to authorise peacekeeping and enforcement measures. Specialized agencies—WHO, UNICEF, UNHCR, and UNESCO—quickly expanded global humanitarian coordination.',
    documentedOutcome: 'Enshrined sovereign equality, collective security, and human-rights obligations.',
    relatedDocumentId: 'doc-un-charter-1945',
    relatedPersonIds: ['person-roosevelt', 'person-churchill'],
    sourceIds: ['src-un', 'src-nara'],
  },
  {
    id: 'aft-m-nuremberg',
    year: 1945,
    dateLabel: '20 November 1945 – 1 October 1946',
    title: 'Nuremberg & Tokyo War Crimes Tribunals',
    track: 'justice',
    trackLabel: 'Law & Justice',
    location: 'Nuremberg, Germany & Tokyo, Japan',
    summary: 'Landmark international trials prosecuting aggression, war crimes, and crimes against humanity.',
    historicalDetail:
      'Using captured regime archives, film footage, and eyewitness affidavits, Allied prosecutors introduced 2,630 evidentiary documents at Nuremberg. The tribunal established that head-of-state immunity and "superior orders" do not absolve individuals of responsibility for atrocities.',
    documentedOutcome: 'Codified the Nuremberg Principles in modern international criminal law.',
    relatedDocumentId: 'doc-german-surrender-1945',
    relatedPersonIds: ['person-eisenhower'],
    sourceIds: ['src-ushmm', 'src-nara', 'src-un'],
  },
  {
    id: 'aft-m-india-pakistan',
    year: 1947,
    dateLabel: '14–15 August 1947',
    title: 'Partition & Independence of South Asia',
    track: 'decolonisation',
    trackLabel: 'Decolonisation',
    location: 'New Delhi & Karachi',
    summary: 'End of British imperial rule in India alongside the traumatic partition into India and Pakistan.',
    historicalDetail:
      'More than 2.5 million Indian volunteers served in the Allied forces during WWII—the largest volunteer army in history. Weakened imperial finances and mounting mass independence campaigns accelerated the end of British rule in August 1947, triggering the displacement of roughly 14 million people across the newly drawn Radcliffe Line.',
    documentedOutcome: 'Marked the pivotal opening of post-1945 Asian and African decolonisation.',
    sourceIds: ['src-iwm', 'src-tna'],
  },
  {
    id: 'aft-m-marshall-plan',
    year: 1948,
    dateLabel: 'April 1948',
    title: 'European Recovery Program (Marshall Plan)',
    track: 'reconstruction',
    trackLabel: 'Reconstruction',
    location: 'Western Europe (16 Participating States)',
    summary: 'Over $13 billion in U.S. economic grants and technical aid rebuilt shattered European infrastructure.',
    historicalDetail:
      'Focused on restoring power grids, ports, railways, agricultural yields, and steel production, the Marshall Plan helped Western European industrial output surpass pre-war 1938 levels by 1950. The Soviet Union rejected participation for itself and Eastern Bloc states, deepening the Cold War economic divide.',
    documentedOutcome: 'Accelerated Western European recovery and paved the way for European integration.',
    sourceIds: ['src-nara', 'src-loc'],
  },
  {
    id: 'aft-m-udhr',
    year: 1948,
    dateLabel: '9–10 December 1948',
    title: 'Genocide Convention & Universal Declaration',
    track: 'justice',
    trackLabel: 'Law & Justice',
    location: 'Palais de Chaillot, Paris, France',
    summary: 'Back-to-back UN instruments defining genocide as a crime and affirming universal human rights.',
    historicalDetail:
      'Championing legal scholar Raphael Lemkin’s concept of genocide, the UN General Assembly unanimously adopted the Genocide Convention on 9 December 1948. The next day, delegates led by Eleanor Roosevelt, René Cassin, Hansa Mehta, and Peng Chun Chang proclaimed the Universal Declaration of Human Rights.',
    documentedOutcome: 'Anchored international human-rights treaties across the second half of the century.',
    relatedDocumentId: 'doc-un-charter-1945',
    sourceIds: ['src-un', 'src-ushmm', 'src-yadvashem'],
  },
  {
    id: 'aft-m-berlin-airlift',
    year: 1949,
    dateLabel: '12 May 1949',
    title: 'Berlin Airlift Ends & Two German States',
    track: 'reconstruction',
    trackLabel: 'Reconstruction',
    location: 'Berlin, Germany',
    summary: 'Following an 11-month Allied cargo airlift, Germany formally split into West and East.',
    historicalDetail:
      'In response to the Soviet blockade of West Berlin’s land corridors in June 1948, U.S., British, and Commonwealth aircraft flew over 277,000 sorties delivering 2.3 million tons of coal, food, and medicine. Weeks after the blockade lifted, the Federal Republic of Germany (May) and German Democratic Republic (October) were founded.',
    documentedOutcome: 'Solidified the bipolar Cold War division of Europe and led to NATO (1949).',
    sourceIds: ['src-nara', 'src-bundesarchiv'],
  },
];

export const SETTLEMENT_COMPARISON_ROWS: SettlementComparisonRow[] = [
  {
    dimension: 'Global Peace Institution',
    postWwiLabel: 'League of Nations (1920)',
    postWwiDetail: 'Headquartered in Geneva; lacked U.S. membership and independent military enforcement mechanisms.',
    postWwiiLabel: 'United Nations (1945)',
    postWwiiDetail: 'All major victorious powers joined at launch, paired with Security Council enforcement authority and UN humanitarian agencies.',
  },
  {
    dimension: 'Responsibility & Law',
    postWwiLabel: 'Collective State Clauses',
    postWwiDetail: 'Treaty of Versailles relied on national reparations and Article 231 war-guilt provisions; proposed Kaiser trial never occurred.',
    postWwiiLabel: 'Individual Accountability',
    postWwiiDetail: 'Nuremberg and Tokyo tribunals prosecuted individual leaders and codified crimes against humanity and the Genocide Convention.',
  },
  {
    dimension: 'Economic Recovery',
    postWwiLabel: 'Punitive Debt & Reparations',
    postWwiDetail: 'Interlocking Allied war debts and German reparations destabilised European currencies and fuelled the 1929–1933 crisis.',
    postWwiiLabel: 'Bretton Woods & Marshall Plan',
    postWwiiDetail: 'Direct grants, industrial modernisation, and stabilised currency institutions rebuilt Europe and Japan within a decade.',
  },
  {
    dimension: 'Imperial Territories',
    postWwiLabel: 'Mandate Redistribution',
    postWwiDetail: 'Former German and Ottoman holdings were reassigned as League mandates under British, French, and Dominion administration.',
    postWwiiLabel: 'Rapid Decolonisation',
    postWwiiDetail: 'Nationalist movements across South Asia, Southeast Asia, the Middle East, and Africa secured independence between 1947 and the 1960s.',
  },
];

export const LIFE_TRACK_TABS: Array<{ id: LifeTrack; label: string }> = [
  { id: 'all', label: 'All Experiences' },
  { id: 'frontline', label: 'Frontline' },
  { id: 'homefront', label: 'Home Front' },
  { id: 'displacement', label: 'Displacement' },
  { id: 'resistance', label: 'Memorial & Resistance' },
];

export const LIFE_MILESTONES: ExhibitionMilestone<LifeTrack>[] = [
  {
    id: 'life-m-petites-curies',
    year: 1914,
    dateLabel: 'Autumn 1914',
    title: 'Mobile Radiography Vans ("Petites Curies")',
    track: 'frontline',
    trackLabel: 'Frontline',
    location: 'Marne & Western Front Sectors',
    summary: 'Marie Curie deployed 20 mobile X-ray vehicles directly behind French and Belgian lines.',
    historicalDetail:
      'Equipped with dynamos powered by vehicle engines, the radiological cars allowed field surgeons to locate buried shrapnel and fractures immediately without perilous long-distance transport. Curie and her daughter Irène trained more than 150 women operators to staff the fleet.',
    documentedOutcome: 'Facilitated an estimated 1,000,000+ wartime X-ray examinations between 1914 and 1918.',
    relatedPersonIds: ['person-curie'],
    relatedDocumentId: 'doc-trench-correspondence',
    sourceIds: ['src-europeana', 'src-iwm'],
  },
  {
    id: 'life-m-munitions-labour',
    year: 1916,
    dateLabel: '1916–1918',
    title: 'Mass Female Mobilisation in Munitions',
    track: 'homefront',
    trackLabel: 'Home Front',
    location: 'Britain, France, Germany & Russia',
    summary: 'Millions of women staffed shell-filling factories, steel mills, tramways, and farm collectives.',
    historicalDetail:
      'Facing acute shell shortages, wartime ministries expanded female industrial employment rapidly. Workers endured long shifts handling hazardous TNT compounds (causing toxic jaundice) and industrial machinery while sustaining households under rationing.',
    documentedOutcome: 'Reshaped twentieth-century labour participation and accelerated post-1918 suffrage reforms.',
    relatedDocumentId: 'doc-trench-correspondence',
    sourceIds: ['src-iwm', 'src-tna'],
  },
  {
    id: 'life-m-craiglockhart',
    year: 1917,
    dateLabel: 'Summer – Autumn 1917',
    title: 'Shell Shock Testimony & Trench Verse',
    track: 'frontline',
    trackLabel: 'Frontline',
    location: 'Craiglockhart War Hospital, Edinburgh',
    summary: 'Infantry officers treated for combat trauma transformed clinical endurance into enduring literature.',
    historicalDetail:
      'At Craiglockhart, medical pioneers like W. H. R. Rivers employed early talk therapy rather than punitive discipline. There, Second Lieutenant Wilfred Owen met Siegfried Sassoon, drafting stark poetic eyewitness accounts that challenged sanitised home-front press reports.',
    documentedOutcome: 'Preserved an intimate primary record of psychological trauma in industrial warfare.',
    relatedPersonIds: ['person-owen'],
    relatedBattleId: 'battle-somme',
    relatedDocumentId: 'doc-trench-correspondence',
    sourceIds: ['src-iwm', 'src-europeana'],
  },
  {
    id: 'life-m-pied-piper',
    year: 1939,
    dateLabel: '1–3 September 1939',
    title: 'Operation Pied Piper Child Evacuation',
    track: 'displacement',
    trackLabel: 'Displacement',
    location: 'London, Manchester & Rural Britain',
    summary: 'Over 1.5 million schoolchildren, mothers, and teachers evacuated British cities in three days.',
    historicalDetail:
      'Expecting immediate heavy air raids at the outbreak of war, rail authorities moved children tagged with identity labels and gas-mask boxes to rural host families. The abrupt separation exposed stark urban-rural class differences and shaped wartime welfare planning.',
    documentedOutcome: 'One of the largest organised domestic civilian evacuations of the twentieth century.',
    relatedBattleId: 'battle-britain',
    sourceIds: ['src-iwm', 'src-tna'],
  },
  {
    id: 'life-m-bletchley-wrns',
    year: 1941,
    dateLabel: '1941–1943',
    title: 'Signals Plotting & Bletchley Park Shift Work',
    track: 'homefront',
    trackLabel: 'Home Front',
    location: 'Buckinghamshire & RAF Sector Rooms',
    summary: 'Thousands of WRNS, WAAF, and civilian staff operated Bombes and radar tables around the clock.',
    historicalDetail:
      'Behind famous cryptanalysts such as Alan Turing stood an industrial-scale intelligence workforce—approximately 75% women—who maintained electromechanical Bombes, indexed intercepted callsigns, and plotted incoming aircraft tracks across southern England.',
    documentedOutcome: 'Sustained uninterrupted Ultra decrypts vital to Atlantic convoys and Normandy.',
    relatedPersonIds: ['person-turing'],
    relatedBattleId: 'battle-atlantic',
    sourceIds: ['src-tna', 'src-iwm'],
  },
  {
    id: 'life-m-annex-diary',
    year: 1942,
    dateLabel: 'July 1942 – August 1944',
    title: 'Hidden Testimonies & Underground Archives',
    track: 'resistance',
    trackLabel: 'Memorial & Resistance',
    location: 'Amsterdam & Warsaw Ghetto',
    summary: 'Persecuted civilians risked death to preserve daily diaries and clandestine documentary records.',
    historicalDetail:
      'While Anne Frank chronicled twenty-five months in hiding at Prinsengracht 263, Emanuel Ringelblum’s Oyneg Shabes archive in the Warsaw Ghetto buried milk cans packed with diaries, ration cards, and testimonies so future historians would possess undeniable primary proof of Nazi atrocities.',
    documentedOutcome: 'Created foundational eyewitness records of civilian life under genocidal terror.',
    relatedPersonIds: ['person-anne-frank'],
    relatedDocumentId: 'doc-wannsee-1942',
    sourceIds: ['src-ushmm', 'src-yadvashem'],
  },
  {
    id: 'life-m-resistance-1943',
    year: 1943,
    dateLabel: 'February – June 1943',
    title: 'White Rose Leaflets & French CNR Unity',
    track: 'resistance',
    trackLabel: 'Memorial & Resistance',
    location: 'Munich, Germany & Lyon, France',
    summary: 'Parallel acts of moral dissent inside Germany and unified underground resistance in occupied France.',
    historicalDetail:
      'In Munich, Sophie and Hans Scholl distributed the sixth White Rose leaflet condemning dictatorship and mass murder before their arrest and execution in February 1943. Weeks later, Jean Moulin united fractured French underground groups under the Conseil National de la Résistance prior to his capture in June.',
    documentedOutcome: 'Demonstrated civilian moral courage and coordinated intelligence support for liberation.',
    relatedPersonIds: ['person-scholl', 'person-moulin'],
    relatedDocumentId: 'doc-shaef-dday',
    sourceIds: ['src-bundesarchiv', 'src-iwm', 'src-ushmm'],
  },
  {
    id: 'life-m-believe-it',
    year: 1945,
    dateLabel: 'April – May 1945',
    title: 'Liberating the Camps & Photojournalist Witness',
    track: 'displacement',
    trackLabel: 'Displacement',
    location: 'Buchenwald, Dachau & Displaced Persons Zones',
    summary: 'War correspondents and Allied soldiers recorded visual evidence while 11M+ displaced persons sought home.',
    historicalDetail:
      'Photojournalist Lee Miller transmitted dispatches from Buchenwald and Dachau urging editors to "Believe It," confronting global audiences with unvarnished evidence of the Holocaust. Simultaneously, UNRRA and the ICRC opened tracing bureaus processing millions of survivor and POW cards.',
    documentedOutcome: 'Anchored postwar public remembrance, survivor repatriation, and war crimes prosecution.',
    relatedPersonIds: ['person-miller', 'person-eisenhower'],
    relatedDocumentId: 'doc-un-charter-1945',
    sourceIds: ['src-ushmm', 'src-icrc', 'src-iwm'],
  },
];
