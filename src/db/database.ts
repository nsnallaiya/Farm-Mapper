import Dexie, { Table } from 'dexie';
import {
  AppSettings,
  AssetRecord,
  BackupPayloadV1,
  DronePhotoRecord,
  FarmBlockRecord,
  FarmRecord,
  PipelineRecord,
  normalizeBasemap,
} from '../types/models';

export class NSNFarmMapperDB extends Dexie {
  farms!: Table<FarmRecord, string>;
  blocks!: Table<FarmBlockRecord, string>;
  assets!: Table<AssetRecord, string>;
  pipelines!: Table<PipelineRecord, string>;
  photos!: Table<DronePhotoRecord, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('NSNFarmMapperDB');
    this.version(1).stores({
      farms: 'id, name, updatedAt, syncStatus',
      assets: 'id, farmId, assetType, name, updatedAt, syncStatus',
      pipelines: 'id, farmId, material, name, updatedAt, syncStatus',
      photos: 'id, farmId, capturedAt, gpsSource, updatedAt, syncStatus',
      settings: 'id',
    });
    this.version(2).stores({
      farms: 'id, name, updatedAt, syncStatus',
      blocks: 'id, farmId, name, source, updatedAt, syncStatus',
      assets: 'id, farmId, blockId, assetType, name, updatedAt, syncStatus',
      pipelines: 'id, farmId, material, name, updatedAt, syncStatus',
      photos: 'id, farmId, capturedAt, gpsSource, updatedAt, syncStatus',
      settings: 'id',
    });
  }
}

export const db = new NSNFarmMapperDB();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  language: 'en',
  basemap: 'esri_satellite',
  cloudSyncEnabled: false,
  activeFarmId: null,
  updatedAt: new Date().toISOString(),
};

export async function ensureSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('default');
  if (existing) {
    const normalized = normalizeBasemap(existing.basemap);
    if (normalized !== existing.basemap) {
      const updated: AppSettings = {
        ...existing,
        basemap: normalized,
        updatedAt: new Date().toISOString(),
      };
      await db.settings.put(updated);
      return updated;
    }
    return existing;
  }
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function updateSettings(
  patch: Partial<Omit<AppSettings, 'id'>>
): Promise<AppSettings> {
  const current = await ensureSettings();
  const next: AppSettings = {
    ...current,
    ...patch,
    id: 'default',
    basemap: normalizeBasemap(patch.basemap ?? current.basemap),
    updatedAt: new Date().toISOString(),
  };
  await db.settings.put(next);
  return next;
}

export async function deleteFarmCascade(farmId: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.farms, db.blocks, db.assets, db.pipelines, db.photos, db.settings],
    async () => {
      await db.blocks.where('farmId').equals(farmId).delete();
      await db.assets.where('farmId').equals(farmId).delete();
      await db.pipelines.where('farmId').equals(farmId).delete();
      await db.photos.where('farmId').equals(farmId).delete();
      await db.farms.delete(farmId);
      const remaining = await db.farms.toArray();
      const currentSettings = await db.settings.get('default');
      if (currentSettings && currentSettings.activeFarmId === farmId) {
        await db.settings.put({
          ...currentSettings,
          activeFarmId: remaining[0]?.id ?? null,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  );
}

export async function restoreFromBackup(payload: BackupPayloadV1): Promise<void> {
  await db.transaction(
    'rw',
    [db.farms, db.blocks, db.assets, db.pipelines, db.photos, db.settings],
    async () => {
      await db.farms.clear();
      await db.blocks.clear();
      await db.assets.clear();
      await db.pipelines.clear();
      await db.photos.clear();

      if (payload.data.farms.length > 0) await db.farms.bulkPut(payload.data.farms);
      if (payload.data.blocks && payload.data.blocks.length > 0) {
        await db.blocks.bulkPut(payload.data.blocks);
      }
      if (payload.data.assets.length > 0) await db.assets.bulkPut(payload.data.assets);
      if (payload.data.pipelines.length > 0) await db.pipelines.bulkPut(payload.data.pipelines);
      if (payload.data.photos.length > 0) await db.photos.bulkPut(payload.data.photos);

      const fallbackActiveId = payload.data.farms[0]?.id ?? null;
      const restoredSettings: AppSettings = payload.data.settings
        ? {
            ...payload.data.settings,
            id: 'default',
            basemap: normalizeBasemap(payload.data.settings.basemap),
            activeFarmId: payload.data.settings.activeFarmId ?? fallbackActiveId,
            updatedAt: new Date().toISOString(),
          }
        : {
            ...DEFAULT_SETTINGS,
            activeFarmId: fallbackActiveId,
            updatedAt: new Date().toISOString(),
          };
      await db.settings.put(restoredSettings);
    }
  );
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.farms, db.blocks, db.assets, db.pipelines, db.photos, db.settings],
    async () => {
      await db.farms.clear();
      await db.blocks.clear();
      await db.assets.clear();
      await db.pipelines.clear();
      await db.photos.clear();
      await db.settings.put({
        ...DEFAULT_SETTINGS,
        updatedAt: new Date().toISOString(),
      });
    }
  );
}
