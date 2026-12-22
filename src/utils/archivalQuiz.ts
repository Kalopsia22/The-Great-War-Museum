export interface QuizQuestion {
  id: string;
  era: 'ww1' | 'ww2';
  category: string;
  question: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
  citationLabel: string;
  relatedRoute?: string;
}

export interface QuizBadge {
  id: string;
  title: string;
  requirementLabel: string;
  minCorrect: number;
  minStreak?: number;
}

export interface QuizProgressState {
  answeredIds: string[];
  correctIds: string[];
  bestStreak: number;
  currentStreak: number;
  unlockedBadgeIds: string[];
  lastPlayedIso: string | null;
}

export const QUIZ_STORAGE_KEY = 'gwm_archival_quiz_progress_v1';

export const ARCHIVAL_QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'q-brodie-1915',
    era: 'ww1',
    category: 'Equipment & Metallurgy',
    question: 'Why was the British Mk I Brodie steel helmet stamped with a wide, shallow brim?',
    options: [
      'To deflect overhead shrapnel and falling trench debris away from the shoulders',
      'To function as a buoyant flotation collar during amphibious landings',
      'To house an integrated binocular periscope mount inside the rim',
      'To insulate soldiers against sub-zero Arctic night patrols',
    ],
    correctIndex: 0,
    explanation:
      'Designed in 1915 by John Leopold Brodie, the wide Hadfield manganese-steel brim shielded troops standing in trenches from plunging airburst shrapnel fragments.',
    citationLabel: 'Imperial War Museums · Mk I Pattern Record',
    relatedRoute: '/ww1',
  },
  {
    id: 'q-somme-1916',
    era: 'ww1',
    category: 'Western Front Campaigns',
    question: 'What tactical innovation first saw combat in September 1916 during the Battle of the Somme?',
    options: [
      'Tracked armoured tanks (Mark I) crossing barbed wire and shell craters',
      'Long-range jet interceptors supporting daytime bombers',
      'Laser-guided artillery rangefinders mounted on biplanes',
      'Submarine-launched ballistic bombardment rockets',
    ],
    correctIndex: 0,
    explanation:
      'At Flers–Courcelette on 15 September 1916, British Mark I tanks made their debut in warfare, reshaping infantry-armour doctrine for the remainder of the conflict.',
    citationLabel: 'The National Archives · WO 95 War Diaries',
    relatedRoute: '/battles',
  },
  {
    id: 'q-verdun-1916',
    era: 'ww1',
    category: 'Logistics & Endurance',
    question: 'Which road served as the vital French supply artery sustaining Verdun throughout 1916?',
    options: [
      'La Voie Sacrée (Bar-le-Duc to Verdun)',
      'The Burma Road',
      'The Red Ball Express',
      'The Appian Military Highway',
    ],
    correctIndex: 0,
    explanation:
      'Known as La Voie Sacrée ("The Sacred Way"), a single 75-kilometre road carried roughly 3,900 trucks daily at peak intensity, keeping Verdun supplied for ten months.',
    citationLabel: 'Service Historique de la Défense · Verdun Sector',
    relatedRoute: '/timeline',
  },
  {
    id: 'q-enigma-m3',
    era: 'ww2',
    category: 'Signals & Cryptanalysis',
    question: 'What mechanical element on the Enigma M3 machine dramatically multiplied its possible cipher settings?',
    options: [
      'Interchangeable stepped rotors combined with a front plugboard (Steckerbrett)',
      'A hydraulic punch-card drum driven by compressed air',
      'Dual vacuum-tube television oscillators tuned to ship radar',
      'A hand-wound gramophone disc storing daily morse phrases',
    ],
    correctIndex: 0,
    explanation:
      'Rotating scrambler wheels paired with letter-swapping cables on the Steckerbrett generated trillions of daily settings, which Allied codebreakers at Bletchley Park systematically attacked using Bombe machines.',
    citationLabel: 'Bletchley Park Archive · Enigma M3 Survey',
    relatedRoute: '/ww2',
  },
  {
    id: 'q-stalingrad-1942',
    era: 'ww2',
    category: 'Eastern Front Campaigns',
    question: 'Which Soviet double-envelopment counteroffensive encircled the German Sixth Army at Stalingrad in November 1942?',
    options: [
      'Operation Uranus',
      'Operation Overlord',
      'Operation Market Garden',
      'Operation Torch',
    ],
    correctIndex: 0,
    explanation:
      'Launched on 19 November 1942, Operation Uranus broke through Axis flank sectors north and south of Stalingrad, linking up at Kalach within four days.',
    citationLabel: 'Das Bundesarchiv · Eastern Front Ledger',
    relatedRoute: '/statistics',
  },
  {
    id: 'q-midway-1942',
    era: 'ww2',
    category: 'Naval & Air Power',
    question: 'Why is the Battle of Midway (June 1942) regarded as a decisive naval turning point in the Pacific?',
    options: [
      'Japan lost four fleet aircraft carriers along with irreplaceable veteran aircrews',
      'It marked the first crossing of the Rhine by allied airborne divisions',
      'It closed the Atlantic shipping corridor to German submarines permanently',
      'It introduced steel dreadnought battleships to European waters',
    ],
    correctIndex: 0,
    explanation:
      'Breaking Japanese naval code JN-25 enabled US carrier dive-bombers to sink Akagi, Kaga, Soryu, and Hiryu within hours, shifting strategic initiative across the Pacific.',
    citationLabel: 'US Naval History & Heritage Command · Midway File',
    relatedRoute: '/battles',
  },
  {
    id: 'q-normandy-1944',
    era: 'ww2',
    category: 'Amphibious Logistics',
    question: 'How did Allied engineers supply heavy vehicles and fuel across Normandy beaches before capturing a major deep-water port?',
    options: [
      'Prefabricated floating Mulberry harbours towed across the English Channel',
      'A permanent steel suspension bridge spanning the Strait of Dover',
      'Submarine freighters docking directly inside river estuaries',
      'Daily heavy glider landings carrying bulk diesel tanks',
    ],
    correctIndex: 0,
    explanation:
      'Mulberry harbours — built from concrete Phoenix caissons and floating Whale roadways — allowed hundreds of thousands of tons of supplies to land immediately after D-Day.',
    citationLabel: 'Imperial War Museums · Overlord Engineering Record',
    relatedRoute: '/atlas',
  },
  {
    id: 'q-armistice-1918',
    era: 'ww1',
    category: 'Diplomacy & Peace',
    question: 'Where was the First World War Armistice signed on 11 November 1918?',
    options: [
      'A railway carriage in the Forest of Compiègne, France',
      'The Hall of Mirrors at the Palace of Versailles',
      'The Reichstag building in Berlin',
      'A British battleship anchored in Scapa Flow',
    ],
    correctIndex: 0,
    explanation:
      'While the later peace treaty was signed at Versailles in June 1919, the ceasefire itself took effect at 11:00 a.m. after being signed inside Marshal Foch’s railway carriage at Compiègne.',
    citationLabel: 'Library of Congress · 1918 Armistice Dispatch',
    relatedRoute: '/timeline',
  },
];

