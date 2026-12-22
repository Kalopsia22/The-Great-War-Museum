import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANYON_CANTILEVER_CONFIGS,
  buildTangentNormalMapFromHeightfield,
  computeAshlarLimestoneSample,
  computeBattleTerrainMapHeight,
  computeBattleTerrainPins,
  computeCeramicTileRelief,
  computeCinemaForestLayout,
  computeDappledShadowAttenuation,
  computeForensicExplodeOffset,
  computeHelicalVortexTiers,
  computeInteriorMarbleSlabSample,
  computeMonumentColonnadeLayout,
  computePavilionThresholdLayout,
  computeRadialMosaicRelief,
  computeSanctuaryCanopyArmSpecs,
  computeSanctuaryTreeRimClusters,
  computeTeakWoodPlankSample,
  displaceStratifiedRockVertices,
  normalizeCylindricalArcGeometryUVs,
  tileableFbm2D,
} from './museumProceduralGeometry';

test('tileableFbm2D wraps seamlessly across periodic tile edges and stays normalized', () => {
  const edgeA = tileableFbm2D(0, 0.37, 8, 4, 1914);
  const edgeB = tileableFbm2D(1, 0.37, 8, 4, 1914);
  const topEdge = tileableFbm2D(0.52, 0, 8, 4, 1914);
  const bottomEdge = tileableFbm2D(0.52, 1, 8, 4, 1914);

  assert.ok(edgeA >= 0 && edgeA <= 1, 'FBM output should be normalized in [0, 1]');
  assert.ok(Math.abs(edgeA - edgeB) < 1e-6, 'horizontal UV tile edge must wrap seamlessly');
  assert.ok(Math.abs(topEdge - bottomEdge) < 1e-6, 'vertical UV tile edge must wrap seamlessly');
});

test('buildTangentNormalMapFromHeightfield computes flat upward normals on uniform heights and tilted normals on sloped terrain', () => {
  const flat = new Float32Array(16).fill(0.5);
  const flatNormals = buildTangentNormalMapFromHeightfield(flat, 4, 4, 2.0);
  assert.equal(flatNormals.length, 4 * 4 * 4);
  assert.equal(flatNormals[0], 128);
  assert.equal(flatNormals[1], 128);
  assert.equal(flatNormals[2], 255);
  assert.equal(flatNormals[3], 255);

  const sloped = new Float32Array(16);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      sloped[y * 4 + x] = x / 3;
    }
  }
  const slopedNormals = buildTangentNormalMapFromHeightfield(sloped, 4, 4, 2.0);
  assert.notEqual(slopedNormals[4], 128, 'non-flat heightfield must bend X normal component');
});

test('computeDappledShadowAttenuation stays bounded within realistic lit shadow envelope', () => {
  for (let i = 0; i <= 10; i++) {
    const val = computeDappledShadowAttenuation(i * 0.1, (10 - i) * 0.1);
    assert.ok(val >= 0.58 && val <= 1.08, `attenuation ${val} out of expected range`);
  }
});

test('computeSanctuaryCanopyArmSpecs yields monotonically outward arching spline control points', () => {
  const specs = computeSanctuaryCanopyArmSpecs(6);
  assert.equal(specs.length, 6);
  for (const arm of specs) {
    assert.ok(arm.points.length >= 5);
    const startRadius = Math.hypot(arm.points[0][0], arm.points[0][2]);
    const endRadius = Math.hypot(
      arm.points[arm.points.length - 1][0],
      arm.points[arm.points.length - 1][2]
    );
    assert.ok(endRadius > startRadius + 8, 'canopy arm must sweep outward from core');
    assert.ok(
      arm.points[arm.points.length - 1][1] > arm.points[0][1],
      'canopy arm must rise upward toward cliff overhangs'
    );
  }
});

