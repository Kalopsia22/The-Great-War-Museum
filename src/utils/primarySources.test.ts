import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLES } from '../data/battles';
import { ARTEFACTS } from '../data/museumAndArchive';
import { getArtefactPrimarySources, getBattlePrimarySources } from '../data/primarySources';

test('every battle dossier resolves complete eyewitness, telegram, and dispatch excerpts', () => {
  assert.equal(BATTLES.length, 17);
  for (const battle of BATTLES) {
    const bundle = getBattlePrimarySources(battle);
    for (const key of ['eyewitness', 'telegram', 'dispatch'] as const) {
      const entry = bundle[key];
      assert.equal(entry.kind, key, `${battle.id}.${key} kind mismatch`);
      assert.ok(entry.heading.trim().length > 4, `${battle.id}.${key} missing heading`);
      assert.ok(entry.authorOrOrigin.trim().length > 2, `${battle.id}.${key} missing author/origin`);
      assert.ok(entry.referenceCode.trim().length > 2, `${battle.id}.${key} missing referenceCode`);
      assert.ok(entry.repository.trim().length > 3, `${battle.id}.${key} missing repository`);
      assert.ok(entry.excerpt.trim().length > 24, `${battle.id}.${key} excerpt too short`);
    }
  }
});

test('every artefact dossier resolves complete eyewitness, telegram, and dispatch excerpts', () => {
  assert.equal(ARTEFACTS.length, 23);
  for (const art of ARTEFACTS) {
    const bundle = getArtefactPrimarySources(art);
    for (const key of ['eyewitness', 'telegram', 'dispatch'] as const) {
      const entry = bundle[key];
      assert.equal(entry.kind, key, `${art.id}.${key} kind mismatch`);
      assert.ok(entry.heading.trim().length > 4, `${art.id}.${key} missing heading`);
      assert.ok(entry.excerpt.trim().length > 24, `${art.id}.${key} excerpt too short`);
      assert.ok(entry.referenceCode.trim().length > 2, `${art.id}.${key} missing ref`);
    }
  }
});

test('standalone Versailles Treaty folio resolves bespoke 1919 diplomatic sources', () => {
  const versailles = ARTEFACTS.find((a) => a.id === 'art-versailles-folio');
  assert.ok(versailles);
  const bundle = getArtefactPrimarySources(versailles);
  assert.match(bundle.telegram.excerpt, /HALL OF MIRRORS/i);
  assert.match(bundle.eyewitness.dateLabel, /1919/);
});
