import type { OobEchelon, OobNode, OobSide } from '../data/orderOfBattle';

export interface OobLayoutNode {
  node: OobNode;
  depth: number;
  x: number;
  y: number;
  width: number;
  height: number;
  parentId: string | null;
  hasChildren: boolean;
  isCollapsed: boolean;
  totalDescendants: number;
}

export interface OobLayoutEdge {
  fromId: string;
  toId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midY: number;
  side: OobSide;
}

export interface OobTreeLayout {
  nodes: OobLayoutNode[];
  edges: OobLayoutEdge[];
  width: number;
  height: number;
}

export interface OobFilterOptions {
  side?: 'all' | OobSide;
  echelon?: 'all' | OobEchelon;
  query?: string;
}

export function flattenOobTree(root: OobNode): OobNode[] {
  const list: OobNode[] = [];
  const walk = (n: OobNode) => {
    list.push(n);
    n.children?.forEach(walk);
  };
  walk(root);
  return list;
}

export function findOobNodeById(root: OobNode, id: string): OobNode | undefined {
  if (root.id === id) return root;
  for (const child of root.children ?? []) {
    const found = findOobNodeById(child, id);
    if (found) return found;
  }
  return undefined;
}

/**
 * Returns the ordered chain of command from root down to targetId.
 */
export function findOobPathToNode(root: OobNode, targetId: string): OobNode[] {
  const dfs = (node: OobNode, path: OobNode[]): OobNode[] | null => {
    const nextPath = [...path, node];
    if (node.id === targetId) return nextPath;
    for (const child of node.children ?? []) {
      const result = dfs(child, nextPath);
      if (result) return result;
    }
    return null;
  };
  return dfs(root, []) ?? [];
}

export function countDescendants(node: OobNode): number {
  let total = 0;
  for (const child of node.children ?? []) {
    total += 1 + countDescendants(child);
  }
  return total;
}

export function countOobByEchelon(root: OobNode): Record<OobEchelon, number> {
  const counts: Record<OobEchelon, number> = {
    theatre: 0,
    army_group: 0,
    army: 0,
    corps: 0,
    division: 0,
  };
  for (const n of flattenOobTree(root)) {
    counts[n.echelon] += 1;
  }
  return counts;
}

export function getCollapsedIdsForDepth(root: OobNode, maxExpandedDepth: number): Set<string> {
  const collapsed = new Set<string>();
  const walk = (node: OobNode, depth: number) => {
    if ((node.children?.length ?? 0) > 0 && depth >= maxExpandedDepth) {
      collapsed.add(node.id);
    }
    node.children?.forEach((child) => walk(child, depth + 1));
  };
  walk(root, 0);
  return collapsed;
}

/**
 * Returns direct match IDs and ancestor IDs required to keep matching branches connected.
 */
export function getFilteredOobIds(
  root: OobNode,
  opts: OobFilterOptions
): { matchIds: Set<string>; visibleIds: Set<string> } {
  const side = opts.side ?? 'all';
  const echelon = opts.echelon ?? 'all';
  const q = (opts.query ?? '').trim().toLowerCase();

  const matchIds = new Set<string>();
  const visibleIds = new Set<string>();

  const hasFilter = side !== 'all' || echelon !== 'all' || q.length > 0;

  const visit = (node: OobNode): boolean => {
    const sideMatch = side === 'all' || node.side === side;
    const echelonMatch = echelon === 'all' || node.echelon === echelon;
    const queryMatch =
      q.length === 0 ||
      node.name.toLowerCase().includes(q) ||
      node.code.toLowerCase().includes(q) ||
      node.commander.toLowerCase().includes(q) ||
      node.role.toLowerCase().includes(q);

    const selfMatches = !hasFilter || (sideMatch && echelonMatch && queryMatch);
    let anyChildVisible = false;

    for (const child of node.children ?? []) {
      if (visit(child)) anyChildVisible = true;
    }

    if (selfMatches && hasFilter) {
      matchIds.add(node.id);
    }
    if (selfMatches || anyChildVisible) {
      visibleIds.add(node.id);
      return true;
    }
    return false;
  };

  visit(root);
  // Always keep root visible so the tree stays anchored
  visibleIds.add(root.id);
  return { matchIds, visibleIds };
}

