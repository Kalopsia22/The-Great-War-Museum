import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WARTIME_AUDIO_ARCHIVE } from '../data/oralHistoryAndBroadcasts';
import {
  filterBroadcastsByEra,
  formatBroadcastTimecode,
  recommendBroadcastForPath,
  recommendSoundscapePresetForPath,
  resolveActiveBroadcastCue,
} from './exhibitionAudio';

describe('exhibitionAudio helpers', () => {
  it('recommends historically relevant broadcasts for museum routes', () => {
    assert.equal(recommendBroadcastForPath('/battles/battle-somme').id, 'audio-somme-veteran');
    assert.equal(recommendBroadcastForPath('/battles/battle-verdun').id, 'audio-somme-veteran');
    assert.equal(recommendBroadcastForPath('/battles/battle-normandy').id, 'audio-bbc-dday');
    assert.equal(recommendBroadcastForPath('/ww2').id, 'audio-murrow-blitz');
    assert.equal(recommendBroadcastForPath('/life').id, 'audio-nursing-oral');
    assert.equal(recommendBroadcastForPath('/ww1').id, 'audio-christmas-truce');
    assert.equal(recommendBroadcastForPath('/unknown-wing').id, 'audio-bbc-dday');
  });

  it('maps routes to matching field recording presets', () => {
    assert.equal(recommendSoundscapePresetForPath('/'), 'auto');
    assert.equal(recommendSoundscapePresetForPath('/museum'), 'auto');
    assert.equal(recommendSoundscapePresetForPath('/battles'), 'archive');
    assert.equal(recommendSoundscapePresetForPath('/atlas'), 'archive');
    assert.equal(recommendSoundscapePresetForPath('/life'), 'forest');
    assert.equal(recommendSoundscapePresetForPath('/research'), 'sanctuary');
    assert.equal(recommendSoundscapePresetForPath('/medals'), 'hall');
  });

  it('filters broadcast archive cleanly by era', () => {
    const all = filterBroadcastsByEra(WARTIME_AUDIO_ARCHIVE, 'all');
    const ww1 = filterBroadcastsByEra(WARTIME_AUDIO_ARCHIVE, 'ww1');
    const ww2 = filterBroadcastsByEra(WARTIME_AUDIO_ARCHIVE, 'ww2');

    assert.equal(all.length, WARTIME_AUDIO_ARCHIVE.length);
    assert.ok(ww1.length > 0 && ww1.every((r) => r.period === 'ww1'));
    assert.ok(ww2.length > 0 && ww2.every((r) => r.period === 'ww2'));
    assert.equal(ww1.length + ww2.length, all.length);
  });

  it('formats timecodes safely for invalid and normal durations', () => {
    assert.equal(formatBroadcastTimecode(0), '00:00');
    assert.equal(formatBroadcastTimecode(65), '01:05');
    assert.equal(formatBroadcastTimecode(125.9), '02:05');
    assert.equal(formatBroadcastTimecode(-10), '00:00');
    assert.equal(formatBroadcastTimecode(Number.NaN), '00:00');
  });

  it('resolves synchronized transcript cue for playback elapsed time', () => {
    const sample = WARTIME_AUDIO_ARCHIVE[0];
    const firstCue = resolveActiveBroadcastCue(sample, 0);
    assert.ok(firstCue !== null);
    assert.equal(firstCue.startSec, sample.cues[0].startSec);

    const lastCue = resolveActiveBroadcastCue(sample, sample.durationSec + 50);
    assert.ok(lastCue !== null);
    assert.equal(lastCue.text, sample.cues[sample.cues.length - 1].text);

    const empty = resolveActiveBroadcastCue({ ...sample, cues: [] }, 5);
    assert.equal(empty, null);
  });
});
