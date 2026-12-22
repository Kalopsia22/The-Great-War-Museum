import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTS } from '../data/museumAndArchive';
import {
  filterAnnotationsByCategory,
  getDocumentAnnotations,
} from './documentAnnotations';

describe('documentAnnotations helpers', () => {
  it('returns non-empty sequential annotations for every catalogued archival document', () => {
    for (const doc of DOCUMENTS) {
      const notes = getDocumentAnnotations(doc);
      assert.ok(notes.length >= 1, `Expected annotations for ${doc.id}`);
      notes.forEach((n, idx) => {
        assert.equal(n.marker, idx + 1);
        assert.ok(n.heading.length > 0);
        assert.ok(n.commentary.length > 0);
        assert.ok(n.excerpt.length > 0);
      });
    }
  });

  it('filters annotations by category accurately', () => {
    const versailles = DOCUMENTS.find((d) => d.id === 'doc-versailles-1919');
    assert.ok(versailles);
    const all = getDocumentAnnotations(versailles);
    const legal = filterAnnotationsByCategory(all, 'legal');
    assert.ok(legal.length > 0);
    assert.ok(legal.every((n) => n.category === 'legal'));
    assert.equal(filterAnnotationsByCategory(all, 'all').length, all.length);
  });
});
