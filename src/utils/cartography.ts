import type * as GeoJSON from 'geojson';
import type * as maplibregl from 'maplibre-gl';
import type { CampaignPhase } from '../data/types';

export type CartographicBasemapMode = 'relief' | 'topographic' | 'parchment';

export interface HistoricalPlaceLabel {
  id: string;
  name: string;
  coords: [number, number]; // [lng, lat]
  kind: 'city' | 'sea' | 'front';
  /** Minimum zoom level at which this label appears */
  minZoom: number;
  /** Maximum zoom level at which this label appears (optional) */
  maxZoom?: number;
}

export const HISTORICAL_PLACE_LABELS: HistoricalPlaceLabel[] = [
  // Major European Capitals & Campaign Hubs
  { id: 'lbl-london', name: 'London', coords: [-0.127, 51.507], kind: 'city', minZoom: 2.4 },
  { id: 'lbl-paris', name: 'Paris', coords: [2.352, 48.856], kind: 'city', minZoom: 2.4 },
  { id: 'lbl-brussels', name: 'Brussels', coords: [4.352, 50.85], kind: 'city', minZoom: 4.1 },
  { id: 'lbl-berlin', name: 'Berlin', coords: [13.405, 52.52], kind: 'city', minZoom: 2.4 },
  { id: 'lbl-vienna', name: 'Vienna', coords: [16.373, 48.208], kind: 'city', minZoom: 3.1 },
  { id: 'lbl-rome', name: 'Rome', coords: [12.496, 41.902], kind: 'city', minZoom: 2.8 },
  { id: 'lbl-warsaw', name: 'Warsaw', coords: [21.012, 52.23], kind: 'city', minZoom: 2.8 },
  { id: 'lbl-madrid', name: 'Madrid', coords: [-3.704, 40.416], kind: 'city', minZoom: 3.2 },
  { id: 'lbl-oslo', name: 'Oslo', coords: [10.752, 59.914], kind: 'city', minZoom: 3.5 },
  { id: 'lbl-stockholm', name: 'Stockholm', coords: [18.069, 59.329], kind: 'city', minZoom: 3.4 },
  { id: 'lbl-moscow', name: 'Moscow', coords: [37.618, 55.756], kind: 'city', minZoom: 2.0 },
  { id: 'lbl-leningrad', name: 'Leningrad', coords: [30.335, 59.934], kind: 'city', minZoom: 3.0 },
  { id: 'lbl-kiev', name: 'Kiev', coords: [30.523, 50.45], kind: 'city', minZoom: 3.5 },
  { id: 'lbl-stalingrad', name: 'Stalingrad', coords: [44.513, 48.708], kind: 'city', minZoom: 2.6 },
  { id: 'lbl-constantinople', name: 'Istanbul', coords: [28.978, 41.008], kind: 'city', minZoom: 2.9 },
  { id: 'lbl-athens', name: 'Athens', coords: [23.727, 37.983], kind: 'city', minZoom: 3.8 },
  { id: 'lbl-cairo', name: 'Cairo', coords: [31.236, 30.044], kind: 'city', minZoom: 2.8 },
  { id: 'lbl-tunis', name: 'Tunis', coords: [10.182, 36.806], kind: 'city', minZoom: 3.9 },
  { id: 'lbl-algiers', name: 'Algiers', coords: [3.058, 36.753], kind: 'city', minZoom: 3.8 },
  { id: 'lbl-belgrade', name: 'Belgrade', coords: [20.449, 44.787], kind: 'city', minZoom: 4.1 },
  { id: 'lbl-budapest', name: 'Budapest', coords: [19.04, 47.498], kind: 'city', minZoom: 4.0 },
  { id: 'lbl-murmansk', name: 'Murmansk', coords: [33.08, 68.97], kind: 'city', minZoom: 2.6 },
  { id: 'lbl-reykjavik', name: 'Reykjavik', coords: [-21.94, 64.14], kind: 'city', minZoom: 2.4 },
  { id: 'lbl-dublin', name: 'Dublin', coords: [-6.26, 53.35], kind: 'city', minZoom: 4.2 },
  // Fine-grained Western Front / Battle towns (zoomed in)
  { id: 'lbl-verdun', name: 'Verdun', coords: [5.384, 49.16], kind: 'city', minZoom: 5.0 },
  { id: 'lbl-amiens', name: 'Amiens', coords: [2.3, 49.89], kind: 'city', minZoom: 5.1 },
  { id: 'lbl-ypres', name: 'Ypres', coords: [2.885, 50.85], kind: 'city', minZoom: 5.1 },
  { id: 'lbl-reims', name: 'Reims', coords: [4.032, 49.258], kind: 'city', minZoom: 5.1 },
  { id: 'lbl-caen', name: 'Caen', coords: [-0.37, 49.18], kind: 'city', minZoom: 5.0 },
  { id: 'lbl-bastogne', name: 'Bastogne', coords: [5.72, 50.0], kind: 'city', minZoom: 5.2 },
  { id: 'lbl-antwerp', name: 'Antwerp', coords: [4.402, 51.219], kind: 'city', minZoom: 4.8 },
  { id: 'lbl-dardanelles', name: 'Gallipoli', coords: [26.355, 40.232], kind: 'city', minZoom: 4.5 },
  { id: 'lbl-kursk', name: 'Kursk', coords: [36.19, 51.73], kind: 'city', minZoom: 4.2 },
  // North America & Pacific
  { id: 'lbl-halifax', name: 'Halifax', coords: [-63.57, 44.65], kind: 'city', minZoom: 2.0 },
  { id: 'lbl-nyc', name: 'New York', coords: [-74.006, 40.713], kind: 'city', minZoom: 1.5 },
  { id: 'lbl-tokyo', name: 'Tokyo', coords: [139.69, 35.68], kind: 'city', minZoom: 1.6 },
  { id: 'lbl-manila', name: 'Manila', coords: [120.98, 14.6], kind: 'city', minZoom: 2.2 },
  { id: 'lbl-singapore', name: 'Singapore', coords: [103.82, 1.35], kind: 'city', minZoom: 2.4 },
  { id: 'lbl-pearl', name: 'Pearl Harbor', coords: [-157.95, 21.36], kind: 'city', minZoom: 1.6 },
  { id: 'lbl-midway', name: 'Midway Atoll', coords: [-177.37, 28.21], kind: 'city', minZoom: 2.0 },
  { id: 'lbl-guadalcanal', name: 'Guadalcanal', coords: [160.05, -9.43], kind: 'city', minZoom: 2.2 },
  // Seas, Oceans & Straits
  { id: 'lbl-atlantic', name: 'NORTH ATLANTIC OCEAN', coords: [-33.0, 41.5], kind: 'sea', minZoom: 1.1, maxZoom: 4.4 },
  { id: 'lbl-north-sea', name: 'North Sea', coords: [3.4, 56.2], kind: 'sea', minZoom: 2.8, maxZoom: 6.2 },
  { id: 'lbl-english-channel', name: 'English Channel', coords: [-2.0, 50.1], kind: 'sea', minZoom: 4.0, maxZoom: 7.5 },
  { id: 'lbl-mediterranean', name: 'MEDITERRANEAN SEA', coords: [16.5, 35.0], kind: 'sea', minZoom: 1.8, maxZoom: 5.5 },
  { id: 'lbl-black-sea', name: 'Black Sea', coords: [34.0, 43.3], kind: 'sea', minZoom: 2.8, maxZoom: 6.4 },
  { id: 'lbl-baltic-sea', name: 'Baltic Sea', coords: [19.5, 57.6], kind: 'sea', minZoom: 3.1, maxZoom: 6.4 },
  { id: 'lbl-adriatic', name: 'Adriatic', coords: [16.0, 43.0], kind: 'sea', minZoom: 3.9, maxZoom: 6.8 },
  { id: 'lbl-aegean', name: 'Aegean Sea', coords: [25.0, 38.4], kind: 'sea', minZoom: 4.2, maxZoom: 7.5 },
  { id: 'lbl-pacific', name: 'PACIFIC OCEAN', coords: [172.0, 14.0], kind: 'sea', minZoom: 1.0, maxZoom: 4.0 },
];

