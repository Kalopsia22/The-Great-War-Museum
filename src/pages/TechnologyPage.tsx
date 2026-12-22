import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Box, Cpu, GitBranch, Shield } from 'lucide-react';
import { TECHNOLOGIES, ARTEFACTS } from '../data/museumAndArchive';
import { BATTLES } from '../data/battles';
import { SOURCE_MAP } from '../data/sources';
import { useArchiveRouter } from '../context/RouterContext';
import { ArtifactInspectorModal } from '../components/museum/ArtifactInspectorModal';
import { OrderOfBattleTree } from '../components/technology/OrderOfBattleTree';
import type { ArtefactRecord, TechnologyRecord } from '../data/types';

export function TechnologyPage() {
  const { navigate, params } = useArchiveRouter();
  const initialTechId = params.get('tech');
  const initialOobId = params.get('oob');

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'ww1' | 'ww2' | 'both'>('all');
  const [selectedId, setSelectedId] = useState<string>(
    initialTechId && TECHNOLOGIES.some((t) => t.id === initialTechId)
      ? initialTechId
      : TECHNOLOGIES[0].id
  );
  const [inspectorArtefact, setInspectorArtefact] = useState<ArtefactRecord | null>(null);

  useEffect(() => {
    if (initialTechId && TECHNOLOGIES.some((t) => t.id === initialTechId)) {
      setSelectedId(initialTechId);
    }
  }, [initialTechId]);

  useEffect(() => {
    if (initialOobId) {
      const el = document.getElementById('order-of-battle');
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      }
    }
  }, [initialOobId]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(TECHNOLOGIES.map((t) => t.category)))],
    []
  );

  const filtered = useMemo(() => {
    return TECHNOLOGIES.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (periodFilter !== 'all' && t.period !== periodFilter) return false;
      return true;
    }).sort((a, b) => a.introducedYear - b.introducedYear);
  }, [categoryFilter, periodFilter]);

  const selectedTech: TechnologyRecord =
    filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? TECHNOLOGIES[0];

  const linkedArtefact = selectedTech.linkedArtefactId
    ? ARTEFACTS.find((a) => a.id === selectedTech.linkedArtefactId)
    : undefined;

  const relatedBattles = BATTLES.filter((b) => selectedTech.relatedBattleIds.includes(b.id));

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0B0B] font-journal-sans">
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 lg:py-20">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D6EF2] font-medium mb-4">
            Engineering, Medicine, Signals &amp; Materiel &nbsp;·&nbsp; 1914–1945
          </p>
          <h1 className="font-journal-display text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.02] text-[#0B0B0B]">
            Weapons &amp; Technology
          </h1>
          <p className="mt-5 font-archival-serif text-xl text-[#3F3F3F] max-w-3xl leading-relaxed">
            An analytical exhibition examining how industrial engineering, radar detection, cryptanalysis, medicine, and mechanized systems reshaped twentieth-century warfare and civilian science—presented strictly for historical understanding.
          </p>
          <div className="mt-6">
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => {
                document.getElementById('order-of-battle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#0B0B0B] bg-[#F6F8FC] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] text-[11px] uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer rounded-none"
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Order of Battle Tree Graph</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 pt-6 border-t border-[#0B0B0B]/15 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setCategoryFilter(cat)}
                  className={`pb-1.5 text-[11px] uppercase tracking-[0.16em] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'text-[#0B0B0B] border-[#3D6EF2] font-medium'
                      : 'text-[#666666] border-transparent hover:text-[#0B0B0B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {(['all', 'ww1', 'ww2', 'both'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setPeriodFilter(p)}
                  className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border rounded-none whitespace-nowrap transition-colors cursor-pointer ${
                    periodFilter === p
                      ? 'bg-[#0B0B0B] text-[#FFFFFF] border-[#0B0B0B]'
                      : 'bg-[#FFFFFF] border-[#0B0B0B]/25 text-[#3F3F3F] hover:border-[#3D6EF2]'
                  }`}
                >
                  {p === 'all' ? 'All Eras' : p === 'both' ? '1914–1945' : p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid lg:grid-cols-12 gap-10 items-start">
        {/* Left index */}
        <div className="lg:col-span-5 space-y-0 border-t border-l border-[#0B0B0B]">
          <div className="px-5 py-3 border-r border-b border-[#0B0B0B] bg-[#F7F7F5] text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium">
            Exhibition Catalogue ({filtered.length} Systems)
          </div>
          {filtered.map((tech) => {
            const active = tech.id === selectedTech.id;
            return (
              <button
                key={tech.id}
                type="button"
                data-uiverse-raw="true"
                onClick={() => setSelectedId(tech.id)}
                className={`w-full text-left p-5 border-r border-b border-[#0B0B0B] transition-colors rounded-none cursor-pointer ${
                  active
                    ? 'bg-[#F6F8FC] border-l-[3px] border-l-[#3D6EF2]'
                    : 'bg-[#FFFFFF] hover:bg-[#F7F7F5]'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.14em]">
                  <span className="text-[#3D6EF2] font-medium whitespace-nowrap">{tech.category}</span>
                  <span className="text-[#666666] truncate max-w-full">
                    {tech.introducedYear} · {tech.origin}
                  </span>
                </div>
                <h2 className="mt-1.5 font-journal-display text-2xl font-normal text-[#0B0B0B] leading-snug">
                  {tech.name}
                </h2>
                <p className="mt-1.5 font-archival-serif text-[16px] leading-relaxed line-clamp-2 text-[#3F3F3F]">
                  {tech.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right detailed specification & historical study */}
        <div className="lg:col-span-7 space-y-8">
          <article className="bg-[#FFFFFF] p-8 sm:p-11 space-y-7 border border-[#0B0B0B]">
            <div className="pb-5 border-b border-[#0B0B0B]/15 flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium">
                {selectedTech.category} &nbsp;·&nbsp; Introduced {selectedTech.introducedYear}
              </span>
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#666666]">{selectedTech.origin}</span>
            </div>

            <div>
              <h2 className="font-journal-display text-4xl sm:text-5xl font-normal text-[#0B0B0B] leading-tight">
                {selectedTech.name}
              </h2>
              <p className="mt-4 font-archival-serif text-[19px] text-[#3F3F3F] leading-relaxed">
                {selectedTech.summary}
              </p>
            </div>

            {/* Technical Profile Ledger */}
            <div className="bg-[#F6F8FC] p-6 border border-[#0B0B0B]">
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#3D6EF2] font-medium flex items-center gap-2 mb-4">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Documented Technical Profile</span>
              </div>
              <dl className="grid sm:grid-cols-2 gap-4">
                {selectedTech.technicalProfile.map((spec) => (
                  <div key={spec.label} className="pb-2 border-b border-[#0B0B0B]/15">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#666666]">{spec.label}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[#0B0B0B]">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">Development History</h3>
              <p className="mt-2 font-archival-serif text-[18px] text-[#3F3F3F] leading-relaxed">
                {selectedTech.developmentHistory}
              </p>
            </div>

            <div>
              <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">Operational Role</h3>
              <p className="mt-2 font-archival-serif text-[18px] text-[#3F3F3F] leading-relaxed">
                {selectedTech.operationalRole}
              </p>
            </div>

            <div>
              <h3 className="font-journal-display text-2xl font-normal text-[#0B0B0B]">Historical &amp; Civilian Consequences</h3>
              <p className="mt-2 font-archival-serif text-[18px] text-[#3F3F3F] leading-relaxed">
                {selectedTech.historicalConsequences}
              </p>
            </div>

            {/* Sources */}
            <div className="pt-5 border-t border-[#0B0B0B]/15">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium mb-2">
                Institutional Sources
              </p>
              <div className="space-y-1 text-xs text-[#666666]">
                {selectedTech.sourceIds.map((sid) => {
                  const src = SOURCE_MAP[sid];
                  return src ? (
                    <div key={sid}>
                      {src.institution} — {src.title} ({src.referenceCode})
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          </article>

          {/* 3D Artefact Chamber Link + Battles */}
          <div className="grid sm:grid-cols-2 gap-6">
            {linkedArtefact && (
              <div className="border border-[#0B0B0B] bg-[#0B0B0B] text-[#FFFFFF] p-6 flex flex-col justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.18em] text-[#80A6FF] flex items-center gap-2">
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>3D Artifact Inspector</span>
                  </div>
                  <h3 className="mt-2 font-journal-display text-2xl font-normal text-[#FFFFFF]">
                    {linkedArtefact.name}
                  </h3>
                  <p className="mt-2 font-archival-serif text-[16px] text-[#FFFFFF]/75 leading-relaxed">
                    Inspect anatomical callout pins, metallurgical composition, and the provenance dossier to unlock this relic for collection.
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => setInspectorArtefact(linkedArtefact)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.14em] bg-[#FFFFFF] border border-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors rounded-none whitespace-nowrap cursor-pointer"
                  >
                    <Box className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open 3D Assay</span>
                  </button>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/museum?artefact=${linkedArtefact.id}`)}
                    className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#FFFFFF]/80 hover:text-[#80A6FF] whitespace-nowrap cursor-pointer"
                  >
                    <span>Museum Room</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {relatedBattles.length > 0 && (
              <div className="border border-[#0B0B0B] bg-[#FFFFFF] p-6">
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#3D6EF2] font-medium flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Documented Deployments</span>
                </div>
                <ul className="mt-3 divide-y divide-[#0B0B0B]/12">
                  {relatedBattles.map((b) => (
                    <li key={b.id} className="py-2 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${b.id}`)}
                        className="w-full text-left flex items-center justify-between text-sm text-[#0B0B0B] hover:text-[#3D6EF2] cursor-pointer transition-colors"
                      >
                        <span className="font-journal-display text-xl font-normal">{b.title}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <OrderOfBattleTree
        initialBattleOrOobId={initialOobId}
        onOpenTechnology={(techId) => {
          setCategoryFilter('All');
          setPeriodFilter('all');
          setSelectedId(techId);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenBattle={(battleId) => navigate(`/battles/${battleId}`)}
      />

      {inspectorArtefact && (
        <ArtifactInspectorModal
          artefact={inspectorArtefact}
          battle={BATTLES.find((b) => inspectorArtefact.relatedBattleIds.includes(b.id))}
          onOpenBattle={(battleId) => navigate(`/battles/${battleId}`)}
          onClose={() => setInspectorArtefact(null)}
        />
      )}
    </div>
  );
}
