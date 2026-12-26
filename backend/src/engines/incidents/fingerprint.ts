import { createHash } from 'node:crypto';
import type { Violation } from '../contract/types.js';

export function incidentFingerprint(monitorId: string, contractVersion: number, violation: Violation): string {
  const normalizedPath = violation.path.replace(/\/\d+(?=\/|$)/g, '/*');
  return createHash('sha256').update([monitorId, contractVersion, violation.code, normalizedPath].join('|')).digest('hex');
}
