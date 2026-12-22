import { useEffect, useMemo, useRef, useState } from 'react';
import type * as GeoJSON from 'geojson';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ArrowRight, Compass, MapPin } from 'lucide-react';
import {
  THEATRE_COMPASS_PRESETS,
  buildCartographicGraticuleGeoJSON,
} from '../../data/atlasGeo';
import { projectAtlasState } from '../../utils/archiveEngine';
import {
  HISTORICAL_PLACE_LABELS,
  buildArchivalMapStyle,
  isLabelVisibleAtZoom,
} from '../../utils/cartography';
import {
  REAL_BORDERS_GEOJSON,
  REAL_COUNTRIES_GEOJSON,
  REAL_LAND_GEOJSON,
} from '../../utils/worldAtlasGeo';
import type { AtlasLayerVisibility, BattleRecord } from '../../data/types';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

const PREVIEW_LAYERS: AtlasLayerVisibility = {
  politicalBoundaries: true,
  historicalTerritories: true,
  frontlines: true,
  battleLocations: true,
  campaignRoutes: true,
  navalEngagements: true,
  aerialCampaigns: true,
  occupationZones: true,
  resistanceMovements: false,
  historicalInfrastructure: true,
};

const GRATICULE_GEOJSON = buildCartographicGraticuleGeoJSON();

const BASEMAP_DATASETS = {
  landGeoJson: REAL_LAND_GEOJSON,
  countriesGeoJson: REAL_COUNTRIES_GEOJSON,
  bordersGeoJson: REAL_BORDERS_GEOJSON,
  graticuleGeoJson: GRATICULE_GEOJSON,
};

interface TheatreGeoMapProps {
  year: number;
  onChangeYear: (year: number) => void;
  onOpenAtlas: (year: number) => void;
  onSelectBattle: (battleId: string) => void;
}