/**
 * Computes deterministic, non-overlapping top-down hierarchical SVG layout coordinates.
 */
export function computeOobTreeLayout(
  root: OobNode,
  collapsedIds: Set<string>,
  options: {
    nodeWidth?: number;
    nodeHeight?: number;
    horizontalGap?: number;
    verticalGap?: number;
    padding?: number;
    visibleIds?: Set<string>;
  } = {}
): OobTreeLayout {
  const nodeWidth = options.nodeWidth ?? 206;
  const nodeHeight = options.nodeHeight ?? 84;
  const horizontalGap = options.horizontalGap ?? 26;
  const verticalGap = options.verticalGap ?? 54;
  const padding = options.padding ?? 32;
  const visibleIds = options.visibleIds;

  const nodes: OobLayoutNode[] = [];
  const edges: OobLayoutEdge[] = [];

  const getVisibleChildren = (node: OobNode): OobNode[] => {
    if (collapsedIds.has(node.id)) return [];
    const list = node.children ?? [];
    if (!visibleIds) return list;
    return list.filter((c) => visibleIds.has(c.id));
  };

  // Pass 1: measure leaf-span width for each subtree
  const subtreeWidthMap = new Map<string, number>();
  const measure = (node: OobNode): number => {
    const kids = getVisibleChildren(node);
    if (kids.length === 0) {
      subtreeWidthMap.set(node.id, nodeWidth);
      return nodeWidth;
    }
    const kidsTotal =
      kids.reduce((acc, k) => acc + measure(k), 0) + horizontalGap * (kids.length - 1);
    const w = Math.max(nodeWidth, kidsTotal);
    subtreeWidthMap.set(node.id, w);
    return w;
  };

  const totalWidth = measure(root);
  let maxDepth = 0;

  // Pass 2: assign absolute (x, y) top-left coordinates
  const place = (
    node: OobNode,
    depth: number,
    leftX: number,
    parentId: string | null,
    parentCenterX: number | null,
    parentBottomY: number | null
  ) => {
    if (depth > maxDepth) maxDepth = depth;
    const span = subtreeWidthMap.get(node.id) ?? nodeWidth;
    const x = leftX + (span - nodeWidth) / 2;
    const y = padding + depth * (nodeHeight + verticalGap);

    const hasChildren = (node.children?.length ?? 0) > 0;
    nodes.push({
      node,
      depth,
      x,
      y,
      width: nodeWidth,
      height: nodeHeight,
      parentId,
      hasChildren,
      isCollapsed: collapsedIds.has(node.id),
      totalDescendants: countDescendants(node),
    });

    const centerX = x + nodeWidth / 2;
    if (parentId !== null && parentCenterX !== null && parentBottomY !== null) {
      edges.push({
        fromId: parentId,
        toId: node.id,
        x1: parentCenterX,
        y1: parentBottomY,
        x2: centerX,
        y2: y,
        midY: parentBottomY + (y - parentBottomY) / 2,
        side: node.side,
      });
    }

    const kids = getVisibleChildren(node);
    if (kids.length > 0) {
      const kidsTotal =
        kids.reduce((acc, k) => acc + (subtreeWidthMap.get(k.id) ?? nodeWidth), 0) +
        horizontalGap * (kids.length - 1);
      let cursor = leftX + (span - kidsTotal) / 2;
      for (const kid of kids) {
        const kidSpan = subtreeWidthMap.get(kid.id) ?? nodeWidth;
        place(kid, depth + 1, cursor, node.id, centerX, y + nodeHeight);
        cursor += kidSpan + horizontalGap;
      }
    }
  };

  place(root, 0, padding, null, null, null);

  return {
    nodes,
    edges,
    width: Math.max(totalWidth + padding * 2, nodeWidth + padding * 2),
    height: padding * 2 + (maxDepth + 1) * nodeHeight + maxDepth * verticalGap,
  };
}
