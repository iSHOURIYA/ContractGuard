# ContractGuard Technical Review and Code0 Experience

## Disclosure and attribution

The initial ContractGuard implementation was assisted by **OpenCode**. **Code0 was installed but did not function correctly in the development environment.** The current repository and session contain no reproducible Code0 transcript, response, error log, screenshot, commit, or test artifact. Accordingly, this document records no specific Code0 error beyond that stated installation outcome and does not attribute any implementation, review, test, or commit to Code0.

The five engineering reviews below were performed by **OpenCode** during this repository review. Findings are based on the checked-out source, the uncommitted working-tree additions present at review time, Git history, and commands recorded below. No application code was modified during this review; only this document was created or updated.

## Review snapshot

- Repository: `ContractGuard`
- Branch: `main`
- HEAD during review: `c05bb1c feat: configure frontend Vercel deployment`
- Remote tracking state: `main` matched `origin/main` before the review changes.
- Working tree at final review snapshot: uncommitted backend execution additions in `backend/src/infrastructure/`, `backend/src/modules/analytics/`, `backend/src/modules/checks/`, `backend/src/modules/contracts/`, and `backend/src/modules/incidents/`; route/engine/server/API-documentation changes; dependency/type changes; new URL-security tests; and the `docs/` directory.
- Git history reviewed: 14 commits from `2026-12-26`, covering the backend foundation, deployment automation, CORS/HTTPS, API documentation, frontend, and Vercel deployment.

## Activity 1 — Repository architecture and cross-file dependencies

### Objective and investigation

Map the backend, frontend, persistence, deployment, and documentation boundaries; verify which modules are actually reachable from the application entrypoint; and compare the frontend API surface with the backend route registration.

### Relevant files and functions

- `backend/src/server.ts` — `start()` loads configuration, connects MongoDB, and binds to `127.0.0.1`.
- `backend/src/app.ts` — `createApp()` installs JSON parsing, CORS, auth routes, monitor routes, health routes, and the error handler.
- `backend/src/modules/auth/auth.routes.ts` — register, login, and current-user routes.
- `backend/src/modules/monitors/monitor.routes.ts` — create, list, inspect, and archive routes.
- `backend/src/infrastructure/http/executor.ts` — outbound GET execution.
- `backend/src/modules/checks/check-runner.ts` — check orchestration, currently exported but not route- or scheduler-connected.
- `frontend/src/App.tsx` — route tree and providers.
- `frontend/src/lib/api/endpoints.ts` — frontend’s callable backend endpoints.
- `backend/package.json`, `frontend/package.json` — independent build/test/lint boundaries.

### Concrete findings

1. The repository is a monorepo with independently buildable `backend/` and `frontend/` applications. The backend uses Express, Mongoose, Zod, JWT, and bcrypt; the frontend uses React/Vite, React Router, TanStack Query, and typed API helpers.
2. `app.ts` now registers contract, check, incident, and analytics routers in addition to auth, monitors, and health. `server.ts` starts the scheduler after the HTTP listener is created.
3. The frontend endpoint map still exposes only auth, monitor CRUD/archive, and health. The new backend contract/check/incident/analytics routes are not integrated into the frontend UI yet.
4. The execution dependency chain is reachable: contract capture calls the HTTP executor and schema inference; manual monitor checks and the scheduler call `runCheck()`; check execution calls response comparison, assertions, incident processing, and monitor health updates.
5. Deployment is split correctly at the process boundary: Nginx/Certbot terminate public HTTPS, Node listens on localhost, and MongoDB is intended to remain local. `/etc/contractguard.env` is an operational secret store and must survive redeployments.

### Independent verification

- Enumerated all tracked source files with `git ls-files` and `find backend/src frontend/src`.
- Read `app.ts`, `server.ts`, `monitor.routes.ts`, `frontend/src/lib/api/endpoints.ts`, and `frontend/src/App.tsx`.
- Searched the source for route registration, scheduler, worker, lease, check, and incident references.
- Ran backend typecheck/build and frontend typecheck/lint/build successfully.

### Changes made

No application changes were made. The review result is documented here only.

### Actual test results and final outcome

- Backend: `npm test` — **11 tests passed**; `npm run typecheck` — **passed**; `npm run build` — **passed**.
- Frontend: `npm run typecheck` — **passed**; `npm run lint` — **passed**; `npm run build` — **passed**.

**Outcome:** The current configuration-management architecture is internally understandable and builds cleanly. The contract/check/incident execution architecture is present as an unintegrated slice, not an end-to-end feature.

## Activity 2 — Contract inference and comparison engine edge cases

### Objective and investigation

Review schema inference, response comparison, assertion evaluation, and incident fingerprinting for type safety, path handling, heterogeneous data, limits, and deterministic behavior.