export const ESRI_PHYSICAL_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';

export const ESRI_TOPO_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

export const ESRI_SHADED_RELIEF_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}';

export const CARTO_VOYAGER_TILE_URL =
  'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png';

export interface ArchivalStyleDatasets {
  landGeoJson: GeoJSON.FeatureCollection;
  countriesGeoJson: GeoJSON.FeatureCollection;
  bordersGeoJson: GeoJSON.FeatureCollection | GeoJSON.MultiLineString | GeoJSON.Feature;
  graticuleGeoJson: GeoJSON.FeatureCollection<GeoJSON.LineString>;
}

/**
 * Builds a complete MapLibre GL style combining guaranteed offline Natural Earth 1:50m
 * country polygons & borders with toggleable Esri physical/topographic raster layers
 * (no API key). Both raster layers are mounted once so switching modes is instantaneous
 * without calling setStyle() or flashing historical overlays.
 */
export function buildArchivalMapStyle(
  mode: CartographicBasemapMode,
  datasets: ArchivalStyleDatasets,
  options: { includeHistoricalOverlaySources?: boolean } = {}
): maplibregl.StyleSpecification {
  const { includeHistoricalOverlaySources = true } = options;
  const isParchmentVector = mode === 'parchment';
  const isTopo = mode === 'topographic';

  const sources: maplibregl.StyleSpecification['sources'] = {
    graticule: {
      type: 'geojson',
      data: datasets.graticuleGeoJson,
    },
    // Use individual country polygons instead of objects.land to prevent earcut triangulation artifacts
    'ne-countries': {
      type: 'geojson',
      data: datasets.countriesGeoJson,
    },
    'ne-borders': {
      type: 'geojson',
      data: datasets.bordersGeoJson as GeoJSON.GeoJSON,
    },
    'basemap-relief-src': {
      type: 'raster',
      tiles: [ESRI_PHYSICAL_TILE_URL],
      tileSize: 256,
      maxzoom: 8,
    },
    'basemap-topo-src': {
      type: 'raster',
      tiles: [ESRI_TOPO_TILE_URL],
      tileSize: 256,
      maxzoom: 16,
    },
  };

  if (includeHistoricalOverlaySources) {
    sources['hist-polygons'] = {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    };
    sources['hist-lines'] = {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    };
    sources['hist-points'] = {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    };
  }

  const layers: maplibregl.LayerSpecification[] = [
    {
      id: 'ocean-bg',
      type: 'background',
      paint: {
        'background-color': isParchmentVector ? '#10243C' : isTopo ? '#D8E3EC' : '#1E3C59',
      },
    },
    // Guaranteed offline Natural Earth 1:50m country silhouettes beneath raster tiles
    {
      id: 'ne-land-fill',
      type: 'fill',
      source: 'ne-countries',
      paint: {
        'fill-color': isParchmentVector ? '#E7DEC8' : '#E2DAC6',
        'fill-opacity': 1,
      },
    },
    {
      id: 'basemap-relief-layer',
      type: 'raster',
      source: 'basemap-relief-src',
      layout: { visibility: mode === 'relief' ? 'visible' : 'none' },
      paint: {
        'raster-opacity': 0.94,
        'raster-saturation': -0.28,
        'raster-contrast': 0.14,
        'raster-brightness-max': 0.95,
      },
    },
    {
      id: 'basemap-topo-layer',
      type: 'raster',
      source: 'basemap-topo-src',
      layout: { visibility: mode === 'topographic' ? 'visible' : 'none' },
      paint: {
        'raster-opacity': 0.96,
        'raster-saturation': -0.34,
        'raster-contrast': 0.1,
        'raster-brightness-max': 0.95,
      },
    },
    {
      id: 'graticule-lines',
      type: 'line',
      source: 'graticule',
      paint: {
        'line-color': isParchmentVector ? '#8FAAC4' : isTopo ? '#6D5D46' : '#E2CFA2',
        'line-width': 0.6,
        'line-opacity': isParchmentVector ? 0.25 : 0.18,
        'line-dasharray': [2, 3],
      },
    },
    // Real Natural Earth 1:50m international borders
    {
      id: 'ne-country-borders',
      type: 'line',
      source: 'ne-borders',
      paint: {
        'line-color': isParchmentVector ? '#8F7143' : isTopo ? '#7C623D' : '#5E4B2F',
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.55, 5, 1.05, 8, 1.3],
        'line-opacity': isTopo ? 0.36 : 0.58,
      },
    },
    // Real Natural Earth 1:50m crisp coastlines
    {
      id: 'land-coastline',
      type: 'line',
      source: 'ne-countries',
      paint: {
        'line-color': isParchmentVector ? '#A9823A' : isTopo ? '#5A6D7E' : '#3C4D5D',
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.65, 5, 1.1, 8, 1.4],
        'line-opacity': isParchmentVector ? 0.85 : isTopo ? 0.35 : 0.6,
      },
    },
  ];

  if (includeHistoricalOverlaySources) {
    layers.push(
      {
        id: 'hist-polygons-fill',
        type: 'fill',
        source: 'hist-polygons',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['coalesce', ['get', 'fillOpacity'], 0.2],
          'fill-opacity-transition': { duration: 420 },
        },
      },
      {
        id: 'hist-polygons-outline',
        type: 'line',
        source: 'hist-polygons',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['coalesce', ['get', 'lineWidth'], 1.85],
          'line-dasharray': [3, 2],
          'line-opacity': 0.9,
          'line-opacity-transition': { duration: 420 },
        },
      },
      // Soft halo beneath frontlines & supply routes for crisp contrast over mountain relief/topo maps
      {
        id: 'hist-lines-halo',
        type: 'line',
        source: 'hist-lines',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#FAF6EC',
          'line-width': ['+', ['coalesce', ['get', 'lineWidth'], 2.8], 2.3],
          'line-opacity': 0.56,
          'line-opacity-transition': { duration: 420 },
        },
      },
      {
        id: 'hist-lines-layer',
        type: 'line',
        source: 'hist-lines',
        filter: ['all', ['!=', ['get', 'lineStyle'], 'dashed'], ['!=', ['get', 'lineStyle'], 'dotted']],
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['coalesce', ['get', 'lineWidth'], 2.9],
          'line-opacity': 0.96,
          'line-opacity-transition': { duration: 420 },
        },
      },
      {
        id: 'hist-lines-dashed',
        type: 'line',
        source: 'hist-lines',
        filter: ['==', ['get', 'lineStyle'], 'dashed'],
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['coalesce', ['get', 'lineWidth'], 2.6],
          'line-dasharray': [3, 2],
          'line-opacity': 0.95,
          'line-opacity-transition': { duration: 420 },
        },
      },
      {
        id: 'hist-lines-dotted',
        type: 'line',
        source: 'hist-lines',
        filter: ['==', ['get', 'lineStyle'], 'dotted'],
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['coalesce', ['get', 'lineWidth'], 2.5],
          'line-dasharray': [1, 1.8],
          'line-opacity': 0.96,
          'line-opacity-transition': { duration: 420 },
        },
      },
      {
        id: 'hist-points-halo',
        type: 'circle',
        source: 'hist-points',
        paint: {
          'circle-radius': 11.5,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.24,
        },
      },
      {
        id: 'hist-points-core',
        type: 'circle',
        source: 'hist-points',
        paint: {
          'circle-radius': 6.5,
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 2.2,
        },
      }
    );
  }

  return { version: 8, sources, layers };
}

