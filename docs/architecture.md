# ContractGuard Architecture

## System overview

ContractGuard is a two-application MERN-style monorepo:

```text
Browser
  │ HTTPS / JSON / Bearer JWT
  ▼
Vercel-hosted React + Vite frontend
  │ REST requests to /api/v1
  ▼
Nginx TLS reverse proxy
  │ localhost:4000
  ▼
Express + TypeScript backend
  │ Mongoose
  ▼
MongoDB replica set
```

The current product manages authenticated users and monitor configurations. It deliberately does not present scheduled checks, contract validation, incidents, or analytics as implemented functionality.

## Repository layout

```text
backend/
  src/
    app.ts                       Express application assembly
    server.ts                    Production entrypoint and listener
    common/                      Errors, middleware, and request types
    config/                      Environment and MongoDB connection helpers
    engines/                     Pure contract, assertion, and fingerprint logic
    modules/auth/                User model and authentication routes
    modules/monitors/            Monitor model and CRUD/archive routes
  tests/unit/                    Unit tests for pure engines
  scripts/deploy-vps.sh          Ubuntu VPS provisioning and deployment

frontend/
  src/App.tsx                    Router, providers, and route boundaries
  src/components/                Shared layout, brand, and UI primitives
  src/features/auth/             Auth state, forms, account, and guards
  src/features/landing/          Public product landing page
  src/features/monitors/         Monitor list, form, detail, and mutations
  src/features/overview/         Dashboard and platform health panels
  src/lib/api/                   Typed API client, endpoints, and errors
  src/lib/token.ts               In-memory/session-scoped token handling
  vercel.json                    SPA rewrites, headers, and build settings

docs/                            Project architecture, testing, and evidence notes
```

## Backend request flow

1. `server.ts` loads and validates environment variables with Zod.
2. The process connects to MongoDB before listening on `127.0.0.1:4000`.
3. `app.ts` installs JSON parsing, CORS, auth routes, monitor routes, health routes, and the normalized error handler.
4. Protected routes use `authenticate()` to verify an HS256 JWT and attach a validated MongoDB user ID to the request.
5. Route handlers validate request bodies with Zod, scope database queries by `userId`, and return `{ success, data }` envelopes.
6. `errorHandler` converts application errors into stable error codes and includes a request ID.

## Frontend request flow

The frontend uses React Router for navigation and TanStack Query for server state. `AuthContext` restores a tab-scoped session token, validates it through `GET /auth/me`, and clears the token/query cache on an invalid protected session. The API client:

- normalizes the configured API base URL;
- sends JSON and `Authorization: Bearer` headers when needed;
- uses `credentials: 'omit'`;
- converts non-success responses into `ApiError` values; and
- aborts requests when a query is cancelled.

The UI only calls documented endpoints. Monitor data is real backend data; unsupported monitoring features are labeled as future work rather than simulated.

## Data and security boundaries

- User passwords are bcrypt-hashed and never returned.
- JWTs expire after one hour and are kept in memory plus `sessionStorage`, not `localStorage` or cookies.
- Monitor reads and mutations are scoped to the authenticated user.
- MongoDB is bound to localhost on the VPS.
- `/etc/contractguard.env` stores generated deployment credentials and must be preserved between deployments.
- PEM keys, local environment files, dependencies, and build output are ignored by Git.
- Production browser access is restricted by the configured frontend-origin allowlist.

## Deployment topology

`backend/scripts/deploy-vps.sh` provisions Ubuntu, Node.js, MongoDB, Nginx, and Certbot; builds the backend; creates a systemd service; and performs local/public health checks. Nginx terminates TLS and proxies the public API to the backend’s localhost listener. See [`backend/DEPLOYMENT.md`](../backend/DEPLOYMENT.md) for operational instructions.

## Extension points

The existing `engines/` modules are intentionally framework-independent. Future check workers can reuse schema inference, response comparison, assertion evaluation, and incident fingerprinting without coupling those functions to Express or React. New API capabilities should first be added to backend routes and documentation, then exposed through typed frontend endpoint functions and query/mutation hooks.
