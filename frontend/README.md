# ContractGuard Frontend

React + TypeScript + Vite frontend for **ContractGuard**, aligned strictly with the documented backend API in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) and product direction in [ABOUT_PROJECT.md](./ABOUT_PROJECT.md).

## Tech stack

- **React 19**, **Vite 6**, strict **TypeScript**
- **React Router 7**
- **TanStack Query 5** for server state
- **Tailwind CSS v4** + accessible **Radix UI** primitives (`dialog`, `select`, `label`)
- **React Hook Form** + **Zod** validation
- **Lucide React** icons, **Inter** & **JetBrains Mono** typography

## Local setup

1. Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

2. Set `VITE_API_BASE_URL` (must include `/api/v1`, no trailing slash):
   - Local backend: `VITE_API_BASE_URL=http://localhost:4000/api/v1`
   - Production backend (from `https://cg.shouriya.tech`): `VITE_API_BASE_URL=https://cgapi.shouriya.tech/api/v1`
   - Optional narrowly scoped Vite dev proxy:
     ```env
     VITE_API_BASE_URL=/api/v1
     VITE_DEV_PROXY_TARGET=http://localhost:4000
     ```

3. Install dependencies and start the dev server:

   ```bash
   npm install
   npm run dev
   ```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run typecheck` | Run strict TypeScript check (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across `src/` |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Serve the production build locally |

## Deploying to Vercel

This project ships with [vercel.json](./vercel.json) (Vite build, SPA rewrites for React Router deep links, security headers, and immutable `/assets/*` caching) and [.vercelignore](./.vercelignore) (excludes local `.env*`, `Resume.pdf`, and workspace notes from CLI uploads).

1. Import the repository into Vercel. If the frontend lives inside a monorepo, set **Root Directory** to `frontend`.
2. Confirm build settings (auto-detected from `vercel.json`):
   - **Framework Preset:** Vite
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add the production environment variable in **Project Settings → Environment Variables**:
   - `VITE_API_BASE_URL` = `https://cgapi.shouriya.tech/api/v1`
   - *(The client also falls back to `https://cgapi.shouriya.tech/api/v1` in production builds if omitted, and `http://localhost:4000/api/v1` in dev.)*
4. Attach the custom domain **`cg.shouriya.tech`** in **Project Settings → Domains**.
   - **Important CORS note:** The production backend only allows browser requests from `https://cg.shouriya.tech`. Default `*.vercel.app` preview URLs will receive `403 CORS_ORIGIN_DENIED` unless added to the backend CORS allowlist.

## Feature-to-endpoint mapping

Only the exact documented endpoints are called. No cookie credentials are sent; protected requests use `Authorization: Bearer <token>`.

| View / Action | Method & Path | Notes |
|---|---|---|
| Landing page (`/`) | `GET /health/live`, `GET /health/ready` | Public overview, API summary, ownership (Shouriya Tayal), and optional live backend status pill |
| Register | `POST /auth/register` | Stores JWT & user (`id`), handles `400` and `409 EMAIL_ALREADY_REGISTERED` |
| Sign in | `POST /auth/login` | Stores JWT & user (`id`), handles `401 INVALID_CREDENTIALS` |
| Session validation & Account | `GET /auth/me` | Validates session on load/refresh; read-only profile display |
| Overview KPIs (`/dashboard`) & Monitors list | `GET /monitors` | Unpaginated newest-first array excluding archived monitors; local search/filter/sort only |
| Overview & Monitor analytics | `GET /analytics/overview`, `GET /monitors/:id/analytics` | Executed checks, availability %, contract compliance %, avg/p95 latency, open incidents |
| Create draft monitor | `POST /monitors` | Exact payload with `GET`, policy thresholds, and typed JSON Pointer assertions |
| Monitor detail | `GET /monitors/:id` | Uses URL-encoded MongoDB `_id`; tabs for Overview/Policy, Contracts, Checks, and Incidents |
| Edit monitor | `PATCH /monitors/:id` | Shared form updating name, description, request URL, nested config, and assertions |
| Monitor lifecycle & manual check | `POST /monitors/:id/{activate,pause,resume,check}` | Activate/resume/check require an approved contract |
| Archive monitor | `DELETE /monitors/:id` | Confirmation dialog; waits for backend success before refreshing queries |
| Contracts | `POST /monitors/:id/contracts/capture`, `GET /monitors/:id/contracts`, `GET /contracts/:id`, `POST /contracts/:id/approve` | Capture draft JSON schema, inspect versions, approve in transaction to activate monitor |
| Check history & investigation | `GET /monitors/:id/checks?limit=50`, `GET /checks/:id` | Highlights silent HTTP 200 contract breaks and violation evidence |
| Incidents | `GET /incidents`, `GET /monitors/:id/incidents`, `GET /incidents/:id`, `POST /incidents/:id/acknowledge` | Deduplicated failure tracking and acknowledgement workflow |
| API liveness status | `GET /health/live` | Explicitly labeled as ContractGuard backend process status |
| DB readiness status | `GET /health/ready` | Explicitly labeled as MongoDB readiness (`503` shows unavailable state) |

## Session & security strategy

- The Bearer JWT is held in React state (`AuthContext`) and mirrored to tab-scoped `sessionStorage` so browser refreshes can restore and revalidate the session via `GET /auth/me` while staying cleared on tab close, logout, and `401`.
- Tokens are never stored in `localStorage`, cookies, URLs, or console logs.
- On protected-request `401`, the token and entire TanStack Query cache are cleared before redirecting to `/login` with a session-ended notice.
- `credentials: 'omit'` is enforced on all `fetch` calls.
- Internal fields (`leaseToken`, `leaseUntil`, `userId`) are intentionally omitted from the main UI.

## Known current API limitations

The frontend intentionally avoids fake data, simulated logs, or inactive controls for unimplemented backend features:

- Monitor edits (`PATCH /monitors/:id`), pause, resume, and manual checks
- Scheduled check execution, check history, and latency/uptime/compliance charts
- Contract capture, approval, versioning, and violation evidence views
- Incident lifecycle management and analytics
- Password reset, token refresh endpoints, and server-side pagination/filtering