### Relevant files and functions

- `backend/src/engines/contract/infer-schema.ts` — `inferSchema()` and `mergeSchemas()`.
- `backend/src/engines/contract/compare-schema.ts` — `compareResponse()`, recursive object/array comparison, and JSON Pointer escaping.
- `backend/src/engines/contract/types.ts` — `JsonValue`, `JsonSchema`, `Violation`, and `CheckOutcome`.
- `backend/src/engines/assertions/evaluate.ts` — JSON Pointer lookup and all assertion operators.
- `backend/src/engines/incidents/fingerprint.ts` — normalized SHA-256 incident identity.
- `backend/tests/unit/contract.test.ts`, `assertions.test.ts`, and `fingerprint.test.ts`.

### Concrete findings

1. `inferSchema()` recursively infers object properties as required, preserves `additionalProperties: true`, emits `{}` for empty arrays, and throws beyond the configured maximum depth (default 32).
2. Heterogeneous array values are represented as `items.anyOf`. The current `compareResponse()` recursively evaluates each candidate and selects the candidate with the fewest violations, which fixes the earlier type-only behavior.
3. Object comparison reports missing required fields, type changes, and observed fields absent from `properties`. `additionalProperties: false` now marks an observed extra field as a breaking, medium-severity violation. A schema containing an unconstrained `{}` candidate in `anyOf` can still match any value because it produces no violations.
4. The declared `ARRAY_ITEM_MISMATCH` violation code is not emitted by the comparison implementation. Array item paths are compared recursively, but the result is expressed through nested violation codes.
5. There is no support in the comparison engine for JSON Schema constraints such as numeric ranges, string formats, enums, or nullability beyond the inferred primitive type.
6. Assertion equality and `IN`/array `CONTAINS` use JavaScript strict equality. Structurally equal object values are not deep-compared. This is predictable but should be documented as a semantic limitation if object-valued assertions are allowed later.
7. JSON Pointer escaping for `~1` and `~0` is implemented, and array indexes are handled numerically. `incidentFingerprint()` normalizes numeric path segments to `*`, making equivalent array-item violations share an identity.

### Independent verification

- Existing unit suite passed: **11 tests passed** across four test files, including nested `anyOf`, escaped JSON Pointer paths, heterogeneous arrays, and outbound URL security.
- Ran a direct TypeScript check of heterogeneous inference and comparison. `inferSchema({ items: [1, 'x'] })` produced an `anyOf` number/string item schema; comparing `{ items: [true] }` produced a breaking `TYPE_CHANGED` violation at `/items/0`.
- Existing depth-limit, nested type-change, required-field removal, additive-field, assertion, and array-index fingerprint tests passed.
- Typecheck/build passed for the backend containing the new execution imports.

### Changes made

No application changes were made.

### Actual test results and final outcome

**Outcome:** The core engine is deterministic for the covered primitive/nested cases and has useful safety limits. It is not a complete JSON Schema validator. The most important follow-up tests are unconstrained `anyOf` candidates, object-valued assertions, null/empty-array baselines, and violation-limit behavior.

## Activity 3 — Monitoring execution, scheduler, and concurrency correctness

### Objective and investigation

Determine what monitoring execution exists, whether checks can be scheduled, and whether leases, health transitions, incident processing, and persistence are safe under retries or concurrent workers.

### Relevant files and functions

- `backend/src/modules/checks/check-runner.ts` — `runCheck()`, `processIncidents()`, `healthUpdate()`, and `errorViolation()`.
- `backend/src/infrastructure/http/executor.ts` — `executeGet()`.
- `backend/src/modules/checks/check.model.ts` — check persistence and 30-day TTL.
- `backend/src/modules/monitors/monitor.model.ts` — `nextRunAt`, `leaseUntil`, and `leaseToken` fields/indexes.
- `backend/src/modules/monitors/monitor.routes.ts` — archive clears scheduling/lease fields.
- `backend/src/app.ts` and `backend/src/server.ts` — route and process registration.

### Concrete findings

1. `startScheduler()` runs a five-second tick with an in-process concurrency cap of five. It atomically claims due `ACTIVE` monitors with `findOneAndUpdate`, writes a random lease token for 120 seconds, and invokes `runCheck()` with that token.
2. The MongoDB claim is a sound foundation for multi-process coordination because the claim predicate and lease write are one atomic update. The in-process `running` counter is only local to one Node process; the database lease is the cross-process guard.
3. A stale lease token is not rejected before outbound work. `runCheck()` creates the Check document and processes incidents before its conditional monitor update. If a request runs past the 120-second lease and another worker claims the monitor, the old check/incident side effects can still exist while the monitor update is skipped; the update result is not checked.
4. Check creation, incident processing, and monitor health update are separate writes with no transaction or compensating strategy. A failure between them can leave a check without its incident or a monitor without the corresponding health transition.
5. `processIncidents()` resolves every open or acknowledged incident for the monitor after any PASS, rather than resolving only incidents represented by prior fingerprints. That is a broad state transition and should be verified against the intended incident policy.
6. A WARNING increments consecutive successes and resets consecutive failures. This may be an intentional degraded-but-recovering policy, but it means latency-only warnings contribute toward the recovery threshold and should be explicitly specified.
7. The scheduler returns a stop function, but `server.ts` does not retain or invoke it on shutdown signals. The process will terminate with the runtime, but graceful drain and shutdown behavior are not implemented.
8. Checks expire after 30 days through a MongoDB TTL index. Incidents retain a required `checkId`, so expired checks can leave historical incident references without a check document.

