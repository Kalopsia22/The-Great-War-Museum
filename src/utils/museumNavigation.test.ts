import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSEUM_GALLERIES, ARTEFACTS } from '../data/museumAndArchive';
import { BATTLES } from '../data/battles';
import { CURATORIAL_MEDIA } from '../data/media';
import {
  computeArchitecturalOverview,
  computeHelicalGalleryStations,
  computeCameraOnHelicalRamp,
  progressToNearestGalleryIndex,
  computeRotundaFloorplanNodes,
  computeGalleryPlinthLayout,
  computeBattleHallStations,
  getCameraFramingForMode,
  getAmphitheatreStopFraming,
  getRotundaCourtyardStopFraming,
  resolveVestibuleGatewayStopIndex,
  getRoomReturnDoors,
  getGalleryVisualKey,
  getWallExhibitsForGallery,
  clampRotundaWalkPosition,
  isWalkableSpatialMode,
  resolveWalkBoundaryForMode,
  findNearbyWalkDoorway,
  ATLAS_CAMPAIGN_PINS,
  stepGuidedTour,
  stepGalleryIndex,
  computeRelicParallaxTilt,
  computeRelicSpotlightPhase,
  computeEntranceParallaxState,
  computePortalGlideCameraPath,
  shouldShowEntranceOnBoot,
  ENTRANCE_PORTAL_IMAGE,
  shouldWheelAdvanceSpiralRamp,
  computeTrailProgress,
  resolveUnlockedBadges,
  getExhibitionTrailById,
  AVIATION_HALL_STATIONS,
  EXHIBITION_TRAILS,
  COMPLETION_BADGES,
  AMPHITHEATRE_SANCTUARY_STOPS,
  ROTUNDA_COURTYARD_STOPS,
  ROTUNDA_START_GATEWAYS,
  BATTLE_VESTIBULE_CONFIG,
  GUIDED_TOUR_STOPS,
  WING_OVERVIEW_MARKERS,
} from './museumNavigation';

test('computeRotundaFloorplanNodes generates distinct spiral coordinates for all museum rooms inside 360x360 blueprint', () => {
  const nodes = computeRotundaFloorplanNodes(MUSEUM_GALLERIES);
  assert.equal(nodes.length, MUSEUM_GALLERIES.length);
  assert.ok(nodes.length >= 15);
  for (const node of nodes) {
    assert.ok(node.x >= 20 && node.x <= 340, `x out of bounds: ${node.x}`);
    assert.ok(node.y >= 20 && node.y <= 340, `y out of bounds: ${node.y}`);
  }
  assert.ok(nodes[nodes.length - 1].ringRadius > nodes[0].ringRadius);
});

test('computeArchitecturalOverview and WING_OVERVIEW_MARKERS map ascending rooms and 5 wing corridors cleanly', () => {
  const overview = computeArchitecturalOverview(MUSEUM_GALLERIES);
  assert.equal(overview.length, MUSEUM_GALLERIES.length);
  assert.equal(overview[0].ascentPercent, 0);
  assert.equal(overview[overview.length - 1].ascentPercent, 100);

  for (let i = 1; i < overview.length; i++) {
    assert.ok(overview[i].elevationMeters > overview[i - 1].elevationMeters);
    assert.ok(overview[i].ascentPercent > overview[i - 1].ascentPercent);
    assert.ok(overview[i].svgX >= 25 && overview[i].svgX <= 335);
    assert.ok(overview[i].svgY >= 25 && overview[i].svgY <= 335);
  }

  assert.equal(WING_OVERVIEW_MARKERS.length, 6);
  for (const marker of WING_OVERVIEW_MARKERS) {
    assert.ok(marker.svgX >= 15 && marker.svgX <= 345);
    assert.ok(marker.svgY >= 15 && marker.svgY <= 345);
    assert.ok(Math.hypot(marker.position3D[0], marker.position3D[2]) > 11);
  }
});

