import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Landmark,
  Pause,
  Play,
  Radio,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { museumAudio } from '../../utils/museumAudio';
import {
  SOUNDSCAPE_CHANNELS,
  SOUNDSCAPE_EFFECT_META,
  SOUNDSCAPE_PRESETS,
  formatGainPercent,
  type SoundscapeChannelId,
  type SoundscapeEffectId,
  type SoundscapeSnapshot,
} from '../../utils/museumSoundscapeConfig';
import { WARTIME_AUDIO_ARCHIVE, type WartimeAudioRecord } from '../../data/oralHistoryAndBroadcasts';
import {
  filterBroadcastsByEra,
  formatBroadcastTimecode,
  recommendBroadcastForPath,
  recommendSoundscapePresetForPath,
  resolveActiveBroadcastCue,
  type BroadcastEraFilter,
} from '../../utils/exhibitionAudio';

interface ExhibitionSoundscapeToggleProps {
  pathname: string;
  variant?: 'spatial' | 'editorial';
}

const CHANNEL_ICONS: Record<SoundscapeChannelId, typeof Trees> = {
  forest: Trees,
  hall: Landmark,
  archive: Clock,
};

const EFFECT_ICONS: Record<SoundscapeEffectId, typeof Radio> = {
  radioStatic: Radio,
  telegraphClicks: Zap,
  hallEcho: Waves,
};

