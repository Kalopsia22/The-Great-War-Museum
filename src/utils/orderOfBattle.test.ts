import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ORDER_OF_BATTLE_DATASETS, findOobDatasetByBattleId } from '../data/orderOfBattle';
import {
  computeOobTreeLayout,
  countOobByEchelon,
  findOobNodeById,
  findOobPathToNode,
  flattenOobTree,
  getCollapsedIdsForDepth,
  getFilteredOobIds,
} from './orderOfBattle';

describe('orderOfBattle utilities', () => {
  const normandy = findOobDatasetByBattleId('battle-normandy');

  it('resolves dataset by battle id and defaults gracefully', () => {
    assert.equal(normandy.id, 'oob-normandy-1944');
    assert.equal(
      findOobDatasetByBattleId('unknown-battle').id,
      ORDER_OF_BATTLE_DATASETS[0].id
    );
  });

  it('flattens trees, counts echelons, and finds breadcrumb chain of command', () => {
    const flat = flattenOobTree(normandy.root);
    assert.ok(flat.length >= 10);

    const counts = countOobByEchelon(normandy.root);
    assert.equal(counts.theatre, 1);
    assert.ok(counts.army_group >= 2);
    assert.ok(counts.corps >= 2);
    assert.ok(counts.division >= 3);

    const path = findOobPathToNode(normandy.root, 'us-82-abn');
    assert.equal(path[0].id, normandy.root.id);
    assert.equal(path[path.length - 1].id, 'us-82-abn');
    assert.ok(path.length >= 4);
    assert.ok(findOobNodeById(normandy.root, 'us-82-abn')?.name.includes('82nd'));
  });

  it('computes non-overlapping hierarchical layouts and honors collapsed nodes', () => {
    const full = computeOobTreeLayout(normandy.root, new Set());
    assert.equal(full.nodes.length, flattenOobTree(normandy.root).length);
    assert.equal(full.edges.length, full.nodes.length - 1);

    // Verify no two nodes at the same depth overlap horizontally
    const byDepth = new Map<number, typeof full.nodes>();
    for (const item of full.nodes) {
      const list = byDepth.get(item.depth) ?? [];
      list.push(item);
      byDepth.set(item.depth, list);
    }
    for (const level of byDepth.values()) {
      const sorted = [...level].sort((a, b) => a.x - b.x);
      for (let i = 1; i < sorted.length; i += 1) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        assert.ok(
          curr.x >= prev.x + prev.width - 0.1,
          `Overlap detected between ${prev.node.id} and ${curr.node.id}`
        );
      }
    }

    const collapsed = getCollapsedIdsForDepth(normandy.root, 2);
    const pruned = computeOobTreeLayout(normandy.root, collapsed);
    assert.ok(pruned.nodes.length < full.nodes.length);
  });

  it('filters branches while keeping ancestor chain connected', () => {
    const { matchIds, visibleIds } = getFilteredOobIds(normandy.root, {
      query: 'Ridgway',
    });
    assert.ok(matchIds.has('us-82-abn'));
    assert.ok(visibleIds.has(normandy.root.id));
    assert.ok(visibleIds.has('allied-21ag'));
    assert.ok(visibleIds.has('us-first-army'));
    assert.ok(visibleIds.has('us-vii-corps'));
    assert.ok(!visibleIds.has('de-352-div'));
  });
});
