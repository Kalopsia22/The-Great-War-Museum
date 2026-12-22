import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBearingLabel,
  computePhaseTrajectoryMetrics,
  estimateReadingMinutes,
  formatCoordinatesDMS,
  formatDossierMonographCode,
  getPersonInitials,
  getTheatreVisualStyle,
  toRomanNumeral,
} from './dossierFormatter.ts';

test('toRomanNumeral converts 1..20 accurately', () => {
  assert.equal(toRomanNumeral(1), 'I');
  assert.equal(toRomanNumeral(4), 'IV');
  assert.equal(toRomanNumeral(9), 'IX');
  assert.equal(toRomanNumeral(14), 'XIV');
  assert.equal(toRomanNumeral(17), 'XVII');
});

test('formatCoordinatesDMS renders authentic hemisphere degrees and minutes', () => {
  assert.equal(formatCoordinatesDMS(5.3844, 49.1599), '49°09′N · 05°23′E');
  assert.equal(formatCoordinatesDMS(-177.37, 28.21), '28°12′N · 177°22′W');
});

test('formatDossierMonographCode encodes war period and campaign year', () => {
  assert.equal(
    formatDossierMonographCode({ id: 'battle-verdun', period: 'ww1', startYear: 1916 }),
    'FOL. I-1916 · VERDUN'
  );
  assert.equal(
    formatDossierMonographCode({ id: 'battle-normandy', period: 'ww2', startYear: 1944 }),
    'FOL. II-1944 · NORMANDY'
  );
});

test('computePhaseTrajectoryMetrics maps phases inside SVG bounds and computes curved paths', () => {
  const result = computePhaseTrajectoryMetrics([
    {
      phaseNumber: 1,
      dateRange: 'Feb 1916',
      title: 'Opening',
      description: 'First stage',
      mapFocus: [5.43, 49.21],
      certainty: 'documented',
    },
    {
      phaseNumber: 2,
      dateRange: 'Jun 1916',
      title: 'Counter',
      description: 'Second stage',
      mapFocus: [5.31, 49.23],
      certainty: 'documented',
    },
  ]);

  assert.equal(result.points.length, 2);
  assert.equal(result.points[0].bearingLabel, 'INIT');
  assert.notEqual(result.points[1].bearingLabel, 'INIT');
  assert.ok(result.curvedPath.startsWith('M '));
  assert.ok(result.curvedPath.includes(' Q '));
});

test('computeBearingLabel returns cardinal headings', () => {
  assert.equal(computeBearingLabel([0, 0], [0, 1]), '0° N');
  assert.equal(computeBearingLabel([0, 0], [1, 0]), '90° E');
});

test('estimateReadingMinutes enforces a minimum of 2 minutes', () => {
  assert.equal(estimateReadingMinutes(['Short summary']), 2);
  const longText = Array.from({ length: 600 }, () => 'archive').join(' ');
  assert.equal(estimateReadingMinutes([longText]), 4);
});

test('getTheatreVisualStyle and getPersonInitials return expected metadata', () => {
  assert.equal(getTheatreVisualStyle('Atlantic & Naval').motif, 'maritime');
  assert.equal(getPersonInitials('Marie Curie'), 'MC');
  assert.equal(getPersonInitials('Charles de Gaulle'), 'CG');
});