/**
 * Computes safe geographic [[minLng, minLat], [maxLng, maxLat]] bounds covering all phases
 * of a campaign, enforcing a minimum angular span so single-ridge battles still show recognizable
 * regional coastlines, rivers, borders, and neighbouring towns.
 */
export function computePhaseBounds(
  phases: Pick<CampaignPhase, 'mapFocus'>[],
  options: { minSpanLng?: number; minSpanLat?: number } = {}
): [[number, number], [number, number]] {
  const { minSpanLng = 2.6, minSpanLat = 1.65 } = options;

  if (!phases.length) {
    return [
      [-10, 40],
      [20, 56],
    ];
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const p of phases) {
    const [lng, lat] = p.mapFocus;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const centerLng = (minLng + maxLng) / 2;
  const centerLat = (minLat + maxLat) / 2;

  const spanLng = Math.max(maxLng - minLng, minSpanLng);
  const spanLat = Math.max(maxLat - minLat, minSpanLat);

  const clampedMinLat = Math.max(-75, centerLat - spanLat / 2);
  const clampedMaxLat = Math.min(82, centerLat + spanLat / 2);

  return [
    [centerLng - spanLng / 2, clampedMinLat],
    [centerLng + spanLng / 2, clampedMaxLat],
  ];
}

/**
 * Computes initial compass bearing (degrees clockwise from North) between two [lng, lat] points.
 */
export function computeCompassBearing(from: [number, number], to: [number, number]): number {
  const rad = Math.PI / 180;
  const lng1 = from[0] * rad;
  const lat1 = from[1] * rad;
  const lng2 = to[0] * rad;
  const lat2 = to[1] * rad;

  const dLng = lng2 - lng1;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const deg = (Math.atan2(y, x) * 180) / Math.PI;
  return (deg + 360) % 360;
}

/**
 * Generates smooth curved GeoJSON trajectory lines and midpoint directional arrow features
 * connecting consecutive operational phases on a real MapLibre map.
 */
export function buildPhaseTrajectoryGeoJson(
  phases: Pick<CampaignPhase, 'phaseNumber' | 'title' | 'mapFocus' | 'dateRange'>[]
): {
  lines: GeoJSON.FeatureCollection<GeoJSON.LineString>;
  points: GeoJSON.FeatureCollection<GeoJSON.Point>;
  arrows: Array<{ coords: [number, number]; bearing: number; segmentIndex: number }>;
} {
  const lineFeatures: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const arrows: Array<{ coords: [number, number]; bearing: number; segmentIndex: number }> = [];

  for (let i = 0; i < phases.length - 1; i += 1) {
    const start = phases[i].mapFocus;
    const end = phases[i + 1].mapFocus;
    const dLng = end[0] - start[0];
    const dLat = end[1] - start[1];
    const dist = Math.hypot(dLng, dLat);

    // Subtle quadratic arc perpendicular to the chord for readable operational flow
    const midLng = (start[0] + end[0]) / 2;
    const midLat = (start[1] + end[1]) / 2;
    const curveOffset = dist > 0.001 ? Math.min(dist * 0.2, 2.2) : 0;
    const ctrlLng = midLng - (dLat / (dist || 1)) * curveOffset;
    const ctrlLat = midLat + (dLng / (dist || 1)) * curveOffset;

    const coords: [number, number][] = [];
    const steps = 18;
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const inv = 1 - t;
      const lng = inv * inv * start[0] + 2 * inv * t * ctrlLng + t * t * end[0];
      const lat = inv * inv * start[1] + 2 * inv * t * ctrlLat + t * t * end[1];
      coords.push([lng, lat]);
    }

    lineFeatures.push({
      type: 'Feature',
      properties: { segmentIndex: i, fromPhase: phases[i].phaseNumber, toPhase: phases[i + 1].phaseNumber },
      geometry: { type: 'LineString', coordinates: coords },
    });

    const arrowIdx = Math.floor(steps * 0.55);
    const arrowCoord = coords[arrowIdx];
    const nextCoord = coords[Math.min(arrowIdx + 1, steps)];
    arrows.push({
      coords: arrowCoord,
      bearing: computeCompassBearing(arrowCoord, nextCoord),
      segmentIndex: i,
    });
  }

  const pointFeatures: GeoJSON.Feature<GeoJSON.Point>[] = phases.map((p) => ({
    type: 'Feature',
    properties: {
      phaseNumber: p.phaseNumber,
      title: p.title,
      dateRange: p.dateRange,
    },
    geometry: {
      type: 'Point',
      coordinates: p.mapFocus,
    },
  }));

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    points: { type: 'FeatureCollection', features: pointFeatures },
    arrows,
  };
}

