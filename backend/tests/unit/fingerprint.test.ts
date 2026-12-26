import { describe, expect, it } from 'vitest';
import { incidentFingerprint } from '../../src/engines/incidents/fingerprint.js';

describe('incident fingerprints', () => {
  it('normalizes array indexes for equivalent violations', () => {
    const first = incidentFingerprint('monitor', 1, { path: '/users/0/email', code: 'TYPE_CHANGED', severity: 'HIGH', breaking: true, message: 'x' });
    const second = incidentFingerprint('monitor', 1, { path: '/users/5/email', code: 'TYPE_CHANGED', severity: 'HIGH', breaking: true, message: 'x' });
    expect(first).toBe(second);
  });
});