test('computeSanctuaryTreeRimClusters seats composite olive/cypress clusters on outer berm rim', () => {
  const trees = computeSanctuaryTreeRimClusters(36);
  assert.equal(trees.length, 36);
  for (const tree of trees) {
    const radialDist = Math.hypot(tree.position[0], tree.position[2]);
    assert.ok(radialDist >= 16.5 && radialDist <= 26, `tree radial distance ${radialDist} off berm`);
    assert.ok(tree.position[1] >= 2.0, `tree baseY ${tree.position[1]} sunk below amphitheatre rim`);
    assert.equal(tree.crownOffsets.length, 3, 'each tree should include 3 composite foliage clusters');
  }
});

test('CANYON_CANTILEVER_CONFIGS and displaceStratifiedRockVertices sculpt multi-strata cliff overhangs', () => {
  assert.ok(CANYON_CANTILEVER_CONFIGS.length >= 6);
  const verts = new Float32Array([
    1, 0.5, 0,
    -1, -0.5, 0,
    0, 0.2, 1,
  ]);
  const copy = new Float32Array(verts);
  const colors = displaceStratifiedRockVertices(copy, 101);
  assert.equal(colors.length, verts.length);
  for (let i = 0; i < colors.length; i++) {
    assert.ok(colors[i] >= 0 && colors[i] <= 1, 'vertex strata color channel must stay in [0, 1]');
  }
  assert.ok(
    copy.some((v, idx) => Math.abs(v - verts[idx]) > 1e-4),
    'rock displacement must sculpt angular stratified relief'
  );
});

test('computeCeramicTileRelief distinguishes mortar seams, beveled ceramic glaze bellies, and fluted ribs', () => {
  const opts = { cols: 4, rows: 4, bondOffset: 0.5, mortarWidth: 0.05, bevelWidth: 0.12, seed: 1924 };
  const seam = computeCeramicTileRelief(0.002, 0.125, opts);
  const center = computeCeramicTileRelief(0.125, 0.125, opts);

  assert.equal(seam.isMortar, true, 'tile border must register as recessed mortar joint');
  assert.equal(seam.bevelMask, 0);
  assert.equal(center.isMortar, false, 'tile interior must register as glazed ceramic face');
  assert.ok(center.bevelMask > 0.7 && center.bevelMask <= 1, 'tile center must approach full bevel height');
  assert.ok(center.height > seam.height + 0.3, 'ceramic glaze belly must rise sharply above mortar seam');

  // Periodic UV wrapping check
  const wrappedLeft = computeCeramicTileRelief(0.0, 0.37, opts);
  const wrappedRight = computeCeramicTileRelief(1.0, 0.37, opts);
  assert.equal(wrappedLeft.isMortar, wrappedRight.isMortar);
  assert.ok(Math.abs(wrappedLeft.height - wrappedRight.height) < 1e-4);

  // Fluted ceramic relief varies height laterally inside the tile face
  const flutedA = computeCeramicTileRelief(0.12, 0.125, { ...opts, bondOffset: 0, fluteCount: 5 });
  const flutedB = computeCeramicTileRelief(0.15, 0.125, { ...opts, bondOffset: 0, fluteCount: 5 });
  assert.notEqual(flutedA.height, flutedB.height, 'fluted ceramic relief must modulate across rib cycles');
});

test('computeRadialMosaicRelief partitions concentric rings and radial mortar joints cleanly', () => {
  const centerTile = computeRadialMosaicRelief(0.04, 0.04);
  const outerRing = computeRadialMosaicRelief(0.79, 0.04);
  const ringJoint = computeRadialMosaicRelief(1 / 12, 0.001);

  assert.ok(outerRing.ringBandIndex > centerTile.ringBandIndex, 'radial ring index must increase outward');
  assert.equal(ringJoint.isMortar, true, 'exact concentric ring seam must classify as mortar');
  assert.ok(ringJoint.height < 0.3, 'mortar joint must be recessed below slab face');
});