test('computeHelicalGalleryStations produces ascending 3D ramp stations with unobstructed cameras', () => {
  const stations = computeHelicalGalleryStations(MUSEUM_GALLERIES);
  assert.equal(stations.length, MUSEUM_GALLERIES.length);
  for (let i = 1; i < stations.length; i++) {
    assert.ok(
      stations[i].elevationY > stations[i - 1].elevationY,
      `Station ${i} elevation did not ascend`
    );
    assert.ok(
      stations[i].angleRad > stations[i - 1].angleRad,
      `Station ${i} azimuth did not advance`
    );
  }
  for (const st of stations) {
    const plinthR = Math.hypot(st.plinthPosition[0], st.plinthPosition[2]);
    const camR = Math.hypot(st.cameraPosition[0], st.cameraPosition[2]);
    assert.ok(plinthR > 8.5 && plinthR < 9.5, `Plinth off ramp radius: ${plinthR}`);
    assert.ok(camR > 4.8 && camR < 6.5, `Camera not inside open atrium ring: ${camR}`);
    assert.ok(st.cameraPosition[1] > st.elevationY + 1.5);
  }
});

test('computeCameraOnHelicalRamp interpolates smoothly upward across progress 0..1 and resolves nearest gallery', () => {
  const start = computeCameraOnHelicalRamp(0);
  const mid = computeCameraOnHelicalRamp(0.5);
  const top = computeCameraOnHelicalRamp(1);
  assert.ok(mid.position[1] > start.position[1] && top.position[1] > mid.position[1]);
  assert.equal(progressToNearestGalleryIndex(0, MUSEUM_GALLERIES.length), 0);
  assert.equal(progressToNearestGalleryIndex(0.5, MUSEUM_GALLERIES.length), Math.round((MUSEUM_GALLERIES.length - 1) * 0.5));
  assert.equal(progressToNearestGalleryIndex(1, MUSEUM_GALLERIES.length), MUSEUM_GALLERIES.length - 1);
});

test('computeGalleryPlinthLayout arranges 3D artefacts symmetrically with non-overlapping floor positions', () => {
  const placements = computeGalleryPlinthLayout(ARTEFACTS);
  assert.ok(placements.length >= 3 && placements.length <= 5);
  for (let i = 1; i < placements.length; i++) {
    const dx = placements[i].position[0] - placements[i - 1].position[0];
    const dz = placements[i].position[2] - placements[i - 1].position[2];
    const dist = Math.hypot(dx, dz);
    assert.ok(dist > 1.2, `Plinths too close: ${dist}`);
  }
});

test('computeBattleHallStations maps every WWI and WWII battle to an unobstructed plinth and relic or photoframe', () => {
  const ww1 = computeBattleHallStations('ww1', BATTLES, ARTEFACTS);
  const ww2 = computeBattleHallStations('ww2', BATTLES, ARTEFACTS);

  assert.equal(ww1.length, BATTLES.filter((b) => b.period === 'ww1').length);
  assert.equal(ww2.length, BATTLES.filter((b) => b.period === 'ww2').length);
  assert.ok(ww1.length >= 9);
  assert.ok(ww2.length >= 8);

  for (const st of [...ww1, ...ww2]) {
    assert.ok(
      st.displayKind === 'relic3d' || st.displayKind === 'photoframe',
      `Unexpected displayKind on ${st.battle.id}: ${st.displayKind}`
    );
    assert.ok(
      st.artefact.imageKey && CURATORIAL_MEDIA[st.artefact.imageKey],
      `Battle ${st.battle.id} artefact missing curated media`
    );
    if (st.displayKind === 'relic3d') {
      assert.notEqual(
        st.artefact.model3DType,
        'none',
        `Battle ${st.battle.id} relic3d station must have a 3D model`
      );
    }
    assert.ok(st.cameraFocusPosition[2] > st.plinthPosition[2], 'Camera must face plinth cleanly');
  }
  assert.equal(BATTLE_VESTIBULE_CONFIG.vestibule_ww1.roomMode, 'room_ww1_battles');
  assert.equal(BATTLE_VESTIBULE_CONFIG.vestibule_ww2.roomMode, 'room_ww2_battles');

  const ww1GatewayIdx = resolveVestibuleGatewayStopIndex('vestibule_ww1');
  const ww2GatewayIdx = resolveVestibuleGatewayStopIndex('vestibule_ww2');
  assert.equal(AMPHITHEATRE_SANCTUARY_STOPS[ww1GatewayIdx]?.actionMode, 'vestibule_ww1');
  assert.equal(AMPHITHEATRE_SANCTUARY_STOPS[ww2GatewayIdx]?.actionMode, 'vestibule_ww2');
});

