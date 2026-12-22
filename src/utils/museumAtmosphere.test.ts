import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATMOSPHERE_PRESETS,
  computeAtmosphereLighting,
  formatLocalClockTime,
  getAtmosphereDefaults,
  resolveAtmosphereFromClock,
} from './museumAtmosphere';

test('getAtmosphereDefaults configures distinct solar altitudes and spotlight intensities for all four modes', () => {
  const dawn = getAtmosphereDefaults('dawn');
  const daylight = getAtmosphereDefaults('daylight');
  const twilight = getAtmosphereDefaults('twilight');
  const spotlight = getAtmosphereDefaults('spotlight');

  assert.equal(ATMOSPHERE_PRESETS.length, 4);
  assert.ok(dawn.sunElevationDeg < 20);
  assert.ok(daylight.sunElevationDeg > 45);
  assert.ok(twilight.interiorGlow > daylight.interiorGlow);
  assert.ok(spotlight.spotlightIntensity > daylight.spotlightIntensity);
});

test('computeAtmosphereLighting responds cleanly to solar elevation, mist density, and spotlight sliders', () => {
  const lowSun = computeAtmosphereLighting({
    ...getAtmosphereDefaults('dawn'),
    sunElevationDeg: 8,
    mistDensity: 2.0,
    spotlightIntensity: 2.2,
  });
  const highSun = computeAtmosphereLighting({
    ...getAtmosphereDefaults('daylight'),
    sunElevationDeg: 80,
    mistDensity: 0.4,
    spotlightIntensity: 0.5,
  });

  assert.ok(highSun.sunPosition[1] > lowSun.sunPosition[1] * 2);
  assert.ok(lowSun.fogDensity > highSun.fogDensity * 3);
  assert.ok(lowSun.activeSpotlightIntensity > highSun.activeSpotlightIntensity);

  const archivalSpot = computeAtmosphereLighting(getAtmosphereDefaults('spotlight'));
  assert.ok(archivalSpot.hemiIntensity < highSun.hemiIntensity);
  assert.ok(archivalSpot.activeBeamOpacity > highSun.activeBeamOpacity);
});

test('resolveAtmosphereFromClock maps morning golden hour, daylight, evening golden hour, and twilight from local time', () => {
  const morning = resolveAtmosphereFromClock(new Date(2026, 11, 15, 6, 30, 0));
  assert.equal(morning.phaseId, 'morning_golden_hour');
  assert.equal(morning.preset, 'dawn');
  assert.ok(morning.state.sunAzimuthDeg < 0);
  assert.equal(formatLocalClockTime(new Date(2026, 11, 15, 6, 30, 0)), '6:30 AM');

  const midday = resolveAtmosphereFromClock(new Date(2026, 11, 15, 12, 30, 0));
  assert.equal(midday.phaseId, 'daylight');
  assert.equal(midday.preset, 'daylight');
  assert.ok(midday.state.sunElevationDeg >= 55);

  const eveningGold = resolveAtmosphereFromClock(new Date(2026, 11, 15, 17, 45, 0));
  assert.equal(eveningGold.phaseId, 'evening_golden_hour');
  assert.equal(eveningGold.preset, 'dawn');
  assert.ok(eveningGold.state.sunAzimuthDeg > 0);
  const eveningLighting = computeAtmosphereLighting(eveningGold.state);
  assert.equal(eveningLighting.label, 'Evening Golden Hour');

  const dusk = resolveAtmosphereFromClock(new Date(2026, 11, 15, 20, 28, 0));
  assert.equal(dusk.phaseId, 'twilight');
  assert.equal(dusk.preset, 'twilight');
  assert.equal(dusk.phaseLabel, 'Evening Twilight');
  assert.equal(dusk.localTimeLabel, '8:28 PM');

  const night = resolveAtmosphereFromClock(new Date(2026, 11, 16, 2, 16, 0));
  assert.equal(night.phaseId, 'twilight');
  assert.equal(night.preset, 'twilight');
  assert.equal(night.phaseLabel, 'Night Blue Hour');
  assert.ok(night.state.interiorGlow > midday.state.interiorGlow);

  const preDawn = resolveAtmosphereFromClock(new Date(2026, 11, 16, 4, 45, 0));
  assert.equal(preDawn.phaseId, 'twilight');
  assert.equal(preDawn.phaseLabel, 'Pre-Dawn Twilight');
});

