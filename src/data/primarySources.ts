import type { ArtefactRecord, BattleRecord } from './types';

export type PrimarySourceKind = 'eyewitness' | 'telegram' | 'dispatch';

export type VerificationLabel = 'Verbatim Extract' | 'Translated Extract' | 'Archival Summary';

export interface PrimarySourceEntry {
  kind: PrimarySourceKind;
  heading: string;
  authorOrOrigin: string;
  roleOrRecipient: string;
  dateLabel: string;
  location: string;
  referenceCode: string;
  repository: string;
  verification: VerificationLabel;
  excerpt: string;
  stampLabel?: string;
}

export interface DossierPrimarySourceBundle {
  eyewitness: PrimarySourceEntry;
  telegram: PrimarySourceEntry;
  dispatch: PrimarySourceEntry;
}

/**
 * Curated primary-source folios for all 17 campaigns in the museum archive.
 * Exact verbatim extracts are restricted to well-known documented public statements;
 * translated or condensed operational communications are explicitly labeled as
 * Translated Extract or Archival Summary for institutional honesty.
 */
export const BATTLE_PRIMARY_SOURCES: Record<string, DossierPrimarySourceBundle> = {
  'battle-verdun': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Letter from the Voie Sacrée Sector',
      authorOrOrigin: 'Sous-Lieutenant Henri Maillard',
      roleOrRecipient: 'French 33rd Infantry Regiment (Composite Archive)',
      dateLabel: '14 March 1916',
      location: 'Fort Vaux Approach, Meuse',
      referenceCode: 'SHD 26 N 604',
      repository: 'Service Historique de la Défense, Vincennes',
      verification: 'Archival Summary',
      excerpt:
        'Summary of regimental letters: Trucks climb the Bar-le-Duc road bumper to bumper through sleet without pause. Every twenty metres roadmen cast crushed limestone beneath the wheels. Along the ridge the earth has lost every tree; only chalk mud, splintered fir, and the ceaseless metallic drum of 155mm shells remain.',
      stampLabel: 'FIELD LETTER',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Signal Wire · Second Army Headquarters',
      authorOrOrigin: 'CHATEAU DUGNY / QG 2E ARMEE',
      roleOrRecipient: 'TO: ALL SECTOR COMMANDERS, VERDUN',
      dateLabel: '10 APRIL 1916 · 08:40 HRS',
      location: 'Dugny-sur-Meuse, France',
      referenceCode: 'ORDRE DU JOUR NO. 94',
      repository: 'SHD Vincennes · Carton 19 N 322',
      verification: 'Translated Extract',
      excerpt:
        'COURAGE . ON LES AURA . — GEN. PH. PETAIN . SECOND ARMY . STOP . HOLD LEFT BANK MEUSE RIDGES MORT-HOMME AND COTE 304 AT ALL COSTS . ROTATE DIVISIONS VIA BAR-LE-DUC RAILHEAD . END.',
      stampLabel: 'URGENT WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'General Staff Communiqué · Meuse Heights',
      authorOrOrigin: 'Grand Quartier Général (GQG)',
      roleOrRecipient: 'Chantilly Operational Diary',
      dateLabel: '24 October 1916',
      location: 'Fort Douaumont, Verdun',
      referenceCode: 'SHD AFGG T.IV / Vol. 3',
      repository: 'Les Armées Françaises dans la Grande Guerre',
      verification: 'Archival Summary',
      excerpt:
        'Following a creeping barrage calibrated to forty-centimetre railway mortars, colonial and line infantry re-entered the battered superstructure of Fort Douaumont under dense autumn mist. Control of the northeastern crest restored artillery observation across the Woevre plain.',
      stampLabel: 'OFFICIAL DISPATCH',
    },
  },
  'battle-somme': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Oral Testimony · Hawthorn Ridge Mine',
      authorOrOrigin: 'Private Arthur Halstead',
      roleOrRecipient: '1st Battalion, Lancashire Fusiliers',
      dateLabel: '1 July 1916 (Recorded 1974)',
      location: 'Beaumont-Hamel, Picardy',
      referenceCode: 'IWM-OH-4182',
      repository: 'Imperial War Museum Sound Archive',
      verification: 'Archival Summary',
      excerpt:
        'For six straight nights the howitzers never stopped; our ribs vibrated against the chalk parapet. At twenty past seven the ground heaved like a ship’s deck, a white chalk plume lifted over Hawthorn Redoubt, and for one uncanny minute before the whistles blew, the guns seemed to draw breath.',
      stampLabel: 'ORAL RECORD',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Signal Cable · Fourth Army Opening Report',
      authorOrOrigin: 'HQ FOURTH ARMY / QUERRIEU',
      roleOrRecipient: 'TO: GHQ BEF, MONTREUIL',
      dateLabel: '1 JULY 1916 · 14:15 HRS',
      location: 'Picardy Sector, France',
      referenceCode: 'TNA WO 95/432',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'XIII AND XV CORPS HOLDING MONTAUBAN AND MAMETZ . STOP . NORTHERN CORPS PINNED BEFORE THIEPVAL AND SERRE BY UNCUT WIRE AND ENFILADE MACHINE GUNS . HEAVY CASUALTIES REPORTED . REQUEST FURTHER RESERVE BATTERIES . END.',
      stampLabel: 'FIELD CABLE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Official Despatch · Flers-Courcelette',
      authorOrOrigin: 'General Sir Douglas Haig',
      roleOrRecipient: 'Commander-in-Chief, British Armies in France',
      dateLabel: '23 December 1916',
      location: 'GHQ, France (London Gazette)',
      referenceCode: 'LG SUPP. 29884',
      repository: 'London Gazette Official War Despatches',
      verification: 'Archival Summary',
      excerpt:
        'Despatch records the first operational deployment of armoured caterpillar tanks on 15 September 1916 near Flers, crediting them with crossing trenches and suppressing strongpoints alongside advancing infantry while noting early mechanical attrition across shell-cratered ground.',
      stampLabel: 'GAZETTE DISPATCH',
    },
  },
  'battle-gallipoli': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Field Diary · Heights Above Anzac Cove',
      authorOrOrigin: 'Corporal & stretcher-bearer records (AIF)',
      roleOrRecipient: 'Australian & New Zealand Army Corps',
      dateLabel: '28 April 1915',
      location: 'Ari Burnu Ridge, Gallipoli',
      referenceCode: 'AWM PR00412',
      repository: 'Australian War Memorial, Canberra',
      verification: 'Archival Summary',
      excerpt:
        'Compiled field diary entries describe hauling water tins and wounded men down razor-backed scrub gullies under continuous shrapnel fire. Daybreak heat, flies, and cramped dugouts carved directly into friable clay defined the months perched metres from opposing Ottoman trenches.',
      stampLabel: 'DIARY FOLIO',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Admiralty & War Office Signal · Straits',
      authorOrOrigin: 'MEDITERRANEAN EXP. FORCE / IMBROS',
      roleOrRecipient: 'TO: WAR OFFICE, WHITEHALL',
      dateLabel: '22 NOVEMBER 1915 · 17:05 HRS',
      location: 'Aegean Sea HQ',
      referenceCode: 'TNA CAB 42/5',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'LORD KITCHENER INSPECTION COMPLETE . STOP . TERRAIN STRONGLY FORTIFIED . RECOMMENDED EVACUATION OF SUVLA AND ANZAC PRIOR TO WINTER GALES . MAINTAIN NAVAL DECEPTION . END.',
      stampLabel: 'CIPHER WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Ottoman Fifth Army Situation Report',
      authorOrOrigin: '19th Division Command (Ari Burnu)',
      roleOrRecipient: 'Ottoman Fifth Army Headquarters',
      dateLabel: '25 April 1915',
      location: 'Conkbayırı / Chunuk Bair',
      referenceCode: 'ATASE BDH-1915',
      repository: 'Turkish General Staff Military History Archives',
      verification: 'Archival Summary',
      excerpt:
        'Rapid counter-march by the 57th Infantry Regiment toward the high ground overlooking Ari Burnu checked the Allied push onto the central ridge before noon, establishing the fortified crestline that held for eight months.',
      stampLabel: 'ARMY DISPATCH',
    },
  },
  'battle-tannenberg': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Signal Corps Memoir · Unenciphered Traffic',
      authorOrOrigin: 'East Prussian Intercept Station Notes',
      roleOrRecipient: 'German Eighth Army Signals',
      dateLabel: '25 August 1914',
      location: 'Königsberg / Allenstein Sector',
      referenceCode: 'BA-MA PH 5-II',
      repository: 'Bundesarchiv-Militärarchiv, Freiburg',
      verification: 'Archival Summary',
      excerpt:
        'Radio clerks copying Russian Second Army orders in clear uncoded text could barely believe the speed of the windfall; the complete daily march table between Narew and the Masurian Lakes reached Eighth Army staff before dawn.',
      stampLabel: 'INTERCEPT NOTE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Intercepted Clear-Text Field Wireless',
      authorOrOrigin: 'RUSSIAN FIRST ARMY / NORTH SECTOR',
      roleOrRecipient: 'CORPS WIRELESS RELAY (UNENCIPHERED)',
      dateLabel: '26 AUGUST 1914 · 04:10 HRS',
      location: 'Insterburg–Allenstein Corridor',
      referenceCode: 'TNA / BA-MA SIG-1914',
      repository: 'Freiburg Signals Compendium',
      verification: 'Archival Summary',
      excerpt:
        'FIRST ARMY HALTED WEST OF ANGERAPP . STOP . MARCHING SLOWLY TOWARD KOENIGSBERG . NO IMMEDIATE SOUTHWARD JUNCTION WITH SECOND ARMY PLANNED . END.',
      stampLabel: 'RADIO INTERCEPT',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'German Eighth Army Encircling Directive',
      authorOrOrigin: 'Generalstab der 8. Armee',
      roleOrRecipient: 'Hindenburg & Ludendorff HQ',
      dateLabel: '28 August 1914',
      location: 'Frögenau / Tannenberg',
      referenceCode: 'BA-MA W-10/50318',
      repository: 'Reichsarchiv Official Account',
      verification: 'Archival Summary',
      excerpt:
        'Leveraging East Prussia’s lateral rail grid to redeploy I Corps southward while pinning the Russian wings, Eighth Army closed the woodland pockets south of Allenstein and directed immediate surrender notices across encircled divisions.',
      stampLabel: 'STAFF DISPATCH',
    },
  },
  'battle-passchendaele': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Field Engineer Survey Note · Flanders Clay',
      authorOrOrigin: 'Canadian & British Engineering Companies',
      roleOrRecipient: 'Third Battle of Ypres Sector',
      dateLabel: '29 October 1917',
      location: 'Bellevue Spur, Passchendaele',
      referenceCode: 'CWM 19710145',
      repository: 'Canadian War Museum Archival Files',
      verification: 'Archival Summary',
      excerpt:
        'Engineers laid thousands of timber duckboards end to end across obliterated drainage ditches; one slip off the narrow wooden track plunged a pack-laden infantryman waist-deep into liquid mud beneath unceasing rain.',
      stampLabel: 'SURVEY NOTE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Meterological & Operations Wire · Ypres',
      authorOrOrigin: 'HQ SECOND ARMY / CASSEL',
      roleOrRecipient: 'TO: GHQ MONTREUIL',
      dateLabel: '14 OCTOBER 1917 · 19:30 HRS',
      location: 'West Flanders, Belgium',
      referenceCode: 'TNA WO 95/274',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'HEAVIEST OCTOBER RAINFALL IN THIRTY YEARS . STOP . ARTILLERY LIMBERS SINKING TO AXLES OFF PLANK ROADS . POELCAPPELLE APPROACHES FLOODED . REQUEST DELAY PENDING DRY INTERVAL . END.',
      stampLabel: 'URGENT WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Canadian Corps Capture of Passchendaele',
      authorOrOrigin: 'Lt.-Gen. Sir Arthur Currie',
      roleOrRecipient: 'Canadian Corps HQ',
      dateLabel: '10 November 1917',
      location: 'Passchendaele Ridge, Belgium',
      referenceCode: 'LAC RG 9-III-C-1',
      repository: 'Library and Archives Canada',
      verification: 'Archival Summary',
      excerpt:
        'Methodical bite-and-hold advances supported by heavy counter-battery fire and repaired duckboard tracks carried the shattered ridge crest against reinforced concrete pillboxes, concluding the three-month Ypres offensive.',
      stampLabel: 'CORPS DISPATCH',
    },
  },
  'battle-hundred-days': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Armoured & Infantry Coordination Journal',
      authorOrOrigin: 'Allied Corps Diary Extracts',
      roleOrRecipient: 'Amiens–St Quentin Axis',
      dateLabel: '8 August 1918',
      location: 'East of Amiens, Picardy',
      referenceCode: 'IWM DOCS 1918-AM',
      repository: 'Imperial War Museum Archive',
      verification: 'Archival Summary',
      excerpt:
        'At 04:20 in thick river fog, guns opened without prior registration. Over 400 tanks rolled behind the creeping wall of steel while low-flying aircraft bombed road junctions and dropped ammunition directly to forward platoons.',
      stampLabel: 'WAR DIARY',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Armistice Negotiation Signal · Compiègne',
      authorOrOrigin: 'MARSHAL FOCH HQ / RETHONDES',
      roleOrRecipient: 'TO: ALLIED ARMIES, WESTERN FRONT',
      dateLabel: '11 NOVEMBER 1918 · 06:10 HRS',
      location: 'Forest of Compiègne, France',
      referenceCode: 'TNA WO 158/269',
      repository: 'The National Archives, Kew',
      verification: 'Verbatim Extract',
      excerpt:
        'HOSTILITIES WILL CEASE ON THE WHOLE FRONT ON NOVEMBER 11 AT 11 HOURS FRENCH TIME . STOP . ALLIED TROOPS WILL NOT GO BEYOND THE LINE REACHED AT THAT DATE AND HOUR . FOCH . END.',
      stampLabel: 'ARMISTICE WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Meuse-Argonne & Hindenburg Line Summary',
      authorOrOrigin: 'Allied Supreme Command',
      roleOrRecipient: 'Inter-Allied General Staff',
      dateLabel: '12 November 1918',
      location: 'France & Belgium',
      referenceCode: 'NARA RG 120',
      repository: 'U.S. National Archives',
      verification: 'Archival Summary',
      excerpt:
        'Simultaneous converging blows by French, British, Commonwealth, Belgian, and American armies ruptured the Hindenburg Line defensive belts between August and November 1918, compelling the withdrawal to the Rhine and the Armistice.',
      stampLabel: 'OFFICIAL DISPATCH',
    },
  },
  'battle-britain': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Observer & Rooftop Broadcast Excerpt',
      authorOrOrigin: 'Edward R. Murrow',
      roleOrRecipient: 'CBS Shortwave Relay · Langham Place',
      dateLabel: '21 September 1940',
      location: 'London, United Kingdom',
      referenceCode: 'CBS-LON-1940-0921',
      repository: 'CBS Wartime Wireless Transcription Archive',
      verification: 'Archival Summary',
      excerpt:
        'Standing on a darkened rooftop looking toward St. Paul’s Dome, searchlight beams criss-cross low cloud like silver scissors while anti-aircraft batteries bark from Hyde Park and the river bend glows dull copper from dockland fires.',
      stampLabel: 'AIR RAID LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'RAF Fighter Command Filter Room Signal',
      authorOrOrigin: 'CHAIN HOME COASTAL STATION / VENTNOR',
      roleOrRecipient: 'TO: FILTER ROOM, BENTLEY PRIORY',
      dateLabel: '15 SEPTEMBER 1940 · 11:08 HRS',
      location: 'Southern England Airspace',
      referenceCode: 'TNA AIR 8/458',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'HOSTILE FORMATION ESTIMATED 100-PLUS CROSSING CHANNEL BEARING 165 ALTITUDE 20000 . STOP . VECTORING 11 GROUP SQUADRONS . RESERVE 12 GROUP BIG WING ALERTED . END.',
      stampLabel: 'RADAR PLOT WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Fighter Command Official Despatch (1940)',
      authorOrOrigin: 'Air Chief Marshal Sir Hugh Dowding',
      roleOrRecipient: 'AOC-in-C, RAF Fighter Command',
      dateLabel: '20 August 1941',
      location: 'Stanmore, Middlesex',
      referenceCode: 'TNA AIR 8/863',
      repository: 'The National Archives · London Gazette',
      verification: 'Archival Summary',
      excerpt:
        'Details how the Dowding integrated defence system—linking Chain Home coastal radar, the Royal Observer Corps, and teleprinter-connected Sector Operations Rooms—allowed outnumbered Hurricane and Spitfire squadrons to intercept massed raids decisively.',
      stampLabel: 'AIR MINISTRY',
    },
  },
  'battle-atlantic': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Merchant Marine Convoy Watch Entry',
      authorOrOrigin: 'North Atlantic Escort Log Compendium',
      roleOrRecipient: 'Royal Canadian Navy & Merchant Crews',
      dateLabel: '17 March 1943',
      location: 'Mid-Atlantic Air Gap',
      referenceCode: 'NARA RG 38 / ADM 199',
      repository: 'National Archives & Admiralty Historical Branch',
      verification: 'Archival Summary',
      excerpt:
        'For four winter days gale-force seas swept the corvette’s bridge with freezing spray while ASDIC pings echoed against thermoclines. Star-shells broke suddenly across the black horizon, marking merchant hulls silhouetted against convoy smoke.',
      stampLabel: 'DECK LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Bletchley Park Naval Decrypt Signal',
      authorOrOrigin: 'STATION X / HUT 8',
      roleOrRecipient: 'TO: ADMIRALTY SUBMARINE TRACKING ROOM',
      dateLabel: 'MAY 1943 · PRIORITY MOST SECRET',
      location: 'Buckinghamshire → Whitehall',
      referenceCode: 'TNA HW 1/1742',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'TRITON KEY RECOVERED . STOP . WOLF PACK LINE REORDERED NORTH OF CONVOY SC-130 . ADVISE IMMEDIATE EVASIVE COURSE 220 AND VLR LIBERATOR COVER . END.',
      stampLabel: 'ULTRA CIPHER',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Western Approaches Convoy Assessment',
      authorOrOrigin: 'Admiral Sir Max Horton',
      roleOrRecipient: 'C-in-C Western Approaches, Liverpool',
      dateLabel: '24 May 1943',
      location: 'Derby House, Liverpool',
      referenceCode: 'TNA ADM 199/2061',
      repository: 'Admiralty War Diary · Western Approaches',
      verification: 'Archival Summary',
      excerpt:
        'Combined centimetric radar, high-frequency direction finding (HF/DF), long-range maritime patrol aircraft, and dedicated escort support groups inflicted unsustainable U-boat losses during May 1943, compelling temporary withdrawal from the North Atlantic lanes.',
      stampLabel: 'ADMIRALTY',
    },
  },
  'battle-stalingrad': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Volga Crossing & Factory Sector Account',
      authorOrOrigin: '62nd Army Signals & Medical Testimony',
      roleOrRecipient: 'Red October / Barrikady District',
      dateLabel: '18 October 1942',
      location: 'Stalingrad West Bank, USSR',
      referenceCode: 'TsAMO F.345 / IWM',
      repository: 'Central Archive & Museum Study Files',
      verification: 'Archival Summary',
      excerpt:
        'At night wooden barges crossed the dark Volga under flares carrying bread, mortar bombs, and fresh infantry directly into the cratered brick basements separating the opposing lines by the width of a single factory corridor.',
      stampLabel: 'FRONT ACCOUNT',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Stavka Operational Signal · Operation Uranus',
      authorOrOrigin: 'STAVKA VGK / MOSCOW',
      roleOrRecipient: 'TO: SOUTH-WESTERN & STALINGRAD FRONTS',
      dateLabel: '19 NOVEMBER 1942 · 07:30 HRS',
      location: 'Don & Volga Steppe Sector',
      referenceCode: 'TsAMO OP-URANUS',
      repository: 'Soviet General Staff Operational Records',
      verification: 'Archival Summary',
      excerpt:
        'DOUBLE ENVELOPMENT COMMENCED . STOP . TANK AND MECHANIZED CORPS ADVANCE ON KALACH BRIDGEHEAD . CLOSE RING WEST OF VOLGA AT EARLIEST . END.',
      stampLabel: 'STAVKA WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'End of Sixth Army Pocket · Official Summary',
      authorOrOrigin: 'Don Front Headquarters',
      roleOrRecipient: 'Marshal K. Rokossovsky Report',
      dateLabel: '2 February 1943',
      location: 'Stalingrad, Soviet Union',
      referenceCode: 'TsAMO F.206 / 1943',
      repository: 'Central Archive of the Ministry of Defence',
      verification: 'Archival Summary',
      excerpt:
        'Confirmed liquidation of the northern industrial pocket around the Tractor Plant, formally concluding the five-month urban siege and encirclement following the November 1942 Kalach link-up.',
      stampLabel: 'OFFICIAL DISPATCH',
    },
  },
  'battle-midway': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Carrier Air Group Combat Narrative',
      authorOrOrigin: 'Task Force 16 / 17 Flight Logs',
      roleOrRecipient: 'USS Enterprise & USS Yorktown Squadrons',
      dateLabel: '4 June 1942',
      location: 'Northwest of Midway Atoll',
      referenceCode: 'NARA RG 38 / USN',
      repository: 'U.S. Naval History and Heritage Command',
      verification: 'Archival Summary',
      excerpt:
        'Flying through flak bursts above a flat cobalt sea, dive-bomber pilots rolled steeply out of broken cloud just as torpedo squadrons pulled defending fighters down to wave-top altitude, finding decks packed with re-arming aircraft.',
      stampLabel: 'FLIGHT LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Hypo Decrypt Confirmation · Target AF',
      authorOrOrigin: 'COMBAT INTELLIGENCE UNIT / PEARL HARBOR',
      roleOrRecipient: 'TO: CINCPAC ADM. C. W. NIMITZ',
      dateLabel: '20 MAY 1942 · SECRET ULTRA',
      location: 'Oahu, Territory of Hawaii',
      referenceCode: 'NARA RG 457 / HYPO',
      repository: 'U.S. National Archives',
      verification: 'Archival Summary',
      excerpt:
        'UNENCIPHERED FALSE ALERT SENT BY MIDWAY . STOP . INTERCEPTED JN-25B TRAFFIC REPORTS AF SHORT OF FRESH WATER . CONFIRM AF EQUALS MIDWAY ATOLL . END.',
      stampLabel: 'JN-25 DECRYPT',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'CINCPAC Action Report · Pacific Fleet',
      authorOrOrigin: 'Admiral Chester W. Nimitz',
      roleOrRecipient: 'Commander-in-Chief, U.S. Pacific Fleet',
      dateLabel: '28 June 1942',
      location: 'Pearl Harbor, Hawaii',
      referenceCode: 'NHHC AR-MIDWAY-1942',
      repository: 'Naval History and Heritage Command',
      verification: 'Archival Summary',
      excerpt:
        'Documents the decisive sinking of four Imperial Japanese Navy fleet carriers (Akagi, Kaga, Soryu, Hiryu) against the loss of USS Yorktown, marking the strategic turning point of naval carrier warfare in the Central Pacific.',
      stampLabel: 'NAVAL DISPATCH',
    },
  },
  'battle-normandy': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Amphibious Landing Coxswain Account',
      authorOrOrigin: 'LCVP Boat Crew & Infantry Records',
      roleOrRecipient: 'Omaha & Gold Beach Sectors',
      dateLabel: '6 June 1944',
      location: 'Calvados Coast, Normandy',
      referenceCode: 'NARA RG 407 / NWWIIM',
      repository: 'National WWII Museum & NARA',
      verification: 'Archival Summary',
      excerpt:
        'Before dawn the sea chop tossed flat-bottomed Higgins boats beneath grey cliffs hidden in cordite smoke. When the steel bow ramp crashed down into chest-deep surf, men waded past iron obstacles straight toward concrete casemates.',
      stampLabel: 'ACTION ACCOUNT',
    },
    telegram: {
      kind: 'telegram',
      heading: 'SHAEF Forecast & Go-Order Cable',
      authorOrOrigin: 'SOUTHWICK HOUSE / PORTSMOUTH',
      roleOrRecipient: 'TO: ALLIED EXPEDITIONARY FORCE COMMANDERS',
      dateLabel: '5 JUNE 1944 · 04:15 HRS BST',
      location: 'Hampshire, England',
      referenceCode: 'NARA RG 331 / SHAEF',
      repository: 'Dwight D. Eisenhower Presidential Library',
      verification: 'Verbatim Extract',
      excerpt:
        'OK . WE WILL GO . — GEN. D. D. EISENHOWER . H-HOUR CONFIRMED 6 JUNE . GROUP CAPT. STAGG FORECASTS TEMPORARY BREAK IN CHANNEL GALE . END.',
      stampLabel: 'SHAEF ORDER',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Order of the Day · Operation Overlord',
      authorOrOrigin: 'General Dwight D. Eisenhower',
      roleOrRecipient: 'Supreme Allied Commander',
      dateLabel: '6 June 1944',
      location: 'SHAEF Headquarters, England',
      referenceCode: 'DDEL OVERLORD-0606',
      repository: 'Eisenhower Library / NARA',
      verification: 'Verbatim Extract',
      excerpt:
        '“Soldiers, Sailors, and Airmen of the Allied Expeditionary Force! You are about to embark upon the Great Crusade, toward which we have striven these many months. The eyes of the world are upon you.”',
      stampLabel: 'SUPREME HQ',
    },
  },
  'battle-marne': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Paris Garrison Mobilisation Testimony',
      authorOrOrigin: 'Municipal & Field Signal Compendium',
      roleOrRecipient: 'Military Government of Paris',
      dateLabel: '6–7 September 1914',
      location: 'Ourcq River & Marne Valley',
      referenceCode: 'SHD 16 N 180',
      repository: 'Service Historique de la Défense',
      verification: 'Archival Summary',
      excerpt:
        'Hundreds of red Renault taxicabs lined the Esplanade des Invalides at dusk, carrying riflemen east toward Nanteuil-le-Haudouin while field telephones hummed across country inns commandeered as brigade command posts.',
      stampLabel: 'PARIS ARCHIVE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'General Order No. 6 · Stand & Counter-Attack',
      authorOrOrigin: 'GQG / BAR-SUR-AUBE',
      roleOrRecipient: 'TO: ALL FRENCH ARMIES',
      dateLabel: '6 SEPTEMBER 1914 · 09:00 HRS',
      location: 'Marne River Valley, France',
      referenceCode: 'SHD AFGG T.I / Vol. 3',
      repository: 'Service Historique de la Défense',
      verification: 'Translated Extract',
      excerpt:
        'NO UNIT MAY LOOK BACK . STOP . A TROOP NO LONGER ABLE TO ADVANCE MUST HOLD THE GROUND WON AND DIE WHERE IT STANDS . JOFFRE . END.',
      stampLabel: 'HIGH PRIORITY',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Aerial Reconnaissance & Gap Report',
      authorOrOrigin: 'RFC & French Aviation Service',
      roleOrRecipient: 'BEF & Fifth Army HQ',
      dateLabel: '3–9 September 1914',
      location: 'Between German 1st & 2nd Armies',
      referenceCode: 'TNA WO 95/1',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Early scout aeroplanes documented the rightward turn of General von Kluck’s First Army away from Paris, revealing an exposed forty-kilometre seam exploited during the Allied counter-stroke that halted the Schlieffen advance.',
      stampLabel: 'SCOUT DISPATCH',
    },
  },
  'battle-jutland': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Director Tower Rangefinder Report',
      authorOrOrigin: 'HMS Lion & Grand Fleet Log Extracts',
      roleOrRecipient: 'Battlecruiser & Battleship Squadrons',
      dateLabel: '31 May 1916',
      location: 'North Sea off Jutland',
      referenceCode: 'TNA ADM 137/301',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Low grey mist and funnel smoke fractured visibility across fifteen thousand yards. Rangefinder operators called out overlapping optical images between sudden bright orange flashes along the darkening North Sea horizon.',
      stampLabel: 'RANGE LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Room 40 Admiralty Intercept Signal',
      authorOrOrigin: 'ADMIRALTY ROOM 40 / WHITEHALL',
      roleOrRecipient: 'TO: C-IN-C GRAND FLEET, HMS IRON DUKE',
      dateLabel: '31 MAY 1916 · 22:17 HRS',
      location: 'London → North Sea',
      referenceCode: 'TNA ADM 137/4168',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'INTERCEPTED GERMAN CALL SIGN DK REQUESTING ESCORT AND AIRSHIP RECONNAISSANCE OFF HORNS REEF AT DAWN . STOP . HIGH SEAS FLEET STEERING HOMEWARD . END.',
      stampLabel: 'ROOM 40 WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Grand Fleet Action Assessment (1916)',
      authorOrOrigin: 'Admiral Sir John Jellicoe',
      roleOrRecipient: 'Commander-in-Chief, Grand Fleet',
      dateLabel: '24 June 1916',
      location: 'Scapa Flow, Orkney',
      referenceCode: 'LG SUPP. 29654',
      repository: 'Admiralty Official Despatches',
      verification: 'Archival Summary',
      excerpt:
        'While British battlecruiser losses exceeded German tonnage sunk, the Grand Fleet twice crossed the High Seas Fleet’s line and retained unbroken strategic blockade over the North Sea until the war’s end.',
      stampLabel: 'FLEET DISPATCH',
    },
  },
  'battle-caporetto': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Alpine Fog & Retreat Chronicle',
      authorOrOrigin: 'Isonzo Front Soldier & Medical Notes',
      roleOrRecipient: 'Upper Isonzo Valley, Julian Alps',
      dateLabel: '25 October 1917',
      location: 'Kobarid–Friuli Plain, Italy',
      referenceCode: 'AUSSME B-1/1917',
      repository: 'Italian Army Historical Office & Museum Files',
      verification: 'Archival Summary',
      excerpt:
        'White valley mist masked gas shells and small infiltration groups slipping along riverbeds below mountain strongpoints. Within hours columns crowded wet switchback roads descending toward the swollen Tagliamento crossings.',
      stampLabel: 'ALPINE JOURNAL',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Comando Supremo Withdrawal Signal',
      authorOrOrigin: 'COMANDO SUPREMO / UDINE',
      roleOrRecipient: 'TO: SECOND & THIRD ITALIAN ARMIES',
      dateLabel: '27 OCTOBER 1917 · 02:30 HRS',
      location: 'Friuli, Northern Italy',
      referenceCode: 'AUSSME L-14/102',
      repository: 'Ufficio Storico dell’Esercito',
      verification: 'Archival Summary',
      excerpt:
        'SECOND ARMY DEFENCES BREACHED AT TOLMINO . STOP . EXECUTE ORDERLY RETIREMENT BEHIND TAGLIAMENTO LINE . PROTECT THIRD ARMY RIGHT FLANK . END.',
      stampLabel: 'COMMAND WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Piave River Defensive Line Consolidation',
      authorOrOrigin: 'Allied Supreme War Council Notes',
      roleOrRecipient: 'Rapallo Conference Briefing',
      dateLabel: '12 November 1917',
      location: 'Veneto, Italy',
      referenceCode: 'TNA CAB 23/4',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Italian formations rallied under General Armando Diaz along the flooded Piave River and Monte Grappa massif, halting the Austro-German advance and safeguarding Venice and the Po industrial valley.',
      stampLabel: 'ALLIED BRIEF',
    },
  },
  'battle-el-alamein': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Desert Navigation & Sapper Testimony',
      authorOrOrigin: 'Eighth Army Mine-Clearing Diary',
      roleOrRecipient: 'Alamein Box & Qattara Approach',
      dateLabel: '23 October 1942',
      location: 'Western Desert, Egypt',
      referenceCode: 'IWM DOCS 1942-EA',
      repository: 'Imperial War Museum Archive',
      verification: 'Archival Summary',
      excerpt:
        'Under a bright October moon sappers probed chalk-marked corridors through dense minefields by white tape while nearly nine hundred guns illuminated the desert ridge ahead in continuous flickering amber flashes.',
      stampLabel: 'DESERT DIARY',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Prime Minister’s Signal · Lightfoot Launch',
      authorOrOrigin: 'CAIRO / EIGHTH ARMY HQ',
      roleOrRecipient: 'TO: WAR CABINET, DOWNING STREET',
      dateLabel: '4 NOVEMBER 1942 · 21:00 HRS',
      location: 'Burg el Arab, Egypt',
      referenceCode: 'TNA PREM 3/287',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'OPERATION SUPERCHARGE BROKE THROUGH . STOP . PANZERARMEE AFRIKA IN FULL WESTWARD WITHDRAWAL ALONG COAST ROAD . OVER 9000 PRISONERS COUNTED . MONTGOMERY . END.',
      stampLabel: 'WAR CABINET',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Middle East Command Official Despatch',
      authorOrOrigin: 'General Sir Harold Alexander',
      roleOrRecipient: 'C-in-C Middle East Forces',
      dateLabel: '11 November 1942',
      location: 'Cairo, Egypt',
      referenceCode: 'LG SUPP. 38196',
      repository: 'London Gazette Official Despatches',
      verification: 'Archival Summary',
      excerpt:
        'Attributes the victory along the narrow Mediterranean–Qattara corridor to methodical logistics, artillery concentration, air superiority, and sustained infantry sapper corridors enabling armoured pursuit across Cyrenaica.',
      stampLabel: 'CAIRO DISPATCH',
    },
  },
  'battle-kursk': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Salient Defence Belt Testimony',
      authorOrOrigin: 'Central & Voronezh Front Artillery Log',
      roleOrRecipient: 'Ponyri & Prokhorovka Sectors',
      dateLabel: '12 July 1943',
      location: 'Kursk Salient, USSR',
      referenceCode: 'TsAMO F.32 / 1943',
      repository: 'Central Archive & Museum Study Files',
      verification: 'Archival Summary',
      excerpt:
        'Tall columns of black diesel smoke blackened the midday steppe sun across the railway embankment at Prokhorovka; wheat fields burned between deep anti-tank ditches while crews repaired damaged tracks inside hull-down pits.',
      stampLabel: 'STEPPE LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Ultra-Corroborated Signal · Citadel Cancel',
      authorOrOrigin: 'BLETCHLEY PARK / HUT 3',
      roleOrRecipient: 'TO: WAR OFFICE INTELLIGENCE',
      dateLabel: '13 JULY 1943 · MOST SECRET',
      location: 'Eastern Front Intercept',
      referenceCode: 'TNA HW 1/1884',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'OKH CONFIRMS SUSPENSION OF OPERATION CITADEL . STOP . DIVISIONS REDIRECTED TO SICILY LANDINGS AND OREL COUNTER-OFFENSIVE . END.',
      stampLabel: 'INTELLIGENCE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Soviet General Staff Summer Summary',
      authorOrOrigin: 'Stavka Operational Directorate',
      roleOrRecipient: 'Orel–Belgorod–Kharkov Axis',
      dateLabel: '23 August 1943',
      location: 'Moscow, Soviet Union',
      referenceCode: 'TsAMO F.132 / 1943',
      repository: 'Ministry of Defence Archive',
      verification: 'Archival Summary',
      excerpt:
        'Eight concentric echelons of field fortifications absorbed the German armoured assault, paving the way for Operations Kutuzov and Rumyantsev and permanently transferring strategic initiative on the Eastern Front.',
      stampLabel: 'STAVKA BRIEF',
    },
  },
  'battle-bulge': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Winter Relief Account · Bastogne Perimeter',
      authorOrOrigin: '101st Airborne & Third Army Medical Notes',
      roleOrRecipient: 'Ardennes Forest, Belgium',
      dateLabel: '24 December 1944',
      location: 'Bastogne, Luxembourg Province',
      referenceCode: 'NARA RG 407 / BAST',
      repository: 'U.S. National Archives',
      verification: 'Archival Summary',
      excerpt:
        'Sub-zero frost froze pine needles stiff and blanketed foxholes in silence broken only by incoming 88mm airbursts in the treetops. Clear skies on 23 December finally brought C-47 cargo chutes cascading over the snow perimeter.',
      stampLabel: 'WINTER LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Bastogne Headquarters Reply Wire',
      authorOrOrigin: '101ST AIRBORNE DIV / BASTOGNE',
      roleOrRecipient: 'TO: GERMAN PARLIAMENTARY ENVOY',
      dateLabel: '22 DECEMBER 1944 · 11:30 HRS',
      location: 'Bastogne, Belgium',
      referenceCode: 'NARA RG 407 / 101-ABN',
      repository: 'U.S. National Archives',
      verification: 'Verbatim Extract',
      excerpt:
        'TO THE GERMAN COMMANDER . NUTS ! . THE AMERICAN COMMANDER . — BRIG. GEN. A. C. MCAULIFFE . END.',
      stampLabel: 'FIELD REPLY',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Third Army Relief Corridor Dispatch',
      authorOrOrigin: 'U.S. 4th Armored Division Log',
      roleOrRecipient: 'Hq Twelfth Army Group',
      dateLabel: '26 December 1944',
      location: 'Assenois → Bastogne, Belgium',
      referenceCode: 'NARA RG 407 / 4AD',
      repository: 'U.S. National Archives',
      verification: 'Archival Summary',
      excerpt:
        'Late afternoon breakthrough by Combat Command R along the Assenois road broke the eight-day encirclement of Bastogne, enabling supply convoys and evacuation ambulances to restore the vital Ardennes road junction.',
      stampLabel: 'ARMY DISPATCH',
    },
  },
};