test('getCameraFramingForMode returns distinct unobstructed framing for all spatial modes including battle vestibules and halls', () => {
  const exterior = getCameraFramingForMode('exterior');
  const rotunda = getCameraFramingForMode('rotunda');
  const chamber = getCameraFramingForMode('chamber');
  const amphitheatre = getCameraFramingForMode('amphitheatre');
  const wingAtlas = getCameraFramingForMode('wing_atlas');
  const wingAviation = getCameraFramingForMode('wing_aviation');
  const wingRemembrance = getCameraFramingForMode('wing_remembrance');
  const wingAuditorium = getCameraFramingForMode('wing_auditorium');
  const vestWw1 = getCameraFramingForMode('vestibule_ww1');
  const roomWw1 = getCameraFramingForMode('room_ww1_battles');
  const vestWw2 = getCameraFramingForMode('vestibule_ww2');
  const roomWw2 = getCameraFramingForMode('room_ww2_battles');

  assert.deepEqual(exterior, getRotundaCourtyardStopFraming(1));
  assert.ok(amphitheatre.position[1] > rotunda.position[1]);
  assert.ok(chamber.position[2] < rotunda.position[2]);
  assert.equal(chamber.target[1], 1.05);
  assert.ok(wingAtlas.position[2] > wingAtlas.target[2], 'Atlas camera must face central table');
  assert.ok(wingAviation.position[2] > wingAviation.target[2], 'Aviation camera must face suspended Spitfire and plinths');
  assert.ok(wingRemembrance.position[2] > wingRemembrance.target[2], 'Remembrance camera must face memorial cenotaph');
  assert.ok(wingAuditorium.position[2] > wingAuditorium.target[2], 'Auditorium camera must face proscenium stage');
  assert.ok(vestWw1.position[2] > vestWw1.target[2]);
  assert.ok(vestWw2.position[2] > vestWw2.target[2]);
  assert.ok(roomWw1.position[2] > roomWw1.target[2]);
  assert.ok(roomWw2.position[2] > roomWw2.target[2]);
});

test('guided tour stops and gallery visual keys reference valid museum artefacts, galleries, and distinct relic media', () => {
  const artefactIds = new Set(ARTEFACTS.map((a) => a.id));
  const galleryIds = new Set(MUSEUM_GALLERIES.map((g) => g.id));

  for (const stop of GUIDED_TOUR_STOPS) {
    assert.ok(galleryIds.has(stop.galleryId), `Missing gallery: ${stop.galleryId}`);
    assert.ok(artefactIds.has(stop.artefactId), `Missing artefact: ${stop.artefactId}`);
  }

  for (const art of ARTEFACTS) {
    assert.ok(art.imageKey && CURATORIAL_MEDIA[art.imageKey], `Missing imageKey for ${art.id}`);
  }

  const threeDArtefacts = ARTEFACTS.filter((a) => a.model3DType !== 'none');
  const threeDImages = new Set(threeDArtefacts.map((a) => a.imageKey));
  assert.equal(threeDImages.size, threeDArtefacts.length, 'Each 3D relic should map to its own distinct specimen visual');

  for (const gal of MUSEUM_GALLERIES) {
    const visualKey = getGalleryVisualKey(gal.id);
    assert.ok(CURATORIAL_MEDIA[visualKey], `Missing visual key ${visualKey} for ${gal.id}`);
    const exhibits = getWallExhibitsForGallery(gal);
    assert.equal(exhibits.length, 4);
    for (const ex of exhibits) {
      assert.ok(CURATORIAL_MEDIA[ex.imageKey], `Missing wall imageKey ${ex.imageKey} for ${gal.id}`);
    }
  }
});