test('computeTeakWoodPlankSample separates planks, wraps UVs cleanly, and keeps grain normalized', () => {
  const opts = { planksAcrossV: 6, buttJointsAcrossU: 2, seamWidth: 0.036, seed: 1927 };
  const seam = computeTeakWoodPlankSample(0.25, 0.002, opts);
  const plankCenter = computeTeakWoodPlankSample(0.25, 0.083, opts);

  assert.equal(seam.isSeam, true, 'plank edge must register as recessed teak seam');
  assert.equal(plankCenter.isSeam, false, 'plank center must register as wood face');
  assert.ok(plankCenter.height > seam.height + 0.3, 'plank surface must sit above recessed joint');
  assert.ok(plankCenter.grainWave >= 0 && plankCenter.grainWave <= 1);
  assert.ok(plankCenter.heartwoodMix >= 0 && plankCenter.heartwoodMix <= 1);
  assert.ok(plankCenter.plankShade >= 0.88 && plankCenter.plankShade <= 1.1);

  const edgeA = computeTeakWoodPlankSample(0.0, 0.41, opts);
  const edgeB = computeTeakWoodPlankSample(1.0, 0.41, opts);
  assert.equal(edgeA.isSeam, edgeB.isSeam);
  assert.ok(Math.abs(edgeA.grainWave - edgeB.grainWave) < 1e-4);
});

test('computeInteriorMarbleSlabSample models book-matched veins, grout joints, and hone polish masks', () => {
  const opts = { cols: 3, rows: 3, bondOffset: 0, mortarWidth: 0.025, seed: 1933 };
  const grout = computeInteriorMarbleSlabSample(0.001, 0.16, opts);
  const slab = computeInteriorMarbleSlabSample(0.16, 0.16, opts);
  const adjacentMirrored = computeInteriorMarbleSlabSample(1 / 3 + (1 / 3 - 0.16), 0.16, opts);

  assert.equal(grout.isMortar, true, 'slab seam must register as mortar');
  assert.equal(grout.veinIntensity, 0);
  assert.equal(slab.isMortar, false);
  assert.ok(slab.veinIntensity >= 0 && slab.veinIntensity <= 1);
  assert.ok(slab.specularMask >= 0.45 && slab.specularMask <= 1);
  assert.ok(slab.height > grout.height + 0.35);
  assert.ok(
    Math.abs(slab.veinIntensity - adjacentMirrored.veinIntensity) < 0.35,
    'book-matched neighboring slab must remain smoothly structured'
  );
});

test('computeCinemaForestLayout populates layered broadleaf & cypress tiers while clearing south arrival vista', () => {
  const { trees, shrubs } = computeCinemaForestLayout(156);
  assert.equal(trees.length, 156);
  assert.ok(shrubs.length >= 40, 'cinema woodland should populate ground shrubs and ferns');

  const broadleaf = trees.filter((t) => t.species === 'broadleaf');
  const cypress = trees.filter((t) => t.species === 'cypress');
  assert.ok(broadleaf.length >= 90, 'forest must include dense broadleaf oak/olive canopy');
  assert.ok(cypress.length >= 40, 'forest must include vertical cypress spires');
  assert.ok(broadleaf[0].canopyClusters.length >= 10, 'broadleaf trees must spread across multiple foliage clusters');
  assert.ok(cypress[0].canopyClusters.length >= 7, 'cypress trees must stack multi-tier conifer tufts');

  const tiers = new Set(trees.map((t) => t.tier));
  assert.deepEqual([...tiers].sort(), ['mid', 'near', 'ridge']);

  for (const tree of trees) {
    const radial = Math.hypot(tree.position[0], tree.position[2]);
    assert.ok(radial >= 17.2 && radial <= 51.5, `tree radius ${radial} out of forest belt`);
    if (tree.tier !== 'ridge') {
      const inApproachVista =
        tree.position[0] > -5.5 &&
        tree.position[0] < 12.0 &&
        tree.position[2] > 8.5 &&
        tree.position[2] < 26.5;
      assert.equal(inApproachVista, false, 'near/mid forest must stay clear of south arrival corridor');
    }
  }
});

