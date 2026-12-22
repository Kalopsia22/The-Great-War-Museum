import { ArrowRight, ArrowUp, Compass, Layers, MapPin, ShieldCheck } from 'lucide-react';
import { CURATORIAL_MEDIA } from '../../data/media';
import { BATTLE_MAP } from '../../data/battles';
import { ARTEFACT_FORENSICS } from '../../data/featuredExhibition';
import type { ArtefactRecord } from '../../data/types';
import {
  computeChamberTimelineRuler,
  extractArtefactKeywords,
  pickSimilarArtefacts,
  projectOriginCoordinates,
} from '../../utils/museumChamberStory';
import {
  BrassEngravedFrame,
  PrimarySourceArtifactDeck,
} from '../dossier/ArchivalPrimarySources';
import { getArtefactPrimarySources } from '../../data/primarySources';

interface ArtefactChamberStoryProps {
  artefact: ArtefactRecord;
  allArtefacts: readonly ArtefactRecord[];
  onSelectArtefact: (artefact: ArtefactRecord) => void;
  onReturnToGallery: () => void;
  onOpenBattle: (battleId: string) => void;
}

const DOT_LAND_REGIONS: ReadonlyArray<[number, number, number, number]> = [
  // Stylized world land rectangles in 0..1 normalized coordinates
  [0.14, 0.16, 0.30, 0.34], // N. America upper
  [0.18, 0.32, 0.28, 0.44], // N. America south
  [0.26, 0.48, 0.35, 0.78], // S. America
  [0.44, 0.18, 0.56, 0.36], // Western & Central Europe
  [0.54, 0.16, 0.78, 0.38], // Eastern Europe & Eurasia
  [0.46, 0.38, 0.61, 0.70], // Africa
  [0.62, 0.34, 0.80, 0.54], // Middle East & South Asia
  [0.72, 0.56, 0.86, 0.76], // Oceania
];

function buildDotMapMatrix(): Array<{ cx: number; cy: number; active: boolean }> {
  const dots: Array<{ cx: number; cy: number; active: boolean }> = [];
  const cols = 38;
  const rows = 18;
  for (let r = 1; r < rows; r++) {
    const ny = r / rows;
    for (let c = 1; c < cols; c++) {
      const nx = c / cols;
      const inLand = DOT_LAND_REGIONS.some(
        ([x0, y0, x1, y1]) => nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1
      );
      if (inLand) {
        dots.push({
          cx: Math.round(nx * 380),
          cy: Math.round(ny * 180),
          active: true,
        });
      }
    }
  }
  return dots;
}

const WORLD_DOTS = buildDotMapMatrix();