export const QUIZ_BADGES: readonly QuizBadge[] = [
  {
    id: 'badge-observer',
    title: 'Gallery Observer',
    requirementLabel: 'Answer 2 questions correctly',
    minCorrect: 2,
  },
  {
    id: 'badge-archivist',
    title: 'Junior Archivist',
    requirementLabel: 'Answer 4 questions correctly',
    minCorrect: 4,
  },
  {
    id: 'badge-streak',
    title: 'Sharpshooter Scholar',
    requirementLabel: 'Reach a streak of 3 correct in a row',
    minCorrect: 3,
    minStreak: 3,
  },
  {
    id: 'badge-curator',
    title: 'Chief Curator',
    requirementLabel: 'Answer all 8 questions correctly',
    minCorrect: 8,
  },
];

export function createInitialQuizState(): QuizProgressState {
  return {
    answeredIds: [],
    correctIds: [],
    bestStreak: 0,
    currentStreak: 0,
    unlockedBadgeIds: [],
    lastPlayedIso: null,
  };
}

export function resolveUnlockedBadges(state: Pick<QuizProgressState, 'correctIds' | 'bestStreak'>): string[] {
  const correctCount = state.correctIds.length;
  return QUIZ_BADGES.filter((b) => {
    const meetsCorrect = correctCount >= b.minCorrect;
    const meetsStreak = b.minStreak == null || state.bestStreak >= b.minStreak;
    return meetsCorrect && meetsStreak;
  }).map((b) => b.id);
}

export function recordQuizAnswer(
  prev: QuizProgressState,
  questionId: string,
  isCorrect: boolean,
  nowIso = new Date().toISOString()
): QuizProgressState {
  const answeredIds = prev.answeredIds.includes(questionId)
    ? prev.answeredIds
    : [...prev.answeredIds, questionId];
  const alreadyCorrect = prev.correctIds.includes(questionId);
  const correctIds =
    isCorrect && !alreadyCorrect ? [...prev.correctIds, questionId] : prev.correctIds;

  const currentStreak = isCorrect ? prev.currentStreak + 1 : 0;
  const bestStreak = Math.max(prev.bestStreak, currentStreak);

  const unlockedBadgeIds = resolveUnlockedBadges({ correctIds, bestStreak });
  const mergedBadges = Array.from(new Set([...prev.unlockedBadgeIds, ...unlockedBadgeIds]));

  return {
    answeredIds,
    correctIds,
    currentStreak,
    bestStreak,
    unlockedBadgeIds: mergedBadges,
    lastPlayedIso: nowIso,
  };
}

export function computeQuizScoreSummary(state: QuizProgressState, totalQuestions = ARCHIVAL_QUIZ_QUESTIONS.length) {
  const answered = state.answeredIds.length;
  const correct = state.correctIds.length;
  const accuracyPct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
  const completionPct = totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0;
  return { answered, correct, totalQuestions, accuracyPct, completionPct };
}
