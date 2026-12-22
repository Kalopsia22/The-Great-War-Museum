import { useEffect, useMemo, useRef, useState } from 'react';
import type * as GeoJSON from 'geojson';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Play,
  Pause,
  Layers,
  AlertTriangle,
  RotateCcw,
  Map as MapIcon,
  SkipBack,
  SkipForward,
  Repeat,
  Crosshair,
  Search,
  X,
  Compass,
  Users,
  FileText,
} from 'lucide-react';
import { useArchiveRouter } from '../context/RouterContext';
import {
  ATLAS_LAYER_META,
  buildCartographicGraticuleGeoJSON,
  type GeoFeatureRole,
  type HistoricalGeoFeature,
} from '../data/atlasGeo';
import { projectAtlasState } from '../utils/archiveEngine';
import {
  HISTORICAL_PLACE_LABELS,
  applyBasemapModeVisibility,
  buildArchivalMapStyle,
  formatArchivalCoord,
  isLabelVisibleAtZoom,
  type CartographicBasemapMode,
} from '../utils/cartography';
import {
  REAL_BORDERS_GEOJSON,
  REAL_COUNTRIES_GEOJSON,
  REAL_LAND_GEOJSON,
} from '../utils/worldAtlasGeo';
import { SOURCE_MAP } from '../data/sources';
import { TIMELINE_EVENTS } from '../data/timelineAndPeople';
import {
  PLAYBACK_MAX_YEAR,
  PLAYBACK_MILESTONES,
  PLAYBACK_MIN_YEAR,
  PLAYBACK_SPEEDS,
  advancePlaybackYear,
  computeFeatureYearDelta,
  getPlaybackProgressPercent,
  getSpeedIntervalMs,
  getYearNarrative,
  stepYear,
  type PlaybackSpeedId,
} from '../utils/atlasPlayback';
import type { AtlasLayerVisibility, BattleRecord, Theatre, TimelineEvent, WarPeriod } from '../data/types';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

const DEFAULT_LAYERS: AtlasLayerVisibility = {
  politicalBoundaries: true,
  historicalTerritories: true,
  frontlines: true,
  battleLocations: true,
  campaignRoutes: true,
  navalEngagements: true,
  aerialCampaigns: true,
  occupationZones: true,
  resistanceMovements: true,
  historicalInfrastructure: true,
};

const THEATRE_VIEWPORTS: Record<string, { label: string; center: [number, number]; zoom: number; year?: number }> = {
  europe: { label: 'Europe', center: [14, 49.5], zoom: 3.4 },
  western: { label: 'Western Front', center: [3.2, 49.8], zoom: 5.5 },
  eastern: { label: 'Eastern Front', center: [32, 52.0], zoom: 3.8 },
  atlantic: { label: 'Atlantic', center: [-26, 51.5], zoom: 2.6 },
  mediterranean: { label: 'Mediterranean', center: [20, 36.5], zoom: 3.9 },
  pacific: { label: 'Pacific', center: [148, 18.0], zoom: 2.2, year: 1942 },
};

const BASEMAP_MODES: Array<{ id: CartographicBasemapMode; label: string }> = [
  { id: 'relief', label: 'Physical Relief' },
  { id: 'topographic', label: 'Topographic' },
  { id: 'parchment', label: 'Archival Chart' },
];

type SelectedMarker =
  | { kind: 'battle'; data: BattleRecord }
  | { kind: 'event'; data: TimelineEvent }
  | { kind: 'feature'; data: HistoricalGeoFeature };

const GRATICULE_GEOJSON = buildCartographicGraticuleGeoJSON();

const FEATURE_ROLE_META: Record<GeoFeatureRole, string> = {
  frontline: 'Battlefront Trace',
  salient: 'Tactical Salient',
  encirclement: 'Encirclement Pocket',
  corridor: 'Operational Corridor',
  supplyRoute: 'Supply & Logistics Route',
  offensive: 'Offensive Axis',
  territory: 'Coalition / Territory',
};

function getFeatureFocusCoords(feat: HistoricalGeoFeature): [number, number] | null {
  if (feat.labelCoords) return feat.labelCoords;
  if (feat.geometryType === 'Point') return feat.coordinates as [number, number];
  if (feat.geometryType === 'LineString') {
    const pts = feat.coordinates as [number, number][];
    return pts.length ? pts[Math.floor(pts.length / 2)] : null;
  }
  if (feat.geometryType === 'Polygon') {
    const ring = (feat.coordinates as [number, number][][])[0];
    if (!ring?.length) return null;
    const avgLng = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
    const avgLat = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    return [avgLng, avgLat];
  }
  return null;
}

const BASEMAP_DATASETS = {
  landGeoJson: REAL_LAND_GEOJSON,
  countriesGeoJson: REAL_COUNTRIES_GEOJSON,
  bordersGeoJson: REAL_BORDERS_GEOJSON,
  graticuleGeoJson: GRATICULE_GEOJSON,
};

