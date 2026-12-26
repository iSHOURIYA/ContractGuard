# ContractGuard Testing Guide

## Test layers

### Backend unit tests

The backend has Vitest tests for the pure engines:

- `tests/unit/assertions.test.ts` covers JSON Pointer lookup and typed assertion evaluation.
- `tests/unit/contract.test.ts` covers schema inference, nested response comparison, additive fields, removals, type changes, and depth limits.
- `tests/unit/fingerprint.test.ts` covers stable incident fingerprints when array indexes differ.

These tests do not require MongoDB because they exercise deterministic, database-independent logic.

### Backend static and build checks

Run from `backend/`:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

The production build emits `dist/`, which is intentionally ignored.

### Frontend checks

Run from `frontend/`:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

The build validates strict TypeScript and produces the Vite bundle in `dist/`.

## Manual smoke test

With MongoDB and the backend running:

1. Open the frontend and confirm the public landing page renders.
2. Register a new user with a password of at least eight characters.
3. Confirm the app redirects to the authenticated workspace.
4. Refresh the tab and confirm `/auth/me` restores the session.
5. Create a draft monitor with a valid HTTPS URL and one assertion.
6. Confirm the monitor appears in the list and detail views with `DRAFT` and `UNKNOWN` states.
7. Archive the monitor and confirm it disappears from the normal list.
8. Sign out and confirm protected routes redirect to login.
9. Check `/api/v1/health/live` and `/api/v1/health/ready` through the configured public HTTPS domain.

## Deployment smoke test

After a VPS deployment, verify:

```bash
sudo systemctl status contractguard
sudo systemctl status nginx
curl --fail https://cg.shouriya.tech/api/v1/health/live
curl --fail https://cg.shouriya.tech/api/v1/health/ready
```

Do not remove `/etc/contractguard.env`. Reusing that file preserves the generated MongoDB credentials and JWT secret across deployments.

## Current coverage boundaries

The repository does not currently include browser automation or integration tests backed by a disposable MongoDB instance. The following areas therefore require manual verification or future tests:

- full register/login flows against MongoDB;
- CORS preflight and denied-origin behavior;
- monitor ownership across multiple users;
- deployment provisioning and Certbot renewal;
- Nginx/systemd behavior;
- future scheduled checks, contracts, incidents, and analytics.

When adding a feature, prefer a pure unit test first, then add an API or browser test when the feature crosses a process or persistence boundary.
