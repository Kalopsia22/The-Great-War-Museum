import test from 'node:test';
import assert from 'node:assert/strict';
import { BATTLES } from '../data/battles.ts';
import { getBattlePrimarySources } from '../data/primarySources.ts';
import { getDossierMarginNotes, getPrimarySourceAnnotation } from './archivalAnnotations.ts';

test('getDossierMarginNotes returns all 4 chapter annotations for every battle with fallback', () => {
  for (const battle of BATTLES) {
    const notes = getDossierMarginNotes(battle.id, battle.theatre, battle.startYear);
    for (const key of ['prelude', 'doctrine', 'human', 'historiography'] as const) {
      assert.ok(notes[key].marker.length > 0, `${battle.id}.${key} missing marker`);
      assert.ok(notes[key].label.length > 0, `${battle.id}.${key} missing label`);
      assert.ok(notes[key].note.length > 10, `${battle.id}.${key} note too short`);
    }
  }
});

test('Verdun margin notes reference La Voie Sacree and SHD archival cartons', () => {
  const notes = getDossierMarginNotes('battle-verdun', 'Western Front', 1916);
  assert.match(notes.doctrine.note, /Voie Sacrée/i);
  assert.match(notes.doctrine.citation ?? '', /SHD/i);
});

test('getPrimarySourceAnnotation supplies red-ink redactions on telegrams and dispatches', () => {
  const verdun = BATTLES.find((b) => b.id === 'battle-verdun');
  assert.ok(verdun);
  const bundle = getBattlePrimarySources(verdun);

  const eyeAnn = getPrimarySourceAnnotation(bundle.eyewitness, 'eyewitness');
  assert.ok(eyeAnn.marginNote.length > 10);
  assert.equal(eyeAnn.redaction, undefined);

  const wireAnn = getPrimarySourceAnnotation(bundle.telegram, 'telegram');
  assert.ok(wireAnn.redaction, 'Expected telegram redaction annotation');
  assert.ok(wireAnn.redaction.declassifiedNote.length > 20);
  assert.match(wireAnn.redaction.classificationContext, /remains intact/i);

  const dispAnn = getPrimarySourceAnnotation(bundle.dispatch, 'dispatch');
  assert.ok(dispAnn.redaction, 'Expected dispatch redaction annotation');
  assert.ok(dispAnn.redaction.declassifiedNote.length > 20);
});
