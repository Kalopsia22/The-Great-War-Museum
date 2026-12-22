import { BATTLES } from '../data/battles';
import { TIMELINE_EVENTS, PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { ARTEFACTS, DOCUMENTS, TECHNOLOGIES, MUSEUM_GALLERIES } from '../data/museumAndArchive';
import { HISTORICAL_SOURCES, SOURCE_MAP } from '../data/sources';
import { HISTORICAL_GEO_FEATURES } from '../data/atlasGeo';
import { MEDAL_CATALOG } from '../data/medalsAndDecorations';
import type {
  TimelineEvent,
  WarPeriod,
  Theatre,
  KnowledgeNode,
  KnowledgeEdge,
  AtlasLayerVisibility,
  EditorialDraft,
} from '../data/types';

export interface TimelineFilterCriteria {
  query: string;
  period: WarPeriod | 'all';
  theatre: Theatre | 'all';
  category: string;
  country: string;
  yearMin?: number;
  yearMax?: number;
}

export function filterTimelineEvents(
  events: TimelineEvent[],
  criteria: TimelineFilterCriteria
): TimelineEvent[] {
  const q = criteria.query.trim().toLowerCase();

  return events
    .filter((ev) => {
      if (criteria.period !== 'all' && ev.period !== criteria.period) return false;
      if (criteria.theatre !== 'all' && ev.theatre !== criteria.theatre) return false;
      if (criteria.category !== 'all' && ev.category !== criteria.category) return false;
      if (
        criteria.country !== 'all' &&
        !ev.countries.some((c) => c.toLowerCase() === criteria.country.toLowerCase())
      ) {
        return false;
      }
      if (typeof criteria.yearMin === 'number' && ev.year < criteria.yearMin) return false;
      if (typeof criteria.yearMax === 'number' && ev.year > criteria.yearMax) return false;

      if (q) {
        const haystack = [
          ev.title,
          ev.summary,
          ev.historicalContext,
          ev.locationName,
          ev.dateLabel,
          ev.theatre,
          ev.category,
          ...ev.countries,
          ...ev.keyParticipants,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }

      return true;
    })
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate));
}

export interface AtlasFilterCriteria {
  year: number;
  theatre: Theatre | 'all';
  period: WarPeriod | 'all';
  layers: AtlasLayerVisibility;
}

export function projectAtlasState(criteria: AtlasFilterCriteria) {
  const activeEvents = TIMELINE_EVENTS.filter((ev) => {
    const withinWindow = ev.year <= criteria.year && ev.year >= criteria.year - 2;
    if (!withinWindow) return false;
    if (criteria.theatre !== 'all' && ev.theatre !== criteria.theatre) return false;
    if (criteria.period !== 'all' && ev.period !== criteria.period) return false;
    return true;
  });

  const activeBattles = BATTLES.filter((b) => {
    const matchesYear = criteria.year >= b.startYear && criteria.year <= b.endYear + 1;
    if (!matchesYear) return false;
    if (criteria.theatre !== 'all' && b.theatre !== criteria.theatre) return false;
    if (criteria.period !== 'all' && b.period !== criteria.period) return false;
    return true;
  });

  const activeGeoFeatures = HISTORICAL_GEO_FEATURES.filter((feat) => {
    if (criteria.year < feat.startYear || criteria.year > feat.endYear) return false;
    if (criteria.theatre !== 'all' && feat.theatre !== criteria.theatre && feat.theatre !== 'Global') {
      return false;
    }
    if (!criteria.layers[feat.layerType]) return false;
    return true;
  });

  return {
    activeEvents: criteria.layers.battleLocations ? activeEvents : [],
    activeBattles: criteria.layers.battleLocations ? activeBattles : [],
    activeGeoFeatures,
  };
}

