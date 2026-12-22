declare module 'world-atlas/countries-50m.json' {
  import type { Topology, GeometryCollection } from 'topojson-specification';

  const countriesAtlas: Topology<{
    countries: GeometryCollection<{ name?: string }>;
    land: GeometryCollection;
  }>;

  export default countriesAtlas;
}
