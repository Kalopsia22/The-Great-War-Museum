import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Box, Check, Lock } from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import { useMuseumExperience } from '../context/MuseumExperienceContext';
import { ArchivalImage } from '../components/ArchivalImage';
import { PersonPortrait } from '../components/PersonPortrait';
import { ArtifactInspectorModal } from '../components/museum/ArtifactInspectorModal';
import { BATTLES } from '../data/battles';
import { TIMELINE_EVENTS, PEOPLE_PROFILES } from '../data/timelineAndPeople';
import { DOCUMENTS, ARTEFACTS } from '../data/museumAndArchive';
import { computeCollectibleSummary, getRelicCollectStatus } from '../utils/collectibles';
import type { ArtefactRecord } from '../data/types';

interface CollectionPageProps {
  war: 'ww1' | 'ww2';
}

const COLLECTION_META = {
  ww1: {
    roman: 'Collection I',
    title: 'The First World War',
    span: '1914 – 1918',
    heroAsset: 'ww1WesternFront',
    summary:
      'Triggered by the July Crisis following the assassination of Archduke Franz Ferdinand, the Great War mobilised over 65 million personnel across Europe, Africa, the Middle East, and the seas—dissolving four empires and transforming warfare through industrial firepower.',
    theatres: [
      'Origins, Alliances & July Crisis (1914)',
      'Western Front & Trench Warfare (1914–1918)',
      'Eastern Front & Russian Revolution (1914–1917)',
      'Gallipoli, Middle Eastern & African Campaigns',
      'Italian Alpine & Balkan Fronts',
      'Naval Warfare & Jutland Blockade',
      'Civilian Home Front, U.S. Entry & Armistice (1918)',
    ],
    featuredCollections: [
      { title: 'The Battle of the Somme', route: '/battles/battle-somme', note: 'July–November 1916 · Picardy' },
      { title: 'The Battle of Verdun', route: '/battles/battle-verdun', note: 'February–December 1916 · Meuse' },
      { title: 'Gallipoli Campaign', route: '/battles/battle-gallipoli', note: '1915–1916 · Dardanelles' },
      { title: 'Passchendaele (Third Ypres)', route: '/battles/battle-passchendaele', note: 'July–November 1917 · Flanders' },
      { title: 'Battle of Tannenberg', route: '/battles/battle-tannenberg', note: 'August 1914 · East Prussia' },
      { title: 'The Hundred Days Offensive', route: '/battles/battle-hundred-days', note: 'August–November 1918' },
      { title: 'The Armistice & Versailles', route: '/documents?doc=doc-armistice-1918', note: '1918–1919 Settlement' },
    ],
  },
  ww2: {
    roman: 'Collection II',
    title: 'The Second World War',
    span: '1939 – 1945',
    heroAsset: 'ww2NormandyCoast',
    summary:
      'The deadliest global conflict in recorded history—emerging from totalitarian aggression across Europe and Asia, encompassing global maritime, aerial, and continental theatres, the systematic genocide of the Holocaust, and the birth of the nuclear and United Nations era.',
    theatres: [
      'Rise of Totalitarianism & Road to War (1931–1939)',
      'Invasion of Poland, Fall of France & Battle of Britain',
      'Eastern Front: Barbarossa, Leningrad & Stalingrad',
      'North African, Mediterranean & Italian Campaigns',
      'D-Day, Normandy & Battle of the Bulge',
      'Pacific War: Pearl Harbor, Midway & Island-Hopping',
      'Occupation, Resistance & The Holocaust: History and Evidence',
    ],
    featuredCollections: [
      { title: 'The Battle of the Atlantic', route: '/battles/battle-atlantic', note: '1939–1945 · Maritime Lifelines' },
      { title: 'Battle of Britain & The Blitz', route: '/battles/battle-britain', note: '1940–1941 · Air Defence' },
      { title: 'The Battle of Stalingrad', route: '/battles/battle-stalingrad', note: '1942–1943 · Volga Turning Point' },
      { title: 'D-Day & Normandy', route: '/battles/battle-normandy', note: 'June–August 1944 · Operation Overlord' },
      { title: 'The Holocaust: History & Evidence', route: '/life#holocaust', note: 'Primary Testimony & USHMM / Yad Vashem' },
      { title: 'The Pacific War & Midway', route: '/battles/battle-midway', note: '1941–1945 · Pacific Theatre' },
      { title: 'The Road to Surrender & Nuremberg', route: '/aftermath', note: '1945–1946 · Post-War Order' },
    ],
  },
};

