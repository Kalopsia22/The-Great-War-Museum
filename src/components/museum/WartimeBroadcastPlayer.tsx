import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  WARTIME_AUDIO_ARCHIVE,
  type AudioArchiveCategory,
  type TranscriptCue,
  type WartimeAudioRecord,
} from '../../data/oralHistoryAndBroadcasts';
import {
  findActiveTranscriptCue,
  formatBroadcastTimecode,
  frequencyToDialPercent,
} from '../../utils/trenchAndRadioLogic';
import { wartimeRadioAudio } from '../../utils/wartimeRadioAudio';

type FilterTab = 'all' | AudioArchiveCategory;

const FREQUENCY_TICKS = [5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0];

export function WartimeBroadcastPlayer() {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [selectedId, setSelectedId] = useState<string>(WARTIME_AUDIO_ARCHIVE[0].id);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(true);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [ambientMix, setAmbientMix] = useState<number>(0.42);

  const lastSpokenCueIdRef = useRef<string | null>(null);

  const filteredRecords = useMemo(() => {
    if (filterTab === 'all') return WARTIME_AUDIO_ARCHIVE;
    return WARTIME_AUDIO_ARCHIVE.filter((r) => r.category === filterTab);
  }, [filterTab]);

  const activeRecord: WartimeAudioRecord = useMemo(
    () => WARTIME_AUDIO_ARCHIVE.find((r) => r.id === selectedId) ?? WARTIME_AUDIO_ARCHIVE[0],
    [selectedId]
  );

  const activeCue = useMemo(
    () => findActiveTranscriptCue(activeRecord.cues, elapsedSec),
    [activeRecord.cues, elapsedSec]
  );

  const dialPercent = useMemo(
    () => frequencyToDialPercent(activeRecord.frequencyMhz),
    [activeRecord.frequencyMhz]
  );

  const speakCue = useCallback(
    (cue: TranscriptCue | null, rate: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      if (!cue || !voiceEnabled) return;
      const utter = new SpeechSynthesisUtterance(cue.text);
      utter.lang = 'en-GB';
      utter.rate = Math.max(0.8, Math.min(1.4, rate));
      utter.pitch = 0.94;
      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled]
  );

  // Sync Web Audio wireless ambience & clock tick while playing
  useEffect(() => {
    if (!isPlaying) {
      wartimeRadioAudio.stopAmbient();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (ambientEnabled) {
      wartimeRadioAudio.setAmbientLevel(ambientMix);
      wartimeRadioAudio.startAmbient(activeRecord.ambientProfile);
    } else {
      wartimeRadioAudio.stopAmbient();
    }

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.1 * playbackRate;
        if (next >= activeRecord.durationSec) {
          setIsPlaying(false);
          lastSpokenCueIdRef.current = null;
          return activeRecord.durationSec;
        }
        return next;
      });
    }, 100);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, activeRecord.id, activeRecord.durationSec, activeRecord.ambientProfile, playbackRate, ambientEnabled, ambientMix]);

  // Trigger speech narration when active cue changes during active playback
  useEffect(() => {
    if (!isPlaying) return;
    if (activeCue && activeCue.id !== lastSpokenCueIdRef.current) {
      lastSpokenCueIdRef.current = activeCue.id;
      speakCue(activeCue, playbackRate);
    }
  }, [isPlaying, activeCue, playbackRate, speakCue]);

  // Clean up audio engines on unmount
  useEffect(() => {
    return () => {
      wartimeRadioAudio.stopAmbient();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSelectRecord = (record: WartimeAudioRecord) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    lastSpokenCueIdRef.current = null;
    setSelectedId(record.id);
    setElapsedSec(0);
    wartimeRadioAudio.playTuningSweep();
    if (isPlaying && record.cues[0]) {
      lastSpokenCueIdRef.current = record.cues[0].id;
      speakCue(record.cues[0], playbackRate);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (elapsedSec >= activeRecord.durationSec - 0.3) {
      setElapsedSec(0);
    }
    if (activeRecord.category === 'wartime_broadcast') {
      wartimeRadioAudio.playVCallSign();
    } else {
      wartimeRadioAudio.playTuningSweep();
    }
    lastSpokenCueIdRef.current = null;
    setIsPlaying(true);
  };

  const handleJumpToCue = (cue: TranscriptCue) => {
    setElapsedSec(cue.startSec + 0.05);
    lastSpokenCueIdRef.current = cue.id;
    if (isPlaying) {
      speakCue(cue, playbackRate);
    }
  };

  const handleStepStation = (delta: number) => {
    const idx = filteredRecords.findIndex((r) => r.id === activeRecord.id);
    const current = idx >= 0 ? idx : 0;
    const next = filteredRecords[(current + delta + filteredRecords.length) % filteredRecords.length];
    if (next) handleSelectRecord(next);
  };

  const progressPercent = Math.min(
    100,
    Math.max(0, (elapsedSec / Math.max(1, activeRecord.durationSec)) * 100)
  );

  return (
    <section
      id="wartime-radio"
      aria-labelledby="wartime-radio-heading"
      className="scroll-mt-24 bg-[#FFFFFF] border-b border-[#0B0B0B] text-[#0B0B0B]"
      data-testid="wartime-broadcast-player"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-14 space-y-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#0B0B0B]">
          <div className="max-w-3xl">
            <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
              Oral History &amp; Wartime Wireless Archive · 1914–1945
            </p>
            <h2
              id="wartime-radio-heading"
              className="font-journal-display text-3xl sm:text-5xl text-[#0B0B0B] mt-2 leading-[1.04]"
            >
              Shortwave Broadcast Console &amp; Veteran Testimony
            </h2>
            <p className="font-archival-serif text-[18px] text-[#3F3F3F] mt-2.5 leading-relaxed">
              Tune across surviving oral history field tapes and wartime wireless bulletins.
              Every station combines authentic carrier static with synchronised primary
              transcripts.
            </p>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter oral histories and wartime broadcasts"
            className="inline-flex flex-wrap items-center bg-[#FFFFFF] border border-[#0B0B0B] divide-x divide-[#0B0B0B] self-start lg:self-auto"
          >
            {(
              [
                { id: 'all', label: `All Recordings (${WARTIME_AUDIO_ARCHIVE.length})` },
                { id: 'oral_history', label: 'Oral Histories' },
                { id: 'wartime_broadcast', label: 'Wartime Radio' },
              ] as const
            ).map((tab) => {
              const selected = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  data-uiverse-raw="true"
                  aria-selected={selected}
                  onClick={() => {
                    setFilterTab(tab.id);
                    const pool =
                      tab.id === 'all'
                        ? WARTIME_AUDIO_ARCHIVE
                        : WARTIME_AUDIO_ARCHIVE.filter((r) => r.category === tab.id);
                    if (pool.length > 0 && !pool.some((r) => r.id === selectedId)) {
                      handleSelectRecord(pool[0]);
                    }
                  }}
                  className={`px-3.5 py-2 font-journal-sans text-[10.5px] uppercase tracking-[0.14em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                      : 'bg-[#FFFFFF] text-[#444444] hover:text-[#0B0B0B] hover:bg-[#FAF9F7]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Receiver Console + Synchronized Transcript Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Left Column: Architectural Shortwave Receiver & Station Selector */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Precision White & Cobalt Shortwave Receiver Console */}
            <div className="bg-[#FAF9F7] text-[#0B0B0B] border border-[#0B0B0B] p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-journal-sans text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                    {activeRecord.category === 'wartime_broadcast'
                      ? 'Shortwave Broadcast Band'
                      : 'Archival Oral History Playback'}
                  </p>
                  <p className="font-journal-sans text-[12px] text-[#555555] mt-0.5 tabular-nums">
                    {activeRecord.frequencyLabel}
                  </p>
                </div>
                <div className="text-right font-journal-sans text-[12px] tabular-nums">
                  <span className="text-[#0B0B0B] font-semibold border-b-2 border-[#3D6EF2] pb-0.5">
                    {activeRecord.frequencyMhz.toFixed(2)} MHz
                  </span>
                </div>
              </div>

              {/* Calibrated Frequency Tuning Scale */}
              <div className="bg-[#FFFFFF] border border-[#0B0B0B] px-4 pt-3 pb-4 relative">
                <div className="flex items-center justify-between font-journal-sans text-[10px] text-[#555555] tabular-nums font-medium">
                  {FREQUENCY_TICKS.map((tick) => (
                    <span key={tick}>{tick.toFixed(0)}</span>
                  ))}
                </div>
                <div className="relative h-6 mt-1.5 border-t border-b border-[#0B0B0B] flex items-center">
                  <div className="w-full flex justify-between px-0.5">
                    {Array.from({ length: 25 }).map((_, i) => (
                      <span
                        key={i}
                        className={`block w-px ${
                          i % 4 === 0 ? 'h-3.5 bg-[#0B0B0B]' : 'h-2 bg-[#0B0B0B]/30'
                        }`}
                      />
                    ))}
                  </div>
                  {/* Cobalt station tuning needle */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 w-[2px] bg-[#3D6EF2] transition-all duration-300"
                    style={{ left: `${dialPercent}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-journal-sans text-[10px] uppercase tracking-[0.14em]">
                  <span className="text-[#555555] tabular-nums">{activeRecord.code}</span>
                  <span className={`font-semibold ${isPlaying ? 'text-[#3D6EF2]' : 'text-[#0B0B0B]'}`}>
                    {isPlaying ? 'Transmission Active' : 'Carrier Standby'}
                  </span>
                </div>
              </div>

              {/* Timeline Scrubber */}
              <div className="space-y-2">
                <input
                  type="range"
                  min={0}
                  max={activeRecord.durationSec}
                  step={0.5}
                  value={elapsedSec}
                  onChange={(e) => {
                    const nextSec = Number(e.target.value);
                    setElapsedSec(nextSec);
                    const cue = findActiveTranscriptCue(activeRecord.cues, nextSec);
                    if (cue && isPlaying) {
                      lastSpokenCueIdRef.current = cue.id;
                      speakCue(cue, playbackRate);
                    }
                  }}
                  aria-label="Broadcast playback timeline"
                  className="w-full accent-[#3D6EF2] cursor-pointer"
                />
                <div className="flex items-center justify-between font-journal-sans text-[11px] tabular-nums text-[#555555]">
                  <span>{formatBroadcastTimecode(elapsedSec)}</span>
                  <div className="h-[2px] flex-1 mx-3 bg-[#0B0B0B]/15 overflow-hidden">
                    <div
                      className="h-full bg-[#3D6EF2] transition-all duration-150"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span>{formatBroadcastTimecode(activeRecord.durationSec)}</span>
                </div>
              </div>

              {/* Primary Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => handleStepStation(-1)}
                    aria-label="Previous recording"
                    className="p-2.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={handleTogglePlay}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-none border font-journal-sans text-[10.5px] uppercase tracking-[0.14em] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isPlaying
                        ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] hover:bg-[#0B0B0B] hover:border-[#0B0B0B]'
                        : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>Pause Broadcast</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" aria-hidden="true" />
                        <span>Play Recording</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => handleStepStation(1)}
                    aria-label="Next recording"
                    className="p-2.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setElapsedSec(0);
                      lastSpokenCueIdRef.current = null;
                      if (isPlaying && activeRecord.cues[0]) {
                        lastSpokenCueIdRef.current = activeRecord.cues[0].id;
                        speakCue(activeRecord.cues[0], playbackRate);
                      }
                    }}
                    aria-label="Restart recording from beginning"
                    className="p-2.5 rounded-none border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Speed Controls */}
                <div className="inline-flex border border-[#0B0B0B] divide-x divide-[#0B0B0B] bg-[#FFFFFF]" role="group" aria-label="Playback speed">
                  {[0.9, 1.0, 1.25].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setPlaybackRate(rate)}
                      className={`px-2 py-1 rounded-none font-journal-sans text-[10px] tabular-nums cursor-pointer transition-colors ${
                        playbackRate === rate
                          ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                          : 'bg-[#FFFFFF] text-[#555555] hover:text-[#0B0B0B]'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Secondary Wireless Controls */}
              <div className="pt-3 border-t border-[#0B0B0B]/20 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setAmbientEnabled((prev) => !prev)}
                    aria-pressed={ambientEnabled}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      ambientEnabled
                        ? 'border-[#3D6EF2] bg-[#F6F8FC] text-[#3D6EF2]'
                        : 'border-[#0B0B0B]/25 bg-[#FFFFFF] text-[#555555]'
                    }`}
                  >
                    <Radio className="w-3 h-3" aria-hidden="true" />
                    <span>{ambientEnabled ? 'Static Ambience On' : 'Static Muted'}</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setVoiceEnabled((prev) => !prev)}
                    aria-pressed={voiceEnabled}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none border font-journal-sans text-[10px] uppercase tracking-[0.12em] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      voiceEnabled
                        ? 'border-[#3D6EF2] bg-[#F6F8FC] text-[#3D6EF2]'
                        : 'border-[#0B0B0B]/25 bg-[#FFFFFF] text-[#555555]'
                    }`}
                  >
                    {voiceEnabled ? (
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{voiceEnabled ? 'Voice Synthesis On' : 'Transcript Only'}</span>
                  </button>
                </div>

                {ambientEnabled && (
                  <label className="inline-flex items-center gap-2 font-journal-sans text-[10px] uppercase tracking-[0.12em] text-[#555555]">
                    <span>Hiss</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(ambientMix * 100)}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 100;
                        setAmbientMix(v);
                        wartimeRadioAudio.setAmbientLevel(v);
                      }}
                      aria-label="Shortwave carrier static volume"
                      className="w-16 accent-[#3D6EF2] cursor-pointer"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Station / Recording Selector Stack */}
            <div className="bg-[#FFFFFF] border border-[#0B0B0B] divide-y divide-[#0B0B0B]/15">
              {filteredRecords.map((rec) => {
                const selected = rec.id === activeRecord.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => handleSelectRecord(rec)}
                    className={`w-full text-left px-4 py-3.5 rounded-none transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      selected
                        ? 'bg-[#F6F8FC] text-[#0B0B0B] border-l-[3px] border-l-[#3D6EF2]'
                        : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#FAF9F7]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-journal-sans text-[10px] uppercase tracking-[0.14em] tabular-nums font-semibold text-[#3D6EF2]">
                        {rec.code} · {rec.frequencyMhz.toFixed(2)} MHz ·{' '}
                        {rec.category === 'wartime_broadcast' ? 'Radio Dispatch' : 'Oral History'}
                      </p>
                      <p className="font-journal-display text-[19px] leading-snug mt-0.5 truncate text-[#0B0B0B]">
                        {rec.title}
                      </p>
                      <p className="font-journal-sans text-[11.5px] mt-0.5 truncate text-[#555555]">
                        {rec.speakerName} · {rec.dateLabel}
                      </p>
                    </div>
                    <span className="font-journal-sans text-[11px] font-medium tabular-nums shrink-0 mt-1 text-[#0B0B0B]">
                      {formatBroadcastTimecode(rec.durationSec)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Synchronized Historical Audio Transcript Folio */}
          <article className="lg:col-span-7 bg-[#FFFFFF] border border-[#0B0B0B] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="pb-5 border-b border-[#0B0B0B] flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-journal-sans text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                    {activeRecord.stationOrArchive} · {activeRecord.period === 'ww1' ? 'First World War' : 'Second World War'}
                  </p>
                  <h3 className="font-journal-display text-3xl sm:text-4xl text-[#0B0B0B] mt-1.5 leading-[1.06]">
                    {activeRecord.title}
                  </h3>
                  <p className="font-journal-sans text-[12px] text-[#555555] mt-1.5">
                    {activeRecord.speakerName} — {activeRecord.speakerRole}
                  </p>
                </div>
                <div className="font-journal-sans text-[11px] text-right text-[#555555] space-y-0.5 tabular-nums">
                  <p className="font-medium text-[#0B0B0B]">{activeRecord.dateLabel}</p>
                  <p>{activeRecord.location}</p>
                </div>
              </div>

              <p className="font-archival-serif text-[17.5px] text-[#222222] leading-[1.68] mt-5">
                {activeRecord.summary}
              </p>

              {/* Synchronized Timestamped Transcript Cues */}
              <div className="mt-6 space-y-2.5">
                <div className="flex items-center justify-between font-journal-sans text-[10px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold pb-1 border-b border-[#0B0B0B]/15">
                  <span>Synchronised Audio Transcript (Click Any Line to Seek)</span>
                  <span className="tabular-nums text-[#0B0B0B]">
                    {formatBroadcastTimecode(elapsedSec)} / {formatBroadcastTimecode(activeRecord.durationSec)}
                  </span>
                </div>

                <div className="space-y-2.5" role="list" aria-label="Broadcast transcript cues">
                  {activeRecord.cues.map((cue) => {
                    const isCueActive = activeCue?.id === cue.id;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => handleJumpToCue(cue)}
                        aria-current={isCueActive ? 'time' : undefined}
                        className={`w-full text-left p-4 rounded-none border transition-colors cursor-pointer ${
                          isCueActive
                            ? 'bg-[#F6F8FC] text-[#0B0B0B] border-[#3D6EF2] border-l-[3px]'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/20 hover:border-[#0B0B0B]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-journal-sans text-[10.5px] uppercase tracking-[0.14em] font-semibold text-[#3D6EF2]">
                            {cue.speaker}
                          </span>
                          <span className="font-journal-sans text-[11px] tabular-nums text-[#555555]">
                            {formatBroadcastTimecode(cue.startSec)} – {formatBroadcastTimecode(cue.endSec)}
                          </span>
                        </div>
                        <p className="font-archival-serif text-[16.5px] sm:text-[17.5px] leading-[1.62] mt-1.5 text-[#0B0B0B]">
                          &ldquo;{cue.text}&rdquo;
                        </p>
                        {cue.editorialNote && (
                          <p className="font-journal-sans text-[11px] mt-2 pt-2 border-t border-[#0B0B0B]/12 text-[#555555]">
                            Archive Note: {cue.editorialNote}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#0B0B0B] flex flex-wrap items-center justify-between gap-2 font-journal-sans text-[11px] text-[#555555]">
              <span>Archival Citation: {activeRecord.archivalReference}</span>
              <span>Synchronised Audio &amp; Transcript Edition</span>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