test('computeAshlarLimestoneSample separates dark shadow-reveal joints from honed travertine faces', () => {
  const opts = { cols: 4, rows: 6, bondOffset: 0.5, jointWidth: 0.026, bevelWidth: 0.055, seed: 1918 };
  const reveal = computeAshlarLimestoneSample(0.125, 0.002, opts);
  const blockFace = computeAshlarLimestoneSample(0.125, 0.085, opts);

  assert.equal(reveal.isRevealJoint, true, 'course border must register as recessed shadow reveal joint');
  assert.equal(reveal.bevelMask, 0);
  assert.equal(blockFace.isRevealJoint, false);
  assert.ok(blockFace.height > reveal.height + 0.4, 'ashlar stone face must sit cleanly proud of shadow reveal');
  assert.ok(blockFace.blockShade >= 0.91 && blockFace.blockShade <= 1.07);

  const leftWrap = computeAshlarLimestoneSample(0.0, 0.42, opts);
  const rightWrap = computeAshlarLimestoneSample(1.0, 0.42, opts);
  assert.equal(leftWrap.isRevealJoint, rightWrap.isRevealJoint);
});

test('computeMonumentColonnadeLayout positions colonnade, recessed glass curtain-wall bays, ceiling strips, and specimen trees without overlap', () => {
  const layout = computeMonumentColonnadeLayout({ columnCount: 16, curtainBayCount: 32 });
  assert.equal(layout.columns.length, 16);
  assert.equal(layout.curtainWallBays.length, 33);
  assert.equal(layout.landscapeUplightTrees.length, 6);

  // Curtain wall must sit cleanly behind exterior colonnade columns, in front of gallery back wall
  assert.ok(layout.glassFacadeRadius > layout.colonnadeRadius + 1.1);
  assert.ok(layout.interiorWallRadius > layout.glassFacadeRadius + 1.8);

  layout.curtainWallBays.forEach((bay) => {
    assert.ok(bay.bayMidAngleRad > bay.angleRad);
    assert.ok(bay.ceilingLightPositionMid[1] > bay.ceilingLightPositionLower[1]);
    assert.ok(bay.ceilingLightPositionUpper[1] > bay.ceilingLightPositionMid[1] + 2.0);
    assert.ok(bay.soffitDownlightPosition[1] > bay.ceilingLightPositionUpper[1]);
  });

  // Forest trees must stay clear behind the glass pavilion exterior wall
  const { trees } = computeCinemaForestLayout(156);
  for (const tree of trees) {
    const r = Math.hypot(tree.position[0], tree.position[2]);
    assert.ok(r > layout.interiorWallRadius + 0.8, `tree at r=${r} intersects pavilion interior wall`);
  }
});

test('normalizeCylindricalArcGeometryUVs converts world-meter ring coordinates into crisp architectural tile UVs', () => {
  const positions = new Float32Array([
    -16, 0, 0,
    0, 0, -16,
    0, 1.6, -16,
  ]);
  const uvs = new Float32Array(6);
  normalizeCylindricalArcGeometryUVs(positions, uvs, { metersPerTileU: 2.8, metersPerTileV: 1.6 });

  const arcStepMeters = Math.abs(uvs[2] - uvs[0]) * 2.8;
  assert.ok(arcStepMeters > 20 && arcStepMeters < 30, 'quarter-circle at r=16 should map ~25m arc length');
  assert.ok(Math.abs((uvs[5] - uvs[3]) - 1.0) < 1e-5, '1.6m vertical rise should map exactly 1.0 V tile');
});

