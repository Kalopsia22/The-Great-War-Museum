import type { KnowledgeEdge, KnowledgeNode } from '../data/types';

export type ConnectionEntityType = KnowledgeNode['entityType'];

export interface PositionedMapNode {
  node: KnowledgeNode;
  x: number;
  y: number;
  hop: 0 | 1 | 2;
  relation?: string;
  angleRad: number;
  degree: number;
}

export interface PositionedMapEdge {
  id: string;
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  relation: string;
  hop: 1 | 2;
}

export interface EgoConnectionGraph {
  center: PositionedMapNode | null;
  nodes: PositionedMapNode[];
  edges: PositionedMapEdge[];
  countsByType: Record<ConnectionEntityType, number>;
  totalDirectConnections: number;
}

export const MAP_CENTER_X = 420;
export const MAP_CENTER_Y = 300;
const INNER_RX = 205;
const INNER_RY = 152;
const OUTER_RX = 338;
const OUTER_RY = 248;

export const CONNECTION_ENTITY_META: Record<
  ConnectionEntityType,
  { label: string; color: string; shortLabel: string }
> = {
  battle: { label: 'Battles & Campaigns', color: '#0B0B0B', shortLabel: 'Battle' },
  person: { label: 'People & Witnesses', color: '#3D6EF2', shortLabel: 'Person' },
  document: { label: 'Treaties & Documents', color: '#7A1F2B', shortLabel: 'Document' },
  event: { label: 'Timeline Events', color: '#4B5563', shortLabel: 'Event' },
  artefact: { label: 'Museum Artefacts', color: '#8B6B38', shortLabel: 'Artefact' },
  technology: { label: 'Weapons & Technology', color: '#1E3A5F', shortLabel: 'Technology' },
  source: { label: 'Institutional Sources', color: '#334155', shortLabel: 'Source' },
};

function shortLabel(text: string, maxLen = 22): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function truncateMapLabel(text: string, maxLen = 22): string {
  return shortLabel(text, maxLen);
}

