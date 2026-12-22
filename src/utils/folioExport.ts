import type { ArtefactRecord, BattleRecord } from '../data/types';

export interface CuratedFolioPayload {
  title: string;
  curator: string;
  exportedAtIso: string;
  objects: Array<{
    id: string;
    name: string;
    archivalReference: string;
    yearLabel: string;
    origin: string;
    materials: string;
    dimensions: string;
    provenance: string;
    significance: string;
    description: string;
    note: string;
    relatedBattles: string[];
  }>;
}

const MAX_SHARED_IDS = 40;
const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,80}$/;

/**
 * Encodes a curated list of artefact IDs into a compact URL-safe query token.
 * Deduplicates entries and enforces a strict ID allow-pattern and cap.
 */
export function encodeFolioToken(artefactIds: string[]): string {
  const unique: string[] = [];
  for (const raw of artefactIds) {
    const id = raw.trim();
    if (!SAFE_ID_PATTERN.test(id)) continue;
    if (!unique.includes(id)) unique.push(id);
    if (unique.length >= MAX_SHARED_IDS) break;
  }
  return unique.join(',');
}

/**
 * Decodes a `?folio=` URL token back into safe, unique artefact IDs.
 */
export function decodeFolioToken(token: string | null | undefined): string[] {
  if (!token) return [];
  const parts = token.split(',');
  const result: string[] = [];
  for (const raw of parts) {
    const id = raw.trim();
    if (!SAFE_ID_PATTERN.test(id)) continue;
    if (!result.includes(id)) result.push(id);
    if (result.length >= MAX_SHARED_IDS) break;
  }
  return result;
}

/**
 * Builds a shareable URL pointing at the dedicated printable `/folio` page.
 */
export function buildShareableFolioUrl(
  origin: string,
  artefactIds: string[],
  curatorTitle?: string
): string {
  const token = encodeFolioToken(artefactIds);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (token) params.set('items', token);
  const trimmedTitle = curatorTitle?.trim();
  if (trimmedTitle) {
    params.set('title', trimmedTitle.slice(0, 80));
  }
  const qs = params.toString();
  return qs ? `${cleanOrigin}/folio?${qs}` : `${cleanOrigin}/folio`;
}

/**
 * Builds a structured folio object combining artefacts, visitor notes, and linked battle titles.
 */
export function buildCuratedFolioPayload(args: {
  artefacts: ArtefactRecord[];
  notes: Record<string, string>;
  battlesById: Record<string, BattleRecord | undefined>;
  curator?: string;
  title?: string;
  nowIso?: string;
}): CuratedFolioPayload {
  return {
    title: args.title?.trim() || 'Personal Curated Study Folio',
    curator: args.curator?.trim() || 'Archive Visitor',
    exportedAtIso: args.nowIso ?? new Date().toISOString(),
    objects: args.artefacts.map((obj) => ({
      id: obj.id,
      name: obj.name,
      archivalReference: obj.archivalReference,
      yearLabel: obj.yearLabel,
      origin: obj.origin,
      materials: obj.materials,
      dimensions: obj.dimensions,
      provenance: obj.provenance,
      significance: obj.significance,
      description: obj.description,
      note: (args.notes[obj.id] ?? '').trim(),
      relatedBattles: obj.relatedBattleIds
        .map((bid) => args.battlesById[bid]?.title)
        .filter((t): t is string => Boolean(t)),
    })),
  };
}

/**
 * Formats a curated folio into a clean, readable archival Markdown document
 * suitable for downloading, emailing, or teaching handouts.
 */
export function formatFolioMarkdown(payload: CuratedFolioPayload): string {
  const lines: string[] = [
    `# ${payload.title}`,
    '',
    `**Institution:** The Great War Museum — 1914–1945  `,
    `**Curator:** ${payload.curator}  `,
    `**Exported:** ${payload.exportedAtIso.slice(0, 10)}  `,
    `**Total Objects:** ${payload.objects.length}`,
    '',
    '---',
    '',
  ];

  payload.objects.forEach((obj, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    lines.push(`## ${num}. ${obj.name}`);
    lines.push(`*${obj.archivalReference} · ${obj.yearLabel} · ${obj.origin}*`);
    lines.push('');
    lines.push(obj.description);
    lines.push('');
    lines.push(`> **Historical Significance:** ${obj.significance}`);
    lines.push('');
    lines.push(`- **Materials:** ${obj.materials}`);
    lines.push(`- **Dimensions:** ${obj.dimensions}`);
    lines.push(`- **Provenance:** ${obj.provenance}`);
    if (obj.relatedBattles.length > 0) {
      lines.push(`- **Linked Campaigns:** ${obj.relatedBattles.join(', ')}`);
    }
    if (obj.note) {
      lines.push('');
      lines.push(`**Curator Study Note:** ${obj.note}`);
    }
    lines.push('');
    lines.push('---');
    lines.push('');
  });

  return lines.join('\n').trim() + '\n';
}

/**
 * Formats concise plain-text archival citations for clipboard copy.
 */
export function formatFolioCitations(payload: CuratedFolioPayload): string {
  return payload.objects
    .map((obj, idx) => {
      const base = `[${idx + 1}] ${obj.name} (${obj.yearLabel}). Ref. ${obj.archivalReference}. ${obj.provenance}`;
      return obj.note ? `${base} Note: ${obj.note}` : base;
    })
    .join('\n\n');
}
