import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AFTERMATH_MILESTONES,
  LIFE_MILESTONES,
  SETTLEMENT_COMPARISON_ROWS,
} from '../data/exhibitionTimelines';
import {
  filterMilestonesByTrack,
  getMilestoneYearSpan,
  resolveActiveMilestone,
  stepMilestoneId,
} from './exhibitionTimelineUtils';

test('filterMilestonesByTrack filters aftermath milestones accurately', () => {
  const all = filterMilestonesByTrack(AFTERMATH_MILESTONES, 'all');
  assert.equal(all.length, AFTERMATH_MILESTONES.length);

  const justice = filterMilestonesByTrack(AFTERMATH_MILESTONES, 'justice');
  assert.ok(justice.length >= 3);
  assert.ok(justice.every((m) => m.track === 'justice'));

  const decolonisation = filterMilestonesByTrack(AFTERMATH_MILESTONES, 'decolonisation');
  assert.equal(decolonisation.length, 1);
  assert.equal(decolonisation[0].id, 'aft-m-india-pakistan');
});

test('filterMilestonesByTrack filters life milestones accurately', () => {
  const resistance = filterMilestonesByTrack(LIFE_MILESTONES, 'resistance');
  assert.ok(resistance.length >= 2);
  assert.ok(resistance.every((m) => m.track === 'resistance'));
});

test('resolveActiveMilestone falls back to first item when selection is filtered out', () => {
  const frontline = filterMilestonesByTrack(LIFE_MILESTONES, 'frontline');
  const resolved = resolveActiveMilestone(frontline, 'non-existent-id');
  assert.equal(resolved?.id, frontline[0].id);

  const specific = resolveActiveMilestone(frontline, 'life-m-craiglockhart');
  assert.equal(specific?.id, 'life-m-craiglockhart');
});

test('stepMilestoneId wraps forward and backward across filtered milestones', () => {
  const subset = AFTERMATH_MILESTONES.slice(0, 3);
  assert.equal(stepMilestoneId(subset, subset[0].id, 1), subset[1].id);
  assert.equal(stepMilestoneId(subset, subset[0].id, -1), subset[2].id);
  assert.equal(stepMilestoneId(subset, subset[2].id, 1), subset[0].id);
  assert.equal(stepMilestoneId([], 'a', 1), undefined);
});

test('getMilestoneYearSpan returns accurate chronological bounds', () => {
  const aftSpan = getMilestoneYearSpan(AFTERMATH_MILESTONES);
  assert.equal(aftSpan.startYear, 1919);
  assert.equal(aftSpan.endYear, 1949);
  assert.equal(aftSpan.count, AFTERMATH_MILESTONES.length);

  const lifeSpan = getMilestoneYearSpan(LIFE_MILESTONES);
  assert.equal(lifeSpan.startYear, 1914);
  assert.equal(lifeSpan.endYear, 1945);
  assert.equal(lifeSpan.count, LIFE_MILESTONES.length);
  assert.ok(SETTLEMENT_COMPARISON_ROWS.length >= 4);
});
