import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOCAL_BACKUP_SCHEMA_VERSION,
  buildLocalBackupPayload,
  parseAndValidateLocalBackup,
} from './localBackup';

test('buildLocalBackupPayload produces versioned sanitized payload', () => {
  const env = buildLocalBackupPayload(
    {
      language: 'fr',
      savedArtefactIds: ['art-brodie-helmet', 'art-brodie-helmet', 'art-enigma-m3'],
      viewedDossierArtefactIds: ['art-brodie-helmet'],
      savedNotes: {
        'art-brodie-helmet': '  Clear steel rim stamp  ',
        'art-empty': '   ',
      },
      visitedGalleryIds: ['gal-01', 'gal-02'],
      visitedStopIds: ['stop-1'],
      completedTrailIds: ['trail-1'],
      earnedBadgeIds: ['badge-1'],
      quizProgress: {
        answeredIds: ['q-brodie-1915'],
        correctIds: ['q-brodie-1915'],
        currentStreak: 1,
        bestStreak: 1,
        unlockedBadgeIds: ['badge-observer'],
        lastPlayedIso: '2026-12-22T00:00:00.000Z',
      },
    },
    '2026-12-22T00:00:00.000Z'
  );

  assert.equal(env.schema, 'great-war-museum-local-backup');
  assert.equal(env.version, LOCAL_BACKUP_SCHEMA_VERSION);
  assert.equal(env.exportedAt, '2026-12-22T00:00:00.000Z');
  assert.equal(env.data.language, 'fr');
  assert.deepEqual(env.data.savedArtefactIds, ['art-brodie-helmet', 'art-enigma-m3']);
  assert.equal(env.data.savedNotes['art-empty'], undefined);
  assert.equal(env.data.quizProgress?.correctIds.length, 1);
});

test('parseAndValidateLocalBackup round-trips v1 backups and rejects bad JSON', () => {
  const bad = parseAndValidateLocalBackup('{not valid json');
  assert.equal(bad.ok, false);

  const unknown = parseAndValidateLocalBackup(JSON.stringify({ hello: 'world' }));
  assert.equal(unknown.ok, false);

  const validJson = JSON.stringify(
    buildLocalBackupPayload({
      language: 'en',
      savedArtefactIds: ['art-brodie-helmet'],
      viewedDossierArtefactIds: ['art-brodie-helmet'],
      savedNotes: { 'art-brodie-helmet': 'Verified note' },
      visitedGalleryIds: ['gal-01'],
      visitedStopIds: [],
      completedTrailIds: [],
      earnedBadgeIds: ['b1'],
      quizProgress: null,
    })
  );

  const res = parseAndValidateLocalBackup(validJson);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.summary.savedCount, 1);
    assert.equal(res.summary.noteCount, 1);
    assert.equal(res.summary.badgeCount, 1);
  }
});

test('parseAndValidateLocalBackup imports legacy objects array format', () => {
  const legacy = JSON.stringify({
    museum: 'The Great War Museum',
    objects: [
      { id: 'art-enigma-m3', personalCuratorNote: 'Rotor wiring detail' },
    ],
  });
  const res = parseAndValidateLocalBackup(legacy);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.deepEqual(res.data.savedArtefactIds, ['art-enigma-m3']);
    assert.equal(res.data.savedNotes['art-enigma-m3'], 'Rotor wiring detail');
  }
});
