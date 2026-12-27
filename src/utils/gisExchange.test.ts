import { describe, expect, it } from 'vitest';
import { exportFarmToGeoJson, exportFarmToKml, parseGeoJsonImport } from './gisExchange';
import { AssetRecord, FarmRecord, PipelineRecord } from '../types/models';

const sampleFarm: FarmRecord = {
  id: 'farm-1',
  name: 'NSN Test Block',
  notes: 'Unit test farm',
  crs: 'EPSG:4326',
  boundary: [
    [77.7968, 11.2796],
    [77.7989, 11.2797],
    [77.7991, 11.2779],
    [77.7972, 11.2777],
  ],
  areaSqMeters: 42000,
  areaAcres: 10.38,
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
  revision: 1,
  syncStatus: 'local-only',
};

const sampleAsset: AssetRecord = {
  id: 'asset-1',
  farmId: 'farm-1',
  name: 'Gate Valve 1',
  assetType: 'gate_valve',
  latitude: 11.2793,
  longitude: 77.7982,
  notes: '3 inch',
  photoIds: [],
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
  revision: 1,
  syncStatus: 'local-only',
};

const samplePipe: PipelineRecord = {
  id: 'pipe-1',
  farmId: 'farm-1',
  name: 'Mainline',
  material: 'PVC',
  diameterMm: 90,
  coordinates: [
    [77.7973, 11.2792],
    [77.7982, 11.2793],
  ],
  lengthMeters: 99,
  notes: 'Buried',
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
  revision: 1,
  syncStatus: 'local-only',
};

describe('GIS exchange (GeoJSON & KML)', () => {
  it('exports farm boundary, assets, and pipelines into valid GeoJSON and re-imports them', () => {
    const geojson = exportFarmToGeoJson(sampleFarm, [sampleAsset], [samplePipe], []);
    expect(geojson.type).toBe('FeatureCollection');
    expect(geojson.features).toHaveLength(3);

    const imported = parseGeoJsonImport(JSON.stringify(geojson), 'farm-2');
    expect(imported.assets).toHaveLength(1);
    expect(imported.assets[0].assetType).toBe('gate_valve');
    expect(imported.pipelines).toHaveLength(1);
    expect(imported.pipelines[0].lengthMeters).toBeGreaterThan(80);
    expect(imported.boundary?.areaAcres).toBeGreaterThan(5);
  });

  it('exports well-formed KML containing Polygon, Point, and LineString', () => {
    const kml = exportFarmToKml(sampleFarm, [sampleAsset], [samplePipe], []);
    expect(kml).toContain('<kml xmlns="http://www.opengis.net/kml/2.2">');
    expect(kml).toContain('<Polygon>');
    expect(kml).toContain('<Point>');
    expect(kml).toContain('<LineString>');
    expect(kml).toContain('Gate Valve 1');
  });

  it('rejects malformed GeoJSON input cleanly', () => {
    expect(() => parseGeoJsonImport('{not-json', 'farm-1')).toThrow();
    expect(() => parseGeoJsonImport(JSON.stringify({ type: 'Unknown' }), 'farm-1')).toThrow();
  });
});
