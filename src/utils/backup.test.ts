import { describe, expect, it } from 'vitest';
import { createBackupPayload, validateBackupJson } from './backup';

describe('versioned JSON backup & restore validation', () => {
  it('validates a well-formed v1.0 backup payload', () => {
    const payload = createBackupPayload([], [], [], [], null);
    const result = validateBackupJson(JSON.stringify(payload));
    expect(result.valid).toBe(true);
    expect(result.payload?.schemaVersion).toBe('1.0');
  });

  it('rejects invalid JSON, wrong app identifier, and unsupported versions', () => {
    expect(validateBackupJson('not json').valid).toBe(false);
    expect(
      validateBackupJson(JSON.stringify({ app: 'other-app', schemaVersion: '1.0', data: {} })).valid
    ).toBe(false);
    expect(
      validateBackupJson(
        JSON.stringify({ app: 'nsn-farm-mapper', schemaVersion: '9.9', data: {} })
      ).valid
    ).toBe(false);
  });
});