test('computePavilionThresholdLayout generates 4-tier curtain wall, luminaire rows, median palms, and skyline towers', () => {
  const layout = computePavilionThresholdLayout();
  assert.equal(layout.floorHeights.length, 4);
  assert.equal(layout.bays.length, 14);
  assert.equal(layout.ceilingStrips.length, 4 * 13 * 2);
  assert.equal(layout.medianPalms.length, 3);
  assert.ok(layout.medianHedges.length >= 4);
  assert.ok(layout.skylineTowers.length >= 5);

  for (let i = 1; i < layout.floorHeights.length; i++) {
    assert.ok(layout.floorHeights[i].bottomY > layout.floorHeights[i - 1].topY);
  }
  for (const strip of layout.ceilingStrips) {
    assert.ok(strip.position[2] < -1.0, 'ceiling luminaire strips must sit behind glass curtain wall');
  }
  for (const palm of layout.medianPalms) {
    assert.ok(palm.position[2] > 10 && palm.position[2] < 14, 'median palms must line the foreground boulevard curb');
  }
});

test('computeHelicalVortexTiers yields 5 ascending and radially widening helical ribbon turns', () => {
  const tiers = computeHelicalVortexTiers();
  assert.equal(tiers.length, 5);
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    assert.equal(t.turnIndex, i);
    assert.ok(t.endY > t.startY, `tier ${i} must rise upward`);
    assert.ok(t.endRadius > t.startRadius, `tier ${i} must flare outward`);
    if (i > 0) {
      assert.ok(t.startY > tiers[i - 1].startY, `tier ${i} must start higher than tier ${i - 1}`);
      assert.ok(t.startRadius > tiers[i - 1].startRadius, `tier ${i} must widen monotonically`);
    }
  }
});

test('computeBattleTerrainMapHeight and computeBattleTerrainPins produce bounded distinct WWI and WWII relief maps and sector beacons', () => {
  const ww1Height = computeBattleTerrainMapHeight(0.56, 0.45, 'ww1');
  const ww2Height = computeBattleTerrainMapHeight(0.56, 0.45, 'ww2');
  assert.ok(ww1Height >= 0.012 && ww1Height <= 0.25);
  assert.ok(ww2Height >= 0.012 && ww2Height <= 0.25);
  assert.notEqual(ww1Height, ww2Height);

  const ww1Pins = computeBattleTerrainPins('ww1', ['battle-verdun', 'battle-somme', 'battle-jutland', 'battle-gallipoli']);
  const ww2Pins = computeBattleTerrainPins('ww2', ['battle-normandy', 'battle-stalingrad', 'battle-midway', 'battle-el-alamein']);

  assert.equal(ww1Pins.length, 4);
  assert.equal(ww2Pins.length, 4);
  for (const pin of [...ww1Pins, ...ww2Pins]) {
    assert.ok(pin.nx >= -1 && pin.nx <= 1);
    assert.ok(pin.nz >= -1 && pin.nz <= 1);
    assert.ok(pin.elevation >= 0.012 && pin.elevation <= 0.25);
    assert.ok(pin.sectorLabel.length > 3);
  }
});

test('computeForensicExplodeOffset returns zero assembled offset at spread=0 and separates tiers at spread>0', () => {
  const assembled = computeForensicExplodeOffset({
    partIndex: 2,
    totalParts: 6,
    tier: 'restored',
    spread: 0,
    basePosition: [0.15, 0.3, 0.1],
  });
  assert.deepEqual(assembled, [0, 0, 0]);

  const orig = computeForensicExplodeOffset({
    partIndex: 1,
    totalParts: 6,
    tier: 'original',
    spread: 1,
    basePosition: [0.2, 0.24, 0],
  });
  const restored = computeForensicExplodeOffset({
    partIndex: 1,
    totalParts: 6,
    tier: 'restored',
    spread: 1,
    basePosition: [0.2, 0.24, 0],
  });
  const cgi = computeForensicExplodeOffset({
    partIndex: 1,
    totalParts: 6,
    tier: 'cgi',
    spread: 1,
    basePosition: [0.2, 0.24, 0],
  });

  assert.ok(Math.hypot(restored[0], restored[2]) > Math.hypot(orig[0], orig[2]));
  assert.ok(Math.hypot(cgi[0], cgi[2]) > Math.hypot(restored[0], restored[2]));
  assert.ok(cgi[1] > restored[1] && restored[1] > orig[1]);
});

