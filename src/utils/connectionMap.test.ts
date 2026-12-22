import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeGraph } from './archiveEngine';
import {
  buildEgoConnectionGraph,
  truncateMapLabel,
  type ConnectionEntityType,
} from './connectionMap';

describe('connectionMap utilities', () => {
  it('builds a connected 1st-hop and 2nd-hop ego network around a battle node', () => {
    const graph = buildKnowledgeGraph();
    const allowed = new Set<ConnectionEntityType>([
      'battle',
      'person',
      'document',
      'event',
      'artefact',
    ]);

    const ego = buildEgoConnectionGraph(graph.nodes, graph.edges, 'battle-normandy', allowed, {
      showSecondHop: true,
      maxPrimary: 12,
      maxSecondary: 10,
    });

    assert.ok(ego.center !== null);
    assert.equal(ego.center.node.id, 'battle-normandy');
    assert.equal(ego.center.hop, 0);
    assert.ok(ego.nodes.some((n) => n.hop === 1));
    assert.ok(ego.edges.some((e) => e.hop === 1));
    assert.ok(ego.totalDirectConnections > 0);
  });

  it('respects entity type filtering and omits 2nd-hop ring when disabled', () => {
    const graph = buildKnowledgeGraph();
    const onlyPeople = new Set<ConnectionEntityType>(['person']);

    const ego = buildEgoConnectionGraph(graph.nodes, graph.edges, 'battle-normandy', onlyPeople, {
      showSecondHop: false,
    });

    const nonCenter = ego.nodes.filter((n) => n.hop !== 0);
    assert.ok(nonCenter.every((n) => n.node.entityType === 'person'));
    assert.ok(ego.nodes.every((n) => n.hop !== 2));
  });

  it('handles unknown center ids cleanly and truncates long labels', () => {
    const graph = buildKnowledgeGraph();
    const ego = buildEgoConnectionGraph(
      graph.nodes,
      graph.edges,
      'missing-node-id',
      new Set<ConnectionEntityType>(['battle'])
    );
    assert.equal(ego.center, null);
    assert.equal(ego.nodes.length, 0);
    assert.equal(ego.edges.length, 0);
    assert.equal(truncateMapLabel('Short', 20), 'Short');
    assert.equal(truncateMapLabel('A Very Long Historical Document Title Here', 15).length, 15);
  });
});
