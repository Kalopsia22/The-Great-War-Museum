import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  ARCHIVAL_QUIZ_QUESTIONS,
  QUIZ_BADGES,
  QUIZ_STORAGE_KEY,
  computeQuizScoreSummary,
  createInitialQuizState,
  recordQuizAnswer,
  type QuizProgressState,
} from '../../utils/archivalQuiz';

interface ArchivalQuizModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate?: (route: string) => void;
}

function loadQuizProgress(): QuizProgressState {
  if (typeof window === 'undefined') return createInitialQuizState();
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return createInitialQuizState();
    const parsed = JSON.parse(raw) as Partial<QuizProgressState>;
    return {
      answeredIds: Array.isArray(parsed.answeredIds) ? parsed.answeredIds : [],
      correctIds: Array.isArray(parsed.correctIds) ? parsed.correctIds : [],
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
      lastPlayedIso: typeof parsed.lastPlayedIso === 'string' ? parsed.lastPlayedIso : null,
    };
  } catch {
    return createInitialQuizState();
  }
}

export function ArchivalQuizModal({ open, onClose, onNavigate }: ArchivalQuizModalProps) {
  const [progress, setProgress] = useState<QuizProgressState>(loadQuizProgress);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* ignore quota errors */
    }
  }, [progress]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = ARCHIVAL_QUIZ_QUESTIONS[questionIdx] ?? ARCHIVAL_QUIZ_QUESTIONS[0];
  const summary = computeQuizScoreSummary(progress);
  const isAnswered = selectedOpt !== null;
  const isCorrect = selectedOpt === q.correctIndex;

  const handleSelectOption = (idx: number) => {
    if (isAnswered) return;
    setSelectedOpt(idx);
    setProgress((prev) => recordQuizAnswer(prev, q.id, idx === q.correctIndex));
  };

  const handleNext = () => {
    setSelectedOpt(null);
    setQuestionIdx((prev) => (prev + 1) % ARCHIVAL_QUIZ_QUESTIONS.length);
  };

  const handleReset = () => {
    const fresh = createInitialQuizState();
    setProgress(fresh);
    setQuestionIdx(0);
    setSelectedOpt(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Archival History Quiz and Collector Badges"
      data-testid="archival-quiz-modal"
      className="fixed inset-0 z-[72] bg-[#0B0B0B]/55 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[980px] max-h-[92vh] bg-[#FFFFFF] border border-[#0B0B0B] text-[#0B0B0B] flex flex-col overflow-hidden shadow-[0_28px_80px_rgba(11,11,11,0.28)] font-journal-sans">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-[#3D6EF2] z-10" />

        {/* Header */}
        <header className="px-5 sm:px-7 py-4 border-b border-[#0B0B0B] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#FFFFFF]">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              Visitor Challenge · 1914–1945 · Local Collector Progress
            </p>
            <h2 className="font-journal-display text-2xl sm:text-3xl leading-[1.08] text-[#0B0B0B] mt-0.5">
              Archival Quiz &amp; Collector Badges
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="quiz-reset-btn"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC] text-[10px] uppercase tracking-[0.12em] font-medium cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              data-uiverse-raw="true"
              data-testid="quiz-close-btn"
              onClick={onClose}
              aria-label="Close archival quiz"
              className="w-9 h-9 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* Score Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#0B0B0B] divide-y sm:divide-y-0 sm:divide-x divide-[#0B0B0B]">
            <div className="p-3">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#555555]">Correct</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5 text-[#0B0B0B]">
                {summary.correct} / {summary.totalQuestions}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#555555]">Accuracy</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5 text-[#3D6EF2]">
                {summary.accuracyPct}%
              </p>
            </div>
            <div className="p-3">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#555555]">Best Streak</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5 text-[#0B0B0B]">
                {progress.bestStreak}
              </p>
            </div>
            <div className="p-3">
              <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#555555]">Badges</p>
              <p className="text-xl font-semibold tabular-nums mt-0.5 text-[#3D6EF2]">
                {progress.unlockedBadgeIds.length} / {QUIZ_BADGES.length}
              </p>
            </div>
          </div>

          {/* Question Selector Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ARCHIVAL_QUIZ_QUESTIONS.map((item, idx) => {
              const active = idx === questionIdx;
              const solved = progress.correctIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    setQuestionIdx(idx);
                    setSelectedOpt(null);
                  }}
                  className={`px-3 py-1.5 border text-[10.5px] uppercase tracking-[0.12em] font-semibold tabular-nums cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                      : solved
                      ? 'bg-[#F6F8FC] border-[#3D6EF2] text-[#3D6EF2]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#555555] hover:border-[#0B0B0B] hover:text-[#0B0B0B]'
                  }`}
                >
                  Q{String(idx + 1).padStart(2, '0')}
                </button>
              );
            })}
          </div>

          {/* Active Question Card */}
          <section className="border border-[#0B0B0B] p-5 sm:p-6 space-y-5 bg-[#FFFFFF]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em]">
              <span className="text-[#3D6EF2] font-semibold">
                {q.era === 'ww1' ? 'First World War' : 'Second World War'} · {q.category}
              </span>
              <span className="text-[#555555] tabular-nums">
                Question {questionIdx + 1} of {ARCHIVAL_QUIZ_QUESTIONS.length}
              </span>
            </div>

            <h3 className="font-journal-display text-2xl sm:text-[28px] leading-[1.18] text-[#0B0B0B]">
              {q.question}
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              {q.options.map((opt, idx) => {
                const picked = selectedOpt === idx;
                const rightChoice = idx === q.correctIndex;
                let style =
                  'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#0B0B0B] hover:border-[#3D6EF2] hover:bg-[#F6F8FC]';
                if (isAnswered) {
                  if (rightChoice) {
                    style = 'bg-[#F0F5FF] border-[#3D6EF2] text-[#0B0B0B] font-medium';
                  } else if (picked) {
                    style = 'bg-[#FEF2F2] border-[#991B1B] text-[#7F1D1D]';
                  } else {
                    style = 'bg-[#FAFAFA] border-[#0B0B0B]/15 text-[#777777]';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    data-uiverse-raw="true"
                    data-testid={`quiz-option-${idx}`}
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left px-4 py-3 border text-[13.5px] leading-snug flex items-start gap-3 transition-colors cursor-pointer disabled:cursor-default ${style}`}
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#3D6EF2] tabular-nums shrink-0 mt-0.5">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {isAnswered && rightChoice && (
                      <CheckCircle2 className="w-4 h-4 text-[#3D6EF2] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    {isAnswered && picked && !rightChoice && (
                      <XCircle className="w-4 h-4 text-[#991B1B] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="border-l-2 border-[#3D6EF2] bg-[#F6F8FC] px-4 py-3.5 space-y-2">
                <p className="text-[10.5px] uppercase tracking-[0.16em] font-semibold text-[#3D6EF2]">
                  {isCorrect ? 'Correct Archival Record' : 'Historical Reference'}
                </p>
                <p className="font-archival-serif text-[16px] text-[#0B0B0B] leading-relaxed">
                  {q.explanation}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[10.5px] uppercase tracking-[0.1em] text-[#555555]">
                    Source: {q.citationLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    {q.relatedRoute && onNavigate && (
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          onClose();
                          onNavigate(q.relatedRoute!);
                        }}
                        className="px-3 py-1.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                      >
                        Open Archive
                      </button>
                    )}
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="quiz-next-btn"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer transition-colors"
                    >
                      <span>Next Question</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Collector Badges Grid */}
          <section className="space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] font-semibold">
              Collector Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {QUIZ_BADGES.map((badge) => {
                const unlocked = progress.unlockedBadgeIds.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    data-testid={`quiz-badge-${badge.id}`}
                    className={`border p-3.5 space-y-1.5 ${
                      unlocked
                        ? 'border-[#3D6EF2] bg-[#F6F8FC]'
                        : 'border-[#0B0B0B]/20 bg-[#FAFAFA] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Award
                        className={`w-4 h-4 ${unlocked ? 'text-[#3D6EF2]' : 'text-[#888888]'}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-[9px] uppercase tracking-[0.14em] font-semibold ${
                          unlocked ? 'text-[#3D6EF2]' : 'text-[#777777]'
                        }`}
                      >
                        {unlocked ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <p className="text-[12.5px] font-semibold text-[#0B0B0B]">{badge.title}</p>
                    <p className="text-[11px] text-[#555555] leading-snug">{badge.requirementLabel}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
