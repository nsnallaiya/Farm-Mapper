import { describe, expect, it } from 'vitest';
import {
  distanceMeters,
  getUtmZoneLabel,
  polygonAreaSqMeters,
  polylineLengthMeters,
  sqMetersToAcres,
  sqMetersToCents,
} from './geodesy';
import { LngLat } from '../types/models';

describe('geodesy spatial calculations', () => {
  it('calculates geodesic distance between two WGS84 points accurately', () => {
    // ~111.195 km per degree of latitude
    const d = distanceMeters([77.797, 11.0], [77.797, 12.0]);
    expect(d).toBeGreaterThan(111000);
    expect(d).toBeLessThan(111400);
  });

  it('computes positive polyline length for multi-vertex pipelines', () => {
    const line: LngLat[] = [
      [77.7973, 11.2792],
      [77.7982, 11.2793],
      [77.7987, 11.2793],
    ];
    const len = polylineLengthMeters(line);
    expect(len).toBeGreaterThan(140);
    expect(len).toBeLessThan(170);
  });

  it('computes accurate polygon area in sq meters, acres, and cents', () => {
    // Approximate 100m x 100m square (~1 hectare = 2.471 acres) near Erode (lat ~11.28)
    const dLat = 100 / 111320;
    const dLng = 100 / (111320 * Math.cos((11.28 * Math.PI) / 180));
    const square: LngLat[] = [
      [77.79, 11.28],
      [77.79 + dLng, 11.28],
      [77.79 + dLng, 11.28 + dLat],
      [77.79, 11.28 + dLat],
    ];
    const areaSqM = polygonAreaSqMeters(square);
    expect(areaSqM).toBeGreaterThan(9800);
    expect(areaSqM).toBeLessThan(10200);
    expect(sqMetersToAcres(areaSqM)).toBeCloseTo(2.47, 1);
    expect(sqMetersToCents(areaSqM)).toBeGreaterThan(240);
  });

  it('returns 0 area for polygons with fewer than 3 vertices', () => {
    expect(polygonAreaSqMeters([[77.79, 11.28], [77.80, 11.28]])).toBe(0);
  });

  it('computes dynamic UTM zone metadata without hardcoding', () => {
    expect(getUtmZoneLabel(11.278, 77.798)).toBe('UTM Zone 43N (EPSG:32643)');
    expect(getUtmZoneLabel(13.082, 80.270)).toBe('UTM Zone 44N (EPSG:32644)');
  });
});