export function ArtefactChamberStory({
  artefact,
  allArtefacts,
  onSelectArtefact,
  onReturnToGallery,
  onOpenBattle,
}: ArtefactChamberStoryProps) {
  const ruler = computeChamberTimelineRuler(artefact.yearLabel);
  const originPin = projectOriginCoordinates(artefact.origin, artefact.originalLocation);
  const keywords = extractArtefactKeywords(artefact);
  const similarArtefacts = pickSimilarArtefacts(artefact, allArtefacts, 3);
  const asset = artefact.imageKey ? CURATORIAL_MEDIA[artefact.imageKey] : undefined;
  const forensics =
    artefact.model3DType !== 'none' ? ARTEFACT_FORENSICS[artefact.model3DType] : undefined;

  const pinX = Math.round(originPin.normX * 380);
  const pinY = Math.round(originPin.normY * 180);

  return (
    <article
      id="chamber-story-dossier"
      data-testid="chamber-story-dossier"
      aria-label={`Archival story and provenance for ${artefact.name}`}
      className="folio-surface text-[#0B0B0B] border-t border-[#0B0B0B] font-journal-sans"
    >
      {/* BAND 1: Architectural Timeline Ruler Strip (1900–1948) */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-10 sm:py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                {ruler.eraLabel}
              </p>
              <h2 className="font-journal-display text-4xl sm:text-6xl font-normal tracking-tight text-[#000000] mt-1 tabular-nums leading-none">
                {ruler.displayYear}
              </h2>
            </div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#555555]">
              Accession {artefact.archivalReference} · {artefact.category}
            </p>
          </div>

          <div
            aria-label="Chronological era ruler"
            className="relative pt-4 pb-2 flex items-end justify-between gap-1 border-t border-[#0B0B0B]"
          >
            {ruler.ticks.map((tick) => (
              <div key={tick.year} className="flex flex-col items-center gap-1.5 flex-1">
                <span
                  className={`transition-colors ${
                    tick.isFocal
                      ? 'h-7 bg-[#3D6EF2] w-0.5'
                      : tick.isWithinSpan
                      ? 'h-5 bg-[#0B0B0B] w-px'
                      : tick.isMajor
                      ? 'h-4 bg-[#0B0B0B]/50 w-px'
                      : 'h-2.5 bg-[#0B0B0B]/18 w-px'
                  }`}
                />
                {tick.isMajor && (
                  <span
                    className={`text-[9px] sm:text-[10px] tabular-nums ${
                      tick.isWithinSpan ? 'text-[#3D6EF2] font-semibold' : 'text-[#666666]'
                    }`}
                  >
                    {tick.year}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 2: Geographic Origin, Original Location & Dot-Matrix World Pin */}
      <section className="border-b border-[#0B0B0B] bg-[#F7F7F5]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-14 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Geographic Provenance</span>
            </div>
            <h3 className="font-journal-display text-3xl sm:text-4xl font-normal leading-tight text-[#000000]">
              {artefact.origin}
            </h3>
            <dl className="space-y-3 text-[13.5px] border-t border-[#0B0B0B] pt-4">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Field &amp; Operational Sector
                </dt>
                <dd className="text-[#000000] mt-0.5 font-medium">{artefact.originalLocation}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Custodial Repository Notes
                </dt>
                <dd className="text-[#333333] leading-relaxed mt-0.5">{artefact.provenance}</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-5 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-3 pb-2 border-b border-[#E0E0E0]">
                <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#000000] font-semibold">
                  {originPin.regionLabel}
                </span>
                <span className="text-[10.5px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold">
                  1914–1945 Theatre Locator
                </span>
              </div>
              <svg
                viewBox="0 0 380 180"
                role="img"
                aria-label={`Stylized dot matrix world map locating ${originPin.regionLabel}`}
                className="w-full h-auto"
              >
                {WORLD_DOTS.map((d, idx) => (
                  <circle
                    key={idx}
                    cx={d.cx}
                    cy={d.cy}
                    r="2.0"
                    fill="#9AA0AA"
                    opacity="0.48"
                  />
                ))}
                <circle
                  cx={pinX}
                  cy={pinY}
                  r="14"
                  fill="none"
                  stroke="#3D6EF2"
                  strokeWidth="1.2"
                  opacity="0.45"
                />
                <circle
                  cx={pinX}
                  cy={pinY}
                  r="7.5"
                  fill="none"
                  stroke="#3D6EF2"
                  strokeWidth="1.5"
                  opacity="0.85"
                />
                <circle cx={pinX} cy={pinY} r="3.8" fill="#3D6EF2" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3: Sticky Specimen Study Plate + Editorial Conservation Narrative */}
      <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
            {asset ? (
              <figure className="overflow-hidden border border-[#0B0B0B] bg-[#FFFFFF]">
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={asset.src}
                    alt={asset.alt}
                    className={`w-full h-full object-cover object-center ${asset.cropClass ?? ''}`}
                  />
                </div>
                <figcaption className="p-4 border-t border-[#0B0B0B] bg-[#FFFFFF] space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                    {asset.classification}
                  </p>
                  <p className="text-[12px] text-[#333333] leading-relaxed">{asset.caption}</p>
                </figcaption>
              </figure>
            ) : (
              <div className="border border-[#0B0B0B] bg-[#F7F7F5] aspect-[4/3] flex items-center justify-center p-8 text-center">
                <p className="text-xs uppercase tracking-[0.16em] text-[#555555]">
                  {artefact.archivalReference}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-9">
            <div className="space-y-3">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Curatorial Narrative
              </p>
              <h3 className="font-journal-display text-3xl sm:text-5xl font-normal text-[#000000] leading-[1.04]">
                {artefact.name}
              </h3>
              <p className="font-archival-serif text-[19px] text-[#1A1A1A] leading-[1.78] editorial-dropcap">
                {artefact.description}
              </p>
            </div>

            <div className="pt-6 border-t border-[#0B0B0B] space-y-2.5">
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                Historical Significance
              </p>
              <p className="font-archival-serif italic text-[19px] text-[#262626] leading-relaxed">
                {artefact.significance}
              </p>
            </div>

            <BrassEngravedFrame variant="parchment" className="p-5 sm:p-7">
              <PrimarySourceArtifactDeck
                bundle={getArtefactPrimarySources(artefact)}
                mode="full"
                theme="light"
                heading="Primary Source Evidence Folio"
              />
            </BrassEngravedFrame>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-[#0B0B0B] text-[13.5px]">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Materials &amp; Fabrication
                </dt>
                <dd className="text-[#000000] mt-1 leading-relaxed">{artefact.materials}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Dimensions &amp; Scale
                </dt>
                <dd className="text-[#000000] mt-1 tabular-nums leading-relaxed">
                  {artefact.dimensions}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                  Associated Unit / Creator
                </dt>
                <dd className="text-[#000000] mt-1 leading-relaxed">{artefact.associatedEntity}</dd>
              </div>
            </dl>

            {forensics && (
              <div className="bg-[#F7F7F5] border border-[#0B0B0B] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#D4D4D4]">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Forensic Conservation Breakdown</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#000000] tabular-nums">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#3D6EF2]" aria-hidden="true" />
                    <span>{forensics.confidencePercent}% Verified</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[12px] text-[#333333] pt-1">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#000000] font-semibold mb-1">
                      Original Alloy
                    </p>
                    <p className="leading-relaxed">{forensics.originalSummary}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold mb-1">
                      Restored Surface
                    </p>
                    <p className="leading-relaxed">{forensics.restoredSummary}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.12em] text-[#555555] font-semibold mb-1">
                      Digital Inference
                    </p>
                    <p className="leading-relaxed">{forensics.unknownCgiSummary}</p>
                  </div>
                </div>
              </div>
            )}

            {artefact.relatedBattleIds.length > 0 && (
              <div className="pt-5 border-t border-[#0B0B0B] space-y-3">
                <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                  Linked Campaigns &amp; Battle Dossiers
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[#0B0B0B]">
                  {artefact.relatedBattleIds.map((bid) => {
                    const battle = BATTLE_MAP[bid];
                    if (!battle) return null;
                    return (
                      <button
                        key={bid}
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => onOpenBattle(bid)}
                        className="text-left px-4 py-3.5 border-r border-b border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F7F9FC] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold block">
                            {battle.dateRange} · {battle.theatre}
                          </span>
                          <span className="font-journal-display text-lg text-[#000000] truncate block mt-0.5">
                            {battle.title}
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#3D6EF2] shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BAND 4: Associated Index Keywords (Hairline Typographic Layout) */}
      <section className="border-b border-[#0B0B0B] bg-[#F7F7F5]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold shrink-0">
            Archival Classification
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-[#000000]">
            {keywords.map((tag, idx) => (
              <span key={tag} className="inline-flex items-center gap-3">
                <span className="border-b border-[#0B0B0B]/30 pb-0.5">{tag}</span>
                {idx < keywords.length - 1 && (
                  <span className="text-[#3D6EF2]" aria-hidden="true">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 5: Similar Objects 3-Up Grid */}
      {similarArtefacts.length > 0 && (
        <section className="border-b border-[#0B0B0B] bg-[#FFFFFF]">
          <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-14 sm:py-16 space-y-8">
            <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#0B0B0B]">
              <div>
                <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#3D6EF2] font-semibold">
                  Continue Exploring
                </p>
                <h3 className="font-journal-display text-3xl sm:text-4xl font-normal text-[#000000] mt-1">
                  Related Museum Objects
                </h3>
              </div>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={onReturnToGallery}
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#000000] hover:text-[#3D6EF2] font-medium cursor-pointer transition-colors"
              >
                <Compass className="w-4 h-4 text-[#3D6EF2]" aria-hidden="true" />
                <span>All Gallery Relics</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#0B0B0B]">
              {similarArtefacts.map((peer) => {
                const peerAsset = peer.imageKey ? CURATORIAL_MEDIA[peer.imageKey] : undefined;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    data-uiverse-raw="true"
                    data-testid={`chamber-similar-card-${peer.id}`}
                    onClick={() => {
                      onSelectArtefact(peer);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group text-left border-r border-b border-[#0B0B0B] bg-[#FFFFFF] hover:bg-[#F7F9FC] overflow-hidden transition-colors flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      {peerAsset ? (
                        <div className="aspect-[16/10] bg-[#F2F2F0] overflow-hidden border-b border-[#0B0B0B]">
                          <img
                            src={peerAsset.src}
                            alt={peerAsset.alt}
                            className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="aspect-[16/10] bg-[#F2F2F0] border-b border-[#0B0B0B]" />
                      )}
                      <div className="p-5 space-y-1.5">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold">
                          {peer.yearLabel} · {peer.archivalReference}
                        </p>
                        <h4 className="font-journal-display text-xl text-[#000000] leading-snug group-hover:text-[#3D6EF2] transition-colors">
                          {peer.name}
                        </h4>
                        <p className="text-[12.5px] text-[#444444] line-clamp-2 leading-relaxed">
                          {peer.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-4 pt-2 flex items-center justify-between text-[11px] uppercase tracking-[0.12em] font-medium text-[#000000] group-hover:text-[#3D6EF2]">
                      <span>Inspect in 360°</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#3D6EF2] group-hover:translate-x-0.5 transition-transform"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* BAND 6: Chamber Editorial Footer */}
      <footer className="bg-[#FFFFFF]">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-10 py-10 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            data-uiverse-raw="true"
            onClick={onReturnToGallery}
            className="inline-flex items-center gap-3 px-6 py-3 bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] text-[11px] uppercase tracking-[0.14em] font-semibold cursor-pointer transition-colors"
          >
            <span>Return to Gallery Hall</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-uiverse-raw="true"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#000000] hover:text-[#3D6EF2] cursor-pointer transition-colors"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
}
