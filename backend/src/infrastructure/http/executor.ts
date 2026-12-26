import { Agent, request } from 'undici';
import type { JsonValue } from '../../engines/contract/types.js';
import { AppError } from '../../common/errors/app-error.js';
import { validateDestination } from './url-security.js';
export interface HttpExecutionResult { status: number; latencyMs: number; responseSizeBytes: number; body: JsonValue; }
const MAX_RESPONSE_BYTES = 256 * 1024;
function isJsonValue(value: unknown): value is JsonValue { if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return true; if (Array.isArray(value)) return value.every(isJsonValue); if (typeof value === 'object') return Object.values(value).every(isJsonValue); return false; }
export async function executeGet(rawUrl: string, timeoutMs: number): Promise<HttpExecutionResult> {
  const destination = await validateDestination(rawUrl); const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const dispatcher = new Agent({ connect: { lookup: (_hostname, options, callback) => { if (options.all) callback(null, [{ address: destination.address, family: destination.family }]); else callback(null, destination.address, destination.family); } } });
  const startedAt = performance.now();
  try {
    const response = await request(destination.url, { method: 'GET', dispatcher, signal: controller.signal, headersTimeout: timeoutMs, bodyTimeout: timeoutMs }); const chunks: Buffer[] = []; let responseSizeBytes = 0;
    for await (const chunk of response.body) { const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); responseSizeBytes += buffer.byteLength; if (responseSizeBytes > MAX_RESPONSE_BYTES) throw new AppError(413, 'RESPONSE_TOO_LARGE', 'Monitored response exceeds the 256 KB limit'); chunks.push(buffer); }
    let body: unknown; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new AppError(502, 'INVALID_JSON', 'Monitored response is not valid JSON'); }
    if (!isJsonValue(body)) throw new AppError(502, 'INVALID_JSON', 'Monitored response contains unsupported JSON values'); return { status: response.statusCode, latencyMs: Math.round(performance.now() - startedAt), responseSizeBytes, body };
  } catch (error) { if (error instanceof AppError) throw error; if ((error as { name?: string }).name === 'AbortError' || (error as { code?: string }).code === 'UND_ERR_ABORTED') throw new AppError(504, 'REQUEST_TIMEOUT', 'Monitored request timed out'); throw new AppError(502, 'NETWORK_ERROR', 'Unable to reach monitored API'); } finally { clearTimeout(timeout); await dispatcher.close(); }
}
