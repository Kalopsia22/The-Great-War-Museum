import test from 'node:test';
import assert from 'node:assert/strict';
import { RELIC_ANATOMICAL_HOTSPOTS, getRelicHotspots } from '../data/relicHotspots';
import { ARTEFACT_METALLURGY } from '../data/metallurgyData';

test('RELIC_ANATOMICAL_HOTSPOTS covers every 3D relic model with 3 unique pins each', () => {
  const expectedKeys = Object.keys(ARTEFACT_METALLURGY).sort();
  const actualKeys = Object.keys(RELIC_ANATOMICAL_HOTSPOTS).sort();
  assert.deepEqual(actualKeys, expectedKeys);
  assert.equal(actualKeys.length, 16);

  for (const [key, pins] of Object.entries(RELIC_ANATOMICAL_HOTSPOTS)) {
    assert.equal(pins.length, 3, `Expected 3 anatomical pins for ${key}`);
    const ids = new Set(pins.map((p) => p.id));
    assert.equal(ids.size, 3, `Duplicate pin ids on ${key}`);
    for (const pin of pins) {
      assert.equal(pin.position.length, 3);
      assert.ok(pin.label.trim().length > 0);
      assert.ok(pin.note.trim().length > 10);
    }
  }
});

test('getRelicHotspots returns empty array for none and pins for valid models', () => {
  assert.deepEqual(getRelicHotspots('none'), []);
  const enigma = getRelicHotspots('enigma_cipher');
  assert.equal(enigma.length, 3);
  assert.equal(enigma[0].number, '01');
});
