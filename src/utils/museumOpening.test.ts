import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARRIVAL_THRESHOLD_PILLARS,
  LOADER_GLYPH_SEQUENCE,
  OPENING_CHRONOLOGY_STOPS,
  OPENING_TRANSITIONAL_VIGNETTES,
  PROLOGUE_BEATS,
  formatMuseumProgressSummary,
  getInitialOpeningStage,
  getTransitionalVignettesForPhase,
  resolveOpeningAscentProgress,
  resolveOpeningCloudPalette,
  resolveOpeningPhaseKey,
  resolveOpeningScrollAction,
  shouldLockSpatialFrontPage,
  shouldMountPrimaryMuseumCanvas,
  shouldMountSecondaryScene,
  shouldPlayOpeningSequence,
  stepPrologueBeatIndex,
} from './museumOpening';

test('shouldPlayOpeningSequence defaults to direct-to-Rotunda boot unless showEntranceThreshold or introParam is enabled without overrides', () => {
  assert.equal(shouldPlayOpeningSequence({}), false);
  assert.equal(shouldPlayOpeningSequence({ introParam: true }), true);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true }), true);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, autostart: true }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, viewParam: 'rotunda' }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, galleryParam: 'gal-01' }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, artefactParam: 'art-enigma-m3' }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, tourParam: true }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: true, floorplanParam: true }), false);
  assert.equal(shouldPlayOpeningSequence({ showEntranceThreshold: false }), false);
});

test('shouldLockSpatialFrontPage enforces zero-scroll viewport lock when 3D WebGL is active', () => {
  assert.equal(shouldLockSpatialFrontPage('3d', false), true);
  assert.equal(shouldLockSpatialFrontPage('3d', true), false);
  assert.equal(shouldLockSpatialFrontPage('2d', false), false);
});

test('getInitialOpeningStage respects bypass and reducedMotion preferences', () => {
  assert.equal(getInitialOpeningStage(false, false), 'complete');
  assert.equal(getInitialOpeningStage(true, false), 'loading');
  assert.equal(getInitialOpeningStage(true, true), 'arrival');
});

test('deferred WebGL helpers prevent heavy 3D initialization from stalling intro playback', () => {
  assert.equal(shouldMountPrimaryMuseumCanvas('loading'), false);
  assert.equal(shouldMountPrimaryMuseumCanvas('arrival'), false);
  assert.equal(shouldMountPrimaryMuseumCanvas('prologue'), false);
  assert.equal(shouldMountPrimaryMuseumCanvas('dissolve'), false);
  assert.equal(shouldMountPrimaryMuseumCanvas('complete'), true);

  assert.equal(shouldMountSecondaryScene('loading'), false);
  assert.equal(shouldMountSecondaryScene('arrival'), false);
  assert.equal(shouldMountSecondaryScene('prologue'), false);
  assert.equal(shouldMountSecondaryScene('dissolve'), false);
  assert.equal(shouldMountSecondaryScene('complete'), true);
});

test('PROLOGUE_BEATS and ARRIVAL_THRESHOLD_PILLARS provide rich museum-specific depth and witness excerpts', () => {
  assert.equal(ARRIVAL_THRESHOLD_PILLARS.length, 3);
  for (const pillar of ARRIVAL_THRESHOLD_PILLARS) {
    assert.ok(pillar.metric.length > 3);
    assert.ok(pillar.label.length > 3);
    assert.ok(pillar.detail.length > 15);
  }

  assert.equal(PROLOGUE_BEATS.length, 3);
  assert.equal(LOADER_GLYPH_SEQUENCE.length, 4);
  for (const beat of PROLOGUE_BEATS) {
    assert.ok(beat.chapterNumeral.length >= 1);
    assert.ok(beat.headline.length > 20);
    assert.equal(`${beat.headlineLead}${beat.headlineEmphasis}`, beat.headline);
    assert.ok(beat.subline.length > 20);
    assert.ok(beat.archivalExcerpt.length > 25);
    assert.ok(beat.archivalAttribution.length > 10);
    assert.equal(/unesco/i.test(`${beat.eyebrow} ${beat.headline} ${beat.subline}`), false);
  }
});

test('stepPrologueBeatIndex clamps cleanly across the 3 prologue beats', () => {
  assert.equal(stepPrologueBeatIndex(0, -1), 0);
  assert.equal(stepPrologueBeatIndex(0, 1), 1);
  assert.equal(stepPrologueBeatIndex(1, 1), 2);
  assert.equal(stepPrologueBeatIndex(2, 1), 2);
});

