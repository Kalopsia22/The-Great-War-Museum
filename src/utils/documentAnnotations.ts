import type { ArchivalDocument } from '../data/types';

export type AnnotationCategory = 'diplomacy' | 'legal' | 'intelligence' | 'military' | 'witness';

export interface PrimarySourceAnnotation {
  id: string;
  marker: number;
  category: AnnotationCategory;
  heading: string;
  clauseRef: string;
  excerpt: string;
  commentary: string;
  significance: string;
}

export const ANNOTATION_CATEGORY_LABELS: Record<AnnotationCategory, string> = {
  diplomacy: 'Diplomacy',
  legal: 'Legal & Treaty',
  intelligence: 'Signals & Cipher',
  military: 'Operational',
  witness: 'Eyewitness Context',
};

const BESPOKE_ANNOTATIONS: Record<string, PrimarySourceAnnotation[]> = {
  'doc-zimmermann': [
    {
      id: 'zim-1',
      marker: 1,
      category: 'intelligence',
      heading: 'Four-Digit Diplomatic Code (0075)',
      clauseRef: 'Room 40 Intercept',
      excerpt: 'We intend to begin on the first of February unrestricted submarine warfare.',
      commentary:
        'British naval cryptanalysts in Room 40 partially decoded the cable transmitted over neutral transatlantic lines, then acquired the full plain-text duplicate from Mexico City to conceal their broken codebooks.',
      significance: 'Triggered a major diplomatic rupture once delivered to President Wilson on 24 February 1917.',
    },
    {
      id: 'zim-2',
      marker: 2,
      category: 'diplomacy',
      heading: 'Proposed Alliance & Territorial Offer',
      clauseRef: 'Paragraph 2',
      excerpt: 'An alliance on the following basis: make war together, make peace together, generous financial support.',
      commentary:
        'Berlin promised Mexico assistance in reconquering Texas, New Mexico, and Arizona—territories lost during the 1846–1848 Mexican–American War—and urged Mexico to mediate with Japan.',
      significance: 'Foreign Secretary Arthur Zimmermann publicly admitted authenticity on 3 March 1917.',
    },
    {
      id: 'zim-3',
      marker: 3,
      category: 'legal',
      heading: 'Shift in American Neutrality',
      clauseRef: 'Congressional Record',
      excerpt: 'United States Congress declared war on the German Empire on 6 April 1917.',
      commentary:
        'Combined with the resumption of unrestricted U-boat sinkings against American merchantmen, the telegram extinguished remaining isolationist opposition across the U.S. Midwest and Southwest.',
      significance: 'Secured Allied financial credit, naval escorts, and fresh manpower for 1918.',
    },
  ],
  'doc-armistice-1918': [
    {
      id: 'arm-1',
      marker: 1,
      category: 'military',
      heading: 'Eleventh Hour Ceasefire Mandate',
      clauseRef: 'Article I',
      excerpt: 'Cessation of operations by land and in the air six hours after the signature.',
      commentary:
        'Signed in Marshal Foch’s railway carriage in the Forest of Compiègne at 05:12 AM, taking effect at 11:00 AM Paris time on 11 November 1918.',
      significance: 'Nearly 11,000 casualties occurred on the final morning while dispatches traveled down the lines.',
    },
    {
      id: 'arm-2',
      marker: 2,
      category: 'military',
      heading: 'Immediate Evacuation & Demilitarization',
      clauseRef: 'Articles II–V',
      excerpt: 'Immediate evacuation of invaded countries: Belgium, France, Alsace-Lorraine, Luxembourg.',
      commentary:
        'German field armies had 15 days to withdraw across the Rhine, surrendering 5,000 artillery pieces, 25,000 machine guns, 1,700 aircraft, and 5,000 locomotives.',
      significance: 'Prevented Germany from reconstituting a defensible front line during treaty talks.',
    },
    {
      id: 'arm-3',
      marker: 3,
      category: 'legal',
      heading: 'Continuation of Naval Blockade',
      clauseRef: 'Article XXVI',
      excerpt: 'The existing blockade conditions set up by the Allied and Associated Powers are to remain unchanged.',
      commentary:
        'Allied leaders retained the maritime blockade as leverage until the final peace treaty was ratified in June 1919, creating severe winter food shortages in Central Europe.',
      significance: 'A central grievance later exploited in interwar German nationalist rhetoric.',
    },
  ],
  'doc-trench-correspondence': [
    {
      id: 'tr-1',
      marker: 1,
      category: 'witness',
      heading: 'Field Service Postcard Format',
      clauseRef: 'Army Form A.2042',
      excerpt: 'I am quite well. / I have been admitted into hospital. (Delete as appropriate.)',
      commentary:
        'Pre-printed green envelopes and tick-box cards allowed soldiers to assure families of survival without disclosing sector names, regiment numbers, or upcoming offensives.',
      significance: 'Millions survived inside family keepsake boxes, documenting everyday morale and anxiety.',
    },
    {
      id: 'tr-2',
      marker: 2,
      category: 'intelligence',
      heading: 'Regimental Censor Stamp & Redaction',
      clauseRef: 'Base Censor Review',
      excerpt: 'Passed by Censor — No reference to weather conditions, railway junctions, or unit losses.',
      commentary:
        'Junior officers read outgoing platoon mail before signing the triangular censor stamp; sensitive lines were physically cut away with scissors or obscured with indelible pencil.',
      significance: 'Historians read both surviving text and omissions to reconstruct front-line conditions.',
    },
  ],
  'doc-versailles-1919': [
    {
      id: 'ver-1',
      marker: 1,
      category: 'diplomacy',
      heading: 'Covenant of the League of Nations',
      clauseRef: 'Part I · Articles 1–26',
      excerpt: 'To promote international co-operation and to achieve international peace and security.',
      commentary:
        'Inserted directly at the opening of all 1919–1920 peace treaties at Woodrow Wilson’s insistence to establish collective security and arbitration.',
      significance: 'Weakened from the start when the U.S. Senate declined ratification in March 1920.',
    },
    {
      id: 'ver-2',
      marker: 2,
      category: 'legal',
      heading: 'Responsibility for Loss & Damage',
      clauseRef: 'Part VIII · Article 231',
      excerpt: 'Accepts the responsibility of Germany and her allies for causing all the loss and damage.',
      commentary:
        'Drafted as a legal basis for financial reparations rather than moral condemnation, though German press translations labeled it the "War Guilt Clause."',
      significance: 'Became the single most contested clause in European interwar diplomacy.',
    },
    {
      id: 'ver-3',
      marker: 3,
      category: 'military',
      heading: 'Armed Forces Limitations',
      clauseRef: 'Part V · Articles 160–198',
      excerpt: 'The German Army must not comprise more than seven divisions of infantry and three divisions of cavalry.',
      commentary:
        'Capped the Reichswehr at 100,000 volunteers, abolished conscription and the General Staff, and barred tanks, heavy artillery, submarines, and military aviation.',
      significance: 'Prompted clandestine interwar officer training and rearmament agreements.',
    },
  ],
  'doc-atlantic-charter': [
    {
      id: 'atl-1',
      marker: 1,
      category: 'diplomacy',
      heading: 'No Territorial Aggrandizement',
      clauseRef: 'Principle 1 & 2',
      excerpt: 'Their countries seek no aggrandizement, territorial or other.',
      commentary:
        'Drafted aboard HMS Prince of Wales off Newfoundland before the United States formally entered the war, echoing Wilson’s Fourteen Points.',
      significance: 'Provided the ideological blueprint later adopted in the 1942 United Nations Declaration.',
    },
    {
      id: 'atl-2',
      marker: 2,
      category: 'legal',
      heading: 'Self-Determination & Freedom of the Seas',
      clauseRef: 'Principle 3 & 7',
      excerpt: 'Respect the right of all peoples to choose the form of government under which they will live.',
      commentary:
        'Prime Minister Churchill and President Roosevelt later diverged on whether this principle applied strictly to Axis-occupied Europe or also to overseas colonial empires.',
      significance: 'Cited extensively by post-1945 anti-colonial and independence movements.',
    },
  ],
  'doc-wannsee-1942': [
    {
      id: 'wan-1',
      marker: 1,
      category: 'legal',
      heading: 'Euphemistic Bureaucratic Language',
      clauseRef: 'Protocol Page 7',
      excerpt: 'Evacuation to the East ... appropriate treatment.',
      commentary:
        'The surviving Copy No. 16 uses sterile administrative phrasing to coordinate ministries, railways, and SS offices in the systematic murder of European Jewry.',
      significance: 'Discovered by U.S. prosecutors in 1947; became central evidence at the Ministries Trial.',
    },
    {
      id: 'wan-2',
      marker: 2,
      category: 'witness',
      heading: 'Statistical Enumeration Table',
      clauseRef: 'Protocol Page 6',
      excerpt: 'Approximately 11,000,000 Jews are involved in this final solution.',
      commentary:
        'Included communities in Allied and neutral countries (Britain, Ireland, Spain, Switzerland), demonstrating the continental scope of Nazi racial policy.',
      significance: 'Preserved today at the House of the Wannsee Conference memorial and education site.',
    },
  ],
  'doc-shaef-dday': [
    {
      id: 'dday-1',
      marker: 1,
      category: 'military',
      heading: 'Supreme Commander’s Eve-of-Invasion Address',
      clauseRef: 'SHAEF Press Release',
      excerpt: 'You are about to embark upon the Great Crusade, toward which we have striven these many months.',
      commentary:
        'Printed on single slips and distributed to over 150,000 Allied soldiers, sailors, and airmen boarding transports across southern England on 5–6 June 1944.',
      significance: 'Paired with a hand-written contingency communiqué taking sole blame if the landings failed.',
    },
    {
      id: 'dday-2',
      marker: 2,
      category: 'diplomacy',
      heading: 'Coalition Command Unity',
      clauseRef: 'Closing Line',
      excerpt: 'The tide has turned! The free men of the world are marching together to Victory.',
      commentary:
        'Deliberately framed the operation as a joint multinational effort across American, British, Canadian, Free French, Polish, Norwegian, and other Allied forces.',
      significance: 'Crystallized the Western Allied narrative of liberation across Europe.',
    },
  ],
  'doc-german-surrender-1945': [
    {
      id: 'sur-1',
      marker: 1,
      category: 'legal',
      heading: 'Unconditional Capitulation Formula',
      clauseRef: 'Article 1',
      excerpt: 'Surrender unconditionally to the Supreme Commander, Allied Expeditionary Force and simultaneously to the Supreme High Command of the Red Army.',
      commentary:
        'First signed at Reims on 7 May 1945, then ratified in a second formal ceremony at Karlshorst, Berlin, on 8 May so all four major Allied powers were directly represented.',
      significance: 'Explains why V-E Day is commemorated on 8 May in Western Europe and 9 May in the former USSR.',
    },
    {
      id: 'sur-2',
      marker: 2,
      category: 'military',
      heading: 'Immediate Halt to All Land, Sea & Air Forces',
      clauseRef: 'Article 2',
      excerpt: 'All forces under German control to cease active operations at 2301 hours Central European Time.',
      commentary:
        'Explicitly barred scuttling ships, destroying aircraft, or sabotaging military equipment before Allied occupation officers assumed control.',
      significance: 'Ended nearly six years of conventional armed conflict in the European theatre.',
    },
  ],
  'doc-potsdam-1945': [
    {
      id: 'pot-1',
      marker: 1,
      category: 'diplomacy',
      heading: 'Ultimatum Terms to Imperial Japan',
      clauseRef: 'Articles 6–13',
      excerpt: 'We call upon the government of Japan to proclaim now the unconditional surrender of all Japanese armed forces.',
      commentary:
        'Issued jointly by the United States, the United Kingdom, and China on 26 July 1945, outlining democratization, war-crimes prosecution, and limits on Japanese sovereignty.',
      significance: 'Established the post-surrender occupation framework ratified aboard USS Missouri on 2 September 1945.',
    },
  ],
  'doc-un-charter-1945': [
    {
      id: 'un-1',
      marker: 1,
      category: 'legal',
      heading: 'Preamble & Post-War Promise',
      clauseRef: 'Preamble',
      excerpt: 'We the peoples of the United Nations determined to save succeeding generations from the scourge of war.',
      commentary:
        'Signed by 50 nations in San Francisco on 26 June 1945—weeks after Germany’s defeat and months before Japan’s surrender.',
      significance: 'Replaced the defunct League of Nations with the Security Council, General Assembly, and ICJ.',
    },
    {
      id: 'un-2',
      marker: 2,
      category: 'diplomacy',
      heading: 'Prohibition on the Use of Force',
      clauseRef: 'Chapter I · Article 2(4)',
      excerpt: 'All Members shall refrain in their international relations from the threat or use of force.',
      commentary:
        'Codified territorial integrity and sovereign equality alongside an exception for collective self-defense under Article 51.',
      significance: 'Remains the foundational legal instrument of modern international relations.',
    },
  ],
};

export function getDocumentAnnotations(doc: ArchivalDocument): PrimarySourceAnnotation[] {
  const bespoke = BESPOKE_ANNOTATIONS[doc.id];
  if (bespoke && bespoke.length > 0) return bespoke;

  return [
    {
      id: `${doc.id}-gen-1`,
      marker: 1,
      category: 'legal',
      heading: 'Primary Archival Provenance',
      clauseRef: doc.archivalReference,
      excerpt: doc.archivalSummaryExcerpt.slice(0, 140),
      commentary: doc.description,
      significance: `Catalogued at ${doc.repository} under ${doc.rights}.`,
    },
    {
      id: `${doc.id}-gen-2`,
      marker: 2,
      category: 'diplomacy',
      heading: 'Historical & Diplomatic Setting',
      clauseRef: doc.dateLabel,
      excerpt: doc.historicalContext.slice(0, 140),
      commentary: doc.historicalContext,
      significance: doc.visualClassification,
    },
  ];
}

export function filterAnnotationsByCategory(
  annotations: readonly PrimarySourceAnnotation[],
  category: AnnotationCategory | 'all'
): PrimarySourceAnnotation[] {
  if (category === 'all') return [...annotations];
  return annotations.filter((a) => a.category === category);
}