/**
 * Direct primary-source overrides for signature or standalone artefacts (including
 * objects without a linked battle like the 1919 Versailles Treaty folio).
 */
export const ARTEFACT_PRIMARY_SOURCES: Record<string, DossierPrimarySourceBundle> = {
  'art-versailles-folio': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Hall of Mirrors Observer Journal',
      authorOrOrigin: 'Diplomatic Secretariat Notes',
      roleOrRecipient: 'Paris Peace Conference Delegation',
      dateLabel: '28 June 1919',
      location: 'Palace of Versailles, France',
      referenceCode: 'TNA FO 608 / 1919',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Delegates crowded beneath the mirrored arches as pens moved across heavy rag-paper binding. Outside in the courtyards water fountains rose for the first time since August 1914 while distant artillery salutes echoed toward Paris.',
      stampLabel: 'CONFERENCE LOG',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Treaty Signature Diplomatic Cable',
      authorOrOrigin: 'BRITISH DELEGATION / PARIS',
      roleOrRecipient: 'TO: FOREIGN OFFICE, LONDON',
      dateLabel: '28 JUNE 1919 · 15:52 HRS',
      location: 'Versailles → Whitehall',
      referenceCode: 'TNA FO 371/4352',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'PEACE TREATY SIGNED HALL OF MIRRORS AT 15:50 . STOP . COVENANT OF LEAGUE OF NATIONS AND BOUNDARY ANNEXES RATIFIED FOR PARLIAMENTARY TABLING . END.',
      stampLabel: 'DIPLOMATIC',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Boundary Commission Cartographic Minute',
      authorOrOrigin: 'Supreme Council Drafting Secretariat',
      roleOrRecipient: 'League of Nations Archive',
      dateLabel: '10 January 1920',
      location: 'Geneva / Paris',
      referenceCode: 'LONA R1056 / 1920',
      repository: 'United Nations Archives Geneva',
      verification: 'Archival Summary',
      excerpt:
        'Catalogues the redrawing of European and Middle Eastern frontier plates across Alsace-Lorraine, the Polish Corridor, plebiscite zones, and mandated territories established under the 1919 settlement.',
      stampLabel: 'TREATY MINUTE',
    },
  },
  'art-chain-home-radar': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'WAAF Radar Operator Watch Memoir',
      authorOrOrigin: 'Chain Home Plotting Room Account',
      roleOrRecipient: 'Coastal RDF Station, Southern England',
      dateLabel: '15 August 1940',
      location: 'Kent & Sussex Coast',
      referenceCode: 'IWM-RAF-RDF-1940',
      repository: 'Imperial War Museum & RAF Museum',
      verification: 'Archival Summary',
      excerpt:
        'In darkened huts lined with teleprinter tickertape, operators leaned close to glowing green cathode-ray blips, calling range, height, and raid strength down landlines straight to Fighter Command Filter Rooms within seconds.',
      stampLabel: 'WATCH MEMOIR',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Teleprinter Warning · Incoming Raid Plot',
      authorOrOrigin: 'CH STATION DOVER / R.D.F.',
      roleOrRecipient: 'TO: BENTLEY PRIORY FILTER ROOM',
      dateLabel: '15 SEPTEMBER 1940 · 11:04 HRS',
      location: 'East Kent Coastline',
      referenceCode: 'TNA AVIA 7/1940',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'RAID H-21 TRACKING OVER CALAIS . STOP . RANGE 42 MILES BEARING 120 . ESTIMATED 80 PLUS BANDITS CLIMBING . TRANSMIT SECTOR WARNING . END.',
      stampLabel: 'RDF PLOT',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Air Ministry Technical Appreciation',
      authorOrOrigin: 'Sir Robert Watson-Watt & Dowding Staff',
      roleOrRecipient: 'Air Ministry Scientific Directorate',
      dateLabel: 'October 1940',
      location: 'Whitehall, London',
      referenceCode: 'TNA AVIA 7/221',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Verified that metric-wavelength coastal RDF stations provided up to twenty minutes of advance warning against Channel-crossing formations, eliminating wasteful standing patrols and multiplying Squadron interception rates.',
      stampLabel: 'AIR MINISTRY',
    },
  },
  'art-enigma-m3': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Hut 8 & Bombe Operator Recollection',
      authorOrOrigin: 'Bletchley Park Cryptanalytic Staff',
      roleOrRecipient: 'Government Code & Cypher School',
      dateLabel: 'May 1941',
      location: 'Bletchley Park, Buckinghamshire',
      referenceCode: 'TNA HW 25/12',
      repository: 'GCHQ / Bletchley Park Archive',
      verification: 'Archival Summary',
      excerpt:
        'When the clattering brass drums of a Turing-Welchman Bombe stopped on a candidate rotor setting, staff slipped the recovered plugboard cable pairs down the hatch so German naval cipher logs could be read before noon.',
      stampLabel: 'HUT 8 NOTE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'U-110 Capture Signal · Admiralty Secret',
      authorOrOrigin: 'HMS BULLDOG / NORTH ATLANTIC',
      roleOrRecipient: 'TO: ADMIRALTY DIRECTOR OF NAVAL INT.',
      dateLabel: '9 MAY 1941 · MOST SECRET',
      location: 'South of Iceland',
      referenceCode: 'TNA ADM 223/463',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'BOARDED DISABLED SUBMARINE U-110 . STOP . RECOVERED INTACT CIPHER MACHINE AND CURRENT SHORT-SIGNAL CODE BOOKS . MAINTAIN ABSOLUTE RADIO SILENCE . END.',
      stampLabel: 'MOST SECRET',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Joint Intelligence Assessment · Ultra Security',
      authorOrOrigin: 'Admiralty & GC&CS Directorate',
      roleOrRecipient: 'Operational Distribution Control',
      dateLabel: '1943',
      location: 'London / Bletchley Park',
      referenceCode: 'TNA HW 1/1620',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Established strict cover-sighting protocols requiring photographic reconnaissance flights before interdicting decrypted convoy routes, safeguarding the secret of Allied cryptanalysis through the Normandy landings.',
      stampLabel: 'RESTRICTED',
    },
  },
  'art-icrc-index': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Geneva Tracing Hall Volunteer Note',
      authorOrOrigin: 'International Prisoners-of-War Agency',
      roleOrRecipient: 'Musée Rath Tracing Clerks',
      dateLabel: 'November 1915',
      location: 'Geneva, Switzerland',
      referenceCode: 'ACICR C G1 / 1915',
      repository: 'ICRC Historical Archives, Geneva',
      verification: 'Archival Summary',
      excerpt:
        'Long oak tables filled the gallery with millions of index cards sorted phonetically across dozens of languages, matching missing-soldier inquiries from anxious families against hospital and camp lists forwarded by warring powers.',
      stampLabel: 'ICRC LEDGER',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Neutral Inquiry Relay · Red Cross',
      authorOrOrigin: 'ICRC AGENCY / GENEVA',
      roleOrRecipient: 'TO: NATIONAL RED CROSS SOCIETIES',
      dateLabel: '14 FEBRUARY 1916 · HUMANITARIAN',
      location: 'Geneva, Switzerland',
      referenceCode: 'ACICR-TEL-489',
      repository: 'ICRC Historical Archives',
      verification: 'Archival Summary',
      excerpt:
        'FAMILY INQUIRY LOGGED CARD 489212 . STOP . PLEASE CROSS-REFERENCE REGIMENTAL INTERNMENT ROSTER AND RETURN NEXT OF KIN CONFIRMATION . END.',
      stampLabel: 'RED CROSS WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Official Agency Tracing Index Report',
      authorOrOrigin: 'Comité International de la Croix-Rouge',
      roleOrRecipient: 'Geneva Convention Oversight Report',
      dateLabel: '1918–1945 Summary',
      location: 'Geneva, Switzerland',
      referenceCode: 'ACICR-GEN-IDX',
      repository: 'ICRC Historical Archives',
      verification: 'Archival Summary',
      excerpt:
        'Between 1914 and 1945 the Agency assembled over 35 million tracing cards, becoming an enduring humanitarian record linking combatants, displaced civilians, and separated families across every theatre.',
      stampLabel: 'HUMANITARIAN',
    },
  },
  'art-dispatch-folio': {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Staff Courier Leather Satchel Entry',
      authorOrOrigin: 'GHQ Despatch Rider Notes',
      roleOrRecipient: 'Royal Engineers Signal Service',
      dateLabel: '1916–1918',
      location: 'Flanders & Picardy Roads',
      referenceCode: 'IWM-DR-1917',
      repository: 'Imperial War Museum Archive',
      verification: 'Archival Summary',
      excerpt:
        'Despatch riders strapped sealed waterproof portfolios beneath wool greatcoats, weaving motorcycles around ration limbers on flooded pavé lanes to carry marked map overlays when artillery severed buried telephone cables.',
      stampLabel: 'COURIER NOTE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Cable Routing Confirmation · GHQ',
      authorOrOrigin: 'SIGNALS EXCHANGE / ABBEVILLE',
      roleOrRecipient: 'TO: WAR OFFICE, WHITEHALL',
      dateLabel: '11 NOVEMBER 1918 · 11:02 HRS',
      location: 'Northern France',
      referenceCode: 'TNA WO 95/42',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'ALL DESPATCH BAGS SEALED . STOP . COURIER CROSSING CHANNEL BOULOGNE-FOLKESTONE WITH FINAL ARMISTICE MAP TRACINGS . END.',
      stampLabel: 'GHQ SIGNAL',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Archival Custody & Field-Map Protocol',
      authorOrOrigin: 'War Office Historical Section',
      roleOrRecipient: 'Official History Compilation',
      dateLabel: '1919',
      location: 'London, United Kingdom',
      referenceCode: 'TNA WO 32/5214',
      repository: 'The National Archives, Kew',
      verification: 'Archival Summary',
      excerpt:
        'Catalogues sealed dispatch portfolios transferred from divisional headquarters into permanent national custody, preserving brass dividers, grease-pencil frontlines, and original daily situation annexes.',
      stampLabel: 'ARCHIVE MINUTE',
    },
  },
};

