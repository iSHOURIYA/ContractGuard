import dns from 'node:dns/promises';
import net from 'node:net';
import { AppError } from '../../common/errors/app-error.js';

export interface ValidatedDestination { url: URL; address: string; family: 4 | 6; }
function blockedIpv4(address: string): boolean { const parts = address.split('.').map(Number); if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true; const a = parts[0] ?? -1; const b = parts[1] ?? -1; return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19)) || a >= 224; }
function blockedIpv6(address: string): boolean { const normalized = address.toLowerCase(); return normalized === '::' || normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb') || normalized.startsWith('ff') || normalized.startsWith('::ffff:10.') || normalized.startsWith('::ffff:192.168.') || normalized.startsWith('::ffff:127.'); }
function isBlocked(address: string): boolean { const family = net.isIP(address); return family === 4 ? blockedIpv4(address) : family === 6 ? blockedIpv6(address) : true; }

export async function validateDestination(rawUrl: string): Promise<ValidatedDestination> {
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new AppError(400, 'INVALID_TARGET_URL', 'Monitor URL is invalid'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new AppError(400, 'UNSAFE_TARGET_URL', 'Only credential-free HTTP and HTTPS URLs are allowed');
  if (url.port && !['80', '443'].includes(url.port)) throw new AppError(400, 'UNSAFE_TARGET_PORT', 'Only ports 80 and 443 are allowed');
  const records = await dns.lookup(url.hostname, { all: true, verbatim: true });
  if (records.length === 0 || records.some((record) => isBlocked(record.address))) throw new AppError(400, 'SSRF_TARGET_BLOCKED', 'The target resolves to a private or restricted network');
  const selected = records[0];
  if (!selected || (selected.family !== 4 && selected.family !== 6)) throw new AppError(400, 'UNSAFE_TARGET_URL', 'Target address family is unsupported');
  return { url, address: selected.address, family: selected.family };
}
