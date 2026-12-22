import type * as GeoJSON from 'geojson';
import { feature, mesh } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-50m.json';

/**
 * Real Natural Earth 1:50m continuous world coastlines converted from bundled TopoJSON.
 * Guarantees crisp, accurate geographic silhouettes even when offline.
 */
export const REAL_LAND_GEOJSON = feature(
  countriesAtlas,
  countriesAtlas.objects.land
) as unknown as GeoJSON.FeatureCollection;

/**
 * Real Natural Earth 1:50m country polygons (241 territories).
 */
export const REAL_COUNTRIES_GEOJSON = feature(
  countriesAtlas,
  countriesAtlas.objects.countries
) as unknown as GeoJSON.FeatureCollection;

/**
 * Real Natural Earth 1:50m interior international borders (excludes coastline edges).
 */
export const REAL_BORDERS_GEOJSON = mesh(
  countriesAtlas,
  countriesAtlas.objects.countries,
  (a, b) => a !== b
) as unknown as GeoJSON.MultiLineString;
