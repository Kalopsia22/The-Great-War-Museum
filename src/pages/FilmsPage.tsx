import { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Subtitles,
  FileText,
  Compass,
  Shield,
  VolumeX,
} from 'lucide-react';
import { DOCUMENTARY_FILMS } from '../data/museumAndArchive';
import { CURATORIAL_MEDIA } from '../data/media';
import { SOURCE_MAP } from '../data/sources';
import { useArchiveRouter } from '../context/RouterContext';
import type { DocumentaryFilm } from '../data/types';

export function FilmsPage() {
  const { navigate, reducedMotion } = useArchiveRouter();
  const [selectedFilmId, setSelectedFilmId] = useState<string>(DOCUMENTARY_FILMS[0].id);
  const [chapterIndex, setChapterIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [chapterProgressSec, setChapterProgressSec] = useState<number>(0);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [showTranscript, setShowTranscript] = useState<boolean>(true);

  const activeFilm: DocumentaryFilm = useMemo(
    () => DOCUMENTARY_FILMS.find((f) => f.id === selectedFilmId) ?? DOCUMENTARY_FILMS[0],
    [selectedFilmId]
  );

  const activeChapter = activeFilm.chapters[chapterIndex] ?? activeFilm.chapters[0];
  const mediaAsset = CURATORIAL_MEDIA[activeFilm.imageKey] ?? CURATORIAL_MEDIA.heroAtrium;

  const selectFilm = (filmId: string) => {
    setSelectedFilmId(filmId);
    setChapterIndex(0);
    setChapterProgressSec(0);
    setIsPlaying(false);
  };

  const selectChapter = (idx: number) => {
    setChapterIndex(idx);
    setChapterProgressSec(0);
  };

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setChapterProgressSec((prev) => {
        const next = prev + 0.5;
        if (next >= activeChapter.durationSec) {
          if (chapterIndex < activeFilm.chapters.length - 1) {
            setChapterIndex((c) => c + 1);
            return 0;
          }
          setIsPlaying(false);
          return activeChapter.durationSec;
        }
        return next;
      });
    }, 500);
    return () => window.clearInterval(interval);
  }, [isPlaying, activeChapter.durationSec, chapterIndex, activeFilm.chapters.length]);

  const pct = Math.min(100, (chapterProgressSec / Math.max(1, activeChapter.durationSec)) * 100);

  const mapPoints = useMemo(() => {
    const lngs = activeFilm.chapters.map((c) => c.coordinates[0]);
    const lats = activeFilm.chapters.map((c) => c.coordinates[1]);
    const minLng = Math.min(...lngs) - 0.5;
    const maxLng = Math.max(...lngs) + 0.5;
    const minLat = Math.min(...lats) - 0.5;
    const maxLat = Math.max(...lats) + 0.5;
    const spanLng = Math.max(1, maxLng - minLng);
    const spanLat = Math.max(1, maxLat - minLat);

    return activeFilm.chapters.map((c) => ({
      x: 34 + ((c.coordinates[0] - minLng) / spanLng) * 192,
      y: 112 - ((c.coordinates[1] - minLat) / spanLat) * 84,
    }));
  }, [activeFilm.chapters]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium mb-4">
            Documentary Screening Room &nbsp;·&nbsp; Evidence-Based Reconstructions
          </p>
          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <h1 className="font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B]">
                Simulation &amp; Documentary Films
              </h1>
              <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-2xl leading-relaxed">
                Chaptered documentary reconstructions combining historical narration, synchronised tactical map coordinates, closed captions, and complete source transcripts. Playback is user-initiated with silent captions by default.
              </p>
            </div>
            <div className="lg:col-span-4 lg:text-right text-[11px] uppercase tracking-[0.14em] text-[#666666] space-y-1">
              <div className="inline-flex items-center gap-2 text-[#3D6EF2] font-medium">
                <VolumeX className="w-3.5 h-3.5" />
                <span>Zero Autoplay &nbsp;·&nbsp; Full Transcripts</span>
              </div>
              <div>{DOCUMENTARY_FILMS.length} Multi-Chapter Screenings</div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 space-y-10">
        {/* Film Selection Strip */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#0B0B0B]">
          {DOCUMENTARY_FILMS.map((film, idx) => {
            const selected = film.id === activeFilm.id;
            return (
              <button
                key={film.id}
                type="button"
                data-uiverse-raw="true"
                onClick={() => selectFilm(film.id)}
                className={`flex flex-col items-start justify-start text-left p-5 border-r border-b border-[#0B0B0B] transition-colors rounded-none cursor-pointer ${
                  selected
                    ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] hover:bg-[#F6F8FC] text-[#0B0B0B]'
                }`}
              >
                <div className={`text-[10px] uppercase tracking-[0.16em] font-medium ${selected ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`}>
                  0{idx + 1} · {film.period.toUpperCase()} · {film.runtimeLabel}
                </div>
                <h2 className={`mt-1.5 font-journal-display text-2xl font-normal leading-snug ${selected ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'}`}>
                  {film.title}
                </h2>
                <div className={`mt-2 text-[11px] ${selected ? 'text-[#FFFFFF]/70' : 'text-[#666666]'}`}>
                  {film.dateSpan} · {film.theatre}
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Interactive Documentary Player */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="border border-[#0B0B0B] bg-[#0E1014] overflow-hidden">
              {/* Viewport Canvas — Neutral Cinematic Screening Stage */}
              <div className="relative aspect-[16/9] overflow-hidden bg-[#0E1014]">
                <img
                  src={mediaAsset.src}
                  alt={mediaAsset.alt}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover opacity-55 transition-transform duration-1000 ${
                    mediaAsset.cropClass ?? ''
                  } ${isPlaying && !reducedMotion ? 'scale-[1.06]' : 'scale-100'}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/48 to-[#0B0B0B]/28" />

                {/* Top Classification Label */}
                <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em]">
                  <span className="bg-[#0B0B0B]/90 border border-[#FFFFFF]/25 px-3 py-1.5 text-[#80A6FF]">
                    {activeFilm.classificationLabel}
                  </span>
                  <span className="bg-[#0B0B0B]/90 border border-[#FFFFFF]/20 px-3 py-1.5 text-[#FFFFFF]">
                    Chapter {chapterIndex + 1}/{activeFilm.chapters.length} · {activeChapter.timestamp}
                  </span>
                </div>

                {/* Synchronised Inset Coordinate Schematic */}
                <div className="hidden sm:block absolute top-14 right-4 w-56 bg-[#0B0B0B]/90 border border-[#FFFFFF]/25 p-3">
                  <div className="text-[9px] uppercase tracking-[0.18em] text-[#80A6FF] mb-1.5">
                    Synchronised Sector Plot
                  </div>
                  <svg viewBox="0 0 260 130" className="w-full h-auto" aria-hidden="true">
                    <line x1="15" y1="65" x2="245" y2="65" stroke="#FFFFFF" strokeOpacity="0.16" strokeDasharray="3 3" />
                    <line x1="130" y1="15" x2="130" y2="115" stroke="#FFFFFF" strokeOpacity="0.16" strokeDasharray="3 3" />
                    {mapPoints.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#80A6FF"
                        strokeWidth="1.4"
                        strokeDasharray="3 3"
                        points={mapPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                      />
                    )}
                    {mapPoints.map((pt, idx) => (
                      <g key={idx}>
                        {idx === chapterIndex && (
                          <circle cx={pt.x} cy={pt.y} r="10" fill="#3D6EF2" fillOpacity="0.3" stroke="#80A6FF" />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={idx === chapterIndex ? 4.5 : 3}
                          fill={idx === chapterIndex ? '#FFFFFF' : '#9B2C2C'}
                        />
                      </g>
                    ))}
                  </svg>
                  <div className="mt-1 text-[10px] text-[#FFFFFF]/75 truncate">
                    {activeChapter.locationName} ({activeChapter.coordinates[1].toFixed(2)}°N, {activeChapter.coordinates[0].toFixed(2)}°E)
                  </div>
                </div>

                {/* Chapter Title & Closed Captions Overlay */}
                <div className="absolute bottom-5 left-5 right-5 space-y-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#80A6FF]">
                      {activeChapter.locationName}
                    </p>
                    <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#FFFFFF] mt-0.5">
                      {activeChapter.title}
                    </h3>
                  </div>

                  {showCaptions && (
                    <div
                      aria-live="polite"
                      className="bg-[#0B0B0B]/92 border border-[#FFFFFF]/25 px-4 py-2.5 max-w-2xl"
                    >
                      <p className="font-archival-serif text-base sm:text-lg text-[#FFFFFF] leading-relaxed">
                        {activeChapter.caption}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* White Controls Deck */}
              <div className="p-4 sm:p-5 bg-[#FFFFFF] border-t border-[#0B0B0B] space-y-4">
                <div>
                  <input
                    type="range"
                    aria-label="Chapter playback progress"
                    min={0}
                    max={activeChapter.durationSec}
                    step={0.5}
                    value={chapterProgressSec}
                    onChange={(e) => setChapterProgressSec(Number(e.target.value))}
                    className="w-full accent-[#3D6EF2] cursor-pointer"
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#666666] tabular-nums">
                    <span>{Math.floor(chapterProgressSec)}s / {activeChapter.durationSec}s (Chapter)</span>
                    <span>{Math.round(pct)}%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-0">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => selectChapter(Math.max(0, chapterIndex - 1))}
                      disabled={chapterIndex === 0}
                      aria-label="Previous chapter"
                      className="p-2.5 border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] disabled:opacity-35 rounded-none cursor-pointer"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="inline-flex items-center gap-2 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] border border-l-0 border-[#0B0B0B] px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] transition-colors whitespace-nowrap rounded-none cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? 'Pause' : 'Play Chapter'}</span>
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() =>
                        selectChapter(Math.min(activeFilm.chapters.length - 1, chapterIndex + 1))
                      }
                      disabled={chapterIndex === activeFilm.chapters.length - 1}
                      aria-label="Next chapter"
                      className="p-2.5 border border-l-0 border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] disabled:opacity-35 rounded-none cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setShowCaptions((c) => !c)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border whitespace-nowrap transition-colors rounded-none cursor-pointer ${
                        showCaptions
                          ? 'border-[#3D6EF2] text-[#FFFFFF] bg-[#3D6EF2]'
                          : 'border-[#0B0B0B]/30 text-[#3F3F3F] bg-[#FFFFFF] hover:border-[#0B0B0B]'
                      }`}
                    >
                      <Subtitles className="w-3.5 h-3.5" />
                      <span>Captions {showCaptions ? 'On' : 'Off'}</span>
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setShowTranscript((t) => !t)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] border whitespace-nowrap transition-colors rounded-none cursor-pointer ${
                        showTranscript
                          ? 'border-[#0B0B0B] text-[#FFFFFF] bg-[#0B0B0B]'
                          : 'border-[#0B0B0B]/30 text-[#3F3F3F] bg-[#FFFFFF] hover:border-[#0B0B0B]'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Transcript</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Chapter Transcript */}
            {showTranscript && (
              <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-7 sm:p-9 space-y-5">
                <div className="pb-4 border-b border-[#0B0B0B]/15 flex flex-wrap items-baseline justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-[#666666]">
                  <span className="text-[#3D6EF2] font-medium">Documentary Transcript · Chapter {chapterIndex + 1}</span>
                  <span>{activeChapter.timestamp} · {activeChapter.locationName}</span>
                </div>
                <p className="font-archival-serif text-[20px] text-[#0B0B0B] leading-relaxed">
                  {activeChapter.narration}
                </p>
                <div className="pt-4 border-t border-[#0B0B0B]/15 text-xs text-[#3F3F3F]">
                  <span className="uppercase tracking-[0.14em] text-[#3D6EF2] font-medium">Visual Provenance: </span>
                  {activeChapter.visualNote}
                </div>
              </div>
            )}
          </div>

          {/* Right Column */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
                Screening Synopsis
              </p>
              <h3 className="mt-2 font-journal-display text-3xl font-normal text-[#0B0B0B]">
                {activeFilm.title}
              </h3>
              <p className="mt-3 font-archival-serif text-[17px] text-[#3F3F3F] leading-relaxed">
                {activeFilm.synopsis}
              </p>

              <div className="mt-5 pt-5 border-t border-[#0B0B0B]/15 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                  Chapters ({activeFilm.chapters.length})
                </p>
                {activeFilm.chapters.map((ch, idx) => {
                  const isCurrent = idx === chapterIndex;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => selectChapter(idx)}
                      className={`w-full text-left p-3.5 border transition-colors rounded-none cursor-pointer ${
                        isCurrent
                          ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#F7F7F5] border-[#0B0B0B]/20 hover:border-[#3D6EF2] text-[#0B0B0B]'
                      }`}
                    >
                      <div className={`text-[10px] uppercase tracking-[0.14em] ${isCurrent ? 'text-[#80A6FF]' : 'text-[#3D6EF2]'}`}>
                        {ch.timestamp} · {ch.locationName}
                      </div>
                      <div className={`mt-0.5 font-journal-display text-xl font-normal ${isCurrent ? 'text-[#FFFFFF]' : 'text-[#0B0B0B]'}`}>
                        {ch.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#0B0B0B] bg-[#F6F8FC] p-6 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
                Cross-Referenced Tools
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() =>
                  navigate(
                    `/atlas?year=${activeFilm.dateSpan.slice(0, 4)}&lat=${activeChapter.coordinates[1]}&lng=${activeChapter.coordinates[0]}`
                  )
                }
                className="w-full flex items-center justify-between border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] transition-colors rounded-none cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#3D6EF2]" />
                  <span>Inspect Sector on Atlas</span>
                </span>
                <span>→</span>
              </button>
              {activeFilm.relatedBattleId && (
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/battles/${activeFilm.relatedBattleId}`)}
                  className="w-full flex items-center justify-between border border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-[#0B0B0B] transition-colors rounded-none cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#3D6EF2]" />
                    <span>Open Campaign Dossier</span>
                  </span>
                  <span>→</span>
                </button>
              )}
            </div>

            <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium mb-3">
                Documentary Sources
              </p>
              <ul className="space-y-2 text-xs text-[#3F3F3F]">
                {activeFilm.sourceIds.map((sid) => {
                  const src = SOURCE_MAP[sid];
                  return src ? (
                    <li key={sid}>
                      <span className="text-[#0B0B0B] font-medium">{src.institution}</span> · {src.referenceCode}
                    </li>
                  ) : null;
                })}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
