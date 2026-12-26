# ContractGuard
## API contract integrity and monitoring platform

**Frontend product brief — aligned with the supplied API_DOCUMENTATION.md**

### Product positioning

ContractGuard is a developer SaaS designed to detect APIs that respond successfully at the HTTP layer while violating the expected response structure, business assertions, or latency requirements.

**Product promise:** Know when your API is responding incorrectly, even when it returns HTTP 200.

The intended audience includes backend engineers, frontend engineers, QA engineers, DevOps/SRE practitioners and developers who rely on third-party APIs.

## 1. The problem

A backend deployment may return HTTP 200 while silently breaking its consumers.

Expected response:

```json
{
  "user": {
    "id": 123,
    "name": "Alice",
    "balance": 500
  }
}
```

Observed response after a breaking change:

```json
{
  "user": {
    "id": "123",
    "fullName": "Alice"
  }
}
```

A contract-aware monitoring system should identify the incompatible type at `/user/id`, missing required fields `/user/name` and `/user/balance`, and newly observed `/user/fullName`. The user should be able to distinguish HTTP availability from contract compliance.

This example describes the intended product. The currently supplied API documentation does not expose contract evaluation or check execution results.

## 2. Current implementation and product roadmap

The product owner has provided documentation for a deployed backend. The following table reflects that document; it is not a live verification of the deployment.

| Capability | Documented status |
|---|---|
| User registration and authentication | Available |
| Current user/session retrieval | Available |
| Create monitoring configuration | Available |
| List user's non-archived monitors | Available |
| View an owned monitor | Available |
| Archive a monitor | Available (soft delete) |
| Configure assertion rules during creation | Available as stored configuration |
| Configure interval, timeout, expected status, latency and failure/recovery thresholds | Available as stored configuration |
| Service liveness and database readiness | Available |
| Edit monitor (`PATCH /monitors/:id`) | Available |
| Activate, pause, resume, and manually check monitor | Available |
| Capture, list, inspect, and approve contracts | Available |
| Check history and violation evidence | Available (30-day TTL retention) |
| Incident management and acknowledgement | Available |
| Account and monitor analytics | Available |
| Deployment simulator | Not exposed |
| Password reset, refresh tokens, server pagination/filtering | Not exposed |

New monitors start with lifecycle state `DRAFT` and health `UNKNOWN`. Capturing a baseline contract stores a `DRAFT` version without altering active monitoring; approving a contract runs in a MongoDB transaction, supersedes the previous version, and activates scheduled monitoring.

**Frontend priority:** deliver a polished end-to-end API contract integrity experience covering monitor lifecycle, contract capture/approval, check investigation (highlighting HTTP 200 vs. contract failure), deduplicated incidents, and real analytics.

## 3. Product concepts

- **Monitor:** An owned configuration for a target HTTP endpoint. It includes request settings and the conditions an eventual monitoring worker should check.
- **Lifecycle:** The management state of a monitor: DRAFT, ACTIVE, PAUSED, ARCHIVED. ACTIVE and PAUSED are reserved for future workflows in the current docs.
- **Health:** UNKNOWN, HEALTHY, DEGRADED, or FAILING. Monitor health is separate from lifecycle state and from the health of ContractGuard's own backend.
- **Assertion:** A configured JSON Pointer path, operator and, when appropriate, expected value. Current endpoints store the rule; evaluation is an intended future capability.
- **Contract:** A baseline expected JSON response. Future capability: capture, approval and versioning.
- **Check:** An intended operation measuring HTTP status, latency, contract compliance and assertion results.
- **Incident:** An intended tracked failure with investigation and recovery history.

## 4. Core user experience available now

1. Register or log in to ContractGuard.
2. Confirm the authenticated user and open the application dashboard.
3. Inspect actual monitor totals and lifecycle/health labels returned by the list API.
4. Create a monitor with a name, endpoint URL, GET request, configurable monitoring policies and optional semantic assertions.
5. View the saved configuration, including its DRAFT state and UNKNOWN health.
6. Return to the monitor list, search/filter locally, or archive a monitor.
7. Sign out. Handle expired sessions and backend unavailability gracefully.

