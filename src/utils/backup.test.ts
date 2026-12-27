import { describe, expect, it } from 'vitest';
import { createBackupPayload, validateBackupJson } from './backup';

describe('versioned JSON backup & restore validation', () => {
  it('validates a well-formed v1.1 backup payload with farm blocks', () => {
    const payload = createBackupPayload([], [], [], [], [], null);
    const result = validateBackupJson(JSON.stringify(payload));
    expect(result.valid).toBe(true);
    expect(result.payload?.schemaVersion).toBe('1.1');
  });

  it('remains backward-compatible with v1.0 backup files lacking blocks', () => {
    const legacy = {
      app: 'nsn-farm-mapper',
      schemaVersion: '1.0',
      exportedAt: '2026-12-27T00:00:00.000Z',
      crs: 'EPSG:4326',
      data: { farms: [], assets: [], pipelines: [], photos: [], settings: null },
    };
    const result = validateBackupJson(JSON.stringify(legacy));
    expect(result.valid).toBe(true);
  });

  it('rejects invalid JSON, wrong app identifier, and unsupported versions', () => {
    expect(validateBackupJson('not json').valid).toBe(false);
    expect(
      validateBackupJson(JSON.stringify({ app: 'other-app', schemaVersion: '1.1', data: {} })).valid
    ).toBe(false);
    expect(
      validateBackupJson(
        JSON.stringify({ app: 'nsn-farm-mapper', schemaVersion: '9.9', data: {} })
      ).valid
    ).toBe(false);
  });
});
