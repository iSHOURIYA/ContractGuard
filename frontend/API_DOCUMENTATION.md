# ContractGuard Backend API

Frontend integration reference for the currently deployed backend.

## Environments

| Environment | Base URL |
|---|---|
| Production | `https://cgapi.shouriya.tech/api/v1` |
| Local development | `http://localhost:4000/api/v1` |

Frontend origin:

```text
https://cg.shouriya.tech
```

## Common request rules

JSON requests must include:

```http
Content-Type: application/json
```

Protected endpoints require:

```http
Authorization: Bearer <token>
```

JWT tokens expire after one hour. On `401`, clear the token and redirect to login.

IDs are MongoDB ObjectId strings. Dates are ISO-8601 strings. Monitor lists are ordered newest first.

## CORS

The production API allows browser requests from `https://cg.shouriya.tech`.

Allowed methods:

```text
GET, POST, PATCH, DELETE, OPTIONS
```

Allowed headers:

```text
Authorization, Content-Type, X-Request-Id
```

The API uses bearer tokens and does not require cookie credentials.

## Response format

Successful response:

```json
{
  "success": true,
  "data": {}
}
```

Error response:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid monitor configuration",
    "details": []
  },
  "requestId": "optional-request-id"
}
```

`details` is present for validation errors.

## HTTP status codes

| Status | Meaning |
|---:|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successful CORS preflight |
| 400 | Invalid request body or ID |
| 401 | Missing, invalid, or expired JWT; invalid credentials |
| 403 | CORS origin denied |
| 404 | Resource or route not found |
| 409 | Email already registered |
| 500 | Unexpected backend error |
| 503 | MongoDB is unavailable |

---

# Authentication API

## Register

```http
POST /auth/register
```

### Request

```json
{
  "name": "Shouriya Tayal",
  "email": "shouriya@example.com",
  "password": "StrongPassword123!"
}
```

| Field | Required | Rules |
|---|---:|---|
| `name` | Yes | Trimmed string, 1–100 characters |
| `email` | Yes | Valid email, maximum 320 characters |
| `password` | Yes | 8–72 characters |

### Success — `201`

```json
{
  "success": true,
  "data": {
    "token": "eyJ...",
    "user": {
      "id": "6b2f65708c4ca6bf0a7fcd97",
      "name": "Shouriya Tayal",
      "email": "shouriya@example.com"
    }
  }
}
```

The password is never returned.

Errors: `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_REGISTERED`.

## Login

```http
POST /auth/login
```

### Request

```json
{
  "email": "shouriya@example.com",
  "password": "StrongPassword123!"
}
```

### Success — `200`

The response has the same shape as registration. Errors are `400 VALIDATION_ERROR` or `401 INVALID_CREDENTIALS`.

## Current user

```http
GET /auth/me
Authorization: Bearer <token>
```

### Success — `200`

```json
{
  "success": true,
  "data": {
    "id": "6b2f65708c4ca6bf0a7fcd97",
    "name": "Shouriya Tayal",
    "email": "shouriya@example.com",
    "createdAt": "2026-12-26T06:57:52.701Z"
  }
}
```

---

# Monitor API

All monitor endpoints require authentication. Every query is scoped to the authenticated user.

## Monitor states

| State | Meaning |
|---|---|
| `DRAFT` | Created but not activated for monitoring |
| `ACTIVE` | Actively monitored with an approved contract |
| `PAUSED` | Monitoring paused; scheduling leases cleared |
| `ARCHIVED` | Soft-deleted and excluded from normal lists |

## Monitor health values

```text
UNKNOWN, HEALTHY, DEGRADED, FAILING
```

New monitors start as `DRAFT` and `UNKNOWN`.

## Create monitor

```http
POST /monitors
Authorization: Bearer <token>
Content-Type: application/json
```

### Request

```json
{
  "name": "Payment API",
  "description": "Production payment endpoint",
  "request": {
    "url": "https://api.example.com/payments/health",
    "method": "GET"
  },
  "config": {
    "intervalSeconds": 60,
    "timeoutMs": 5000,
    "latencyThresholdMs": 1500,
    "expectedStatusCode": 200,
    "failureThreshold": 2,
    "recoveryThreshold": 2
  },
  "assertions": [
    {
      "id": "success-is-true",
      "path": "/success",
      "operator": "EQUALS",
      "expected": true
    }
  ]
}
```

Required fields:

| Field | Rules |
|---|---|
| `name` | Trimmed string, 1–150 characters |
| `request.url` | Valid URL |
| `request.method` | Currently only `GET` |

Optional `description` is limited to 1000 characters. `assertions` accepts a maximum of 50 entries.

### Configuration defaults

| Field | Default | Rules |
|---|---:|---|
| `intervalSeconds` | 60 | Integer, 30–86400 |
| `timeoutMs` | 5000 | Integer, 100–120000 |
| `latencyThresholdMs` | 1500 | Integer, 1–120000 |
| `expectedStatusCode` | 200 | Integer, 100–599 |
| `failureThreshold` | 2 | Integer, 1–100 |
| `recoveryThreshold` | 2 | Integer, 1–100 |

### Assertion operators

```text
EXISTS
EQUALS
NOT_EQUALS
GREATER_THAN
LESS_THAN
GREATER_THAN_OR_EQUAL
LESS_THAN_OR_EQUAL
CONTAINS
IN
```

Assertion paths use JSON Pointer syntax, for example `/success`, `/user/name`, or `/users/0/email`.

### Success — `201`

```json
{
  "success": true,
  "data": {
    "_id": "6b2f6600516dcb82c136b9dc",
    "userId": "6b2f65708c4ca6bf0a7fcd97",
    "name": "Payment API",
    "request": {
      "url": "https://api.example.com/payments/health",
      "method": "GET"
    },
    "config": {
      "intervalSeconds": 60,
      "timeoutMs": 5000,
      "latencyThresholdMs": 1500,
      "expectedStatusCode": 200,
      "failureThreshold": 2,
      "recoveryThreshold": 2
    },
    "assertions": [],
    "activeContractId": null,
    "state": "DRAFT",
    "health": "UNKNOWN",
    "consecutiveFailures": 0,
    "consecutiveSuccesses": 0,
    "lastCheckedAt": null,
    "nextRunAt": null,
    "leaseUntil": null,
    "leaseToken": null,
    "createdAt": "2026-12-26T06:57:52.864Z",
    "updatedAt": "2026-12-26T06:57:52.864Z"
  }
}
```

## List monitors

```http
GET /monitors
Authorization: Bearer <token>
```

Returns `200` with a `data` array. Archived monitors are excluded. Pagination and filtering are not implemented yet.

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b2f6600516dcb82c136b9dc",
      "userId": "6b2f65708c4ca6bf0a7fcd97",
      "name": "Payment API",
      "state": "DRAFT",
      "health": "UNKNOWN"
    }
  ]
}
```

