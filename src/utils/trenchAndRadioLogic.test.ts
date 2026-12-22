import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGearFocusFraming,
  computeMinimumGearSeparation,
  computeTrenchLayerOffsets,
  findActiveTranscriptCue,
  formatBroadcastTimecode,
  frequencyToDialPercent,
} from './trenchAndRadioLogic';
import { TRENCH_GEAR_ANNOTATIONS, TRENCH_STRATA } from '../data/trenchCrossSection';
import { WARTIME_AUDIO_ARCHIVE } from '../data/oralHistoryAndBroadcasts';

test('trench cutaway offsets separate strata smoothly from 0 to 1', () => {
  const assembled = computeTrenchLayerOffsets(0);
  assert.equal(assembled.parapet, 0);
  assert.equal(assembled.revetment, 0);
  assert.equal(assembled.subsoil, 0);

  const exploded = computeTrenchLayerOffsets(1);
  assert.ok(exploded.parapet > exploded.revetment);
  assert.ok(exploded.revetment > exploded.subsoil);
  assert.ok(exploded.subsoil < 0);

  const clamped = computeTrenchLayerOffsets(4.2);
  assert.deepEqual(clamped, exploded);
});

test('trench gear annotations are uniquely spaced and reference valid strata', () => {
  const stratumIds = new Set(TRENCH_STRATA.map((s) => s.id));
  for (const gear of TRENCH_GEAR_ANNOTATIONS) {
    assert.ok(stratumIds.has(gear.stratumId), `Invalid stratum for ${gear.id}`);
    assert.ok(gear.name.length > 0);
    assert.ok(gear.archivalReference.length > 0);
  }
  const minDist = computeMinimumGearSeparation(TRENCH_GEAR_ANNOTATIONS.map((g) => g.anchorPos));
  assert.ok(minDist >= 0.65, `Expected non-overlapping gear anchors, got minDist=${minDist}`);
});

test('camera focus framing applies stratum explosion shift', () => {
  const offsets = computeTrenchLayerOffsets(0.5);
  const framing = computeGearFocusFraming([-1.5, 1.4, -0.6], offsets, 'parapet');
  assert.ok(Math.abs(framing.lookTarget[1] - (1.4 + offsets.parapet)) < 1e-6);
  assert.ok(framing.cameraPos[0] > framing.lookTarget[0]);
  assert.ok(framing.cameraPos[1] > framing.lookTarget[1]);
  assert.ok(framing.cameraPos[2] > framing.lookTarget[2]);
});

test('broadcast timecode formatter produces fixed MM:SS output', () => {
  assert.equal(formatBroadcastTimecode(0), '00:00');
  assert.equal(formatBroadcastTimecode(9), '00:09');
  assert.equal(formatBroadcastTimecode(65), '01:05');
  assert.equal(formatBroadcastTimecode(-5), '00:00');
});

test('transcript cue synchronization resolves exact active cue and boundary fallbacks', () => {
  const record = WARTIME_AUDIO_ARCHIVE[0];
  assert.ok(record.cues.length >= 3);

  const first = findActiveTranscriptCue(record.cues, 0);
  assert.equal(first?.id, record.cues[0].id);

  const second = findActiveTranscriptCue(record.cues, record.cues[1].startSec + 1);
  assert.equal(second?.id, record.cues[1].id);

  const last = findActiveTranscriptCue(record.cues, 999);
  assert.equal(last?.id, record.cues[record.cues.length - 1].id);
});

test('frequency dial percentage clamps inside 4%..96% console scale', () => {
  assert.equal(frequencyToDialPercent(5.0), 4);
  assert.equal(frequencyToDialPercent(11.0), 96);
  const mid = frequencyToDialPercent(8.0);
  assert.ok(mid > 45 && mid < 55);
  assert.equal(frequencyToDialPercent(2.0), 4);
  assert.equal(frequencyToDialPercent(25.0), 96);
});
