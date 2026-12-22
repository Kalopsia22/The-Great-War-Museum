import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTEFACT_METALLURGY, getArtefactMetallurgy, sumElementPercentages } from '../data/metallurgyData';
import { ARTEFACT_FORENSICS } from '../data/featuredExhibition';

test('ARTEFACT_METALLURGY covers every 3D forensic relic type 1:1', () => {
  const forensicKeys = Object.keys(ARTEFACT_FORENSICS).sort();
  const metallurgyKeys = Object.keys(ARTEFACT_METALLURGY).sort();
  assert.deepEqual(metallurgyKeys, forensicKeys);
  assert.equal(metallurgyKeys.length, 16);
});

test('every metallurgical profile sums element percentages to exactly 100.0%', () => {
  for (const [key, profile] of Object.entries(ARTEFACT_METALLURGY)) {
    const sum = sumElementPercentages(profile);
    assert.equal(sum, 100, `Expected ${key} elements to sum to 100%, got ${sum}%`);
    assert.ok(profile.elements.length >= 4, `Expected at least 4 elements for ${key}`);
    assert.ok(profile.alloyDesignation.trim().length > 0);
    assert.ok(profile.manufacturingMethod.trim().length > 0);
    assert.ok(profile.xrfNote.trim().length > 0);
  }
});

test('getArtefactMetallurgy returns null for none and profile for valid models', () => {
  assert.equal(getArtefactMetallurgy('none'), null);
  const brodie = getArtefactMetallurgy('brodie_helmet');
  assert.ok(brodie);
  assert.match(brodie.alloyDesignation, /Manganese/i);
});