test('clampRotundaWalkPosition keeps visitor inside walkable sanctuary bounds', () => {
  const inside = clampRotundaWalkPosition(2.5, 3.2);
  assert.equal(inside.x, 2.5);
  assert.equal(inside.z, 3.2);

  const tooClose = clampRotundaWalkPosition(0.5, 0.5);
  assert.ok(Math.hypot(tooClose.x, tooClose.z) >= 2.64);

  const tooFar = clampRotundaWalkPosition(12.0, 12.0);
  assert.ok(Math.hypot(tooFar.x, tooFar.z) <= 9.86);
});

test('guided tour and gallery stepping wrap cleanly in both directions', () => {
  assert.equal(stepGuidedTour(0, -1), GUIDED_TOUR_STOPS.length - 1);
  assert.equal(stepGuidedTour(GUIDED_TOUR_STOPS.length - 1, 1), 0);
  assert.equal(stepGalleryIndex(0, -1, MUSEUM_GALLERIES.length), MUSEUM_GALLERIES.length - 1);
  assert.equal(stepGalleryIndex(MUSEUM_GALLERIES.length - 1, 1, MUSEUM_GALLERIES.length), 0);
});

test('AMPHITHEATRE_SANCTUARY_STOPS and ROTUNDA_START_GATEWAYS define 3 gateways (WW1, Artefacts & Relics, WW2)', () => {
  assert.equal(AMPHITHEATRE_SANCTUARY_STOPS.length, 3);
  assert.equal(ROTUNDA_START_GATEWAYS.length, 3);

  const stopModes = new Set(AMPHITHEATRE_SANCTUARY_STOPS.map((s) => s.actionMode));
  assert.ok(stopModes.has('vestibule_ww1'));
  assert.ok(stopModes.has('vestibule_ww2'));
  assert.ok(stopModes.has('amphitheatre'));

  const gatewayModes = new Set(ROTUNDA_START_GATEWAYS.map((g) => g.wingMode));
  assert.deepEqual(gatewayModes, new Set(['vestibule_ww1', 'amphitheatre', 'vestibule_ww2']));

  const first = getAmphitheatreStopFraming(0);
  const wrappedNeg = getAmphitheatreStopFraming(-3);
  const last = getAmphitheatreStopFraming(-1);
  assert.deepEqual(first, wrappedNeg);
  assert.deepEqual(last, {
    position: AMPHITHEATRE_SANCTUARY_STOPS[2].position,
    target: AMPHITHEATRE_SANCTUARY_STOPS[2].target,
  });
});

test('computeRelicParallaxTilt and computeRelicSpotlightPhase clamp motion and respect reducedMotion', () => {
  const tilted = computeRelicParallaxTilt(2.5, -2.5, 8, false);
  assert.equal(tilted.rotateY, 8);
  assert.equal(tilted.rotateX, 8);

  const staticTilt = computeRelicParallaxTilt(1, 1, 8, true);
  assert.deepEqual(staticTilt, { rotateX: 0, rotateY: 0, shiftX: 0, shiftY: 0 });

  const phase = computeRelicSpotlightPhase(1.2, false);
  assert.ok(phase.zoomScale > 1.0 && phase.beamPos >= 0 && phase.beamPos <= 1);
  const staticPhase = computeRelicSpotlightPhase(1.2, true);
  assert.equal(staticPhase.zoomScale, 1);
});

