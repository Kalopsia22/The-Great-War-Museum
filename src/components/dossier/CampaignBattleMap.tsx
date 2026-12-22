import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AlertTriangle, Compass, ExternalLink, Maximize2 } from 'lucide-react';
import type { CampaignPhase } from '../../data/types';
import { buildCartographicGraticuleGeoJSON } from '../../data/atlasGeo';
import {
  applyBasemapModeVisibility,
  buildArchivalMapStyle,
  buildPhaseTrajectoryGeoJson,
  computePhaseBounds,
  formatArchivalCoord,
  getCampaignFocusZoom,
  type CartographicBasemapMode,
} from '../../utils/cartography';
import {
  REAL_BORDERS_GEOJSON,
  REAL_COUNTRIES_GEOJSON,
  REAL_LAND_GEOJSON,
} from '../../utils/worldAtlasGeo';
import { toRomanNumeral } from '../../utils/dossierFormatter';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

const GRATICULE_GEOJSON = buildCartographicGraticuleGeoJSON(5, 10);

const BASEMAP_DATASETS = {
  landGeoJson: REAL_LAND_GEOJSON,
  countriesGeoJson: REAL_COUNTRIES_GEOJSON,
  bordersGeoJson: REAL_BORDERS_GEOJSON,
  graticuleGeoJson: GRATICULE_GEOJSON,
};

interface CampaignBattleMapProps {
  battleTitle: string;
  battleYear?: number;
  phases: CampaignPhase[];
  activePhaseIndex: number;
  onSelectPhase: (index: number) => void;
  onOpenAtlas?: (lng: number, lat: number, year?: number) => void;
}

const MODE_LABELS: Array<{ id: CartographicBasemapMode; label: string }> = [
  { id: 'topographic', label: 'Topo Map' },
  { id: 'relief', label: 'Relief' },
  { id: 'parchment', label: 'Chart' },
];