export function ExhibitionSoundscapeToggle({
  pathname,
  variant = 'editorial',
}: ExhibitionSoundscapeToggleProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'field' | 'broadcasts'>('field');
  const [eraFilter, setEraFilter] = useState<BroadcastEraFilter>('all');
  const [snap, setSnap] = useState<SoundscapeSnapshot>(() => museumAudio.getSnapshot());

  const recommendedBroadcast = useMemo(() => recommendBroadcastForPath(pathname), [pathname]);
  const recommendedPreset = useMemo(() => recommendSoundscapePresetForPath(pathname), [pathname]);

  const [selectedBroadcastId, setSelectedBroadcastId] = useState<string>(recommendedBroadcast.id);
  const [broadcastPlaying, setBroadcastPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const filteredBroadcasts = useMemo(
    () => filterBroadcastsByEra(WARTIME_AUDIO_ARCHIVE, eraFilter),
    [eraFilter]
  );

  const selectedBroadcast: WartimeAudioRecord = useMemo(
    () =>
      WARTIME_AUDIO_ARCHIVE.find((r) => r.id === selectedBroadcastId) ?? recommendedBroadcast,
    [selectedBroadcastId, recommendedBroadcast]
  );

  const activeCue = useMemo(
    () => resolveActiveBroadcastCue(selectedBroadcast, elapsedSec),
    [selectedBroadcast, elapsedSec]
  );

  // Subscribe to global museumAudio engine state
  useEffect(() => {
    return museumAudio.subscribe(setSnap);
  }, []);

  // Close popover on Escape or outside click
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Advance elapsed timer while a period broadcast is playing
  useEffect(() => {
    if (!broadcastPlaying) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 0.5 >= selectedBroadcast.durationSec) {
          setBroadcastPlaying(false);
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
          return 0;
        }
        return prev + 0.5;
      });
    }, 500);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [broadcastPlaying, selectedBroadcast.durationSec]);

  const speakBroadcast = (record: WartimeAudioRecord) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const fullText = record.cues.map((c) => c.text).join(' ');
      const utter = new SpeechSynthesisUtterance(fullText);
      utter.rate = record.period === 'ww1' ? 0.9 : 0.96;
      utter.pitch = record.period === 'ww1' ? 0.92 : 0.98;
      utter.volume = 0.85;
      utter.onend = () => {
        setBroadcastPlaying(false);
        setElapsedSec(0);
      };
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore environments without speech synthesis voices
    }
  };

  const stopBroadcast = () => {
    setBroadcastPlaying(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const handleToggleBroadcastPlay = (record?: WartimeAudioRecord) => {
    const target = record ?? selectedBroadcast;
    if (record && record.id !== selectedBroadcastId) {
      setSelectedBroadcastId(record.id);
      setElapsedSec(0);
      // Blend subtle wartime radio static & archive tone when starting a period broadcast
      if (!snap.effects.radioStatic) {
        museumAudio.setEffectEnabled('radioStatic', true);
      } else if (!snap.enabled) {
        museumAudio.setEnabled(true);
      }
      setBroadcastPlaying(true);
      speakBroadcast(target);
      return;
    }

    if (broadcastPlaying) {
      stopBroadcast();
    } else {
      if (!snap.effects.radioStatic) {
        museumAudio.setEffectEnabled('radioStatic', true);
      } else if (!snap.enabled) {
        museumAudio.setEnabled(true);
      }
      setBroadcastPlaying(true);
      speakBroadcast(target);
    }
  };

  const isAnyAudioActive = snap.enabled || broadcastPlaying;

  const triggerClass =
    variant === 'spatial'
      ? `inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-none border text-[11px] backdrop-blur-md transition-colors cursor-pointer ${
          isAnyAudioActive
            ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
            : 'bg-[#111317]/88 border-white/20 text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
        }`
      : `inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-none border text-[10px] sm:text-[11px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isAnyAudioActive
            ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF]'
            : 'bg-[#FFFFFF] border-[#0B0B0B]/30 text-[#0B0B0B] hover:border-[#3D6EF2]'
        }`;

  return (
    <div ref={containerRef} className="relative pointer-events-auto">
      <button
        type="button"
        data-uiverse-raw="true"
        data-testid="exhibition-soundscape-toggle"
        aria-expanded={open}
        aria-label={isAnyAudioActive ? 'Exhibition ambient soundscape active — open audio controls' : 'Open ambient historical soundscape and period radio broadcasts'}
        title="Ambient Soundscape & Period Radio Broadcasts"
        onClick={() => setOpen((v) => !v)}
        className={triggerClass}
      >
        {isAnyAudioActive ? (
          <Volume2
            className={`w-3.5 h-3.5 ${variant === 'editorial' ? 'text-[#70C8FF]' : 'text-[#FFFFFF]'}`}
            aria-hidden="true"
          />
        ) : (
          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span className="hidden lg:inline font-medium">
          {broadcastPlaying ? 'On Air' : snap.enabled ? 'Sound On' : 'Audio'}
        </span>
        {isAnyAudioActive && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#70C8FF] animate-pulse shrink-0"
          />
        )}
      </button>

      {open && (
        <div
          data-testid="exhibition-soundscape-panel"
          role="dialog"
          aria-label="Exhibition ambient historical soundscape and period broadcasts"
          className="fixed inset-x-3 top-[4.5rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[410px] max-h-[82vh] overflow-y-auto z-50 bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] shadow-2xl font-journal-sans"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[#0B0B0B] bg-[#F7F7F5] flex items-center justify-between gap-2">
            <div>
              <p className="text-[9.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Exhibition Acoustics &amp; Wireless
              </p>
              <h2 className="font-journal-display text-xl leading-tight text-[#000000]">
                Ambient Soundscape
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-uiverse-raw="true"
                data-testid="soundscape-master-power"
                onClick={() => {
                  const next = museumAudio.toggle();
                  if (!next && broadcastPlaying) stopBroadcast();
                }}
                className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold border cursor-pointer transition-colors ${
                  snap.enabled
                    ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                    : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2]'
                }`}
              >
                {snap.enabled ? 'Mute' : 'Enable'}
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => setOpen(false)}
                aria-label="Close soundscape panel"
                className="w-8 h-8 flex items-center justify-center border border-[#0B0B0B]/25 bg-[#FFFFFF] text-[#0B0B0B] hover:border-[#0B0B0B] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Tabs: Field Recordings | Period Broadcasts */}
          <div className="grid grid-cols-2 border-b border-[#0B0B0B]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'field'}
              data-uiverse-raw="true"
              data-testid="soundscape-tab-field"
              onClick={() => setActiveTab('field')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 text-[10.5px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors ${
                activeTab === 'field'
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#333333] hover:bg-[#F5F7FC]'
              }`}
            >
              <Trees className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Field Recordings</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'broadcasts'}
              data-uiverse-raw="true"
              data-testid="soundscape-tab-broadcasts"
              onClick={() => setActiveTab('broadcasts')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 text-[10.5px] uppercase tracking-[0.14em] font-semibold border-l border-[#0B0B0B] cursor-pointer transition-colors ${
                activeTab === 'broadcasts'
                  ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#333333] hover:bg-[#F5F7FC]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Period Radio</span>
            </button>
          </div>

          {activeTab === 'field' ? (
            <div className="p-4 space-y-4">
              {/* Master Volume */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em]">
                  <span className="font-semibold text-[#0B0B0B]">Master Level</span>
                  <span className="tabular-nums text-[#3D6EF2] font-semibold">
                    {formatGainPercent(snap.masterVolume)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(snap.masterVolume * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    museumAudio.setMasterVolume(val);
                    if (!snap.enabled && val > 0) museumAudio.setEnabled(true);
                  }}
                  aria-label="Master ambient volume"
                  className="w-full accent-[#3D6EF2] cursor-pointer"
                />
              </div>

              {/* Atmospheric Presets */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#666666] font-semibold">
                    Atmospheric Presets
                  </span>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      museumAudio.setPreset(recommendedPreset);
                      if (!snap.enabled) museumAudio.setEnabled(true);
                    }}
                    className="inline-flex items-center gap-1 text-[9.5px] uppercase tracking-[0.12em] text-[#3D6EF2] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Match Exhibition</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SOUNDSCAPE_PRESETS.map((preset, idx) => {
                    const active = snap.preset === preset.id;
                    const isLastOdd = SOUNDSCAPE_PRESETS.length % 2 === 1 && idx === SOUNDSCAPE_PRESETS.length - 1;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          museumAudio.setPreset(preset.id);
                          if (!snap.enabled) museumAudio.setEnabled(true);
                        }}
                        className={`text-left px-2.5 py-2 border transition-colors cursor-pointer ${
                          isLastOdd ? 'col-span-2' : ''
                        } ${
                          active
                            ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                            : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B]/20 hover:border-[#3D6EF2]'
                        }`}
                      >
                        <div className="text-[11px] font-semibold leading-tight">
                          {preset.shortLabel}
                        </div>
                        <div
                          className={`text-[9.5px] leading-snug mt-0.5 line-clamp-1 ${
                            active ? 'text-[#C8CDD8]' : 'text-[#666666]'
                          }`}
                        >
                          {preset.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Channel Sliders */}
              <div className="space-y-3 pt-3 border-t border-[#0B0B0B]/15">
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#666666] font-semibold">
                  Field Recording Layers
                </span>
                {SOUNDSCAPE_CHANNELS.map((ch) => {
                  const Icon = CHANNEL_ICONS[ch.id];
                  const val = snap.channels[ch.id];
                  return (
                    <div key={ch.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0B0B0B]">
                          <Icon className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                          <span>{ch.label}</span>
                        </span>
                        <span className="tabular-nums text-[10px] text-[#555555]">
                          {formatGainPercent(val)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(val * 100)}
                        onChange={(e) => {
                          museumAudio.setChannelLevel(ch.id, Number(e.target.value) / 100);
                          if (!snap.enabled) museumAudio.setEnabled(true);
                        }}
                        aria-label={`${ch.label} volume`}
                        className="w-full accent-[#0B0B0B] cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Period Texture Effects */}
              <div className="pt-3 border-t border-[#0B0B0B]/15">
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#666666] font-semibold mb-2">
                  Atmospheric Effects
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {SOUNDSCAPE_EFFECT_META.map((effect) => {
                    const Icon = EFFECT_ICONS[effect.id];
                    const active = snap.effects[effect.id];
                    return (
                      <button
                        key={effect.id}
                        type="button"
                        data-uiverse-raw="true"
                        aria-pressed={active}
                        onClick={() => museumAudio.toggleEffect(effect.id)}
                        className={`flex flex-col items-center justify-center gap-1 px-2 py-2 border text-[10px] font-semibold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF]'
                            : 'bg-[#FFFFFF] border-[#0B0B0B]/20 text-[#0B0B0B] hover:border-[#0B0B0B]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="leading-none text-center">{effect.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick jump to recommended period broadcast */}
              <div className="p-3 bg-[#F6F8FC] border-l-2 border-[#3D6EF2] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[9.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    Recommended For This Room
                  </p>
                  <p className="text-[12px] font-semibold text-[#0B0B0B] truncate">
                    {recommendedBroadcast.title}
                  </p>
                </div>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    setActiveTab('broadcasts');
                    handleToggleBroadcastPlay(recommendedBroadcast);
                  }}
                  className="shrink-0 w-8 h-8 flex items-center justify-center bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] cursor-pointer transition-colors"
                  aria-label={`Play ${recommendedBroadcast.title}`}
                >
                  <Play className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 space-y-3.5">
              {/* Era Filter Strip */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex border border-[#0B0B0B]">
                  {(['all', 'ww1', 'ww2'] as const).map((era, idx) => (
                    <button
                      key={era}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setEraFilter(era)}
                      className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] font-semibold cursor-pointer ${
                        idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                      } ${
                        eraFilter === era
                          ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                          : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F5F7FC]'
                      }`}
                    >
                      {era === 'all' ? 'All' : era.toUpperCase()}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] text-[#666666] tabular-nums">
                  {filteredBroadcasts.length} recordings
                </span>
              </div>

              {/* Active Broadcast Player Card */}
              <div className="border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#80A6FF] font-semibold">
                      {selectedBroadcast.code} · {selectedBroadcast.frequencyLabel}
                    </p>
                    <h3 className="font-journal-display text-lg leading-snug text-[#FFFFFF]">
                      {selectedBroadcast.title}
                    </h3>
                    <p className="text-[11px] text-[#C8CDD8]">
                      {selectedBroadcast.speakerName} · {selectedBroadcast.dateLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    data-testid="soundscape-broadcast-play-btn"
                    onClick={() => handleToggleBroadcastPlay()}
                    className="shrink-0 w-9 h-9 flex items-center justify-center bg-[#3D6EF2] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0B0B0B] cursor-pointer transition-colors"
                    aria-label={broadcastPlaying ? 'Pause period broadcast' : 'Play period broadcast'}
                  >
                    {broadcastPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-1 w-full bg-white/20">
                    <div
                      className="h-full bg-[#70C8FF] transition-[width] duration-300"
                      style={{
                        width: `${Math.min(100, (elapsedSec / selectedBroadcast.durationSec) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#C8CDD8] tabular-nums">
                    <span>{formatBroadcastTimecode(elapsedSec)}</span>
                    <span>{broadcastPlaying ? 'Transmitting · Static Blended' : 'Standby'}</span>
                    <span>{formatBroadcastTimecode(selectedBroadcast.durationSec)}</span>
                  </div>
                </div>

                {/* Live Transcript Cue */}
                {activeCue && (
                  <div className="pt-2 border-t border-white/15 font-archival-serif italic text-[14.5px] leading-snug text-[#F0F4FF]">
                    &ldquo;{activeCue.text}&rdquo;
                  </div>
                )}
              </div>

              {/* Recording List */}
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5">
                {filteredBroadcasts.map((rec) => {
                  const active = rec.id === selectedBroadcast.id;
                  const isRec = rec.id === recommendedBroadcast.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => handleToggleBroadcastPlay(rec)}
                      className={`w-full text-left p-2.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F6F8FC] border-[#3D6EF2]'
                          : 'bg-[#FFFFFF] border-[#0B0B0B]/15 hover:border-[#0B0B0B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[9.5px] uppercase tracking-[0.12em]">
                        <span className="text-[#3D6EF2] font-semibold">
                          {rec.period.toUpperCase()} · {rec.category === 'wartime_broadcast' ? 'Radio' : 'Field Oral'}
                        </span>
                        <span className="text-[#666666]">
                          {isRec ? 'Suggested · ' : ''}
                          {formatBroadcastTimecode(rec.durationSec)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] font-semibold text-[#0B0B0B] truncate">
                        {rec.title}
                      </p>
                      <p className="text-[10.5px] text-[#555555] truncate">
                        {rec.speakerName} · {rec.location}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