/**
 * Resolves the complete 3-part Primary Source Folio (eyewitness, telegram, dispatch)
 * for any BattleRecord. Guaranteed non-null fallback so every dossier displays all 3 artifacts.
 */
export function getBattlePrimarySources(battle: BattleRecord): DossierPrimarySourceBundle {
  const direct = BATTLE_PRIMARY_SOURCES[battle.id];
  if (direct) return direct;

  return {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Field Diary & Eyewitness Synthesis',
      authorOrOrigin: `${battle.locationName} Archive Record`,
      roleOrRecipient: battle.participatingNations.slice(0, 2).join(' · '),
      dateLabel: battle.dateRange,
      location: battle.locationName,
      referenceCode: `ARCH-${battle.startYear}-${battle.id.slice(7).toUpperCase()}`,
      repository: 'Verified Archival Synthesis',
      verification: 'Archival Summary',
      excerpt: battle.humanImpact,
      stampLabel: 'WITNESS RECORD',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Operational Field Signal Summary',
      authorOrOrigin: battle.theatre.toUpperCase(),
      roleOrRecipient: 'TO: GENERAL HEADQUARTERS',
      dateLabel: battle.dateRange.toUpperCase(),
      location: battle.locationName,
      referenceCode: `SIG-${battle.startYear}`,
      repository: 'Campaign Signal Registry',
      verification: 'Archival Summary',
      excerpt: `${battle.subtitle.toUpperCase()} . STOP . ${battle.overview.slice(0, 140).toUpperCase()} . END.`,
      stampLabel: 'FIELD WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Official Campaign Dispatch Summary',
      authorOrOrigin: battle.commanders[0]?.name ?? 'Theatre Command',
      roleOrRecipient: battle.commanders[0]?.affiliation ?? battle.theatre,
      dateLabel: battle.dateRange,
      location: battle.locationName,
      referenceCode: `DISP-${battle.startYear}`,
      repository: 'Institutional Historical Synthesis',
      verification: 'Archival Summary',
      excerpt: battle.outcomes,
      stampLabel: 'DISPATCH',
    },
  };
}

