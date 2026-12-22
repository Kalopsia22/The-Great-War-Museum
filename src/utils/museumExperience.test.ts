import test from 'node:test';
import assert from 'node:assert/strict';
import { getTextDirection, translate } from './i18n';
import { ARTEFACT_FORENSICS, COMPLETE_ANCHOR_EXHIBITION } from '../data/featuredExhibition';

test('translate resolves localized UI labels across EN, FR, ES, AR and sets RTL for Arabic', () => {
  assert.equal(getTextDirection('en'), 'ltr');
  assert.equal(getTextDirection('fr'), 'ltr');
  assert.equal(getTextDirection('es'), 'ltr');
  assert.equal(getTextDirection('ar'), 'rtl');

  assert.match(translate('en', 'enterMuseum'), /Enter the Virtual Museum/i);
  assert.match(translate('fr', 'enterMuseum'), /Musée Virtuel/i);
  assert.match(translate('es', 'enterMuseum'), /Museo Virtual/i);
  assert.ok(translate('ar', 'enterMuseum').length > 4);
});

test('all 3D artefacts document original, restored, and unknown CGI forensic provenance honestly', () => {
  const keys = Object.keys(ARTEFACT_FORENSICS) as Array<keyof typeof ARTEFACT_FORENSICS>;
  assert.equal(keys.length, 16);
  for (const k of keys) {
    const item = ARTEFACT_FORENSICS[k];
    assert.ok(item.originalSummary.length > 20, `${k} missing originalSummary`);
    assert.ok(item.restoredSummary.length > 20, `${k} missing restoredSummary`);
    assert.ok(item.unknownCgiSummary.length > 20, `${k} missing unknownCgiSummary`);
    assert.ok(item.confidencePercent >= 50 && item.confidencePercent <= 98);
  }
});

test('complete anchor exhibition unites chapters, testimonies, and educational prompts', () => {
  assert.equal(COMPLETE_ANCHOR_EXHIBITION.chapters.length, 3);
  assert.equal(COMPLETE_ANCHOR_EXHIBITION.testimonies.length, 3);
  assert.ok(
    COMPLETE_ANCHOR_EXHIBITION.testimonies.some((t) => t.voiceType.includes('Contemporary'))
  );
  assert.ok(
    COMPLETE_ANCHOR_EXHIBITION.testimonies.some((t) => t.voiceType.includes('Archival'))
  );
  assert.equal(COMPLETE_ANCHOR_EXHIBITION.educationalPrompts.length, 2);
});
