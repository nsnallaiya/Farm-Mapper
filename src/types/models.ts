/** WGS84 GeoJSON coordinate pair: [longitude, latitude] */
export type LngLat = [number, number];

export type SyncStatus = 'local-only' | 'pending' | 'synced';
export type Language = 'en' | 'ta';
export type BasemapType = 'satellite' | 'street';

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

export type MapDrawMode = 'view' | 'draw_boundary' | 'draw_pipeline' | 'place_asset';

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
  /** Ordered polygon ring vertices in [lng, lat] WGS84 */
  boundary: LngLat[];
  areaAcres: number;
  areaSqMeters: number;
}

export interface AssetRecord extends BaseRecord {
  farmId: string;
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
  schemaVersion: '1.0';
  exportedAt: string;
  crs: 'EPSG:4326';
  data: {
    farms: FarmRecord[];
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
