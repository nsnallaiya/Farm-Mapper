import {
  AppSettings,
  AssetRecord,
  BackupPayloadV1,
  DronePhotoRecord,
  FarmBlockRecord,
  FarmRecord,
  PipelineRecord,
} from '../types/models';

export function createBackupPayload(
  farms: FarmRecord[],
  blocks: FarmBlockRecord[],
  assets: AssetRecord[],
  pipelines: PipelineRecord[],
  photos: DronePhotoRecord[],
  settings: AppSettings | null
): BackupPayloadV1 {
  return {
    app: 'nsn-farm-mapper',
    schemaVersion: '1.1',
    exportedAt: new Date().toISOString(),
    crs: 'EPSG:4326',
    data: {
      farms,
      blocks,
      assets,
      pipelines,
      photos,
      settings,
    },
  };
}

export interface BackupValidationResult {
  valid: boolean;
  payload?: BackupPayloadV1;
  error?: string;
}

function hasValidBaseRecord(item: unknown): boolean {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    typeof r.createdAt === 'string' &&
    typeof r.updatedAt === 'string' &&
    typeof r.revision === 'number'
  );
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'File is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'Backup root must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'nsn-farm-mapper') {
    return {
      valid: false,
      error: 'Unrecognized backup app identifier. Expected "nsn-farm-mapper".',
    };
  }

  if (obj.schemaVersion !== '1.0' && obj.schemaVersion !== '1.1') {
    return {
      valid: false,
      error: `Unsupported backup schema version "${String(obj.schemaVersion ?? 'missing')}". Expected "1.0" or "1.1".`,
    };
  }

  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Backup payload is missing the "data" section.' };
  }

  const requiredCollections = ['farms', 'assets', 'pipelines', 'photos'] as const;
  for (const key of requiredCollections) {
    const arr = data[key];
    if (!Array.isArray(arr)) {
      return { valid: false, error: `Backup field "data.${key}" must be an array.` };
    }
    if (!arr.every(hasValidBaseRecord)) {
      return { valid: false, error: `Backup field "data.${key}" contains malformed records.` };
    }
  }

  if (data.blocks !== undefined) {
    if (!Array.isArray(data.blocks) || !data.blocks.every(hasValidBaseRecord)) {
      return { valid: false, error: 'Backup field "data.blocks" contains malformed records.' };
    }
  }

  return {
    valid: true,
    payload: parsed as BackupPayloadV1,
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