/**
 * Instantly switches between Relief, Topographic, and offline Parchment Vector basemaps
 * without calling map.setStyle() (so historical overlays and markers never flicker or vanish).
 */
export function applyBasemapModeVisibility(
  map: maplibregl.Map,
  mode: CartographicBasemapMode
): void {
  const isParchment = mode === 'parchment';
  const isTopo = mode === 'topographic';

  if (map.getLayer('basemap-relief-layer')) {
    map.setLayoutProperty('basemap-relief-layer', 'visibility', mode === 'relief' ? 'visible' : 'none');
  }
  if (map.getLayer('basemap-topo-layer')) {
    map.setLayoutProperty('basemap-topo-layer', 'visibility', isTopo ? 'visible' : 'none');
  }
  if (map.getLayer('ocean-bg')) {
    map.setPaintProperty(
      'ocean-bg',
      'background-color',
      isParchment ? '#10243C' : isTopo ? '#D8E3EC' : '#1E3C59'
    );
  }
  if (map.getLayer('ne-land-fill')) {
    map.setPaintProperty('ne-land-fill', 'fill-color', isParchment ? '#E7DEC8' : '#E2DAC6');
  }
  if (map.getLayer('land-coastline')) {
    map.setPaintProperty(
      'land-coastline',
      'line-color',
      isParchment ? '#A9823A' : isTopo ? '#5A6D7E' : '#3C4D5D'
    );
    map.setPaintProperty(
      'land-coastline',
      'line-opacity',
      isParchment ? 0.85 : isTopo ? 0.35 : 0.6
    );
  }
  if (map.getLayer('ne-country-borders')) {
    map.setPaintProperty(
      'ne-country-borders',
      'line-color',
      isParchment ? '#8F7143' : isTopo ? '#7C623D' : '#5E4B2F'
    );
    map.setPaintProperty('ne-country-borders', 'line-opacity', isTopo ? 0.36 : 0.58);
  }
  if (map.getLayer('graticule-lines')) {
    map.setPaintProperty(
      'graticule-lines',
      'line-color',
      isParchment ? '#8FAAC4' : isTopo ? '#6D5D46' : '#E2CFA2'
    );
    map.setPaintProperty('graticule-lines', 'line-opacity', isParchment ? 0.25 : 0.18);
  }
}

