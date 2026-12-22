import { useEffect, useState } from 'react';
import {
  Clock,
  Landmark,
  Radio,
  SlidersHorizontal,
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
import type { SpatialViewMode } from '../../utils/museumNavigation';

interface AudioControlPanelProps {
  open: boolean;
  onClose: () => void;
  viewMode: SpatialViewMode;
  isSpeaking?: boolean;
  onToggleNarration?: () => void;
  narrationLabel?: string;
  bottomOffsetClass?: string;
  positioning?: 'absolute' | 'fixed';
}

const CHANNEL_ICON: Record<SoundscapeChannelId, typeof Trees> = {
  forest: Trees,
  hall: Landmark,
  archive: Clock,
};

const EFFECT_ICON: Record<SoundscapeEffectId, typeof Radio> = {
  radioStatic: Radio,
  telegraphClicks: Zap,
  hallEcho: Waves,
};

export function AudioControlPanel({
  open,
  onClose,
  viewMode,
  isSpeaking = false,
  onToggleNarration,
  narrationLabel = 'Spoken Audio Guide',
  bottomOffsetClass = 'bottom-24',
  positioning = 'absolute',
}: AudioControlPanelProps) {
  const [snap, setSnap] = useState<SoundscapeSnapshot>(() => museumAudio.getSnapshot());

  useEffect(() => {
    return museumAudio.subscribe(setSnap);
  }, []);

  useEffect(() => {
    museumAudio.syncSceneContext(viewMode);
  }, [viewMode]);

  if (!open) return null;

  const activePresetMeta =
    SOUNDSCAPE_PRESETS.find((p) => p.id === snap.preset) ?? SOUNDSCAPE_PRESETS[0];

  return (
    <section
      aria-label="Historical Soundscapes and Ambient Audio Control Panel"
      data-testid="audio-control-panel"
      data-soundscape-enabled={snap.enabled ? 'true' : 'false'}
      data-soundscape-preset={snap.preset}
      data-soundscape-autosync={snap.autoMatchScene ? 'true' : 'false'}
      data-soundscape-radio={snap.effects.radioStatic ? 'true' : 'false'}
      data-soundscape-telegraph={snap.effects.telegraphClicks ? 'true' : 'false'}
      data-soundscape-echo={snap.effects.hallEcho ? 'true' : 'false'}
      className={`pointer-events-auto ${positioning} ${bottomOffsetClass} left-1/2 -translate-x-1/2 z-50 w-[min(660px,94%)] max-h-[88vh] overflow-y-auto bg-[#FFFFFF] text-[#0B0B0B] border border-[#0B0B0B] p-5 space-y-4 font-journal-sans`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#0B0B0B] pb-3.5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Museum Acoustics &amp; Ambient Soundscapes</span>
          </p>
          <p className="font-archival-serif text-[15px] text-[#3F3F3F] mt-1">
            {snap.enabled
              ? `Active · ${snap.activeZoneLabel}`
              : 'Muted by default · Enable ambient forest breeze, vaulted limestone acoustics, or archive room tone'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-uiverse-raw="true"
            data-testid="soundscape-power-toggle"
            onClick={() => museumAudio.setEnabled(!snap.enabled)}
            aria-pressed={snap.enabled}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border transition-colors rounded-none cursor-pointer ${
              snap.enabled
                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-medium'
                : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
            }`}
          >
            {snap.enabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{snap.enabled ? 'Sound On' : 'Enable Sound'}</span>
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={onClose}
            aria-label="Close ambient audio control panel"
            className="p-1.5 border border-[#0B0B0B] text-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] rounded-none cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Master Level + Auto-Sync Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-[#F7F7F5] border border-[#0B0B0B]/20 px-4 py-3">
        <label className="sm:col-span-7 block space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#0B0B0B]">
            <span className="font-medium">Master Ambience Volume</span>
            <span className="text-[#3D6EF2] font-semibold tabular-nums" data-testid="soundscape-master-readout">
              {formatGainPercent(snap.masterVolume)}
            </span>
          </div>
          <input
            type="range"
            aria-label="Master Ambience Volume"
            min={0}
            max={1}
            step={0.02}
            value={snap.masterVolume}
            onChange={(e) => {
              if (!snap.enabled) museumAudio.start();
              museumAudio.setMasterVolume(Number(e.target.value));
            }}
            className="w-full accent-[#3D6EF2] cursor-pointer"
          />
        </label>

        <div className="sm:col-span-5 flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 sm:border-l border-[#0B0B0B]/15 pt-3 sm:pt-0 sm:pl-4">
          <div className="text-left sm:text-right">
            <span className="block text-[10px] uppercase tracking-[0.14em] text-[#0B0B0B] font-medium">
              Auto-Sync Zone
            </span>
            <span className="block text-[11px] text-[#666666] truncate max-w-[140px]">
              {snap.activeZoneLabel}
            </span>
          </div>
          <button
            type="button"
            data-uiverse-raw="true"
            role="switch"
            aria-checked={snap.autoMatchScene}
            data-testid="soundscape-autosync-toggle"
            onClick={() => {
              if (!snap.enabled) museumAudio.start();
              museumAudio.setAutoMatchScene(!snap.autoMatchScene, viewMode);
            }}
            className={`px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] border rounded-none cursor-pointer shrink-0 ${
              snap.autoMatchScene
                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-medium'
                : 'bg-[#FFFFFF] border-[#0B0B0B]/35 text-[#3F3F3F]'
            }`}
          >
            {snap.autoMatchScene ? 'Synced' : 'Manual'}
          </button>
        </div>
      </div>

      {/* Acoustic Preset Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[#666666]">
          <span>Acoustic Environment Presets</span>
          <span className="text-[#3D6EF2] font-medium truncate">{activePresetMeta.label}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {SOUNDSCAPE_PRESETS.map((preset) => {
            const active = snap.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                data-uiverse-raw="true"
                data-testid={`soundscape-preset-${preset.id}`}
                onClick={() => {
                  if (!snap.enabled) museumAudio.start();
                  museumAudio.setPreset(preset.id);
                }}
                className={`px-2.5 py-2 text-left border rounded-none cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] font-medium'
                    : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#0B0B0B] hover:border-[#3D6EF2]'
                }`}
              >
                <span className="block text-[11px] leading-tight truncate">{preset.shortLabel}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#666666]">{activePresetMeta.subtitle}</p>
      </div>

      {/* Individual Spatial Channel Mixers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        {SOUNDSCAPE_CHANNELS.map((ch) => {
          const Icon = CHANNEL_ICON[ch.id];
          const val = snap.channels[ch.id];
          return (
            <div
              key={ch.id}
              className="bg-[#FFFFFF] border border-[#0B0B0B]/25 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B0B0B]">
                  <Icon className="w-3.5 h-3.5 text-[#3D6EF2] shrink-0" aria-hidden="true" />
                  <span>{ch.shortLabel}</span>
                </span>
                <span
                  data-testid={`soundscape-channel-readout-${ch.id}`}
                  className="text-[11px] tabular-nums text-[#3D6EF2] font-medium"
                >
                  {formatGainPercent(val)}
                </span>
              </div>
              <input
                type="range"
                aria-label={`${ch.label} volume`}
                data-testid={`soundscape-slider-${ch.id}`}
                min={0}
                max={1}
                step={0.02}
                value={val}
                onChange={(e) => {
                  if (!snap.enabled) museumAudio.start();
                  museumAudio.setChannelLevel(ch.id, Number(e.target.value));
                }}
                className="w-full accent-[#3D6EF2] cursor-pointer"
              />
              <p className="text-[10px] leading-snug text-[#666666]">{ch.description}</p>
            </div>
          );
        })}
      </div>

      {/* Wartime Acoustic Layers */}
      <div className="space-y-2 pt-3 border-t border-[#0B0B0B]/15">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
            Wartime Acoustic Layers
          </span>
          <button
            type="button"
            data-uiverse-raw="true"
            data-testid="soundscape-telegraph-burst"
            onClick={() => museumAudio.triggerTelegraphBurst()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors rounded-none cursor-pointer"
          >
            <Zap className="w-3 h-3 text-[#3D6EF2]" aria-hidden="true" />
            <span>Send Key</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {SOUNDSCAPE_EFFECT_META.map((effect) => {
            const Icon = EFFECT_ICON[effect.id];
            const active = snap.effects[effect.id];
            return (
              <button
                key={effect.id}
                type="button"
                data-uiverse-raw="true"
                data-testid={`soundscape-effect-${effect.id}`}
                aria-pressed={active}
                onClick={() => museumAudio.toggleEffect(effect.id)}
                className={`text-left p-2.5 border rounded-none transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F6F8FC] border-[#3D6EF2] text-[#0B0B0B]'
                    : 'bg-[#FFFFFF] border-[#0B0B0B]/20 text-[#0B0B0B] hover:border-[#0B0B0B]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#3D6EF2]' : 'text-[#666666]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{effect.shortLabel}</span>
                  </span>
                  <span
                    className={`text-[9px] uppercase tracking-[0.14em] px-1.5 py-0.5 border ${
                      active
                        ? 'border-[#3D6EF2] bg-[#3D6EF2] text-[#FFFFFF] font-medium'
                        : 'border-[#0B0B0B]/20 text-[#666666]'
                    }`}
                  >
                    {active ? 'On' : 'Off'}
                  </span>
                </div>
                <p className="text-[10px] leading-snug mt-1.5 text-[#666666]">
                  {effect.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Note + Optional Spoken Guide Integration */}
      <div className="pt-2.5 border-t border-[#0B0B0B]/15 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">
          Real-Time Web Audio Spatial Synthesis
        </span>
        {onToggleNarration && (
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={onToggleNarration}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border rounded-none cursor-pointer transition-colors ${
              isSpeaking
                ? 'bg-[#3D6EF2] border-[#3D6EF2] text-[#FFFFFF] font-medium'
                : 'bg-[#0B0B0B] border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
            }`}
          >
            {isSpeaking ? (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{narrationLabel}</span>
          </button>
        )}
      </div>
    </section>
  );
}