test('computeEntranceParallaxState produces smooth dolly breathing and respects reducedMotion', () => {
  assert.equal(ENTRANCE_PORTAL_IMAGE, '/assets/aistudio/im3_2b775486.jpeg');
  const active = computeEntranceParallaxState(1.8, -1.5, 2.0, false);
  assert.ok(active.scale > 1.02 && active.scale < 1.12);
  assert.equal(active.rotateY, 3.0);
  assert.equal(active.rotateX, 2.4);
  assert.ok(active.portalGlow >= 0.4 && active.portalGlow <= 1.0);

  const reduced = computeEntranceParallaxState(1, 1, 5.0, true);
  assert.equal(reduced.panX, 0);
  assert.equal(reduced.panY, 0);
  assert.equal(reduced.rotateX, 0);
  assert.equal(reduced.rotateY, 0);
});

test('shouldShowEntranceOnBoot and ENTRANCE_PORTAL_IMAGE', () => {
  assert.ok(shouldShowEntranceOnBoot({ introParam: true }));
});

test('shouldShowEntranceOnBoot boots straight into Rotunda unless introParam or showEntranceThreshold is explicitly set without deep links', () => {
  assert.equal(shouldShowEntranceOnBoot({}), false);
  assert.equal(shouldShowEntranceOnBoot({ introParam: true }), true);
  assert.equal(shouldShowEntranceOnBoot({ introParam: true, viewParam: 'rotunda' }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true }), true);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, autostart: true }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, artefactParam: 'art-enigma-m3' }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, galleryParam: 'gal-04' }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, viewParam: 'rotunda' }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, tourParam: true }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: true, floorplanParam: true }), false);
  assert.equal(shouldShowEntranceOnBoot({ showEntranceThreshold: false, viewParam: 'exterior' }), false);
});

test('getRoomReturnDoors defines bidirectional 3D doorway routes across rotunda, vestibules, halls, galleries, and wings', () => {
  const exteriorDoors = getRoomReturnDoors('exterior');
  assert.equal(exteriorDoors.length, 0);

  const rotundaDoors = getRoomReturnDoors('rotunda');
  assert.ok(!rotundaDoors.some((d) => d.targetMode === 'exterior'));
  assert.ok(rotundaDoors.some((d) => d.targetMode === 'amphitheatre'));

  const vest1Doors = getRoomReturnDoors('vestibule_ww1');
  assert.deepEqual(
    new Set(vest1Doors.map((d) => d.targetMode)),
    new Set(['room_ww1_battles', 'rotunda', 'vestibule_ww2'])
  );

  const vest2Doors = getRoomReturnDoors('vestibule_ww2');
  assert.deepEqual(
    new Set(vest2Doors.map((d) => d.targetMode)),
    new Set(['room_ww2_battles', 'rotunda', 'vestibule_ww1'])
  );

  const room1Doors = getRoomReturnDoors('room_ww1_battles');
  assert.deepEqual(new Set(room1Doors.map((d) => d.targetMode)), new Set(['vestibule_ww1', 'rotunda']));

  const room2Doors = getRoomReturnDoors('room_ww2_battles');
  assert.deepEqual(new Set(room2Doors.map((d) => d.targetMode)), new Set(['vestibule_ww2', 'rotunda']));

  const galleryDoors = getRoomReturnDoors('amphitheatre');
  assert.deepEqual(new Set(galleryDoors.map((d) => d.targetMode)), new Set(['rotunda', 'vestibule_ww1']));

  const chamberDoors = getRoomReturnDoors('chamber');
  assert.deepEqual(new Set(chamberDoors.map((d) => d.targetMode)), new Set(['amphitheatre', 'rotunda']));

  for (const wing of ['wing_atlas', 'wing_aviation', 'wing_remembrance', 'wing_auditorium'] as const) {
    const wingDoors = getRoomReturnDoors(wing);
    assert.ok(wingDoors.some((d) => d.targetMode === 'rotunda'), `${wing} must have return door to rotunda`);
  }
});

