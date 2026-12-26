import { randomUUID } from 'node:crypto';
import { Types } from 'mongoose';
import { executeGet } from '../../infrastructure/http/executor.js';
import { compareResponse } from '../../engines/contract/compare-schema.js';
import { evaluateAssertions, type Assertion } from '../../engines/assertions/evaluate.js';
import { incidentFingerprint } from '../../engines/incidents/fingerprint.js';
import type { JsonSchema, Violation } from '../../engines/contract/types.js';
import { AppError } from '../../common/errors/app-error.js';
import { MonitorModel, type MonitorDocument } from '../monitors/monitor.model.js';
import { ContractModel } from '../contracts/contract.model.js';
import { CheckModel, type CheckDocument } from './check.model.js';
import { IncidentModel } from '../incidents/incident.model.js';

export interface RunCheckOptions { trigger: 'MANUAL' | 'SCHEDULED'; leaseToken?: string; }

function errorViolation(error: unknown): Violation {
  const appError = error instanceof AppError ? error : new AppError(502, 'NETWORK_ERROR', 'Unable to reach monitored API');
  const code = ['REQUEST_TIMEOUT', 'INVALID_JSON', 'RESPONSE_TOO_LARGE', 'NETWORK_ERROR'].includes(appError.code) ? appError.code : 'NETWORK_ERROR';
  return { path: '', code: code as Violation['code'], severity: 'HIGH', breaking: true, message: appError.message };
}

async function processIncidents(check: CheckDocument, monitor: MonitorDocument, contractVersion: number): Promise<void> {
  const breaking = check.violations.filter((item): item is Violation => typeof item === 'object' && item !== null && 'code' in item && Boolean((item as Violation).breaking));
  if (breaking.length === 0 && check.outcome === 'PASS') {
    await IncidentModel.updateMany({ monitorId: monitor._id, userId: monitor.userId, status: { $in: ['OPEN', 'ACKNOWLEDGED'] } }, { $set: { status: 'RESOLVED', resolvedAt: new Date() } });
    return;
  }
  for (const violation of breaking) {
    const fingerprint = incidentFingerprint(monitor._id.toString(), contractVersion, violation);
    const existing = await IncidentModel.findOne({ monitorId: monitor._id, fingerprint, status: { $in: ['OPEN', 'ACKNOWLEDGED'] } });
    if (existing) {
      existing.checkId = check._id;
      existing.lastSeenAt = check.checkedAt;
      existing.occurrenceCount += 1;
      await existing.save();
    } else {
      await IncidentModel.create({ monitorId: monitor._id, userId: monitor.userId, checkId: check._id, fingerprint, code: violation.code, path: violation.path, status: 'OPEN', message: violation.message, firstSeenAt: check.checkedAt, lastSeenAt: check.checkedAt, occurrenceCount: 1, acknowledgedAt: null, resolvedAt: null });
    }
  }
}

function healthUpdate(monitor: MonitorDocument, outcome: CheckDocument['outcome']): Pick<MonitorDocument, 'health' | 'consecutiveFailures' | 'consecutiveSuccesses'> {
  if (outcome === 'PASS') {
    const successes = monitor.consecutiveSuccesses + 1;
    return { health: successes >= monitor.config.recoveryThreshold ? 'HEALTHY' : monitor.health, consecutiveFailures: 0, consecutiveSuccesses: successes };
  }
  if (outcome === 'WARNING') return { health: 'DEGRADED', consecutiveFailures: 0, consecutiveSuccesses: monitor.consecutiveSuccesses + 1 };
  const failures = monitor.consecutiveFailures + 1;
  return { health: failures >= monitor.config.failureThreshold ? 'FAILING' : 'DEGRADED', consecutiveFailures: failures, consecutiveSuccesses: 0 };
}

export async function runCheck(monitor: MonitorDocument, options: RunCheckOptions): Promise<CheckDocument> {
  if (!monitor.activeContractId) throw new AppError(409, 'NO_APPROVED_CONTRACT', 'Approve a contract before running checks');
  const contract = await ContractModel.findOne({ _id: monitor.activeContractId, monitorId: monitor._id, userId: monitor.userId, status: 'APPROVED' }).lean();
  if (!contract) throw new AppError(409, 'NO_APPROVED_CONTRACT', 'The monitor has no active approved contract');
  const checkedAt = new Date();
  let httpStatus: number | undefined;
  let latencyMs: number | undefined;
  let responseSizeBytes = 0;
  let violations: Violation[] = [];
  let availabilityPassed = false;
  let contractPassed = false;
  let assertionsPassed = false;
  let latencyPassed = false;
  let errorCode: string | undefined;
  let errorMessage: string | undefined;
  try {
    const response = await executeGet(monitor.request.url, monitor.config.timeoutMs);
    httpStatus = response.status; latencyMs = response.latencyMs; responseSizeBytes = response.responseSizeBytes;
    availabilityPassed = response.status === monitor.config.expectedStatusCode;
    if (!availabilityPassed) violations.push({ path: '', code: 'STATUS_MISMATCH', severity: 'HIGH', expected: monitor.config.expectedStatusCode, actual: response.status, breaking: true, message: `Expected HTTP ${monitor.config.expectedStatusCode} but received ${response.status}` });
    const structural = compareResponse(contract.schema as JsonSchema, response.body);
    violations.push(...structural);
    contractPassed = structural.every((violation) => !violation.breaking);
    const assertionResults = evaluateAssertions(response.body, monitor.assertions as Assertion[]);
    assertionsPassed = assertionResults.every((result) => result.passed);
    for (const result of assertionResults.filter((item) => !item.passed)) violations.push({ path: result.assertion.path, code: 'ASSERTION_FAILED', severity: 'HIGH', expected: result.assertion.expected, actual: undefined, breaking: true, message: result.message });
    latencyPassed = response.latencyMs <= monitor.config.latencyThresholdMs;
    if (!latencyPassed) violations.push({ path: '', code: 'LATENCY_EXCEEDED', severity: 'MEDIUM', expected: monitor.config.latencyThresholdMs, actual: response.latencyMs, breaking: false, message: `Latency exceeded ${monitor.config.latencyThresholdMs}ms` });
  } catch (error) {
    const violation = errorViolation(error); violations.push(violation); errorCode = violation.code; errorMessage = violation.message;
  }
  const outcome = errorCode ? 'ERROR' : !availabilityPassed || !contractPassed || !assertionsPassed ? 'FAIL' : !latencyPassed ? 'WARNING' : 'PASS';
  const check = await CheckModel.create({ monitorId: monitor._id, userId: monitor.userId, contractId: contract._id, runId: randomUUID(), outcome, httpStatus, latencyMs, responseSizeBytes, availabilityPassed, contractPassed, assertionsPassed, latencyPassed, violations, errorCode, errorMessage, trigger: options.trigger, checkedAt, expiresAt: new Date(checkedAt.getTime() + 30 * 24 * 60 * 60 * 1000) });
  await processIncidents(check, monitor, contract.version);
  const updateFilter: Record<string, unknown> = { _id: monitor._id };
  if (options.leaseToken) updateFilter.leaseToken = options.leaseToken;
  const health = healthUpdate(monitor, outcome);
  await MonitorModel.updateOne(updateFilter, { $set: { ...health, lastCheckedAt: checkedAt, ...(options.trigger === 'SCHEDULED' ? { nextRunAt: new Date(checkedAt.getTime() + monitor.config.intervalSeconds * 1000), leaseUntil: null, leaseToken: null } : {}) } });
  return check;
}

export function isObjectId(value: string): boolean { return Types.ObjectId.isValid(value); }