### Independent verification

- Inspected `scheduler.ts`, `server.ts`, and the monitor lease index; confirmed a five-second scheduler, five-task cap, 120-second lease, and atomic claim path.
- Read the complete `runCheck()` flow and monitor lease fields.
- Confirmed backend tests contain no check-runner, scheduler, lease, or incident lifecycle tests.
- Backend typecheck/build passed, but compilation does not prove concurrency correctness.

### Changes made

No application changes were made.

### Actual test results and final outcome

**Outcome:** Scheduled and manual execution are now wired and compile, with an atomic lease claim and concurrency cap. Stale-worker side effects, transaction boundaries, incident deduplication races, and graceful scheduler shutdown remain unverified and prevent a full production-correctness claim.

## Activity 4 — Authentication, authorization, input validation, and SSRF security

### Objective and investigation

Review identity verification, ownership scoping, input constraints, browser-origin controls, outbound request safety, secret defaults, and response handling.

### Relevant files and functions

- `backend/src/modules/auth/auth.routes.ts` — register/login/me, bcrypt hashing, JWT issuance.
- `backend/src/common/middleware/authenticate.ts` — Bearer extraction, HS256 verification, ObjectId validation.
- `backend/src/config/env.ts` — environment schema and defaults.
- `backend/src/common/middleware/cors.ts` — origin allowlist and preflight behavior.
- `backend/src/modules/monitors/monitor.routes.ts` — Zod monitor and assertion validation plus user scoping.
- `backend/src/modules/contracts/contract.routes.ts` — owned contract capture/list/detail/approval routes.
- `backend/src/modules/checks/check.routes.ts` — owned check list/detail routes.
- `backend/src/modules/incidents/incident.routes.ts` — owned incident list/detail/acknowledgement routes.
- `backend/src/infrastructure/http/url-security.ts` — URL parsing, DNS resolution, and blocked-network checks.
- `backend/src/infrastructure/http/executor.ts` — pinned DNS lookup, timeout, response-size, and JSON handling.
- `frontend/src/lib/api/client.ts` and `frontend/src/lib/token.ts` — bearer requests and session storage behavior.

### Concrete findings

1. Authentication uses bcrypt password hashes and HS256 JWTs with a one-hour expiration. The middleware restricts algorithms and requires a string `sub` that is a valid MongoDB ObjectId.
2. Authorization is correctly applied to current-user and monitor queries through `userId` filters. Monitor detail and archive operations are ownership-scoped.
3. Zod limits credentials, monitor names/descriptions, URLs, assertion count, JSON Pointer syntax, HTTP method, timeouts, status codes, and thresholds. The monitor-create URL validation is syntactic; outbound execution performs the stronger SSRF validation later.
4. CORS allows only configured exact origins, handles preflight, and frontend fetches explicitly omit cookies. The server binds to localhost for the reverse-proxy topology.
5. `validateDestination()` rejects non-HTTP(S) schemes, embedded credentials, non-80/443 ports, and DNS results in private/restricted ranges. `executeGet()` pins the selected DNS address through an Undici lookup, applies timeout/headers/body limits, caps the response at 256 KB, and requires valid JSON.
6. The blocked IPv6 logic does not comprehensively cover IPv4-mapped private ranges. It explicitly covers mapped `10.*`, `192.168.*`, and `127.*`, but not mapped `172.16/12`, `169.254/16`, or `100.64/10`. This is a concrete SSRF hardening gap if the resolver returns mapped addresses.
7. `loadEnv()` supplies a known development JWT secret by default and does not reject that default when `NODE_ENV=production`. Deployment generates a strong secret, but a production process started with a missing `JWT_SECRET` can otherwise accept tokens signed with a public value. Production configuration should fail closed.
8. The executor performs DNS validation and uses a pinned address, reducing DNS-rebinding risk for the initial request. It is now reachable through contract capture and manual/scheduled checks, so SSRF controls are on a live application path rather than only an isolated utility.

### Independent verification