test('resolveOpeningCloudPalette adapts ink & cloud colors across daylight, golden hour, twilight, and spotlight', () => {
  const day = resolveOpeningCloudPalette('daylight');
  const dawn = resolveOpeningCloudPalette('dawn');
  const twilight = resolveOpeningCloudPalette('twilight');
  const spotlight = resolveOpeningCloudPalette('spotlight');

  assert.equal(day.isDarkSky, false);
  assert.equal(dawn.isDarkSky, false);
  assert.equal(twilight.isDarkSky, true);
  assert.equal(spotlight.isDarkSky, true);
  assert.notEqual(day.zenithColor, twilight.zenithColor);
  assert.notEqual(dawn.horizonColor, day.horizonColor);
});

test('formatMuseumProgressSummary clamps explored counts and formats percentages cleanly', () => {
  const summary = formatMuseumProgressSummary({
    visitedGalleries: 4,
    totalGalleries: 15,
    savedArtefacts: 3,
    totalArtefacts: 28,
  });
  assert.equal(summary.galleriesExplored, 4);
  assert.equal(summary.galleriesPercent, 27);
  assert.match(summary.savedLabel, /^3 of 28/);

  const clamped = formatMuseumProgressSummary({
    visitedGalleries: 99,
    totalGalleries: 15,
    savedArtefacts: -2,
    totalArtefacts: 28,
  });
  assert.equal(clamped.galleriesExplored, 15);
  assert.equal(clamped.galleriesPercent, 100);
  assert.match(clamped.savedLabel, /^0 of 28/);
});

test('OPENING_TRANSITIONAL_VIGNETTES pairs balanced left/right war-museum artefacts with curator notes', () => {
  assert.equal(OPENING_CHRONOLOGY_STOPS.length, 5);
  assert.equal(OPENING_TRANSITIONAL_VIGNETTES.length, 10);
  for (const stop of OPENING_CHRONOLOGY_STOPS) {
    const items = getTransitionalVignettesForPhase(stop.id);
    assert.equal(items.length, 2, `Expected 2 transitional relics for ${stop.id}`);
    assert.ok(items.some((v) => v.side === 'left'));
    assert.ok(items.some((v) => v.side === 'right'));
    for (const v of items) {
      assert.ok(v.curatorNote.length > 15);
    }
  }
  assert.equal(resolveOpeningPhaseKey('arrival', 0), 'arrival');
  assert.equal(resolveOpeningPhaseKey('prologue', 1), 'stewardship');
  assert.equal(resolveOpeningPhaseKey('dissolve', 2), 'dissolve');
});

test('resolveOpeningAscentProgress increases monotonically through intro ascent', () => {
  const arrivalStart = resolveOpeningAscentProgress('arrival', 0, 0);
  const arrivalScroll = resolveOpeningAscentProgress('arrival', 0, 0.8);
  const beat1 = resolveOpeningAscentProgress('prologue', 0, 0);
  const beat2 = resolveOpeningAscentProgress('prologue', 1, 0);
  const beat3 = resolveOpeningAscentProgress('prologue', 2, 0);
  const dissolve = resolveOpeningAscentProgress('dissolve', 2, 0);
  assert.ok(arrivalStart < arrivalScroll);
  assert.ok(arrivalScroll < beat1);
  assert.ok(beat1 < beat2);
  assert.ok(beat2 < beat3);
  assert.ok(beat3 < dissolve);
});

test('resolveOpeningScrollAction supports both scroll-up ascent from arrival and bidirectional prologue stepping', () => {
  const partialUp = resolveOpeningScrollAction({
    stage: 'arrival',
    beatIdx: 0,
    deltaY: -60,
    currentAccum: 0,
    thresholdPx: 100,
  });
  assert.equal(partialUp.type, 'none');
  assert.ok(partialUp.scrollLift > 0.5);

  const enterUp = resolveOpeningScrollAction({
    stage: 'arrival',
    beatIdx: 0,
    deltaY: -60,
    currentAccum: partialUp.nextAccum,
    thresholdPx: 100,
  });
  assert.equal(enterUp.type, 'enter-prologue');

  const nextBeat = resolveOpeningScrollAction({
    stage: 'prologue',
    beatIdx: 0,
    deltaY: 120,
    currentAccum: 0,
    thresholdPx: 100,
  });
  assert.equal(nextBeat.type, 'next-beat');

  const prevBeat = resolveOpeningScrollAction({
    stage: 'prologue',
    beatIdx: 2,
    deltaY: -120,
    currentAccum: 0,
    thresholdPx: 100,
  });
  assert.equal(prevBeat.type, 'prev-beat');

  const backArrival = resolveOpeningScrollAction({
    stage: 'prologue',
    beatIdx: 0,
    deltaY: -120,
    currentAccum: 0,
    thresholdPx: 100,
  });
  assert.equal(backArrival.type, 'back-to-arrival');

  const invertedClimb = resolveOpeningScrollAction({
    stage: 'prologue',
    beatIdx: 0,
    deltaY: -120,
    currentAccum: 0,
    thresholdPx: 100,
    invertWheelPolarity: true,
  });
  assert.equal(invertedClimb.type, 'next-beat');
});
