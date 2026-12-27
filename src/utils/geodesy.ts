import { LngLat } from '../types/models';

const EARTH_RADIUS_M = 6371008.8;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Generate RFC 4122 UUID v4 with fallback for older Safari contexts */
export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Haversine great-circle distance in meters between two WGS84 [lng, lat] points */
export function distanceMeters(a: LngLat, b: LngLat): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_RADIUS_M * c;
}

/** Total geodesic length of an ordered polyline in meters */
export function polylineLengthMeters(coords: LngLat[]): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) {
    total += distanceMeters(coords[i - 1], coords[i]);
  }
  return total;
}

/**
 * Spherical geodesic polygon area in square meters (Chamberlain-Duquette algorithm).
 * Automatically handles open or closed coordinate rings.
 */
export function polygonAreaSqMeters(ring: LngLat[]): number {
  if (ring.length < 3) return 0;
  const pts =
    ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : ring;
  if (pts.length < 3) return 0;

  let total = 0;
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    total += (toRad(p3[0]) - toRad(p1[0])) * Math.sin(toRad(p2[1]));
  }
  return Math.abs((total * EARTH_RADIUS_M * EARTH_RADIUS_M) / 2);
}

export function sqMetersToAcres(sqMeters: number): number {
  return sqMeters / SQ_METERS_PER_ACRE;
}

export function sqMetersToCents(sqMeters: number): number {
  return sqMetersToAcres(sqMeters) * 100;
}

export function sqMetersToHectares(sqMeters: number): number {
  return sqMeters / SQ_METERS_PER_HECTARE;
}

/** Compute centroid of polygon or polyline vertices in [lng, lat] */
export function computeCentroid(coords: LngLat[]): LngLat | null {
  if (coords.length === 0) return null;
  let sumLng = 0;
  let sumLat = 0;
  for (const [lng, lat] of coords) {
    sumLng += lng;
    sumLat += lat;
  }
  return [sumLng / coords.length, sumLat / coords.length];
}

/**
 * Dynamically compute UTM Zone metadata from WGS84 coordinate without hardcoding a single region.
 * Example: Erode / Coimbatore (11.27N, 77.79E) -> "UTM Zone 43N (EPSG:32643)"
 */
export function getUtmZoneLabel(lat: number, lng: number): string {
  const zone = Math.floor((lng + 180) / 6) + 1;
  const hemi = lat >= 0 ? 'N' : 'S';
  const epsg = lat >= 0 ? 32600 + zone : 32700 + zone;
  return `UTM Zone ${zone}${hemi} (EPSG:${epsg})`;
}

export function formatCoord(value: number, digits = 6): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '—';
}

export function formatLength(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(meters)} m`;
}

export function closeRing(coords: LngLat[]): LngLat[] {
  if (coords.length < 3) return [...coords];
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    return [...coords];
  }
  return [...coords, [first[0], first[1]]];
}