export function CampaignBattleMap({
  battleTitle,
  battleYear,
  phases,
  activePhaseIndex,
  onSelectPhase,
  onOpenAtlas,
}: CampaignBattleMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const arrowMarkersRef = useRef<maplibregl.Marker[]>([]);
  const readyRef = useRef(false);
  const prevPhaseRef = useRef<number>(activePhaseIndex);

  const [basemapMode, setBasemapMode] = useState<CartographicBasemapMode>('topographic');
  const [mapFailed, setMapFailed] = useState(false);

  const trajectory = useMemo(() => buildPhaseTrajectoryGeoJson(phases), [phases]);
  const theatreBounds = useMemo(
    () => computePhaseBounds(phases, { minSpanLng: 0.35, minSpanLat: 0.24 }),
    [phases]
  );
  const zoomGuide = useMemo(() => getCampaignFocusZoom(phases), [phases]);

  const activePhase = phases[activePhaseIndex] ?? phases[0];
  const onSelectPhaseRef = useRef(onSelectPhase);
  onSelectPhaseRef.current = onSelectPhase;

  const syncTrajectoryLayers = (map: maplibregl.Map) => {
    if (!map.getSource('phase-lines')) {
      map.addSource('phase-lines', {
        type: 'geojson',
        data: trajectory.lines,
      });
    } else {
      (map.getSource('phase-lines') as maplibregl.GeoJSONSource).setData(trajectory.lines);
    }

    if (!map.getLayer('phase-lines-halo')) {
      map.addLayer({
        id: 'phase-lines-halo',
        type: 'line',
        source: 'phase-lines',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#FAF6EC',
          'line-width': 5.2,
          'line-opacity': 0.72,
        },
      });
    }

    if (!map.getLayer('phase-lines-dash')) {
      map.addLayer({
        id: 'phase-lines-dash',
        type: 'line',
        source: 'phase-lines',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#7A1F2B',
          'line-width': 2.6,
          'line-dasharray': [2.2, 2.0],
          'line-opacity': 0.94,
        },
      });
    }
  };

  // Clear and rebuild Roman numeral stage pins + directional arrows
  const syncMarkers = (map: maplibregl.Map) => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    arrowMarkersRef.current.forEach((m) => m.remove());
    arrowMarkersRef.current = [];

    // Directional brass chevrons along operational movement arcs
    trajectory.arrows.forEach((arrow) => {
      const el = document.createElement('div');
      el.setAttribute('aria-hidden', 'true');
      el.style.width = '18px';
      el.style.height = '18px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.pointerEvents = 'none';
      el.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" style="transform: rotate(${arrow.bearing.toFixed(1)}deg); filter: drop-shadow(0 1px 1.5px rgba(20,16,12,0.45));"><path d="M8 1 L14 13 L8 10 L2 13 Z" fill="#7A1F2B" stroke="#FAF6EC" stroke-width="1.2" /></svg>`;
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(arrow.coords)
        .addTo(map);
      arrowMarkersRef.current.push(marker);
    });

    // Clickable Roman numeral stage markers
    phases.forEach((phase, idx) => {
      const isCurrent = idx === activePhaseIndex;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-uiverse-raw', 'true');
      btn.setAttribute('aria-label', `Stage ${toRomanNumeral(phase.phaseNumber)}: ${phase.title}`);
      btn.title = `Stage ${toRomanNumeral(phase.phaseNumber)} · ${phase.title} (${phase.dateRange})`;
      btn.className = isCurrent ? 'archival-stage-pin archival-stage-pin--active' : 'archival-stage-pin';
      btn.innerHTML = `<span>${toRomanNumeral(phase.phaseNumber)}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectPhaseRef.current(idx);
      });

      const marker = new maplibregl.Marker({ element: btn, anchor: 'center' })
        .setLngLat(phase.mapFocus)
        .addTo(map);
      markersRef.current.push(marker);
    });
  };

  // Initialize MapLibre instance for this battle dossier
  useEffect(() => {
    if (!containerRef.current) return;
    let map: maplibregl.Map | null = null;
    readyRef.current = false;

    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: buildArchivalMapStyle(basemapMode, BASEMAP_DATASETS, {
          includeHistoricalOverlaySources: false,
        }),
        bounds: theatreBounds,
        fitBoundsOptions: { padding: 56, maxZoom: zoomGuide.overviewZoom },
        minZoom: 1.5,
        maxZoom: 12.5,
        attributionControl: false,
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

      map.on('load', () => {
        if (!map) return;
        readyRef.current = true;
        syncTrajectoryLayers(map);
        syncMarkers(map);
        map.resize();
      });

      map.on('error', (ev) => {
        const msg = String(ev?.error?.message ?? '');
        if (/worker|webgl|context/i.test(msg)) {
          setMapFailed(true);
        }
      });

      mapRef.current = map;
    } catch {
      setMapFailed(true);
    }

    return () => {
      readyRef.current = false;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      arrowMarkersRef.current.forEach((m) => m.remove());
      arrowMarkersRef.current = [];
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battleTitle]);

  // Instantly toggle basemap visibility without setStyle() so stage pins and arcs remain steady
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    applyBasemapModeVisibility(map, basemapMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basemapMode]);

  // Sync active marker pin highlight + smooth fly-to when active stage changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    syncTrajectoryLayers(map);
    syncMarkers(map);

    if (prevPhaseRef.current !== activePhaseIndex && activePhase) {
      prevPhaseRef.current = activePhaseIndex;
      map.flyTo({
        center: activePhase.mapFocus,
        zoom: Math.max(map.getZoom(), Math.min(zoomGuide.stageZoom, 9.8)),
        duration: 850,
        essential: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePhaseIndex, phases]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    map.fitBounds(theatreBounds, { padding: 56, maxZoom: zoomGuide.overviewZoom, duration: 700 });
  };

  return (
    <div className="relative bg-[#0E1014] border border-[#0B0B0B] overflow-hidden">
      {!mapFailed ? (
        <div
          ref={containerRef}
          data-testid="campaign-dossier-map"
          className="w-full h-[330px] sm:h-[385px]"
          aria-label={`Interactive campaign map for ${battleTitle}`}
        />
      ) : (
        <div className="w-full h-[330px] sm:h-[385px] flex flex-col items-center justify-center p-6 text-center bg-[#0E1014]">
          <AlertTriangle className="w-6 h-6 text-[#5E8CFF] mb-2" aria-hidden="true" />
          <p className="font-journal-display text-2xl text-[#FFFFFF]">Interactive Map Unavailable</p>
          <p className="mt-1 font-journal-sans text-xs text-[#C8CDD8] max-w-sm">
            WebGL rendering is disabled in this browser context. Stage coordinates remain available below.
          </p>
        </div>
      )}

      {/* Top-Left Basemap Style Switcher */}
      <div className="absolute top-3 left-3 flex items-center bg-[#FFFFFF]/96 border border-[#0B0B0B]">
        {MODE_LABELS.map((mode) => {
          const active = basemapMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              data-uiverse-raw="true"
              onClick={() => setBasemapMode(mode.id)}
              className={`px-3 py-1.5 font-journal-sans text-[10.5px] uppercase tracking-[0.1em] transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                  : 'text-[#0B0B0B] hover:bg-[#F2F4F8]'
              }`}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Fit Theatre Button */}
      {!mapFailed && (
        <button
          type="button"
          data-uiverse-raw="true"
          onClick={handleResetView}
          className="absolute bottom-11 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF]/96 border border-[#0B0B0B] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] font-journal-sans text-[10.5px] uppercase tracking-[0.1em] cursor-pointer transition-colors"
        >
          <Maximize2 className="w-3 h-3" aria-hidden="true" />
          <span>Fit Theatre</span>
        </button>
      )}

      {/* Bottom Hairline Coordinate & Atlas Link Strip */}
      <div className="bg-[#FFFFFF] border-t border-[#0B0B0B] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-journal-sans text-[11px] text-[#0B0B0B] tabular-nums">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[#3D6EF2] font-semibold uppercase tracking-[0.1em]">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Stage {toRomanNumeral(activePhase?.phaseNumber ?? 1)}</span>
          </span>
          <span className="text-[#BDBDBD]" aria-hidden="true">—</span>
          <span className="truncate font-mono text-[11px]">
            {activePhase
              ? formatArchivalCoord(activePhase.mapFocus[0], activePhase.mapFocus[1], 3)
              : '—'}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline text-[#666666]">
            {basemapMode === 'parchment'
              ? 'Natural Earth 1:50m'
              : basemapMode === 'relief'
              ? 'Esri Physical Relief · NE 1:50m'
              : 'Esri Topographic · NE 1:50m'}
          </span>
          {onOpenAtlas && activePhase && (
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() =>
                onOpenAtlas(activePhase.mapFocus[0], activePhase.mapFocus[1], battleYear)
              }
              className="inline-flex items-center gap-1 text-[#0B0B0B] hover:text-[#3D6EF2] font-semibold underline underline-offset-4 cursor-pointer"
            >
              <span>Full Atlas</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