This flow must use the real API and persist the created monitor in MongoDB through the backend. A configured interval is a future check policy, not evidence that checks have already started.

## 5. Information architecture for the available API

| View | Purpose |
|---|---|
| Auth | Register, sign in and handle invalid credentials. |
| Overview | Summarize the real inventory, configured drafts and current service connectivity. |
| Monitors | Inspect, search and filter the owned monitor inventory; create and archive monitors. |
| New monitor | Configure the endpoint, monitoring policy and optional assertion rules. |
| Monitor detail | Inspect saved configuration, assertions, lifecycle, health and timestamps. |
| Account | Display the authenticated user's documented profile and sign-out action. |

### Overview dashboard

Use the visual quality and structure of an observability SaaS dashboard, even before real historical metrics exist. The available data supports genuine counts such as total non-archived monitors, draft monitors, monitors without measured health and monitor creation dates when available. Prioritize a high-quality inventory table and a clear create-monitor flow.

If health endpoints are surfaced, label their results explicitly as **ContractGuard service health** and **Database readiness**. They describe the platform, not monitored customer APIs.

Do not show runtime uptime percentages, compliance percentages, response latency charts, incident totals or healthy check histories when the backend does not provide those measurements. An unknown measurement is not zero.

### Create monitor

Provide a clear, well-designed setup form with groups for endpoint details, monitoring policy and assertions. Use GET as the only available HTTP method. Display configuration defaults and enforce the documented limits. Make users aware that saving creates a draft. Advanced policy settings are meaningful configuration even if execution is not available yet.

### Monitor detail

Present name, endpoint, lifecycle, health, creation/update timestamps, request method, configuration, and assertion rules. Display “Not checked yet” when lastCheckedAt is null. Explain that a draft is configured but has not entered scheduled monitoring. Use only supported actions: return to the inventory, copy the endpoint if useful, and archive with confirmation.

## 6. Future flagship experience

When contracts, checks and incident endpoints are added, extend the app with:

- Real uptime, contract compliance and latency metrics, labeled with the relevant sampling windows.
- Baseline capture/approval and version review.
- Check history and a contract investigation view.
- A conspicuous split between HTTP success and contract failure.
- A structured list of violation paths, expected/observed evidence, severity and change classification.
- Incident acknowledgement/recovery and historical context.

This is the defining product direction. It must not appear as functioning live functionality before its API is available. Developer-only design previews can be separate, explicitly labeled as prototypes and never wired into the real workspace as fake data.

## 7. Visual identity

Aim for an original, premium developer SaaS with a sophisticated, technical atmosphere:

- Dark graphite background, layered charcoal surfaces, restrained cool-neutral borders.
- Indigo/violet as the brand accent. Semantic green, amber, rose and neutral gray for readable status labels.
- Inter or comparable sans-serif; monospace for URLs, configuration values, JSON Pointers and identifiers.
- Desktop-first sidebar navigation, compact operational header, structured content areas and responsive mobile layouts.
- Thoughtful forms, subtle focus and hover states, meaningful motion and accessible interactions.
- No exaggerated gradients, fake time-series charts, excessive glass effects, stock imagery or unnecessary decorative controls.

A minimal, original ContractGuard wordmark and icon can give the app a memorable identity.

## 8. Deployment context

According to the supplied backend documentation:

- Production API: `https://cgapi.shouriya.tech/api/v1`
- Production frontend origin: `https://cg.shouriya.tech`
- Local API: `http://localhost:4000/api/v1`

Bearer-token authentication is used. The production CORS allowlist documents the exact production frontend origin. Local browser development needs the local API or an appropriately configured development proxy/origin; simply using the production API from localhost may fail CORS.

The API documentation is authoritative for requests, response shapes, validation and supported actions. It must accompany this brief.

## 9. Assessment readiness

Frigga Cloud's assessment requires a functional MERN application and genuine, documented Code0 development activities. A React frontend integrating today's monitor management APIs is a necessary step, but the intended ContractGuard differentiation cannot be demonstrated end-to-end until actual check execution and contract validation are available.

Do not claim the full monitoring platform is complete based solely on monitor configuration screens. Use the real available functionality and document limitations. Reassess feature readiness when the backend docs are updated.