export function buildEgoConnectionGraph(
  allNodes: readonly KnowledgeNode[],
  allEdges: readonly KnowledgeEdge[],
  centerId: string,
  allowedTypes: ReadonlySet<ConnectionEntityType>,
  options?: { showSecondHop?: boolean; maxPrimary?: number; maxSecondary?: number }
): EgoConnectionGraph {
  const showSecondHop = options?.showSecondHop ?? true;
  const maxPrimary = options?.maxPrimary ?? 14;
  const maxSecondary = options?.maxSecondary ?? 12;

  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const degreeMap = new Map<string, number>();

  for (const e of allEdges) {
    if (nodeMap.has(e.from) && nodeMap.has(e.to)) {
      degreeMap.set(e.from, (degreeMap.get(e.from) ?? 0) + 1);
      degreeMap.set(e.to, (degreeMap.get(e.to) ?? 0) + 1);
    }
  }

  const centerNode = nodeMap.get(centerId);
  const emptyCounts: Record<ConnectionEntityType, number> = {
    battle: 0,
    person: 0,
    document: 0,
    event: 0,
    artefact: 0,
    technology: 0,
    source: 0,
  };

  if (!centerNode) {
    return {
      center: null,
      nodes: [],
      edges: [],
      countsByType: emptyCounts,
      totalDirectConnections: 0,
    };
  }

  // Gather unique 1-hop neighbors
  const directSeen = new Set<string>();
  const directNeighbors: { node: KnowledgeNode; relation: string }[] = [];

  for (const e of allEdges) {
    let neighborId: string | null = null;
    if (e.from === centerId && e.to !== centerId) neighborId = e.to;
    else if (e.to === centerId && e.from !== centerId) neighborId = e.from;
    if (!neighborId || directSeen.has(neighborId)) continue;

    const neighbor = nodeMap.get(neighborId);
    if (!neighbor) continue;
    directSeen.add(neighborId);
    emptyCounts[neighbor.entityType] += 1;
    if (allowedTypes.has(neighbor.entityType)) {
      directNeighbors.push({ node: neighbor, relation: e.relation });
    }
  }

  // Group direct neighbors cleanly by entity type for readable radial sectors
  directNeighbors.sort((a, b) => {
    if (a.node.entityType !== b.node.entityType) {
      return a.node.entityType.localeCompare(b.node.entityType);
    }
    return (degreeMap.get(b.node.id) ?? 0) - (degreeMap.get(a.node.id) ?? 0);
  });

  const primarySlice = directNeighbors.slice(0, maxPrimary);
  const centerPos: PositionedMapNode = {
    node: centerNode,
    x: MAP_CENTER_X,
    y: MAP_CENTER_Y,
    hop: 0,
    angleRad: 0,
    degree: degreeMap.get(centerNode.id) ?? 0,
  };

  const positionedNodes: PositionedMapNode[] = [centerPos];
  const positionedById = new Map<string, PositionedMapNode>([[centerNode.id, centerPos]]);
  const positionedEdges: PositionedMapEdge[] = [];

  primarySlice.forEach((item, idx) => {
    const angle = (idx / Math.max(1, primarySlice.length)) * Math.PI * 2 - Math.PI / 2;
    const x = MAP_CENTER_X + Math.cos(angle) * INNER_RX;
    const y = MAP_CENTER_Y + Math.sin(angle) * INNER_RY;
    const pos: PositionedMapNode = {
      node: item.node,
      x,
      y,
      hop: 1,
      relation: item.relation,
      angleRad: angle,
      degree: degreeMap.get(item.node.id) ?? 0,
    };
    positionedNodes.push(pos);
    positionedById.set(item.node.id, pos);
    positionedEdges.push({
      id: `h1-${centerId}-${item.node.id}`,
      fromId: centerId,
      toId: item.node.id,
      x1: MAP_CENTER_X,
      y1: MAP_CENTER_Y,
      x2: x,
      y2: y,
      relation: item.relation,
      hop: 1,
    });
  });

  // Optional 2-hop bridge ring
  if (showSecondHop && primarySlice.length > 0) {
    const primaryIds = new Set(primarySlice.map((p) => p.node.id));
    const secondaryCandidates = new Map<
      string,
      { node: KnowledgeNode; bridgeId: string; bridgeAngle: number; relation: string }
    >();

    for (const e of allEdges) {
      let bridgeId: string | null = null;
      let targetId: string | null = null;
      if (primaryIds.has(e.from) && !primaryIds.has(e.to) && e.to !== centerId) {
        bridgeId = e.from;
        targetId = e.to;
      } else if (primaryIds.has(e.to) && !primaryIds.has(e.from) && e.from !== centerId) {
        bridgeId = e.to;
        targetId = e.from;
      }
      if (!bridgeId || !targetId || secondaryCandidates.has(targetId)) continue;
      const targetNode = nodeMap.get(targetId);
      if (!targetNode || !allowedTypes.has(targetNode.entityType)) continue;
      const bridgePos = positionedById.get(bridgeId);
      if (!bridgePos) continue;
      secondaryCandidates.set(targetId, {
        node: targetNode,
        bridgeId,
        bridgeAngle: bridgePos.angleRad,
        relation: e.relation,
      });
    }

    const sortedSecondary = Array.from(secondaryCandidates.values())
      .sort((a, b) => a.bridgeAngle - b.bridgeAngle)
      .slice(0, maxSecondary);

    sortedSecondary.forEach((sec, idx) => {
      const spreadAngle = (idx / Math.max(1, sortedSecondary.length)) * Math.PI * 2 - Math.PI / 2 + 0.14;
      const x = MAP_CENTER_X + Math.cos(spreadAngle) * OUTER_RX;
      const y = MAP_CENTER_Y + Math.sin(spreadAngle) * OUTER_RY;
      const bridgePos = positionedById.get(sec.bridgeId);
      if (!bridgePos) return;

      const secPos: PositionedMapNode = {
        node: sec.node,
        x,
        y,
        hop: 2,
        relation: sec.relation,
        angleRad: spreadAngle,
        degree: degreeMap.get(sec.node.id) ?? 0,
      };
      positionedNodes.push(secPos);
      positionedById.set(sec.node.id, secPos);
      positionedEdges.push({
        id: `h2-${sec.bridgeId}-${sec.node.id}`,
        fromId: sec.bridgeId,
        toId: sec.node.id,
        x1: bridgePos.x,
        y1: bridgePos.y,
        x2: x,
        y2: y,
        relation: sec.relation,
        hop: 2,
      });
    });
  }

  return {
    center: centerPos,
    nodes: positionedNodes,
    edges: positionedEdges,
    countsByType: emptyCounts,
    totalDirectConnections: directSeen.size,
  };
}