export interface ArchiveSearchResult {
  id: string;
  entityType: 'Battle' | 'Timeline Event' | 'Biography' | 'Artefact' | 'Document' | 'Technology' | 'Gallery' | 'Medal';
  title: string;
  date: string;
  summary: string;
  route: string;
  score: number;
  sourceCitation: string;
  repository?: string;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export function searchArchiveCorpus(
  query: string,
  extraDrafts: EditorialDraft[] = []
): ArchiveSearchResult[] {
  const q = query.trim().toLowerCase();
  const terms = tokenize(q);
  if (terms.length === 0) return [];

  const results: ArchiveSearchResult[] = [];

  const scoreText = (title: string, body: string, tags: string[] = []): number => {
    const tLower = title.toLowerCase();
    const bLower = body.toLowerCase();
    const tagLower = tags.join(' ').toLowerCase();
    let score = 0;

    if (tLower.includes(q)) score += 12;
    if (bLower.includes(q)) score += 5;

    for (const term of terms) {
      if (tLower.includes(term)) score += 6;
      if (tagLower.includes(term)) score += 4;
      if (bLower.includes(term)) score += 2;
    }
    return score;
  };

  for (const b of BATTLES) {
    const score = scoreText(
      b.title,
      `${b.subtitle} ${b.overview} ${b.strategicContext} ${b.outcomes} ${b.locationName} ${b.casualties.summary}`,
      [b.theatre, b.period, ...b.participatingNations, ...b.commanders.map((c) => c.name)]
    );
    if (score > 0) {
      const src = SOURCE_MAP[b.sourceIds[0]];
      results.push({
        id: b.id,
        entityType: 'Battle',
        title: b.title,
        date: b.dateRange,
        summary: b.overview,
        route: `/battles/${b.id}`,
        score,
        sourceCitation: src ? `${src.institution} (${src.referenceCode})` : 'Curatorial Dossier',
        repository: src?.institution,
      });
    }
  }

  for (const ev of TIMELINE_EVENTS) {
    const score = scoreText(
      ev.title,
      `${ev.summary} ${ev.historicalContext} ${ev.significance} ${ev.locationName}`,
      [ev.theatre, ev.category, ev.dateLabel, ...ev.countries, ...ev.keyParticipants]
    );
    if (score > 0) {
      const src = SOURCE_MAP[ev.sourceIds[0]];
      results.push({
        id: ev.id,
        entityType: 'Timeline Event',
        title: ev.title,
        date: ev.dateLabel,
        summary: ev.summary,
        route: `/timeline?event=${ev.id}`,
        score,
        sourceCitation: src ? `${src.institution} (${src.referenceCode})` : ev.supportingEvidence,
        repository: src?.institution,
      });
    }
  }

  for (const p of PEOPLE_PROFILES) {
    const score = scoreText(
      p.fullName,
      `${p.role} ${p.biography} ${p.historicalSignificance} ${p.majorDecisions.join(' ')}`,
      [p.nationality, p.category]
    );
    if (score > 0) {
      const src = SOURCE_MAP[p.sourceIds[0]];
      results.push({
        id: p.id,
        entityType: 'Biography',
        title: p.fullName,
        date: p.lifespan,
        summary: `${p.role}. ${p.biography}`,
        route: `/people/${p.id}`,
        score,
        sourceCitation: src ? `${src.institution} (${src.referenceCode})` : 'Biographical Dossier',
        repository: src?.institution,
      });
    }
  }

  for (const doc of DOCUMENTS) {
    const score = scoreText(
      doc.title,
      `${doc.description} ${doc.historicalContext} ${doc.archivalSummaryExcerpt} ${doc.creator}`,
      [doc.mediaType, doc.repository, doc.archivalReference]
    );
    if (score > 0) {
      results.push({
        id: doc.id,
        entityType: 'Document',
        title: doc.title,
        date: doc.dateLabel,
        summary: `${doc.description} ${doc.archivalSummaryExcerpt}`,
        route: `/documents?doc=${doc.id}`,
        score,
        sourceCitation: `${doc.repository} — ${doc.archivalReference}`,
        repository: doc.repository,
      });
    }
  }

  for (const art of ARTEFACTS) {
    const score = scoreText(
      art.name,
      `${art.description} ${art.significance} ${art.materials} ${art.origin}`,
      [art.category, art.associatedEntity, art.archivalReference]
    );
    if (score > 0) {
      results.push({
        id: art.id,
        entityType: 'Artefact',
        title: art.name,
        date: art.yearLabel,
        summary: `${art.significance} ${art.description}`,
        route: `/museum?artefact=${art.id}`,
        score,
        sourceCitation: `${art.provenance} (${art.archivalReference})`,
      });
    }
  }

  for (const tech of TECHNOLOGIES) {
    const score = scoreText(
      tech.name,
      `${tech.summary} ${tech.developmentHistory} ${tech.operationalRole} ${tech.historicalConsequences}`,
      [tech.category, tech.origin]
    );
    if (score > 0) {
      const src = SOURCE_MAP[tech.sourceIds[0]];
      results.push({
        id: tech.id,
        entityType: 'Technology',
        title: tech.name,
        date: String(tech.introducedYear),
        summary: tech.summary,
        route: `/technology?tech=${tech.id}`,
        score,
        sourceCitation: src ? `${src.institution} (${src.referenceCode})` : 'Technology Exhibition',
        repository: src?.institution,
      });
    }
  }

  for (const gal of MUSEUM_GALLERIES) {
    const score = scoreText(gal.title, `${gal.summary} ${gal.curatorialStatement}`, [gal.periodLabel]);
    if (score > 0) {
      results.push({
        id: gal.id,
        entityType: 'Gallery',
        title: `Gallery ${gal.number}: ${gal.title}`,
        date: gal.periodLabel,
        summary: gal.summary,
        route: `/museum?gallery=${gal.id}`,
        score,
        sourceCitation: 'The Great War Museum Curatorial Programme',
      });
    }
  }

  for (const medal of MEDAL_CATALOG) {
    const score = scoreText(
      medal.name,
      `${medal.summary} ${medal.alloy} ${medal.citation.standard} ${medal.citation.motto} ${medal.recipients.map((r) => `${r.name} ${r.theater} ${r.citationExcerpt}`).join(' ')}`,
      [medal.nation, medal.shortCode, medal.tier, medal.era]
    );
    if (score > 0) {
      results.push({
        id: medal.id,
        entityType: 'Medal',
        title: `${medal.name} (${medal.nation})`,
        date: `Founded ${medal.foundedYear}`,
        summary: medal.summary,
        route: `/medals`,
        score,
        sourceCitation: `${medal.nation} · ${medal.citation.authority}`,
        repository: medal.nation,
      });
    }
  }

  for (const draft of extraDrafts) {
    if (draft.status !== 'Published' && draft.status !== 'Verified') continue;
    const score = scoreText(draft.title, draft.summary, [draft.theatre, draft.entityType]);
    if (score > 0) {
      results.push({
        id: draft.id,
        entityType: 'Document',
        title: `${draft.title} [Local Editorial Record]`,
        date: draft.dateLabel,
        summary: draft.summary,
        route: '/cms',
        score,
        sourceCitation: draft.sourceReference || 'Local Editorial Submission',
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export function buildKnowledgeGraph(): { nodes: KnowledgeNode[]; edges: KnowledgeEdge[] } {
  const nodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const seenNodes = new Set<string>();

  const addNode = (node: KnowledgeNode) => {
    if (!seenNodes.has(node.id)) {
      seenNodes.add(node.id);
      nodes.push(node);
    }
  };

  for (const b of BATTLES) {
    addNode({
      id: b.id,
      entityType: 'battle',
      label: b.title,
      subtitle: b.dateRange,
      route: `/battles/${b.id}`,
    });
    for (const evId of b.relatedEventIds) {
      edges.push({ from: b.id, to: evId, relation: 'includes event' });
    }
    for (const docId of b.relatedDocumentIds) {
      edges.push({ from: docId, to: b.id, relation: 'documents' });
    }
    for (const srcId of b.sourceIds) {
      edges.push({ from: b.id, to: srcId, relation: 'verified by' });
    }
  }

  for (const ev of TIMELINE_EVENTS) {
    addNode({
      id: ev.id,
      entityType: 'event',
      label: ev.title,
      subtitle: ev.dateLabel,
      route: `/timeline?event=${ev.id}`,
    });
    if (ev.relatedBattleId) {
      edges.push({ from: ev.id, to: ev.relatedBattleId, relation: 'part of campaign' });
    }
  }

  for (const p of PEOPLE_PROFILES) {
    addNode({
      id: p.id,
      entityType: 'person',
      label: p.fullName,
      subtitle: p.role,
      route: `/people/${p.id}`,
    });
    for (const bId of p.relatedBattleIds) {
      edges.push({ from: p.id, to: bId, relation: 'participated in' });
    }
    for (const docId of p.relatedDocumentIds) {
      edges.push({ from: p.id, to: docId, relation: 'associated with record' });
    }
  }

  for (const art of ARTEFACTS) {
    addNode({
      id: art.id,
      entityType: 'artefact',
      label: art.name,
      subtitle: art.yearLabel,
      route: `/museum?artefact=${art.id}`,
    });
    for (const bId of art.relatedBattleIds) {
      edges.push({ from: art.id, to: bId, relation: 'deployed / preserved from' });
    }
  }

  for (const doc of DOCUMENTS) {
    addNode({
      id: doc.id,
      entityType: 'document',
      label: doc.title,
      subtitle: doc.dateLabel,
      route: `/documents?doc=${doc.id}`,
    });
  }

  for (const src of HISTORICAL_SOURCES) {
    addNode({
      id: src.id,
      entityType: 'source',
      label: src.institution,
      subtitle: src.referenceCode,
      route: '/research',
    });
  }

  return { nodes, edges };
}

export function getConnectedNodes(nodeId: string): {
  center: KnowledgeNode | undefined;
  connections: { node: KnowledgeNode; relation: string; direction: 'out' | 'in' }[];
} {
  const { nodes, edges } = buildKnowledgeGraph();
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const center = nodeMap.get(nodeId);
  if (!center) return { center: undefined, connections: [] };

  const seen = new Set<string>();
  const connections: { node: KnowledgeNode; relation: string; direction: 'out' | 'in' }[] = [];

  for (const edge of edges) {
    if (edge.from === nodeId && nodeMap.has(edge.to)) {
      const key = `${edge.to}-${edge.relation}`;
      if (!seen.has(key)) {
        seen.add(key);
        connections.push({ node: nodeMap.get(edge.to)!, relation: edge.relation, direction: 'out' });
      }
    } else if (edge.to === nodeId && nodeMap.has(edge.from)) {
      const key = `${edge.from}-${edge.relation}`;
      if (!seen.has(key)) {
        seen.add(key);
        connections.push({ node: nodeMap.get(edge.from)!, relation: edge.relation, direction: 'in' });
      }
    }
  }

  return { center, connections };
}

export function getDistinctTimelineCountries(events: TimelineEvent[] = TIMELINE_EVENTS): string[] {
  const set = new Set<string>();
  for (const ev of events) {
    for (const c of ev.countries) set.add(c);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getDistinctTimelineCategories(events: TimelineEvent[] = TIMELINE_EVENTS): string[] {
  const set = new Set<string>();
  for (const ev of events) set.add(ev.category);
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
