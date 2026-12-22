import { WARTIME_AUDIO_ARCHIVE, type WartimeAudioRecord, type TranscriptCue } from '../data/oralHistoryAndBroadcasts';
import type { SoundscapePresetId } from './museumSoundscapeConfig';

export type BroadcastEraFilter = 'all' | 'ww1' | 'ww2';

/**
 * Recommends the most historically relevant period broadcast or field oral memoir
 * for the visitor's active museum exhibition route.
 */
export function recommendBroadcastForPath(pathname: string): WartimeAudioRecord {
  const path = pathname.toLowerCase();
  const byId = (id: string) =>
    WARTIME_AUDIO_ARCHIVE.find((r) => r.id === id) ?? WARTIME_AUDIO_ARCHIVE[0];

  if (path.includes('somme') || path.includes('verdun') || path.includes('passchendaele')) {
    return byId('audio-somme-veteran');
  }
  if (path.includes('normandy') || path.includes('bulge') || path.includes('el-alamein')) {
    return byId('audio-bbc-dday');
  }
  if (path.includes('britain') || path.includes('stalingrad') || path.includes('ww2')) {
    return byId('audio-murrow-blitz');
  }
  if (path.includes('life') || path.includes('technology') || path.includes('medals')) {
    return byId('audio-nursing-oral');
  }
  if (path.includes('ww1') || path.includes('gallipoli') || path.includes('marne') || path.includes('tannenberg')) {
    return byId('audio-christmas-truce');
  }
  return byId('audio-bbc-dday');
}

/**
 * Suggests an atmospheric field recording preset matching the active exhibition section.
 */
export function recommendSoundscapePresetForPath(pathname: string): SoundscapePresetId {
  const path = pathname.toLowerCase();
  if (path === '/' || path === '/museum') return 'auto';
  if (path.includes('battles') || path.includes('atlas') || path.includes('timeline')) {
    return 'archive';
  }
  if (path.includes('life') || path.includes('aftermath')) {
    return 'forest';
  }
  if (path.includes('research') || path.includes('documents') || path.includes('folio')) {
    return 'sanctuary';
  }
  return 'hall';
}

export function filterBroadcastsByEra(
  records: readonly WartimeAudioRecord[],
  era: BroadcastEraFilter
): WartimeAudioRecord[] {
  if (era === 'all') return [...records];
  return records.filter((r) => r.period === era);
}

export function formatBroadcastTimecode(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function resolveActiveBroadcastCue(
  record: WartimeAudioRecord,
  elapsedSec: number
): TranscriptCue | null {
  if (record.cues.length === 0) return null;
  const clamped = Math.max(0, Math.min(record.durationSec, elapsedSec));
  for (const cue of record.cues) {
    if (clamped >= cue.startSec && clamped < cue.endSec) {
      return cue;
    }
  }
  return record.cues[record.cues.length - 1];
}
