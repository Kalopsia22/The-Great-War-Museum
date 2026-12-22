import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NOTE_LENGTH,
  MAX_SAVED_ARTEFACTS,
  isValidCloudIdentifier,
  mergeCloudAndLocalCollection,
  mergeCloudAndLocalNotes,
  sanitizeCuratorNoteText,
  sanitizeSavedArtefactIds,
} from './collectionSyncValidation';

test('isValidCloudIdentifier enforces blueprint ID pattern and max length', () => {
  assert.equal(isValidCloudIdentifier('art-enigma-m3'), true);
  assert.equal(isValidCloudIdentifier('user_01-ABC'), true);
  assert.equal(isValidCloudIdentifier(''), false);
  assert.equal(isValidCloudIdentifier('bad/path'), false);
  assert.equal(isValidCloudIdentifier('x'.repeat(129)), false);
});

test('sanitizeSavedArtefactIds deduplicates, filters invalid IDs, and caps at 100 items', () => {
  const many = Array.from({ length: 120 }, (_, i) => `art-${i}`);
  const result = sanitizeSavedArtefactIds(['art-0', 'bad/id', ...many]);
  assert.equal(result.length, MAX_SAVED_ARTEFACTS);
  assert.equal(result[0], 'art-0');
  assert.equal(result.includes('bad/id'), false);
});

test('sanitizeCuratorNoteText truncates cleanly at 2000 characters', () => {
  const oversized = 'a'.repeat(MAX_NOTE_LENGTH + 250);
  const clean = sanitizeCuratorNoteText(oversized);
  assert.equal(clean.length, MAX_NOTE_LENGTH);
});

test('mergeCloudAndLocalCollection preserves cloud items, folds local additions, and flags upload', () => {
  const firstBoot = mergeCloudAndLocalCollection(null, ['art-enigma-m3'], ['art-brodie-helmet']);
  assert.deepEqual(firstBoot.mergedIds, ['art-enigma-m3']);
  assert.equal(firstBoot.needsUpload, true);

  const synced = mergeCloudAndLocalCollection(
    ['art-brodie-helmet'],
    ['art-brodie-helmet', 'art-mark-iv-tank'],
    ['art-brodie-helmet']
  );
  assert.deepEqual(synced.mergedIds, ['art-brodie-helmet', 'art-mark-iv-tank']);
  assert.equal(synced.needsUpload, true);

  const unchanged = mergeCloudAndLocalCollection(
    ['art-brodie-helmet'],
    ['art-brodie-helmet'],
    ['art-brodie-helmet']
  );
  assert.equal(unchanged.needsUpload, false);
});

test('mergeCloudAndLocalNotes retains cloud notes and marks local-only notes for upload', () => {
  const { mergedNotes, notesToUpload } = mergeCloudAndLocalNotes(
    { 'art-enigma-m3': 'Cloud Bletchley note' },
    { 'art-enigma-m3': 'Older local note', 'art-brodie-helmet': 'Somme steel trial', empty: '   ' }
  );
  assert.equal(mergedNotes['art-enigma-m3'], 'Cloud Bletchley note');
  assert.equal(mergedNotes['art-brodie-helmet'], 'Somme steel trial');
  assert.deepEqual(notesToUpload, { 'art-brodie-helmet': 'Somme steel trial' });
});

import { mergeProgressIdLists, sanitizeProgressIds } from './collectionSyncValidation';

test('sanitizeProgressIds and mergeProgressIdLists deduplicate and merge local and cloud progress', () => {
  assert.deepEqual(sanitizeProgressIds(['sky-01', 'sky-01', 'bad/stop']), ['sky-01']);
  const merged = mergeProgressIdLists(['sky-01'], ['sky-01', 'sky-02']);
  assert.deepEqual(merged.mergedIds, ['sky-01', 'sky-02']);
  assert.equal(merged.needsUpload, true);
});