test('ROTUNDA_COURTYARD_STOPS and getRotundaCourtyardStopFraming define Auditorium, Galleries, and Vestibules with modulo wrap', () => {
  assert.equal(ROTUNDA_COURTYARD_STOPS.length, 3);
  assert.deepEqual(
    ROTUNDA_COURTYARD_STOPS.map((s) => s.id),
    ['auditorium', 'galleries', 'vestibules']
  );

  const center = getRotundaCourtyardStopFraming(1);
  assert.deepEqual(center.position, [0.0, 3.15, 13.8]);
  assert.deepEqual(center.target, [0.0, 3.65, -3.2]);

  assert.deepEqual(getRotundaCourtyardStopFraming(0), getRotundaCourtyardStopFraming(-3));
  assert.deepEqual(getRotundaCourtyardStopFraming(-1), {
    position: ROTUNDA_COURTYARD_STOPS[2].position,
    target: ROTUNDA_COURTYARD_STOPS[2].target,
  });
});

test('computePortalGlideCameraPath approaches doorway arch cleanly then crosses straight through local -Z threshold', () => {
  const start = computePortalGlideCameraPath({
    fromPosition: [0, 2.8, 12],
    fromTarget: [0, 2.2, -2],
    doorPosition: [0, 0.02, -5.8],
    doorRotationY: 0,
    progress: 0,
  });
  const thresholdApproach = computePortalGlideCameraPath({
    fromPosition: [0, 2.8, 12],
    fromTarget: [0, 2.2, -2],
    doorPosition: [0, 0.02, -5.8],
    doorRotationY: 0,
    progress: 0.45,
  });
  const crossingExit = computePortalGlideCameraPath({
    fromPosition: [0, 2.8, 12],
    fromTarget: [0, 2.2, -2],
    doorPosition: [0, 0.02, -5.8],
    doorRotationY: 0,
    progress: 1.0,
  });

  assert.equal(start.phase, 'approach');
  assert.equal(start.mistAlpha, 0);
  assert.ok(thresholdApproach.position[2] > -5.8, 'Approach must pause in front of doorway threshold');
  assert.equal(crossingExit.phase, 'crossing');
  assert.ok(crossingExit.position[2] < -5.8, 'Crossing must pass straight through doorway along -Z');
  assert.ok(crossingExit.mistAlpha > thresholdApproach.mistAlpha);
});

test('ATLAS_CAMPAIGN_PINS, resolveWalkBoundaryForMode, and findNearbyWalkDoorway enforce walkable bounds and doorway prompts', () => {
  assert.equal(ATLAS_CAMPAIGN_PINS.length, 7);
  assert.deepEqual(
    ATLAS_CAMPAIGN_PINS.map((p) => p.year),
    [1914, 1916, 1918, 1939, 1942, 1944, 1945]
  );

  assert.equal(isWalkableSpatialMode('rotunda'), true);
  assert.equal(isWalkableSpatialMode('wing_atlas'), true);
  assert.equal(isWalkableSpatialMode('wing_auditorium'), true);
  assert.equal(isWalkableSpatialMode('chamber'), false);

  // Keeps clear of central Obsidian Meridian Table at [0, -1.6]
  const pushedOut = resolveWalkBoundaryForMode('wing_atlas', 0.2, -1.5);
  assert.ok(Math.hypot(pushedOut.x, pushedOut.z + 1.6) >= 2.44);

  // Keeps clear of Auditorium proscenium stage
  const clampedAud = resolveWalkBoundaryForMode('wing_auditorium', 0, -9.0);
  assert.ok(clampedAud.z >= -4.35);

  // Detects nearby doorway inside Cartographic Atlas Wing (mounted flush on octagon wall facet)
  const nearAtlasDoor = findNearbyWalkDoorway('wing_atlas', -4.3, -9.8);
  assert.equal(nearAtlasDoor?.targetMode, 'rotunda');

  // Detects approach toward Rotunda West WWI Vestibule & East Auditorium arches
  const nearWestArch = findNearbyWalkDoorway('rotunda', -8.6, -5.6);
  assert.equal(nearWestArch?.targetMode, 'vestibule_ww1');
  const nearAuditoriumArch = findNearbyWalkDoorway('rotunda', 6.2, -7.2);
  assert.equal(nearAuditoriumArch?.targetMode, 'wing_auditorium');

  // Far from doors returns null
  assert.equal(findNearbyWalkDoorway('wing_atlas', 0, 5.5), null);
});

