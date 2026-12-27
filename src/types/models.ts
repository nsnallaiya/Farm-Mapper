/** WGS84 GeoJSON coordinate pair: [longitude, latitude] */
export type LngLat = [number, number];

export type SyncStatus = 'local-only' | 'pending' | 'synced';
export type Language = 'en' | 'ta';

export type BasemapType =
  | 'esri_satellite'
  | 'esri_hybrid'
  | 'sentinel2'
  | 'opentopo'
  | 'osm_street';

export type TabKey =
  | 'dashboard'
  | 'map'
  | 'farms'
  | 'assets'
  | 'pipelines'
  | 'photos'
  | 'reports'
  | 'settings';

export type AssetType =
  | 'open_well'
  | 'borewell'
  | 'pump'
  | 'gate_valve'
  | 'solenoid_valve'
  | 'junction'
  | 'tank'
  | 'filter'
  | 'other';

export type PipeMaterial = 'PVC' | 'HDPE' | 'UPVC' | 'GI' | 'Drip Lateral' | 'Other';

export type GeometrySource = 'google_earth_kml' | 'gps_walk' | 'map_draw' | 'geojson';

export type MapDrawMode = 'view' | 'draw_boundary' | 'draw_block' | 'draw_pipeline' | 'place_asset';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
  syncStatus: SyncStatus;
}

export interface FarmRecord extends BaseRecord {
  name: string;
  notes: string;
  crs: string;
  /** Ordered outer estate polygon ring vertices in [lng, lat] WGS84 */
  boundary: LngLat[];
  areaAcres: number;
  areaSqMeters: number;
}

export interface FarmBlockRecord extends BaseRecord {
  farmId: string;
  name: string;
  color: string;
  /** Ordered block polygon vertices in [lng, lat] WGS84 */
  coordinates: LngLat[];
  areaSqMeters: number;
  areaAcres: number;
  source: GeometrySource;
  notes: string;
}

export interface AssetRecord extends BaseRecord {
  farmId: string;
  blockId?: string;
  name: string;
  assetType: AssetType;
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  zoneGroup?: string;
  notes: string;
  photoIds: string[];
}

export interface PipelineRecord extends BaseRecord {
  farmId: string;
  name: string;
  material: PipeMaterial;
  diameterMm: number;
  /** Ordered line vertices in [lng, lat] WGS84 */
  coordinates: LngLat[];
  lengthMeters: number;
  source?: GeometrySource;
  notes: string;
}

export interface DronePhotoRecord extends BaseRecord {
  farmId: string;
  filename: string;
  capturedAt: string;
  dataUrl: string;
  latitude?: number;
  longitude?: number;
  altitudeMeters?: number;
  gpsSource: 'exif' | 'manual' | 'none';
  notes: string;
}

export interface AppSettings {
  id: 'default';
  language: Language;
  basemap: BasemapType;
  cloudSyncEnabled: boolean;
  activeFarmId: string | null;
  updatedAt: string;
}

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  altitudeMeters: number | null;
  headingDeg: number | null;
  speedMps: number | null;
  timestamp: number;
  source: 'browser-gps' | 'simulated-rtk';
}

export interface BackupPayloadV1 {
  app: 'nsn-farm-mapper';
  schemaVersion: '1.0' | '1.1';
  exportedAt: string;
  crs: 'EPSG:4326';
  data: {
    farms: FarmRecord[];
    blocks?: FarmBlockRecord[];
    assets: AssetRecord[];
    pipelines: PipelineRecord[];
    photos: DronePhotoRecord[];
    settings: AppSettings | null;
  };
}

export const ASSET_TYPES: AssetType[] = [
  'open_well',
  'borewell',
  'pump',
  'gate_valve',
  'solenoid_valve',
  'junction',
  'tank',
  'filter',
  'other',
];

export const PIPE_MATERIALS: PipeMaterial[] = [
  'PVC',
  'HDPE',
  'UPVC',
  'GI',
  'Drip Lateral',
  'Other',
];

export const ASSET_COLORS: Record<AssetType, string> = {
  open_well: '#0284C7',
  borewell: '#4F46E5',
  pump: '#8B1E24',
  gate_valve: '#D97706',
  solenoid_valve: '#059669',
  junction: '#475569',
  tank: '#0891B2',
  filter: '#7C3AED',
  other: '#334155',
};

export const BLOCK_COLORS: string[] = [
  '#10B981',
  '#F59E0B',
  '#38BDF8',
  '#EC4899',
  '#A855F7',
  '#EF4444',
  '#14B8A6',
  '#F97316',
];

export function normalizeBasemap(raw: string | undefined): BasemapType {
  if (raw === 'satellite') return 'esri_satellite';
  if (raw === 'street') return 'osm_street';
  if (
    raw === 'esri_satellite' ||
    raw === 'esri_hybrid' ||
    raw === 'sentinel2' ||
    raw === 'opentopo' ||
    raw === 'osm_street'
  ) {
    return raw;
  }
  return 'esri_satellite';
}