export function TheatreGeoMap({
  year,
  onChangeYear,
  onOpenAtlas,
  onSelectBattle,
}: TheatreGeoMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const labelMarkersRef = useRef<Array<{ marker: maplibregl.Marker; el: HTMLElement; idx: number }>>([]);
  const readyRef = useRef(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedBattle, setSelectedBattle] = useState<BattleRecord | null>(null);

  const projection = useMemo(
    () => projectAtlasState({ year, theatre: 'all', period: 'all', layers: PREVIEW_LAYERS }),
    [year]
  );

  const activeBattlesRef = useRef(projection.activeBattles);
  activeBattlesRef.current = projection.activeBattles;

  useEffect(() => {
    const stillActive = selectedBattle
      ? projection.activeBattles.some((b) => b.id === selectedBattle.id)
      : false;
    if (!stillActive) {
      setSelectedBattle(projection.activeBattles[0] ?? null);
    }
  }, [projection.activeBattles, selectedBattle]);

  useEffect(() => {
    if (!containerRef.current) return;
    let map: maplibregl.Map | null = null;

    const updateLabelVisibility = (m: maplibregl.Map) => {
      const z = m.getZoom();
      for (const item of labelMarkersRef.current) {
        const lbl = HISTORICAL_PLACE_LABELS[item.idx];
        item.el.style.display = isLabelVisibleAtZoom(lbl, z) ? '' : 'none';
      }
    };

    try {
      const initialPreset =
        THEATRE_COMPASS_PRESETS.find((p) => p.year === year) ?? THEATRE_COMPASS_PRESETS[2];
      map = new maplibregl.Map({
        container: containerRef.current,
        style: buildArchivalMapStyle('relief', BASEMAP_DATASETS),
        center: initialPreset.center,
        zoom: initialPreset.zoom,
        minZoom: 1.15,
        maxZoom: 7.5,
        attributionControl: false,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        if (!map) return;
        readyRef.current = true;
        // Mount lightweight HTML city & sea labels (no glyph URL required)
        labelMarkersRef.current = HISTORICAL_PLACE_LABELS.filter((l) => l.minZoom <= 4.0).map(
          (lbl) => {
            const idx = HISTORICAL_PLACE_LABELS.indexOf(lbl);
            const wrapper = document.createElement('div');
            wrapper.style.pointerEvents = 'none';
            const textEl = document.createElement('span');
            textEl.className = `archival-map-label ${
              lbl.kind === 'sea' ? 'archival-map-label--sea' : 'archival-map-label--city'
            }`;
            textEl.textContent = lbl.name;
            wrapper.appendChild(textEl);
            const marker = new maplibregl.Marker({ element: wrapper, anchor: 'center' })
              .setLngLat(lbl.coords)
              .addTo(map!);
            return { marker, el: textEl, idx };
          }
        );
        updateLabelVisibility(map);
        map.resize();
      });
      map.on('zoom', () => {
        if (map) updateLabelVisibility(map);
      });
      map.on('error', (ev) => {
        if (/worker|webgl|context/i.test(String(ev?.error?.message ?? ''))) {
          setMapFailed(true);
        }
      });
      map.on('click', 'hist-points-core', (e) => {
        const id = e.features?.[0]?.properties?.id as string | undefined;
        if (!id) return;
        const found = activeBattlesRef.current.find((b) => b.id === id);
        if (found) setSelectedBattle(found);
      });
      map.on('mouseenter', 'hist-points-core', () => {
        if (map) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'hist-points-core', () => {
        if (map) map.getCanvas().style.cursor = '';
      });
      mapRef.current = map;
    } catch {
      setMapFailed(true);
    }
    return () => {
      readyRef.current = false;
      labelMarkersRef.current.forEach((item) => item.marker.remove());
      labelMarkersRef.current = [];
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const syncSources = () => {
      const polyFeatures: GeoJSON.Feature[] = projection.activeGeoFeatures
        .filter((f) => f.geometryType === 'Polygon')
        .map((f) => ({
          type: 'Feature',
          properties: {
            id: f.id,
            color: f.color,
            fillOpacity: f.fillOpacity ?? 0.2,
            lineWidth: f.lineWidth ?? 1.85,
          },
          geometry: { type: 'Polygon', coordinates: f.coordinates as number[][][] },
        }));

      const lineFeatures: GeoJSON.Feature[] = projection.activeGeoFeatures
        .filter((f) => f.geometryType === 'LineString')
        .map((f) => ({
          type: 'Feature',
          properties: {
            id: f.id,
            color: f.color,
            lineStyle: f.lineStyle ?? 'solid',
            lineWidth: f.lineWidth ?? 2.8,
          },
          geometry: { type: 'LineString', coordinates: f.coordinates as number[][] },
        }));

      const pointFeatures: GeoJSON.Feature[] = projection.activeBattles.map((b) => ({
        type: 'Feature',
        properties: { id: b.id, title: b.title, color: '#7A1F2B' },
        geometry: { type: 'Point', coordinates: b.coordinates },
      }));

      (map.getSource('hist-polygons') as maplibregl.GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: polyFeatures,
      });
      (map.getSource('hist-lines') as maplibregl.GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: lineFeatures,
      });
      (map.getSource('hist-points') as maplibregl.GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features: pointFeatures,
      });
    };

    if (readyRef.current) {
      syncSources();
      const preset = THEATRE_COMPASS_PRESETS.find((p) => p.year === year);
      if (preset) {
        map.flyTo({ center: preset.center, zoom: preset.zoom, duration: 700 });
      }
    } else {
      map.once('load', syncSources);
    }
  }, [projection, year]);

  return (
    <div
      data-testid="home-theatre-geomap"
      className="bg-[#FAF6EC] border border-[#B5892E]/40 shadow-sm flex flex-col overflow-hidden"
    >
      {/* Top Year & Theatre Selector Strip */}
      <div className="bg-[#F1EADC] px-4 py-3 border-b border-[#B5892E]/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8C671B]">
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Royal Cartographic Atlas · {year}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {THEATRE_COMPASS_PRESETS.map((preset) => {
            const active = preset.year === year;
            return (
              <button
                key={preset.id}
                type="button"
                data-uiverse-raw="true"
                onClick={() => onChangeYear(preset.year)}
                className={`px-2.5 py-1 font-mono text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0D1B2E] text-[#FAF6EC] border-[#0D1B2E] font-semibold'
                    : 'bg-[#FAF6EC] text-[#0F1B2E] border-[#B5892E]/35 hover:border-[#0D1B2E]'
                }`}
              >
                {preset.year}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live MapLibre Geographical Canvas */}
      <div className="relative h-[340px] sm:h-[380px] w-full bg-[#1E3C59]">
        {mapFailed ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center">
            <p className="font-serif text-lg text-[#FAF6EC]">
              Interactive Map Unavailable in Current Renderer
            </p>
            <button
              type="button"
              data-uiverse-raw="true"
              onClick={() => onOpenAtlas(year)}
              className="mt-3 px-4 py-2 font-mono text-xs uppercase tracking-wider bg-[#D8B154] text-[#0D1B2E] cursor-pointer"
            >
              Open Full Atlas View
            </button>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}

        {/* Solid royal navy coordinates badge */}
        <div className="pointer-events-none absolute top-3 left-3 bg-[#0D1B2E]/94 border border-[#D8B154]/45 px-3 py-1.5">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#D8B154] tabular-nums">
            {projection.activeBattles.length} Battles · {projection.activeGeoFeatures.length} Frontlines
          </p>
        </div>

        {/* Selected Battle Dispatch Card */}
        {selectedBattle && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-[#0D1B2E]/96 border border-[#D8B154]/55 p-3.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[#D8B154]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" aria-hidden="true" />
                {selectedBattle.theatre}
              </span>
              <span className="tabular-nums text-[#FAF6EC]/80">{selectedBattle.dateRange}</span>
            </div>
            <p className="font-serif text-lg font-medium text-[#FAF6EC]">{selectedBattle.title}</p>
            <p className="text-xs text-[#FAF6EC]/80 line-clamp-2">{selectedBattle.overview}</p>
            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => onSelectBattle(selectedBattle.id)}
                className="font-mono text-[11px] text-[#D8B154] hover:text-[#FAF6EC] underline underline-offset-4 cursor-pointer"
              >
                Inspect Dossier →
              </button>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => onOpenAtlas(year)}
                className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#FAF6EC] hover:text-[#D8B154] cursor-pointer"
              >
                <span>Full Map</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Caption Footer Strip matching HomeRotundaPreview3D height */}
      <div className="p-4 border-t border-[#B5892E]/25 flex flex-wrap items-center justify-between gap-3 bg-[#F1EADC]">
        <span className="font-mono text-[11px] text-[#3C4657]">
          Esri Physical Relief · Natural Earth 1:50m
        </span>
        <button
          type="button"
          data-uiverse-raw="true"
          onClick={() => onOpenAtlas(year)}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-[#6B1828] hover:text-[#0F1B2E] font-medium cursor-pointer"
        >
          <span>Explore 10 Cartographic Layers</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
