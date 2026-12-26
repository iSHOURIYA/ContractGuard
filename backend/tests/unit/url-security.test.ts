import { describe, expect, it } from 'vitest';
import { validateDestination } from '../../src/infrastructure/http/url-security.js';

describe('outbound URL security', () => {
  it('blocks localhost and private IP targets', async () => {
    await expect(validateDestination('http://127.0.0.1')).rejects.toMatchObject({ code: 'SSRF_TARGET_BLOCKED' });
    await expect(validateDestination('http://169.254.169.254')).rejects.toMatchObject({ code: 'SSRF_TARGET_BLOCKED' });
  });

  it('rejects credentials and non-standard ports', async () => {
    await expect(validateDestination('https://user:pass@example.com')).rejects.toMatchObject({ code: 'UNSAFE_TARGET_URL' });
    await expect(validateDestination('https://example.com:8080')).rejects.toMatchObject({ code: 'UNSAFE_TARGET_PORT' });
  });
});