## Get monitor

```http
GET /monitors/:id
Authorization: Bearer <token>
```

Responses: `200`, `400 INVALID_ID`, or `404 MONITOR_NOT_FOUND`.

Archived monitors can still be fetched directly by ID if owned by the user.

## Archive monitor

```http
DELETE /monitors/:id
Authorization: Bearer <token>
```

This is a soft delete. The monitor remains in MongoDB, changes to `ARCHIVED`, and scheduling fields are cleared.

Responses: `200`, `400 INVALID_ID`, or `404 MONITOR_NOT_FOUND`.

## Monitor lifecycle

```http
PATCH /monitors/:id
POST  /monitors/:id/activate
POST  /monitors/:id/pause
POST  /monitors/:id/resume
POST  /monitors/:id/check
```

All require authentication. `PATCH` accepts any non-empty subset of the create fields and merges nested `config` values with the existing configuration.

`POST /monitors/:id/activate` and `POST /monitors/:id/resume` require an approved contract and set `state` to `ACTIVE`.

`POST /monitors/:id/pause` sets `state` to `PAUSED` and clears scheduling leases.

`POST /monitors/:id/check` runs a synchronous manual check and returns `201` with the persisted check result. It requires an approved contract.

---

# Contract API

## Capture a contract candidate

```http
POST /monitors/:id/contracts/capture
Authorization: Bearer <token>
```

The backend safely executes the monitor's GET request, requires the expected HTTP status, infers a JSON schema, and stores a `DRAFT` contract. Capturing never changes the active contract automatically.

## List contracts

```http
GET /monitors/:id/contracts
Authorization: Bearer <token>
```