export function AtlasPage() {
  const { navigate, params } = useArchiveRouter();

  const initialYear = Number(params.get('year')) || 1944;
  const focusEventId = params.get('focus');
  const paramLat = Number(params.get('lat'));
  const paramLng = Number(params.get('lng'));
  const hasCoordParam =
    params.has('lat') && params.has('lng') && Number.isFinite(paramLat) && Number.isFinite(paramLng);

  const [year, setYear] = useState<number>(Math.min(1945, Math.max(1914, initialYear)));
  const [period, setPeriod] = useState<WarPeriod | 'all'>('all');
  const [theatre, setTheatre] = useState<Theatre | 'all'>('all');
  const [layers, setLayers] = useState<AtlasLayerVisibility>(DEFAULT_LAYERS);
  const [basemapMode, setBasemapMode] = useState<CartographicBasemapMode>('relief');
  const [isStepping, setIsStepping] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeedId>('1x');
  const [loopPlayback, setLoopPlayback] = useState(false);
  const [followTheatre, setFollowTheatre] = useState(true);
  const [selected, setSelected] = useState<SelectedMarker | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [showLayerDrawer, setShowLayerDrawer] = useState(true);
  const [showRouteAnnotations, setShowRouteAnnotations] = useState(true);
  const [featureListTab, setFeatureListTab] = useState<'all' | 'battles' | 'tactical' | 'supply' | 'events'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [yearDeltaStats, setYearDeltaStats] = useState<{ added: number; retired: number }>({
    added: 0,
    retired: 0,
  });
  const prevFeatureIdsRef = useRef<string[] | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const labelMarkersRef = useRef<Array<{ marker: maplibregl.Marker; el: HTMLElement; idx: number }>>([]);
  const annotationMarkersRef = useRef<maplibregl.Marker[]>([]);
  const mapReadyRef = useRef(false);

  const baseProjection = useMemo(
    () => projectAtlasState({ year, theatre, period, layers }),
    [year, theatre, period, layers]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const projection = useMemo(() => {
    if (!normalizedSearch) return baseProjection;
    const matches = (parts: Array<string | undefined | null>) =>
      parts.some((p) => (p ?? '').toLowerCase().includes(normalizedSearch));
    return {
      ...baseProjection,
      activeBattles: baseProjection.activeBattles.filter((b) =>
        matches([
          b.title,
          b.subtitle,
          b.locationName,
          b.theatre,
          b.overview,
          ...b.commanders.map((c) => c.name),
          ...b.participatingNations,
        ])
      ),
      activeEvents: baseProjection.activeEvents.filter((ev) =>
        matches([ev.title, ev.summary, ev.locationName, ev.theatre, ev.category, ...ev.countries])
      ),
      activeGeoFeatures: baseProjection.activeGeoFeatures.filter((f) =>
        matches([f.title, f.description, f.logisticsNote, f.certaintyNote, f.annotationLabel, f.featureRole])
      ),
    };
  }, [baseProjection, normalizedSearch]);

  const projectionRef = useRef(projection);
  projectionRef.current = projection;
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const basemapModeRef = useRef(basemapMode);
  basemapModeRef.current = basemapMode;

  const updateLabelVisibility = (map: maplibregl.Map) => {
    const z = map.getZoom();
    // Esri World Topo already renders comprehensive built-in town, river & sea labels
    const hideCustomLabels = basemapModeRef.current === 'topographic';
    for (const item of labelMarkersRef.current) {
      const lbl = HISTORICAL_PLACE_LABELS[item.idx];
      const show = !hideCustomLabels && isLabelVisibleAtZoom(lbl, z);
      item.el.style.display = show ? '' : 'none';
    }
  };

  const showRouteAnnotationsRef = useRef(showRouteAnnotations);
  showRouteAnnotationsRef.current = showRouteAnnotations;

  const syncAnnotationMarkers = (map: maplibregl.Map) => {
    annotationMarkersRef.current.forEach((m) => m.remove());
    annotationMarkersRef.current = [];
    if (!showRouteAnnotationsRef.current) return;

    const proj = projectionRef.current;
    const z = map.getZoom();

    const rolePriority: Record<string, number> = {
      supplyRoute: 5,
      encirclement: 4,
      salient: 3,
      frontline: 2,
      corridor: 2,
      offensive: 1,
      territory: 0,
    };

    const candidates = proj.activeGeoFeatures
      .filter((f) => f.annotationLabel && f.labelCoords && (z >= 2.0 || f.featureRole === 'supplyRoute'))
      .sort((a, b) => (rolePriority[b.featureRole ?? ''] ?? 0) - (rolePriority[a.featureRole ?? ''] ?? 0));

    // Screen-space bounding-box collision filter so annotation tags never pile atop one another
    const placedBoxes: Array<{ minX: number; maxX: number; minY: number; maxY: number }> = [];
    const padX = 10;
    const padY = 6;

    for (const feat of candidates) {
      const pt = map.project(feat.labelCoords!);
      const labelText = feat.annotationLabel!;
      const estWidth = Math.max(74, labelText.length * 6.4 + 16);
      const estHeight = 22;
      const box = {
        minX: pt.x - estWidth / 2 - padX,
        maxX: pt.x + estWidth / 2 + padX,
        minY: pt.y - estHeight / 2 - padY,
        maxY: pt.y + estHeight / 2 + padY,
      };

      const collides = placedBoxes.some(
        (b) => !(box.maxX < b.minX || box.minX > b.maxX || box.maxY < b.minY || box.minY > b.maxY)
      );
      if (collides) continue;
      placedBoxes.push(box);

      const wrapper = document.createElement('div');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-uiverse-raw', 'true');
      const isSupply = feat.featureRole === 'supplyRoute';
      const isPocket = feat.featureRole === 'encirclement' || feat.featureRole === 'salient';
      btn.className = isSupply
        ? 'archival-route-chip'
        : isPocket
        ? 'archival-tactical-chip archival-tactical-chip--pocket'
        : 'archival-tactical-chip';
      btn.textContent = labelText;
      btn.title = `${feat.title}${feat.primarySourceRef ? ` — ${feat.primarySourceRef}` : ''}`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        setSelected({ kind: 'feature', data: feat });
        if (feat.labelCoords) {
          map.flyTo({ center: feat.labelCoords, zoom: Math.max(map.getZoom(), isSupply ? 5.2 : 5.8), duration: 750 });
        }
      });
      wrapper.appendChild(btn);
      const marker = new maplibregl.Marker({ element: wrapper, anchor: 'center' })
        .setLngLat(feat.labelCoords!)
        .addTo(map);
      annotationMarkersRef.current.push(marker);
    }
  };

  const applyGeoSources = (map: maplibregl.Map) => {
    const proj = projectionRef.current;
    const polyFeatures: GeoJSON.Feature[] = proj.activeGeoFeatures
      .filter((f) => f.geometryType === 'Polygon')
      .map((f) => ({
        type: 'Feature',
        properties: {
          id: f.id,
          title: f.title,
          color: f.color,
          certainty: f.certainty,
          fillOpacity: f.fillOpacity ?? 0.2,
          lineWidth: f.lineWidth ?? 1.85,
        },
        geometry: {
          type: 'Polygon',
          coordinates: f.coordinates as number[][][],
        },
      }));

    const lineFeatures: GeoJSON.Feature[] = proj.activeGeoFeatures
      .filter((f) => f.geometryType === 'LineString')
      .map((f) => ({
        type: 'Feature',
        properties: {
          id: f.id,
          title: f.title,
          color: f.color,
          certainty: f.certainty,
          lineStyle: f.lineStyle ?? 'solid',
          lineWidth: f.lineWidth ?? 2.8,
        },
        geometry: {
          type: 'LineString',
          coordinates: f.coordinates as number[][],
        },
      }));

    const pointFeatures: GeoJSON.Feature[] = [
      ...proj.activeBattles.map((b) => ({
        type: 'Feature' as const,
        properties: { id: b.id, kind: 'battle', title: b.title, color: '#3D6EF2' },
        geometry: { type: 'Point' as const, coordinates: b.coordinates },
      })),
      ...proj.activeEvents
        .filter((ev) => !ev.relatedBattleId)
        .map((ev) => ({
          type: 'Feature' as const,
          properties: { id: ev.id, kind: 'event', title: ev.title, color: '#0B0B0B' },
          geometry: { type: 'Point' as const, coordinates: ev.coordinates },
        })),
      ...proj.activeGeoFeatures
        .filter((f) => f.geometryType === 'Point')
        .map((f) => ({
          type: 'Feature' as const,
          properties: { id: f.id, kind: 'feature', title: f.title, color: f.color },
          geometry: { type: 'Point' as const, coordinates: f.coordinates as [number, number] },
        })),
    ];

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

    const vis = layersRef.current.politicalBoundaries ? 'visible' : 'none';
    if (map.getLayer('land-coastline')) {
      map.setLayoutProperty('land-coastline', 'visibility', vis);
    }
    if (map.getLayer('ne-country-borders')) {
      map.setLayoutProperty('ne-country-borders', 'visibility', vis);
    }
    syncAnnotationMarkers(map);
  };

  // Sync URL focus event if provided
  useEffect(() => {
    if (focusEventId) {
      const ev = TIMELINE_EVENTS.find((e) => e.id === focusEventId);
      if (ev) {
        setYear(Math.min(1945, Math.max(1914, ev.year)));
        setSelected({ kind: 'event', data: ev });
        if (mapRef.current && mapReadyRef.current) {
          mapRef.current.flyTo({ center: ev.coordinates, zoom: 5.5, duration: 900 });
        }
      }
    }
  }, [focusEventId]);

  // Fly directly to battle coordinates when coming from Dossier "Inspect Sector on Atlas"
  useEffect(() => {
    if (!hasCoordParam) return;
    const match = projectionRef.current.activeBattles.find(
      (b) => Math.abs(b.coordinates[0] - paramLng) < 0.2 && Math.abs(b.coordinates[1] - paramLat) < 0.2
    );
    if (match) {
      setSelected({ kind: 'battle', data: match });
    }
    if (mapRef.current && mapReadyRef.current) {
      mapRef.current.flyTo({ center: [paramLng, paramLat], zoom: 6.4, duration: 900 });
    }
  }, [hasCoordParam, paramLat, paramLng]);

  // Track newly activated / retired frontlines & supply routes across year transitions
  useEffect(() => {
    const currIds = projection.activeGeoFeatures.map((f) => f.id);
    if (prevFeatureIdsRef.current) {
      const delta = computeFeatureYearDelta(prevFeatureIdsRef.current, currIds);
      setYearDeltaStats({
        added: delta.newlyActivatedIds.length,
        retired: delta.retiredIds.length,
      });
    }
    prevFeatureIdsRef.current = currIds;
  }, [projection.activeGeoFeatures]);

  // Animated year-by-year playback (never autoplays on mount)
  useEffect(() => {
    if (!isStepping) return;
    const intervalMs = getSpeedIntervalMs(playbackSpeed);
    const timer = window.setInterval(() => {
      setYear((prev) => {
        const { nextYear, finished } = advancePlaybackYear(prev, loopPlayback);
        if (finished) {
          setIsStepping(false);
        }
        return nextYear;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isStepping, playbackSpeed, loopPlayback]);

  // Keyboard shortcuts for Atlas timeline scrubber (Space = play/pause, Arrows = step year)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        setYear((curr) => {
          if (!isStepping && curr >= PLAYBACK_MAX_YEAR) return PLAYBACK_MIN_YEAR;
          return curr;
        });
        setIsStepping((s) => !s);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsStepping(false);
        setYear((y) => stepYear(y, -1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsStepping(false);
        setYear((y) => stepYear(y, 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStepping]);

  // Smoothly auto-frame active focal theatre during playback when enabled
  useEffect(() => {
    if (!isStepping || !followTheatre) return;
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    const narrative = getYearNarrative(year);
    if (narrative.focusCenter) {
      map.flyTo({
        center: narrative.focusCenter,
        zoom: narrative.focusZoom ?? 3.6,
        duration: Math.min(950, getSpeedIntervalMs(playbackSpeed) * 0.8),
        essential: true,
      });
    }
  }, [year, isStepping, followTheatre, playbackSpeed]);

  // Initialize MapLibre GL JS once
  useEffect(() => {
    if (!mapContainerRef.current) return;
    let map: maplibregl.Map | null = null;
    try {
      const startCenter: [number, number] = hasCoordParam ? [paramLng, paramLat] : [12, 49.0];
      const startZoom = hasCoordParam ? 6.4 : 3.4;

      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: buildArchivalMapStyle(basemapMode, BASEMAP_DATASETS),
        center: startCenter,
        zoom: startZoom,
        minZoom: 1.3,
        maxZoom: 12.0,
        attributionControl: false,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        if (!map) return;
        mapReadyRef.current = true;
        labelMarkersRef.current = HISTORICAL_PLACE_LABELS.map((lbl, idx) => {
          // Keep MapLibre's outer marker element untouched so positioning class is preserved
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
        });
        applyGeoSources(map);
        updateLabelVisibility(map);
        map.resize();
      });
      map.on('zoom', () => {
        if (map) {
          updateLabelVisibility(map);
          syncAnnotationMarkers(map);
        }
      });
      map.on('moveend', () => {
        if (map) syncAnnotationMarkers(map);
      });
      map.on('error', (ev) => {
        const msg = String(ev?.error?.message ?? '');
        if (/worker|webgl|context/i.test(msg)) {
          setMapFailed(true);
        }
      });
      map.on('click', 'hist-points-core', (e) => {
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        const kind = feat.properties.kind as string;
        const id = feat.properties.id as string;
        if (kind === 'battle') {
          const found = projectionRef.current.activeBattles.find((b) => b.id === id);
          if (found) setSelected({ kind: 'battle', data: found });
        } else if (kind === 'event') {
          const found = projectionRef.current.activeEvents.find((ev) => ev.id === id);
          if (found) setSelected({ kind: 'event', data: found });
        } else if (kind === 'feature') {
          const found = projectionRef.current.activeGeoFeatures.find((f) => f.id === id);
          if (found) setSelected({ kind: 'feature', data: found });
        }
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
      mapReadyRef.current = false;
      labelMarkersRef.current.forEach((item) => item.marker.remove());
      labelMarkersRef.current = [];
      annotationMarkersRef.current.forEach((m) => m.remove());
      annotationMarkersRef.current = [];
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Instantly toggle basemap visibility without calling setStyle() (zero overlay flicker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReadyRef.current) return;
    applyBasemapModeVisibility(map, basemapMode);
    updateLabelVisibility(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basemapMode]);

  // Update MapLibre GeoJSON sources whenever year / layers / theatre change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (mapReadyRef.current) {
      applyGeoSources(map);
    } else {
      map.once('load', () => applyGeoSources(map));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projection, layers.politicalBoundaries, showRouteAnnotations]);

  const filteredActiveGeoFeatures = useMemo(() => {
    if (featureListTab === 'battles' || featureListTab === 'events') {
      return [];
    }
    if (featureListTab === 'supply') {
      return projection.activeGeoFeatures.filter((f) => f.featureRole === 'supplyRoute');
    }
    if (featureListTab === 'tactical') {
      return projection.activeGeoFeatures.filter(
        (f) =>
          f.featureRole === 'frontline' ||
          f.featureRole === 'salient' ||
          f.featureRole === 'encirclement' ||
          f.featureRole === 'corridor' ||
          f.featureRole === 'offensive'
      );
    }
    return projection.activeGeoFeatures;
  }, [projection.activeGeoFeatures, featureListTab]);

  const jumpToEra = (targetEra: 'ww1' | 'interwar' | 'ww2') => {
    setIsStepping(false);
    setPeriod(targetEra);
    if (targetEra === 'ww1') setYear(1916);
    else if (targetEra === 'interwar') setYear(1929);
    else setYear(1942);
  };

  const flyToRegion = (key: string) => {
    const preset = THEATRE_VIEWPORTS[key];
    if (!preset) return;
    if (preset.year) setYear(preset.year);
    if (mapRef.current && mapReadyRef.current) {
      mapRef.current.flyTo({ center: preset.center, zoom: preset.zoom, duration: 900 });
    }
  };

  const toggleLayer = (k: keyof AtlasLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const eraDescriptor =
    year <= 1918
      ? 'First World War'
      : year <= 1938
      ? 'Interwar Period'
      : 'Second World War';

  return (
    <main className="bg-[#FFFFFF] text-[#0B0B0B] min-h-screen font-journal-sans">
      {/* Architectural Header & Year Playback Ribbon */}
      <section className="bg-[#FFFFFF] border-b border-[#0B0B0B]">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#3D6EF2] font-semibold">
                Real-World Relief &amp; Natural Earth 1:50m Cartography
              </p>
              <h1 className="font-journal-display uppercase tracking-[-0.02em] text-4xl sm:text-6xl lg:text-[4.2rem] leading-[0.98] text-[#000000] mt-2">
                Historical Atlas
              </h1>
            </div>

            {/* Region Camera Presets — Inline Hairline Links */}
            <div className="flex flex-wrap items-center gap-x-1 gap-y-2 text-[13px]">
              {Object.entries(THEATRE_VIEWPORTS).map(([key, v], idx, arr) => (
                <span key={key} className="inline-flex items-center">
                  <button
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => flyToRegion(key)}
                    className="text-[#0B0B0B] hover:text-[#3D6EF2] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer font-medium"
                  >
                    {v.label}
                  </button>
                  {idx < arr.length - 1 && (
                    <span className="text-[#999999] mr-2.5" aria-hidden="true">,</span>
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Animated Year-by-Year Front Playback Deck (1914–1945) */}
          <div className="mt-7 pt-6 border-t border-[#0B0B0B] space-y-5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              {/* Transport Controls */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-0">
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    setIsStepping(false);
                    setYear(PLAYBACK_MIN_YEAR);
                  }}
                  aria-label="Jump to 1914"
                  title="Jump to 1914"
                  className="inline-flex items-center justify-center h-[38px] w-[36px] border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    setIsStepping(false);
                    setYear((y) => stepYear(y, -1));
                  }}
                  disabled={year <= PLAYBACK_MIN_YEAR}
                  aria-label="Previous year"
                  title="Previous year"
                  className="inline-flex items-center justify-center h-[38px] w-[36px] border border-l-0 border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] disabled:opacity-35 transition-colors cursor-pointer rounded-none shrink-0"
                >
                  <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    if (!isStepping && year >= PLAYBACK_MAX_YEAR) {
                      setYear(PLAYBACK_MIN_YEAR);
                    }
                    setIsStepping((s) => !s);
                  }}
                  aria-label={isStepping ? 'Pause front playback' : 'Play year-by-year frontlines'}
                  className={`inline-flex items-center gap-2 h-[38px] px-4 text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors shrink-0 cursor-pointer border border-l-0 border-[#0B0B0B] rounded-none ${
                    isStepping
                      ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2]'
                  }`}
                >
                  {isStepping ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{isStepping ? 'Pause' : 'Play Fronts'}</span>
                </button>
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => {
                    setIsStepping(false);
                    setYear((y) => stepYear(y, 1));
                  }}
                  disabled={year >= PLAYBACK_MAX_YEAR}
                  aria-label="Next year"
                  title="Next year"
                  className="inline-flex items-center justify-center h-[38px] w-[36px] border border-l-0 border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] disabled:opacity-35 transition-colors cursor-pointer rounded-none shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                {/* Playback Speed */}
                <div className="inline-flex h-[38px] border border-[#0B0B0B] bg-[#FFFFFF] ml-2 shrink-0" role="group" aria-label="Playback speed">
                  {PLAYBACK_SPEEDS.map((opt, idx) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setPlaybackSpeed(opt.id)}
                      className={`px-2.5 h-full text-[11px] transition-colors cursor-pointer rounded-none ${
                        idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                      } ${
                        playbackSpeed === opt.id
                          ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                          : 'text-[#444444] hover:bg-[#F6F8FC] hover:text-[#0B0B0B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Loop & Auto-Frame */}
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setLoopPlayback((v) => !v)}
                  aria-pressed={loopPlayback}
                  title="Loop 1914–1945 playback"
                  className={`inline-flex items-center gap-1.5 h-[38px] px-2.5 ml-2 border border-[#0B0B0B] text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer rounded-none shrink-0 ${
                    loopPlayback
                      ? 'bg-[#0B0B0B] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                  }`}
                >
                  <Repeat className="w-3 h-3" aria-hidden="true" />
                  <span>Loop</span>
                </button>

                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setFollowTheatre((v) => !v)}
                  aria-pressed={followTheatre}
                  title="Automatically pan map to each year's active theatre during playback"
                  className={`inline-flex items-center gap-1.5 h-[38px] px-2.5 ml-1.5 border text-[10.5px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer rounded-none shrink-0 ${
                    followTheatre
                      ? 'bg-[#3D6EF2] text-[#FFFFFF] border-[#3D6EF2]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] border-[#0B0B0B] hover:bg-[#F6F8FC]'
                  }`}
                >
                  <Crosshair className="w-3 h-3" aria-hidden="true" />
                  <span>Follow</span>
                </button>
              </div>

              {/* Search / Theatre / Period / Layer Controls */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full xl:w-auto">
                <div className="relative w-full sm:w-[168px] shrink-0">
                  <Search
                    className="pointer-events-none w-3.5 h-3.5 text-[#3D6EF2] absolute left-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    data-testid="atlas-search-input"
                    aria-label="Filter Atlas campaigns, events, and overlays"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter sectors..."
                    className="h-[38px] w-full pl-8 pr-7 bg-[#FFFFFF] border border-[#0B0B0B] text-[11.5px] text-[#0B0B0B] placeholder:text-[#777777] focus:border-[#3D6EF2] focus:outline-none rounded-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear Atlas filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#555555] hover:text-[#0B0B0B] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <select
                  aria-label="Filter Atlas by Theatre"
                  value={theatre}
                  onChange={(e) => setTheatre(e.target.value as Theatre | 'all')}
                  className="h-[38px] flex-1 sm:flex-none min-w-[130px] bg-[#FFFFFF] border border-[#0B0B0B] px-2.5 text-[10.5px] uppercase tracking-[0.08em] text-[#0B0B0B] focus:border-[#3D6EF2] focus:outline-none rounded-none cursor-pointer"
                >
                  <option value="all">All Theatres</option>
                  <option value="Western Front">Western Front</option>
                  <option value="Eastern Front">Eastern Front</option>
                  <option value="Gallipoli & Middle East">Gallipoli &amp; Middle East</option>
                  <option value="North Africa & Mediterranean">North Africa &amp; Mediterranean</option>
                  <option value="Atlantic & Naval">Atlantic &amp; Naval</option>
                  <option value="Pacific & Asia">Pacific &amp; Asia</option>
                </select>

                <select
                  aria-label="Filter Atlas by War Period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as WarPeriod | 'all')}
                  className="h-[38px] flex-1 sm:flex-none min-w-[125px] bg-[#FFFFFF] border border-[#0B0B0B] px-2.5 text-[10.5px] uppercase tracking-[0.08em] text-[#0B0B0B] focus:border-[#3D6EF2] focus:outline-none rounded-none cursor-pointer"
                >
                  <option value="all">All Periods</option>
                  <option value="ww1">First World War</option>
                  <option value="interwar">Interwar</option>
                  <option value="ww2">Second World War</option>
                </select>

                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setShowLayerDrawer((v) => !v)}
                  className={`inline-flex items-center justify-center gap-1.5 h-[38px] px-3 text-[10.5px] uppercase tracking-[0.1em] font-medium border border-[#0B0B0B] transition-colors cursor-pointer rounded-none whitespace-nowrap shrink-0 ${
                    showLayerDrawer
                      ? 'bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] hover:border-[#3D6EF2]'
                      : 'bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#F6F8FC]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showLayerDrawer ? 'Hide Layers' : 'Show Layers'}</span>
                </button>
              </div>
            </div>

            {/* Scrubber & Milestone Year Ticks */}
            <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
                <label htmlFor="atlas-year-slider" className="text-[#444444]">
                  Frontline Year:{' '}
                  <strong className="font-journal-display text-3xl text-[#000000] font-normal tabular-nums ml-1">{year}</strong>{' '}
                  <span className="text-[#3D6EF2] uppercase tracking-[0.12em] text-[10.5px] font-semibold ml-1.5">
                    {eraDescriptor}
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Era Quick-Jump Controls */}
                  <div className="inline-flex border border-[#0B0B0B] bg-[#FFFFFF]" role="group" aria-label="Jump to historical era">
                    {(
                      [
                        ['ww1', 'WWI 1914–18', year <= 1918],
                        ['interwar', 'Interwar 1919–38', year >= 1919 && year <= 1938],
                        ['ww2', 'WWII 1939–45', year >= 1939],
                      ] as const
                    ).map(([id, label, active], idx) => (
                      <button
                        key={id}
                        type="button"
                        data-uiverse-raw="true"
                        data-testid={`atlas-era-jump-${id}`}
                        onClick={() => jumpToEra(id)}
                        className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] font-medium transition-colors cursor-pointer whitespace-nowrap rounded-none ${
                          idx > 0 ? 'border-l border-[#0B0B0B]' : ''
                        } ${
                          active
                            ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                            : 'text-[#0B0B0B] hover:bg-[#F6F8FC]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] tabular-nums">
                    {yearDeltaStats.added > 0 && (
                      <span className="text-[#3D6EF2] font-semibold">
                        +{yearDeltaStats.added} active
                      </span>
                    )}
                    {yearDeltaStats.retired > 0 && (
                      <span className="text-[#555555] font-medium">
                        −{yearDeltaStats.retired} ended
                      </span>
                    )}
                    <span className="text-[#666666] hidden sm:inline">
                      {getPlaybackProgressPercent(year)}% · Space / ← →
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative">
                <input
                  id="atlas-year-slider"
                  type="range"
                  min={PLAYBACK_MIN_YEAR}
                  max={PLAYBACK_MAX_YEAR}
                  step={1}
                  value={year}
                  onChange={(e) => {
                    setIsStepping(false);
                    setYear(Number(e.target.value));
                  }}
                  style={{
                    background: `linear-gradient(to right, #3D6EF2 0%, #3D6EF2 ${getPlaybackProgressPercent(year)}%, #D4D4D4 ${getPlaybackProgressPercent(year)}%, #D4D4D4 100%)`,
                  }}
                  className="journal-range-slider"
                />
                <div className="mt-2 grid grid-cols-4 sm:flex sm:items-center sm:justify-between gap-1.5">
                  {PLAYBACK_MILESTONES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setIsStepping(false);
                        setYear(m);
                        const nar = getYearNarrative(m);
                        if (nar.focusCenter && mapRef.current && mapReadyRef.current) {
                          mapRef.current.flyTo({
                            center: nar.focusCenter,
                            zoom: nar.focusZoom ?? 3.6,
                            duration: 750,
                          });
                        }
                      }}
                      className={`text-[11px] px-2 py-0.5 tabular-nums transition-colors cursor-pointer ${
                        year === m
                          ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                          : 'text-[#555555] hover:text-[#3D6EF2] hover:underline'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Animated Year Narrative Strip */}
              <div className="pt-3.5 border-t border-[#D4D4D4] min-h-[44px]">
                <AnimatePresence mode="wait">
                  {(() => {
                    const narrative = getYearNarrative(year);
                    return (
                      <motion.div
                        key={narrative.year}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                      >
                        <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold shrink-0">
                          {narrative.phaseLabel}
                        </span>
                        <span className="font-journal-display text-xl text-[#000000] shrink-0 leading-tight">
                          {narrative.headline}
                        </span>
                        <span className="text-[12.5px] text-[#444444] leading-snug">
                          {narrative.summary}
                        </span>
                      </motion.div>
                    );
                  })()}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Atlas Viewport & Analytical Side Ledger */}
      <section className="max-w-[1380px] mx-auto px-5 sm:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* MapLibre Viewport */}
          <div className="lg:col-span-8">
            <div className="relative w-full h-[540px] sm:h-[610px] bg-[#DCE5F0] border border-[#0B0B0B] overflow-hidden">
              {!mapFailed ? (
                <div
                  ref={mapContainerRef}
                  data-testid="atlas-maplibre-canvas"
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#F6F8FC]">
                  <AlertTriangle className="w-7 h-7 text-[#3D6EF2] mb-3" aria-hidden="true" />
                  <p className="font-journal-display text-2xl text-[#0B0B0B]">2D Cartographic Fallback Active</p>
                  <p className="text-sm text-[#3F3F3F] mt-2 max-w-md">
                    WebGL acceleration is unavailable on this browser. All active {year} battles, frontlines, and campaign coordinates remain inspectable in the dossier ledger alongside.
                  </p>
                </div>
              )}

              {/* Minimalist White-and-Cobalt Top-Left Cartographic Summary Bar */}
              <div className="pointer-events-none absolute top-3 left-3 bg-[#FFFFFF]/96 backdrop-blur-sm border border-[#0B0B0B] px-3.5 py-2 text-[10.5px] uppercase tracking-[0.14em] text-[#0B0B0B] flex items-center gap-2.5">
                <span className="text-[#3D6EF2] font-semibold tabular-nums">{year}</span>
                <span className="w-px h-3 bg-[#0B0B0B]/25" aria-hidden="true" />
                <span className="tabular-nums font-medium">{projection.activeBattles.length} Active Campaigns</span>
                <span className="w-px h-3 bg-[#0B0B0B]/25 hidden sm:inline-block" aria-hidden="true" />
                <span className="tabular-nums text-[#555555] hidden sm:inline">{projection.activeGeoFeatures.length} Layers</span>
              </div>

              {/* Bottom-Left Minimalist White-and-Cobalt Basemap Style Switcher */}
              <div className="absolute bottom-3 left-3 flex flex-wrap items-center bg-[#FFFFFF]/96 backdrop-blur-sm border border-[#0B0B0B]">
                <span className="px-2.5 py-1.5 text-[#3D6EF2] border-r border-[#0B0B0B]/20" aria-hidden="true">
                  <MapIcon className="w-3.5 h-3.5" />
                </span>
                {BASEMAP_MODES.map((m, idx) => {
                  const active = basemapMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => setBasemapMode(m.id)}
                      className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.13em] transition-colors cursor-pointer whitespace-nowrap rounded-none ${
                        idx > 0 ? 'border-l border-[#0B0B0B]/15' : ''
                      } ${
                        active
                          ? 'bg-[#0B0B0B] text-[#FFFFFF] font-semibold'
                          : 'text-[#0B0B0B] hover:bg-[#F6F8FC] hover:text-[#3D6EF2]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-uiverse-raw="true"
                  onClick={() => setShowRouteAnnotations((v) => !v)}
                  className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.13em] font-semibold border-l border-[#0B0B0B] transition-colors cursor-pointer whitespace-nowrap rounded-none ${
                    showRouteAnnotations
                      ? 'bg-[#3D6EF2] text-[#FFFFFF]'
                      : 'bg-[#FFFFFF] text-[#555555] hover:text-[#0B0B0B] hover:bg-[#F6F8FC]'
                  }`}
                >
                  {showRouteAnnotations ? 'Tags On' : 'Tags Off'}
                </button>
              </div>

              {/* Bottom-Right Map Attribution Badge */}
              <div className="pointer-events-none hidden sm:block absolute bottom-3 right-3 bg-[#FFFFFF]/94 border border-[#0B0B0B] px-2.5 py-1 text-[9.5px] uppercase tracking-[0.1em] text-[#0B0B0B]">
                {basemapMode === 'parchment'
                  ? 'Natural Earth 1:50m Vector Base'
                  : basemapMode === 'topographic'
                  ? 'Esri World Topo · Natural Earth 1:50m'
                  : 'Esri World Physical · Natural Earth 1:50m'}
              </div>
            </div>

            {/* Historical Accuracy & Uncertainty Note */}
            <div className="mt-4 p-4 bg-[#F7F7F5] border border-[#0B0B0B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px] text-[#333333]">
              <p>
                <strong className="text-[#3D6EF2] uppercase tracking-[0.1em] mr-2">Cartographic Governance:</strong>
                Modern country lines serve strictly as geographic reference beneath historical frontlines. Solid lines indicate documented fronts; dashed polygons represent approximate zones where boundaries shifted dynamically.
              </p>
              <button
                type="button"
                data-uiverse-raw="true"
                onClick={() => {
                  setLayers(DEFAULT_LAYERS);
                  setTheatre('all');
                  setPeriod('all');
                }}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#000000] hover:text-[#3D6EF2] whitespace-nowrap shrink-0 cursor-pointer font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Layers</span>
              </button>
            </div>

            {/* Active Geographical Features & Battles List for Selected Year */}
            <div className="mt-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#0B0B0B]">
                <h2 className="font-journal-display text-3xl text-[#000000]">
                  Active Campaigns, Fronts &amp; Supply Lines in {year}
                </h2>
                <div className="inline-flex flex-wrap items-center gap-x-1 gap-y-1 text-[12px]">
                  {(
                    [
                      ['all', `All`],
                      ['battles', `Campaigns (${projection.activeBattles.length})`],
                      ['tactical', 'Fronts & Pockets'],
                      ['supply', 'Supply Routes'],
                      ['events', `Events (${projection.activeEvents.length})`],
                    ] as const
                  ).map(([tabId, label], idx, arr) => (
                    <span key={tabId} className="inline-flex items-center">
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        data-testid={`atlas-tab-${tabId}`}
                        onClick={() => setFeatureListTab(tabId)}
                        className={`cursor-pointer transition-colors whitespace-nowrap ${
                          featureListTab === tabId
                            ? 'text-[#000000] font-semibold underline underline-offset-4 decoration-[#3D6EF2]'
                            : 'text-[#666666] hover:text-[#000000]'
                        }`}
                      >
                        {label}
                      </button>
                      {idx < arr.length - 1 && (
                        <span className="text-[#999999] mr-2" aria-hidden="true">,</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 border-l border-[#0B0B0B]">
                {(featureListTab === 'all' || featureListTab === 'battles') &&
                  projection.activeBattles.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setSelected({ kind: 'battle', data: b });
                        if (mapRef.current && mapReadyRef.current) {
                          mapRef.current.flyTo({ center: b.coordinates, zoom: 6.4, duration: 850 });
                        }
                      }}
                      className="text-left p-5 bg-[#FFFFFF] border-r border-b border-[#0B0B0B] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold">
                        <span>Major Campaign</span>
                        <span className="tabular-nums text-[#666666] font-normal">{b.dateRange}</span>
                      </div>
                      <p className="font-journal-display text-2xl text-[#000000] mt-1.5 leading-tight">{b.title}</p>
                      <p className="text-[12px] text-[#555555] mt-1">{b.locationName}</p>
                    </button>
                  ))}

                {featureListTab === 'events' &&
                  projection.activeEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => {
                        setSelected({ kind: 'event', data: ev });
                        if (mapRef.current && mapReadyRef.current) {
                          mapRef.current.flyTo({ center: ev.coordinates, zoom: 5.5, duration: 800 });
                        }
                      }}
                      className="text-left p-5 bg-[#FFFFFF] border-r border-b border-[#0B0B0B] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em] text-[#0B0B0B] font-semibold">
                        <span>{ev.category}</span>
                        <span className="tabular-nums text-[#3D6EF2]">{ev.dateLabel}</span>
                      </div>
                      <p className="font-journal-display text-xl text-[#000000] mt-1.5 leading-tight">{ev.title}</p>
                      <p className="text-[12px] text-[#555555] mt-1 line-clamp-2">{ev.summary}</p>
                    </button>
                  ))}

                {filteredActiveGeoFeatures.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-uiverse-raw="true"
                    onClick={() => {
                      setSelected({ kind: 'feature', data: f });
                      const coords = getFeatureFocusCoords(f);
                      if (coords && mapRef.current && mapReadyRef.current) {
                        const zoom = f.featureRole === 'salient' || f.featureRole === 'encirclement' ? 6.0 : 4.6;
                        mapRef.current.flyTo({ center: coords, zoom, duration: 800 });
                      }
                    }}
                    className="text-left p-5 bg-[#FFFFFF] border-r border-b border-[#0B0B0B] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.12em]">
                      <span className="inline-flex items-center gap-2 text-[#0B0B0B] font-semibold">
                        <span
                          className="inline-block w-2.5 h-2.5 shrink-0 border border-[#0B0B0B]/25"
                          style={{ backgroundColor: f.color }}
                          aria-hidden="true"
                        />
                        <span>{f.featureRole ? FEATURE_ROLE_META[f.featureRole] : f.certainty}</span>
                      </span>
                      <span className="text-[#666666] tabular-nums">
                        {f.startYear}–{f.endYear}
                      </span>
                    </div>
                    <p className="font-journal-display text-xl text-[#000000] mt-1.5 leading-tight">{f.title}</p>
                    <p className="text-[12.5px] text-[#444444] mt-1.5 line-clamp-2">
                      {f.logisticsNote ?? f.certaintyNote}
                    </p>
                    {f.primarySourceRef && (
                      <p className="text-[10.5px] text-[#3D6EF2] mt-2 font-medium">
                        Ref: {f.primarySourceRef}
                      </p>
                    )}
                  </button>
                ))}

                {((featureListTab === 'battles' && projection.activeBattles.length === 0) ||
                  (featureListTab === 'events' && projection.activeEvents.length === 0) ||
                  ((featureListTab === 'tactical' || featureListTab === 'supply') &&
                    filteredActiveGeoFeatures.length === 0) ||
                  (featureListTab === 'all' &&
                    projection.activeBattles.length === 0 &&
                    filteredActiveGeoFeatures.length === 0)) && (
                  <p className="text-sm text-[#555555] p-6 border-r border-b border-[#0B0B0B] md:col-span-2">
                    No matching records are active in {year} under the current filters. Clear the search box or slide toward 1916, 1942, or 1944 to inspect active frontlines, tactical pockets, and supply corridors.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Selected Dossier + Toggleable Layer Legend */}
          <div className="lg:col-span-4 space-y-6">
            {/* Selected Marker Dossier */}
            <div className="bg-[#FFFFFF] p-6 border border-[#0B0B0B]">
              <p className="text-[10.5px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold">
                Geographic Inspection Dossier
              </p>
              {!selected ? (
                <div className="mt-3">
                  <h2 className="font-journal-display text-3xl text-[#000000]">Select a Marker or Layer</h2>
                  <p className="text-[13.5px] text-[#444444] leading-relaxed mt-2">
                    Click any campaign pin or milestone marker on the map — or pick an active record below — to inspect its coordinates, historical certainty note, and linked archive records.
                  </p>
                </div>
              ) : selected.kind === 'battle' ? (
                <div className="mt-3 space-y-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold tabular-nums">
                      {selected.data.dateRange} · {selected.data.theatre}
                    </p>
                    <h2 className="font-journal-display text-3xl text-[#000000] mt-1 leading-tight">{selected.data.title}</h2>
                    <p className="text-[13.5px] text-[#333333] leading-relaxed mt-3">
                      {selected.data.overview}
                    </p>
                    <p className="text-[11px] text-[#666666] mt-3 tabular-nums">
                      Coordinates: {formatArchivalCoord(selected.data.coordinates[0], selected.data.coordinates[1], 2)}
                    </p>
                  </div>

                  {/* Linked Commanders */}
                  {selected.data.commanders.some((c) => c.personId) && (
                    <div className="pt-3 border-t border-[#D4D4D4]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold flex items-center gap-1.5 mb-2">
                        <Users className="w-3 h-3" aria-hidden="true" />
                        <span>Linked Commanders</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.data.commanders
                          .filter((c): c is { name: string; affiliation: string; personId: string } => Boolean(c.personId))
                          .map((c) => (
                            <button
                              key={c.personId}
                              type="button"
                              data-uiverse-raw="true"
                              onClick={() => navigate(`/people/${c.personId}`)}
                              className="px-2.5 py-1 text-[10.5px] font-medium border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                            >
                              {c.name}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Linked Primary Documents */}
                  {selected.data.relatedDocumentIds.length > 0 && (
                    <div className="pt-3 border-t border-[#D4D4D4]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold flex items-center gap-1.5 mb-2">
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        <span>Linked Archival Documents</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.data.relatedDocumentIds.slice(0, 3).map((docId) => (
                          <button
                            key={docId}
                            type="button"
                            data-uiverse-raw="true"
                            onClick={() => navigate(`/documents/${docId}`)}
                            className="px-2.5 py-1 text-[10.5px] font-medium border border-[#D4D4D4] bg-[#F7F7F5] text-[#0B0B0B] hover:border-[#3D6EF2] hover:text-[#3D6EF2] transition-colors cursor-pointer rounded-none"
                          >
                            {docId.replace(/^doc-/, '').replace(/-/g, ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/battles/${selected.data.id}`)}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-semibold bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] transition-colors cursor-pointer rounded-none"
                    >
                      <span>Open Full Battle Dossier</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      data-testid="atlas-enter-battle-hall-btn"
                      onClick={() =>
                        navigate(
                          `/museum?room=${selected.data.period === 'ww1' ? 'room_ww1_battles' : 'room_ww2_battles'}&autostart=1`
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 text-[10.5px] uppercase tracking-[0.12em] font-semibold border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Enter {selected.data.period === 'ww1' ? 'WWI' : 'WWII'} Battle Hall in 3D</span>
                    </button>
                  </div>
                </div>
              ) : selected.kind === 'event' ? (
                <div className="mt-3 space-y-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#3D6EF2] font-semibold tabular-nums">
                      {selected.data.dateLabel} · {selected.data.locationName}
                    </p>
                    <h2 className="font-journal-display text-3xl text-[#000000] mt-1 leading-tight">{selected.data.title}</h2>
                    <p className="text-[13.5px] text-[#333333] leading-relaxed mt-3">
                      {selected.data.summary}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/timeline?event=${selected.data.id}`)}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] font-semibold bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] transition-colors cursor-pointer rounded-none"
                    >
                      <span>Inspect on Timeline</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    {selected.data.relatedBattleId && (
                      <button
                        type="button"
                        data-uiverse-raw="true"
                        onClick={() => navigate(`/battles/${selected.data.relatedBattleId}`)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 text-[10.5px] uppercase tracking-[0.12em] font-semibold border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#0B0B0B] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                      >
                        <span>Linked Battle Dossier</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate('/museum?room=wing_atlas&autostart=1')}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2 text-[10.5px] uppercase tracking-[0.12em] font-semibold border border-[#3D6EF2] bg-[#FFFFFF] text-[#3D6EF2] hover:bg-[#3D6EF2] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Enter 3D Atlas Wing</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10.5px] text-[#3D6EF2] uppercase tracking-[0.14em] font-semibold">
                      {selected.data.featureRole
                        ? FEATURE_ROLE_META[selected.data.featureRole]
                        : 'Cartographic Layer'}
                    </p>
                    <span className="text-[10px] uppercase tracking-[0.12em] px-1.5 py-0.5 border border-[#0B0B0B] text-[#000000]">
                      {selected.data.certainty}
                    </span>
                  </div>
                  <h2 className="font-journal-display text-3xl text-[#000000] mt-1.5 leading-tight">{selected.data.title}</h2>
                  <p className="text-[13.5px] text-[#333333] leading-relaxed mt-3">
                    {selected.data.description}
                  </p>
                  {selected.data.logisticsNote && (
                    <div className="mt-4 p-3.5 bg-[#F4F7FE] border-l-2 border-[#3D6EF2] text-[12px] text-[#1A1A1A] leading-relaxed">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#3D6EF2] font-semibold mb-1">
                        Primary-Source Logistics Annotation
                      </p>
                      <p>{selected.data.logisticsNote}</p>
                    </div>
                  )}
                  <p className="text-[12px] text-[#444444] mt-3 pt-3 border-t border-[#D4D4D4] leading-relaxed">
                    <strong className="text-[#000000]">Certainty Note:</strong> {selected.data.certaintyNote}
                  </p>
                  <div className="text-[11px] text-[#555555] mt-2 space-y-0.5">
                    {selected.data.primarySourceRef && (
                      <p className="text-[#3D6EF2] font-semibold">
                        Archival Ref: {selected.data.primarySourceRef}
                      </p>
                    )}
                    <p>
                      Repository: {SOURCE_MAP[selected.data.sourceId]?.institution ?? 'Institutional Archive'}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate(`/timeline?year=${selected.data.startYear}`)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-[10.5px] uppercase tracking-[0.12em] font-semibold bg-[#0B0B0B] text-[#FFFFFF] hover:bg-[#3D6EF2] transition-colors cursor-pointer rounded-none"
                    >
                      <span>View {selected.data.startYear} on Timeline</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-uiverse-raw="true"
                      onClick={() => navigate('/museum?room=wing_atlas&autostart=1')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-[10.5px] uppercase tracking-[0.12em] font-semibold border border-[#0B0B0B] bg-[#FFFFFF] text-[#0B0B0B] hover:bg-[#3D6EF2] hover:border-[#3D6EF2] hover:text-[#FFFFFF] transition-colors cursor-pointer rounded-none"
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Enter 3D Atlas Wing</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 10 Toggleable Cartographic Layers & Legend */}
            {showLayerDrawer && (
              <div className="bg-[#FFFFFF] border border-[#0B0B0B] p-6">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#3D6EF2] font-semibold pb-3 border-b border-[#0B0B0B]">
                  Cartographic Layers &amp; Legend (10)
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {(Object.keys(ATLAS_LAYER_META) as (keyof AtlasLayerVisibility)[]).map((key) => {
                    const meta = ATLAS_LAYER_META[key];
                    const checked = layers[key];
                    return (
                      <li key={key} className="pb-2 border-b border-[#E5E5E5] last:border-b-0">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleLayer(key)}
                            className="mt-1 accent-[#3D6EF2]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block w-3 h-1.5 shrink-0"
                                style={{ backgroundColor: meta.color }}
                                aria-hidden="true"
                              />
                              <span className="text-[12.5px] font-semibold text-[#000000]">
                                {meta.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#555555] mt-0.5 leading-snug">
                              {meta.description}
                            </p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
