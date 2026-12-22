import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SOUNDSCAPE_EFFECTS,
  SOUNDSCAPE_CHANNELS,
  SOUNDSCAPE_EFFECT_META,
  SOUNDSCAPE_PRESETS,
  clampGain,
  describeActiveZoneLabel,
  formatGainPercent,
  resolveChannelsForPreset,
  resolveMorsePattern,
  resolveZoneAutoMix,
} from './museumSoundscapeConfig';

test('clampGain and formatGainPercent bound invalid and extreme inputs cleanly', () => {
  assert.equal(clampGain(-0.4), 0);
  assert.equal(clampGain(1.75), 1);
  assert.equal(clampGain(Number.NaN), 0);
  assert.equal(clampGain(0.625), 0.625);

  assert.equal(formatGainPercent(0.846), '85%');
  assert.equal(formatGainPercent(-2), '0%');
  assert.equal(formatGainPercent(4), '100%');
});

test('resolveZoneAutoMix shifts emphasis cleanly from exterior forest to enclosed exhibition halls', () => {
  const exterior = resolveZoneAutoMix('exterior');
  const battleHall = resolveZoneAutoMix('room_ww1_battles');
  const conservation = resolveZoneAutoMix('chamber');

  assert.ok(exterior.forest > exterior.hall * 2);
  assert.ok(battleHall.hall > battleHall.forest * 3);
  assert.ok(conservation.archive > exterior.archive * 3);
  assert.equal(describeActiveZoneLabel('exterior'), 'Forest Grounds & Courtyard');
  assert.equal(describeActiveZoneLabel('room_ww2_battles'), 'Second World War Campaign Hall');
});

test('SOUNDSCAPE_CHANNELS and SOUNDSCAPE_PRESETS resolve deterministic mixes across all presets', () => {
  assert.equal(SOUNDSCAPE_CHANNELS.length, 3);
  assert.equal(SOUNDSCAPE_PRESETS.length, 5);

  const hallPreset = resolveChannelsForPreset('hall', 'exterior');
  assert.ok(hallPreset.hall > hallPreset.forest);

  const autoExterior = resolveChannelsForPreset('auto', 'exterior');
  assert.ok(autoExterior.forest > autoExterior.hall);

  const forestPreset = resolveChannelsForPreset('forest', 'room_ww1_battles');
  assert.ok(forestPreset.forest > 0.85);
});

test('SOUNDSCAPE_EFFECT_META and resolveMorsePattern expose authentic wartime audio layers', () => {
  assert.equal(SOUNDSCAPE_EFFECT_META.length, 3);
  assert.equal(DEFAULT_SOUNDSCAPE_EFFECTS.hallEcho, true);
  assert.equal(DEFAULT_SOUNDSCAPE_EFFECTS.radioStatic, false);
  assert.equal(DEFAULT_SOUNDSCAPE_EFFECTS.telegraphClicks, false);

  const cq = resolveMorsePattern('CQ', 80);
  // C (-.-.) = 4 pulses, Q (--.-) = 4 pulses => 8 pulses total
  assert.equal(cq.length, 8);
  assert.equal(cq[0].symbol, '-');
  assert.equal(cq[0].durationMs, 240);
  assert.equal(cq[1].symbol, '.');
  assert.equal(cq[1].durationMs, 80);
  assert.ok(cq[7].offsetMs > cq[0].offsetMs);
});