/**
 * Computes a sensible ideal initial zoom level for a given campaign phase span so tight
 * battles (e.g. Verdun, Somme, Gallipoli) clearly show separated stage pins over actual
 * rivers, forts, and beaches, while vast naval/Pacific engagements frame the ocean & islands.
 */
export function getCampaignFocusZoom(
  phases: Pick<CampaignPhase, 'mapFocus'>[]
): { overviewZoom: number; stageZoom: number } {
  if (phases.length < 2) {
    return { overviewZoom: 7.4, stageZoom: 8.6 };
  }
  let maxSpan = 0;
  for (let i = 0; i < phases.length; i += 1) {
    for (let j = i + 1; j < phases.length; j += 1) {
      const span = Math.hypot(
        phases[i].mapFocus[0] - phases[j].mapFocus[0],
        phases[i].mapFocus[1] - phases[j].mapFocus[1]
      );
      if (span > maxSpan) maxSpan = span;
    }
  }

  if (maxSpan > 10) return { overviewZoom: 3.4, stageZoom: 5.0 }; // Battle of the Atlantic
  if (maxSpan > 3.5) return { overviewZoom: 4.9, stageZoom: 6.2 }; // Midway / Wide theatre
  if (maxSpan > 1.0) return { overviewZoom: 6.8, stageZoom: 8.0 }; // Caporetto / Stalingrad / Kursk / Hundred Days
  if (maxSpan > 0.45) return { overviewZoom: 8.1, stageZoom: 9.2 }; // Normandy / Britain / El Alamein / Marne
  if (maxSpan > 0.22) return { overviewZoom: 9.4, stageZoom: 10.4 }; // Gallipoli / Bulge / Tannenberg
  return { overviewZoom: 10.6, stageZoom: 11.4 }; // Verdun / Somme / Passchendaele
}

/**
 * Pure helper to determine whether a place label should display at a given zoom level.
 */
export function isLabelVisibleAtZoom(label: HistoricalPlaceLabel, zoom: number): boolean {
  if (zoom < label.minZoom) return false;
  if (label.maxZoom !== undefined && zoom > label.maxZoom) return false;
  return true;
}

/**
 * Formats coordinates nicely with N/S and E/W hemispheres instead of signed negative numbers.
 */
export function formatArchivalCoord(lng: number, lat: number, decimals = 2): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(decimals)}°${latDir}, ${Math.abs(lng).toFixed(decimals)}°${lngDir}`;
}