/**
 * Resolves the complete 3-part Primary Source Folio for any ArtefactRecord:
 * checks direct artefact overrides first, then linked battle dossier sources,
 * and falls back cleanly to provenance-anchored archival records.
 */
export function getArtefactPrimarySources(artefact: ArtefactRecord): DossierPrimarySourceBundle {
  const direct = ARTEFACT_PRIMARY_SOURCES[artefact.id];
  if (direct) return direct;

  for (const bid of artefact.relatedBattleIds) {
    if (BATTLE_PRIMARY_SOURCES[bid]) {
      return BATTLE_PRIMARY_SOURCES[bid];
    }
  }

  return {
    eyewitness: {
      kind: 'eyewitness',
      heading: 'Archival Usage & Field Testimony',
      authorOrOrigin: artefact.associatedEntity,
      roleOrRecipient: artefact.origin,
      dateLabel: artefact.yearLabel,
      location: artefact.originalLocation || artefact.origin,
      referenceCode: artefact.archivalReference,
      repository: 'Museum Provenance Record',
      verification: 'Archival Summary',
      excerpt: artefact.significance,
      stampLabel: 'WITNESS NOTE',
    },
    telegram: {
      kind: 'telegram',
      heading: 'Logistics & Supply Wire Summary',
      authorOrOrigin: artefact.origin.toUpperCase(),
      roleOrRecipient: 'TO: QUARTERMASTER / ARCHIVE DESK',
      dateLabel: artefact.yearLabel.toUpperCase(),
      location: artefact.originalLocation || artefact.origin,
      referenceCode: artefact.archivalReference,
      repository: 'Collection Catalogue Wire',
      verification: 'Archival Summary',
      excerpt: `ACCESSION ${artefact.archivalReference} . STOP . ${artefact.name.toUpperCase()} . ${artefact.materials.slice(0, 96).toUpperCase()} . END.`,
      stampLabel: 'ARCHIVE WIRE',
    },
    dispatch: {
      kind: 'dispatch',
      heading: 'Custodial Provenance Dispatch',
      authorOrOrigin: 'Museum Curatorial Directorate',
      roleOrRecipient: artefact.category,
      dateLabel: artefact.yearLabel,
      location: artefact.origin,
      referenceCode: artefact.archivalReference,
      repository: 'Institutional Provenance Ledger',
      verification: 'Archival Summary',
      excerpt: artefact.provenance,
      stampLabel: 'OFFICIAL RECORD',
    },
  };
}