- Direct calls to `validateDestination()` rejected `http://127.0.0.1`, `http://10.0.0.1`, credential-bearing URLs, and port `8080` with the expected safety errors.
- Read auth, CORS, monitor validation, executor, and token-storage implementations.
- Searched for committed private keys, API keys, and real environment values; none were found in the reviewed source. PEM files and local/build artifacts are ignored.
- Backend/frontend typecheck and build checks passed; the existing backend unit suite passed.

### Changes made

No application changes were made.

### Actual test results and final outcome

**Outcome:** The implemented auth and ownership controls are reasonable for the current API, and the outbound executor has meaningful SSRF defenses. Production secret fail-closed behavior and complete IPv4-mapped IPv6 filtering should be addressed before treating the security review as closed. The newly exposed capture/check paths should receive route-level security tests.

## Activity 5 — Database consistency, incident lifecycle, and test coverage

### Objective and investigation

Review Mongoose models, indexes, retention, cross-document transitions, incident lifecycle operations, and the completeness of automated tests relative to the new execution code.

### Relevant files and functions

- `backend/src/modules/auth/user.model.ts` — unique email index and password selection behavior.
- `backend/src/modules/monitors/monitor.model.ts` — monitor ownership, lifecycle, health, scheduling, and lease fields/indexes.
- `backend/src/modules/contracts/contract.model.ts` — version uniqueness and approval status model.
- `backend/src/modules/checks/check.model.ts` — outcome, run ID uniqueness, monitor/time indexes, and TTL.
- `backend/src/modules/incidents/incident.model.ts` — status, fingerprint, occurrence fields, and partial unique index.
- `backend/src/modules/checks/check-runner.ts` — cross-model write sequence and incident transitions.
- `backend/tests/unit/*.test.ts` — current automated coverage.

### Concrete findings

1. User email uniqueness, contract version uniqueness per monitor, check run ID uniqueness, monitor query indexes, check retention, and active-incident fingerprint uniqueness are represented as database indexes.
2. Contract capture/list/detail/approval, check list/detail, incident list/detail/acknowledgement, monitor manual check, and analytics overview routes are now registered. There is still no explicit manual incident-resolution endpoint; resolution is automatic on a passing check.
3. The partial active-incident uniqueness rule supports reopening a resolved fingerprint, but `processIncidents()` uses a read-then-create sequence. Concurrent identical failures can race between `findOne()` and `create()` and surface a duplicate-key error instead of atomically incrementing one incident.
4. Incident resolution is coupled to a PASS check and currently resolves all active incidents for the monitor. Acknowledgement exists, but manual resolution and a narrower fingerprint-specific recovery operation do not.
5. The check TTL can remove a check referenced by an incident. This may be acceptable as a retention policy, but the reference behavior and incident evidence retention are not documented as a consistency contract.
6. The backend suite has eleven tests across four files. It now covers pure engines and two URL-security cases, including recent nested `anyOf` and JSON Pointer tests. There are still no tests for authentication routes, ownership boundaries, CORS, environment validation, HTTP execution, check outcomes, leases, incident deduplication, transactions, TTL behavior, analytics, or MongoDB indexes. The frontend has typecheck/lint/build checks but no component or browser test suite.
7. A direct `npx tsx` probe initially failed because top-level await was used with the tool’s CommonJS eval mode; rerunning with an async IIFE succeeded. This is a tooling invocation detail, not an application failure, and is recorded to avoid overstating the first probe.

### Independent verification

- Read all current Mongoose model files, route files, scheduler, and `check-runner.ts`.
- Inspected route registration and confirmed contract, check, incident, and analytics routers are now registered.
- Ran the backend unit suite: **11 passed** across four files.
- Ran backend typecheck/build: **passed**.
- Ran frontend typecheck/lint/build: **passed**.
- Ran direct URL-security probes with expected rejection results.
- Reviewed Git history and current worktree state; the execution additions were uncommitted at review time.

### Changes made

No application changes were made. This review document is the only intended review artifact.

### Actual test results and final outcome

**Outcome:** The data model and route surface now provide a credible first execution slice, including contract approval, manual/scheduled checks, check history, incident acknowledgement, and analytics. Transactional boundaries around check/incident/health writes, concurrency-safe incident deduplication, retention semantics, and integration tests remain incomplete. The repository should not claim fully hardened production monitoring yet.

## Review conclusion

ContractGuard has a clear configuration-management slice and now includes a routed contract/check/incident execution slice with a scheduler, SSRF-aware HTTP execution, and analytics. The strongest assessment claim supported by this review is: **authenticated monitor configuration, contract capture/approval, manual and scheduled checks, check history, incident acknowledgement, and basic analytics are implemented and build-verified; concurrency hardening, transactional guarantees, route/integration coverage, and some security edge cases remain incomplete.**