export function CollectionPage({ war }: CollectionPageProps) {
  const { navigate } = useArchiveRouter();
  const {
    savedArtefactIds,
    viewedDossierArtefactIds,
    toggleSaveArtefact,
    markArtefactDossierViewed,
  } = useMuseumExperience();
  const [inspectorArtefact, setInspectorArtefact] = useState<ArtefactRecord | null>(null);
  const meta = COLLECTION_META[war];
  const otherWar = war === 'ww1' ? 'ww2' : 'ww1';

  const warBattles = BATTLES.filter((b) => b.period === war);
  const warEvents = TIMELINE_EVENTS.filter((e) => e.period === war);
  const warPeople = PEOPLE_PROFILES.filter((p) => p.periods.includes(war));
  const warDocs = DOCUMENTS.filter((d) => d.period === war);
  const warArtefacts = ARTEFACTS.filter((a) => a.period === war);

  const warCollectSummary = useMemo(
    () => computeCollectibleSummary(warArtefacts, viewedDossierArtefactIds, savedArtefactIds),
    [warArtefacts, viewedDossierArtefactIds, savedArtefactIds]
  );

  return (
    <main className="bg-[#FFFFFF] text-[#0B0B0B] min-h-screen font-journal-sans">
      {/* Collection Header */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
              <span>{meta.roman}</span>
              <span aria-hidden="true" className="text-[#0B0B0B]/30">·</span>
              <span className="tabular-nums">{meta.span}</span>
            </div>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => navigate(`/${otherWar}`)}
              className="text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] hover:text-[#3D6EF2] underline underline-offset-4 cursor-pointer transition-colors"
            >
              Switch to {otherWar === 'ww1' ? 'Collection I: First World War' : 'Collection II: Second World War'} →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <h1 className="font-journal-display text-5xl sm:text-6xl text-[#000000] leading-[1.04]">
                {meta.title}
              </h1>
              <p className="font-archival-serif text-[20px] text-[#222222] leading-[1.64] mt-5">
                {meta.summary}
              </p>

              {/* Collectible Progress Strip */}
              <div
                data-testid="collection-progress-strip"
                className="mt-7 p-4 bg-[#F7F7F5] border border-[#0B0B0B] space-y-2.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px]">
                  <span className="uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    Archival Relic Collection
                  </span>
                  <span className="text-[#0B0B0B] tabular-nums">
                    {warCollectSummary.unlockedCount}/{warCollectSummary.totalArtefacts} Unlocked ·{' '}
                    <span className="text-[#3D6EF2] font-semibold">
                      {warCollectSummary.collectedCount} Collected
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#E5E5E5] overflow-hidden flex">
                  <div
                    className="h-full bg-[#3D6EF2] transition-all duration-500"
                    style={{ width: `${warCollectSummary.collectedPercent}%` }}
                    title="Collected relics"
                  />
                  <div
                    className="h-full bg-[#0B0B0B]/35 transition-all duration-500"
                    style={{
                      width: `${Math.max(
                        0,
                        warCollectSummary.unlockedPercent - warCollectSummary.collectedPercent
                      )}%`,
                    }}
                    title="Unlocked dossiers ready to collect"
                  />
                </div>
                <p className="text-[11px] text-[#555555]">
                  Open any artefact’s Archival Dossier or linked Battle Dossier to unlock it for your Personal Collection.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/atlas?year=${war === 'ww1' ? 1916 : 1944}`)}
                  className="px-5 py-2.5 rounded-none text-[11px] uppercase tracking-[0.14em] bg-[#0B0B0B] border border-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] font-medium transition-colors cursor-pointer"
                >
                  Explore on Historical Atlas
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(`/timeline?period=${war}`)}
                  className="px-5 py-2.5 rounded-none text-[11px] uppercase tracking-[0.14em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-medium transition-colors cursor-pointer"
                >
                  Filter Timeline ({warEvents.length} Events)
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="p-1.5 border border-[#0B0B0B] bg-[#FFFFFF]">
                <ArchivalImage
                  assetKey={meta.heroAsset}
                  aspectClass="aspect-[16/10]"
                  frameClassName="overflow-hidden bg-[#111317]"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Historical Scope & Featured Collections */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 py-16 border-b border-[#0B0B0B]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
              Historical Scope &amp; Theatres
            </p>
            <h2 className="font-journal-display text-3xl sm:text-4xl text-[#000000] mt-2">
              Curatorial Structure
            </h2>
            <ul className="mt-6 space-y-3 border-t border-[#0B0B0B] pt-5">
              {meta.theatres.map((t, idx) => (
                <li key={t} className="flex items-baseline gap-3 text-[14px] text-[#222222]">
                  <span className="text-[11px] text-[#3D6EF2] font-semibold tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
              Featured Historical Collections
            </p>
            <h2 className="font-journal-display text-3xl sm:text-4xl text-[#000000] mt-2">
              Curated Exhibitions &amp; Dossiers
            </h2>
            <div className="mt-6 divide-y divide-[#D4D4D4] border-t border-b border-[#0B0B0B]">
              {meta.featuredCollections.map((fc) => (
                <button
                  key={fc.title}
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => navigate(fc.route)}
                  className="w-full text-left py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 hover:bg-[#F7F7F5] px-3 -mx-3 transition-colors group cursor-pointer"
                >
                  <div>
                    <span className="font-journal-display text-[23px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors">
                      {fc.title}
                    </span>
                    <span className="block text-[11.5px] text-[#555555] mt-0.5">{fc.note}</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#0B0B0B] group-hover:text-[#3D6EF2] shrink-0">
                    Open Dossier <ArrowRight className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Battles, Artefacts, People & Documents Matrix */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <h3 className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
              Campaign Dossiers ({warBattles.length})
            </h3>
            <ul className="mt-4 space-y-3">
              {warBattles.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/battles/${b.id}`)}
                    className="text-left group cursor-pointer"
                  >
                    <p className="font-journal-display text-[19px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors leading-snug">
                      {b.title}
                    </p>
                    <p className="text-[11px] text-[#555555] tabular-nums">{b.dateRange}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
              Historical Figures ({warPeople.length})
            </h3>
            <ul className="mt-4 space-y-3">
              {warPeople.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/people/${p.id}`)}
                    className="w-full text-left group cursor-pointer flex items-center gap-3"
                  >
                    <PersonPortrait
                      name={p.fullName}
                      lifespan={p.lifespan}
                      portraitImageKey={p.portraitImageKey}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="font-journal-display text-[19px] text-[#000000] group-hover:text-[#1D4ED8] transition-colors leading-snug truncate">
                        {p.fullName}
                      </p>
                      <p className="text-[11px] text-[#555555] truncate">{p.category}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
              Collectible Artefacts ({warArtefacts.length})
            </h3>
            <ul className="mt-4 space-y-3.5">
              {warArtefacts.map((a) => {
                const status = getRelicCollectStatus(
                  a.id,
                  viewedDossierArtefactIds,
                  savedArtefactIds
                );
                return (
                  <li key={a.id} className="pb-3 border-b border-[#D4D4D4] last:border-b-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => {
                          markArtefactDossierViewed(a.id);
                          setInspectorArtefact(a);
                        }}
                        className="text-left group cursor-pointer min-w-0"
                      >
                        <p className="font-journal-display text-[19px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors leading-snug">
                          {a.name}
                        </p>
                        <p className="text-[11px] text-[#555555]">{a.yearLabel}</p>
                      </button>
                      {a.model3DType !== 'none' && (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => setInspectorArtefact(a)}
                          aria-label={`Open 3D metallurgical inspector for ${a.name}`}
                          className="inline-flex items-center gap-1 px-2 py-1 mt-0.5 text-[10px] uppercase tracking-[0.1em] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] rounded-none shrink-0 cursor-pointer transition-colors"
                        >
                          <Box className="w-3 h-3" aria-hidden="true" />
                          <span>3D</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {status === 'locked' ? (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          onClick={() => {
                            markArtefactDossierViewed(a.id);
                            setInspectorArtefact(a);
                          }}
                          className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-[#555555] hover:text-[#3D6EF2] cursor-pointer"
                        >
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Read dossier to unlock</span>
                        </button>
                      ) : status === 'collectable' ? (
                        <button
                          type="button"
                          data-uiverse-raw="true"
                          data-testid={`collect-relic-${a.id}`}
                          onClick={() => toggleSaveArtefact(a.id)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-none bg-[#0B0B0B] text-[#FFFFFF] text-[10px] font-medium uppercase tracking-[0.1em] hover:bg-[#3D6EF2] cursor-pointer transition-colors"
                        >
                          <Bookmark className="w-3 h-3" aria-hidden="true" />
                          <span>Collect Relic</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-[#3D6EF2] font-semibold">
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>Collected</span>
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
              Primary Documents ({warDocs.length})
            </h3>
            <ul className="mt-4 space-y-3">
              {warDocs.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => navigate(`/documents?doc=${d.id}`)}
                    className="text-left group cursor-pointer"
                  >
                    <p className="font-journal-display text-[19px] text-[#000000] group-hover:text-[#3D6EF2] transition-colors leading-snug">
                      {d.title}
                    </p>
                    <p className="text-[11px] text-[#555555]">{d.dateLabel}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {inspectorArtefact && (
        <ArtifactInspectorModal
          artefact={inspectorArtefact}
          battle={BATTLES.find((b) => inspectorArtefact.relatedBattleIds.includes(b.id))}
          onOpenBattle={(battleId) => navigate(`/battles/${battleId}`)}
          onClose={() => setInspectorArtefact(null)}
        />
      )}
    </main>
  );
}