test('shouldWheelAdvanceSpiralRamp allows courtyard touchpad zoom and pinch zoom without hijacking OrbitControls', () => {
  assert.equal(
    shouldWheelAdvanceSpiralRamp({
      enteredMuseum: true,
      viewMode: 'rotunda',
      rotundaExploreMode: 'courtyard',
      vrMode: 'standard',
      ctrlKey: false,
      metaKey: false,
    }),
    false
  );
  assert.equal(
    shouldWheelAdvanceSpiralRamp({
      enteredMuseum: true,
      viewMode: 'rotunda',
      rotundaExploreMode: 'spiral',
      vrMode: 'standard',
      ctrlKey: true,
      metaKey: false,
    }),
    false
  );
  assert.equal(
    shouldWheelAdvanceSpiralRamp({
      enteredMuseum: true,
      viewMode: 'rotunda',
      rotundaExploreMode: 'spiral',
      vrMode: 'standard',
      ctrlKey: false,
      metaKey: false,
    }),
    true
  );
});

test('AVIATION_HALL_STATIONS, EXHIBITION_TRAILS, and COMPLETION_BADGES validate spatial trails and progression badges', () => {
  const artefactIds = new Set(ARTEFACTS.map((a) => a.id));
  const galleryIds = new Set(MUSEUM_GALLERIES.map((g) => g.id));

  assert.equal(AVIATION_HALL_STATIONS.length, 4);
  for (const st of AVIATION_HALL_STATIONS) {
    assert.ok(artefactIds.has(st.artefactId), `Missing aviation artefact: ${st.artefactId}`);
    assert.ok(st.cameraFocusPosition[2] > st.plinthPosition[2]);
  }

  assert.equal(EXHIBITION_TRAILS.length, 3);
  assert.equal(COMPLETION_BADGES.length, 5);
  for (const trail of EXHIBITION_TRAILS) {
    assert.ok(trail.stops.length >= 4);
    for (const stop of trail.stops) {
      assert.ok(galleryIds.has(stop.galleryId), `Missing trail gallery: ${stop.galleryId}`);
      assert.ok(artefactIds.has(stop.artefactId), `Missing trail artefact: ${stop.artefactId}`);
      assert.ok(stop.roomLabel.length > 0);
    }
  }

  const skyTrail = getExhibitionTrailById('trail-sky-and-sea');
  const halfProgress = computeTrailProgress(skyTrail, ['sky-01', 'sky-02']);
  assert.equal(halfProgress.completedCount, 2);
  assert.equal(halfProgress.percent, 50);
  assert.equal(halfProgress.isComplete, false);

  const allStops = EXHIBITION_TRAILS.flatMap((t) => t.stops.map((s) => s.id));
  const fullUnlock = resolveUnlockedBadges({
    visitedStopIds: allStops,
    visitedGalleryIds: ['gal-01', 'gal-02', 'gal-08'],
    savedArtefactIds: ['art-brodie-helmet', 'art-enigma-m3', 'art-spitfire-study'],
  });
  assert.equal(fullUnlock.completedTrailIds.length, 3);
  assert.equal(fullUnlock.earnedBadgeIds.length, 5);
});