Returns all contract versions for the owned monitor, newest first.

## Get contract

```http
GET /contracts/:id
Authorization: Bearer <token>
```

## Approve contract

```http
POST /contracts/:id/approve
Authorization: Bearer <token>
```

Approval runs in a MongoDB transaction. The selected draft becomes `APPROVED`, the previous approved version becomes `SUPERSEDED`, and the monitor becomes `ACTIVE` with `nextRunAt` set immediately.

---

# Check history API

## List monitor checks

```http
GET /monitors/:id/checks?limit=50
Authorization: Bearer <token>
```

`limit` defaults to 50 and is capped at 100. Check records are retained for 30 days through a MongoDB TTL index.

## Get check

```http
GET /checks/:id
Authorization: Bearer <token>
```

Check outcomes are `PASS`, `WARNING`, `FAIL`, or `ERROR`.

```json
{
  "success": true,
  "data": {
    "runId": "uuid",
    "outcome": "FAIL",
    "httpStatus": 200,
    "latencyMs": 142,
    "responseSizeBytes": 284,
    "availabilityPassed": true,
    "contractPassed": false,
    "assertionsPassed": true,
    "latencyPassed": true,
    "violations": [],
    "trigger": "MANUAL",
    "checkedAt": "2026-12-27T08:00:00.000Z"
  }
}
```

Raw response bodies are never stored.

---

# Incident API

## List incidents

```http
GET /incidents
GET /monitors/:id/incidents
GET /incidents/:id
Authorization: Bearer <token>
```

## Acknowledge incident

```http
POST /incidents/:id/acknowledge
Authorization: Bearer <token>
```

Incident statuses are `OPEN`, `ACKNOWLEDGED`, and `RESOLVED`. Repeated failures with the same monitor, contract version, violation code, and normalized path are deduplicated.

---

# Analytics API

## Account overview

```http
GET /analytics/overview
Authorization: Bearer <token>
```

## Monitor analytics

```http
GET /monitors/:id/analytics
Authorization: Bearer <token>
```

The response includes executed checks, sampled availability percentage, contract compliance percentage, average latency, p95 latency, and account-level open incident count where applicable.

---

# Health API

## Liveness

```http
GET /health/live
```

Returns `200` when the Node.js process is running. It does not require MongoDB.

```json
{
  "success": true,
  "data": { "status": "alive" }
}
```

## Readiness

```http
GET /health/ready
```

Returns `200` when MongoDB is connected and `503` when it is unavailable.

```json
{
  "success": true,
  "data": { "status": "ready" }
}
```

---

# Frontend integration flow

1. Register or login (`POST /auth/register`, `POST /auth/login`).
2. Store the returned Bearer JWT in frontend application state (tab-scoped `sessionStorage` for refresh restoration).
3. Send `Authorization: Bearer <token>` on protected requests.
4. Call `GET /auth/me` on application startup to validate the session.
5. Call `GET /monitors`, `GET /analytics/overview`, and `GET /incidents` to populate the dashboard.
6. Call `POST /monitors` to create a draft monitor, or `PATCH /monitors/:id` to update configuration.
7. Capture a baseline schema with `POST /monitors/:id/contracts/capture` and approve it with `POST /contracts/:id/approve` (activates the monitor).
8. Use `POST /monitors/:id/pause`, `POST /monitors/:id/resume`, `POST /monitors/:id/activate`, and `POST /monitors/:id/check` for lifecycle control and manual checks.
9. Inspect check history via `GET /monitors/:id/checks?limit=50` and `GET /checks/:id`, and acknowledge incidents via `POST /incidents/:id/acknowledge`.
10. Call `DELETE /monitors/:id` to archive a monitor.
11. On protected-request `401`, clear the token and query cache and redirect to login.
12. On `503`, show a temporary backend-unavailable state.

## Minimal TypeScript client

```ts
const API_BASE_URL = 'https://cgapi.shouriya.tech/api/v1';

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const body = await response.json() as {
    success: boolean;
    data?: T;
    error?: { code: string; message: string };
  };

  if (!response.ok || !body.success) {
    throw new Error(body.error?.message ?? `Request failed with ${response.status}`);
  }
  return body.data as T;
}
```

## Current product limitations

Not currently exposed:

- Deployment simulator APIs
- Password reset or refresh tokens
- Pagination
