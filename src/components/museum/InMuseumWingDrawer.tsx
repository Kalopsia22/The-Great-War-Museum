import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Compass, Film, History, X } from 'lucide-react';
import { TheatreGeoMap } from '../atlas/TheatreGeoMap';
import { ArchivalImage } from '../ArchivalImage';
import { TIMELINE_EVENTS } from '../../data/timelineAndPeople';
import { DOCUMENTARY_FILMS } from '../../data/museumAndArchive';
import type { MuseumWingId } from './R3FRotundaScene';

interface InMuseumWingDrawerProps {
  activeWing: MuseumWingId | null;
  onSelectWing: (wing: MuseumWingId) => void;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

const TIMELINE_QUICK_YEARS = [1914, 1916, 1918, 1939, 1942, 1944, 1945];

export function InMuseumWingDrawer({
  activeWing,
  onSelectWing,
  onClose,
  onNavigate,
}: InMuseumWingDrawerProps) {
  const [atlasYear, setAtlasYear] = useState(1944);
  const [timelineYear, setTimelineYear] = useState(1916);
  const [selectedFilmId, setSelectedFilmId] = useState(DOCUMENTARY_FILMS[0]?.id ?? '');

  useEffect(() => {
    if (!activeWing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWing, onClose]);

  const yearEvents = TIMELINE_EVENTS.filter((e) => e.year === timelineYear).slice(0, 4);
  const activeFilm =
    DOCUMENTARY_FILMS.find((f) => f.id === selectedFilmId) ?? DOCUMENTARY_FILMS[0];

  return (
    <AnimatePresence>
      {activeWing && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Adjoining Museum Wing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-[#0B0B0B]/78 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-journal-sans"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 sm:p-8 my-auto"
          >
            {/* Header & Wing Switcher */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#0B0B0B]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium">
                  Connected Architectural Chamber &nbsp;·&nbsp; Memorial Rotunda
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'atlas' as const, label: 'Cartographic Atlas Wing', icon: Compass },
                    { id: 'timeline' as const, label: 'Chronological Corridor', icon: History },
                    { id: 'films' as const, label: 'Screening Auditorium', icon: Film },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = tab.id === activeWing;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => onSelectWing(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] border transition-colors rounded-none cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-medium'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#3D6EF2]'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${active ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`}
                          aria-hidden="true"
                        />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={onClose}
                aria-label="Return to 3D Rotunda"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#0B0B0B] text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors rounded-none cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Return to Rotunda</span>
              </button>
            </div>

            {/* Active Wing Chamber Content */}
            <div className="mt-6">
              {activeWing === 'atlas' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <h2 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B]">
                        Cartographic Atlas Wing (1914–1945)
                      </h2>
                      <p className="font-archival-serif text-lg text-[#3F3F3F] mt-1">
                        Inspect shifting frontlines, maritime convoys, and documented engagements directly from the rotunda compass pedestal.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        onClose();
                        onNavigate(`/atlas?year=${atlasYear}`);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
                    >
                      <span>Open Full 10-Layer Atlas</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="border border-[#0B0B0B]">
                    <TheatreGeoMap
                      year={atlasYear}
                      onChangeYear={setAtlasYear}
                      onOpenAtlas={(yr) => {
                        onClose();
                        onNavigate(`/atlas?year=${yr}`);
                      }}
                      onSelectBattle={(bid) => {
                        onClose();
                        onNavigate(`/battles/${bid}`);
                      }}
                    />
                  </div>
                </div>
              )}

              {activeWing === 'timeline' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <h2 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B]">
                        Chronological Corridor (1914–1945)
                      </h2>
                      <p className="font-archival-serif text-lg text-[#3F3F3F] mt-1">
                        Walk the diplomatic, tactical, and civilian milestones across both global conflicts.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        onClose();
                        onNavigate('/timeline');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
                    >
                      <span>Open Full Timeline</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#0B0B0B]/15">
                    {TIMELINE_QUICK_YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => setTimelineYear(yr)}
                        className={`px-4 py-2 text-[12px] tabular-nums border transition-colors rounded-none cursor-pointer shrink-0 ${
                          timelineYear === yr
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B] font-medium'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/25 hover:border-[#3D6EF2]'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#0B0B0B]">
                    {yearEvents.map((ev) => (
                      <article
                        key={ev.id}
                        className="bg-[#FFFFFF] border-r border-b border-[#0B0B0B] p-5 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2]">
                            <span className="font-medium">{ev.dateLabel}</span>
                            <span className="text-[#666666]">{ev.theatre}</span>
                          </div>
                          <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B] mt-1.5 leading-snug">
                            {ev.title}
                          </h3>
                          <p className="font-archival-serif text-[16px] text-[#3F3F3F] leading-relaxed mt-2">
                            {ev.summary}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#0B0B0B]/15 flex items-center gap-5 text-[11px] uppercase tracking-[0.14em]">
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              onClose();
                              onNavigate(`/timeline?event=${ev.id}`);
                            }}
                            className="text-[#0B0B0B] hover:text-[#3D6EF2] font-medium border-b border-[#0B0B0B] hover:border-[#3D6EF2] pb-0.5 cursor-pointer"
                          >
                            Examine Event
                          </button>
                          <button
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => {
                              setAtlasYear(ev.year);
                              onSelectWing('atlas');
                            }}
                            className="text-[#3D6EF2] hover:text-[#0B0B0B] cursor-pointer"
                          >
                            View on Atlas →
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeWing === 'films' && activeFilm && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <h2 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#0B0B0B]">
                        Documentary Auditorium
                      </h2>
                      <p className="font-archival-serif text-lg text-[#3F3F3F] mt-1">
                        Synchronised campaign map studies, chaptered historical commentary, and accessible transcripts.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        onClose();
                        onNavigate('/films');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
                    >
                      <span>Open Screening Hall</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5 border-t border-l border-[#0B0B0B]">
                      {DOCUMENTARY_FILMS.map((film) => {
                        const selected = film.id === activeFilm.id;
                        return (
                          <button
                            key={film.id}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => setSelectedFilmId(film.id)}
                            className={`w-full text-left p-4 border-r border-b border-[#0B0B0B] transition-colors rounded-none cursor-pointer ${
                              selected
                                ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                            }`}
                          >
                            <div className={`text-[10px] uppercase tracking-[0.14em] ${selected ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`}>
                              {film.dateSpan} · {film.runtimeLabel}
                            </div>
                            <div className="font-journal-display text-xl font-normal mt-1 leading-snug">
                              {film.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="lg:col-span-7 bg-[#F7F7F5] border border-[#0B0B0B] p-5 space-y-4">
                      <ArchivalImage
                        assetKey={activeFilm.imageKey || 'museumAuditorium'}
                        aspectClass="aspect-[16/9]"
                        frameClassName="border border-[#0B0B0B] rounded-none"
                        captionOverride={`${activeFilm.title} — Documentary Screening Hall`}
                      />
                      <h3 className="font-journal-display text-3xl font-normal text-[#0B0B0B]">
                        {activeFilm.title}
                      </h3>
                      <p className="font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                        {activeFilm.synopsis}
                      </p>
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          onClose();
                          onNavigate('/films');
                        }}
                        className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#0B0B0B] border-b border-[#0B0B0B] hover:text-[#3D6EF2] hover:border-[#3D6EF2] pb-0.5 font-medium cursor-pointer"
                      >
                        <span>Begin Interactive Screening &amp; Transcript</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
