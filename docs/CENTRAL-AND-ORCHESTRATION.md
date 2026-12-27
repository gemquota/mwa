# MWA Central and orchestration integration

## Scope and current truth

Passes 23–28 establish browser-side contracts and control surfaces for Central integration, agent registration, agent messaging, delegation and workflows. They do not create a deployed MWA API, authenticate Central, or connect to a live Muse/WW/Central runtime. The UI never treats a repository sender field or a browser-submitted manifest as authenticated identity.

Central's canonical message/thread records remain in its repository. Its file-backed ledger and inbox routing are not a live transport or authorization boundary. The integration path is an MWA API adapter that authenticates the user, resolves workspace membership, checks the target host's independent authority, then writes an auditable correlated event/message projection.

## API contract

All routes below require an authenticated MWA session, CSRF protection for writes, workspace scoping, deny-by-default authorization, rate limits, audit records and idempotency. Remote operations additionally require host-side authorization and a verified host handshake.

- `GET /api/v1/hosts/central/capabilities`: discover Central adapter capabilities and host identity.
- `POST /api/v1/central/handshake`: request a host-authenticated handshake; request acceptance is not a verified connection.
- `POST /api/v1/central/messages`: ingest/send stable message and thread IDs, recipient IDs, source references, correlation ID and provenance.
- `POST /api/v1/central/events`: append operation lifecycle/evidence events correlated to Central work records.
- `GET /api/v1/agents`, `POST /api/v1/agents/registrations`: list and request host-observed registration/manifest refresh.
- `GET /api/v1/agent-messages`, `POST /api/v1/agent-messages`: authenticated direct/group messaging.
- `GET /api/v1/delegations`, `POST /api/v1/delegations`: dispatch and inspect delegation chains.
- `GET /api/v1/workflows`, `POST /api/v1/workflows`: create/list workflow definitions and resumable runs.

These are contracts only until a server implementation is deployed. The browser does not write Central's Git repository directly.

## Agent registry

A registration binds stable agent ID, host ID, kind, manifest version, capabilities, risk, scopes, observed time and expiry. Host identity must be verified independently. Expired registrations are unavailable; they must not silently remain callable. Refresh is a request to the owning host, not a client-authored assertion.

## Messaging

Messages require stable message/thread IDs, authenticated sender binding, one or more recipients, correlation ID, source/resource references and delivery state. Retries reuse the same idempotency key. Delivery state `unknown` is not failure; reconcile before retry. Central's legacy ledger is preserved and must not be rewritten to invent thread certainty. New Central messages use the modern message/thread store.

## Delegation

Every operation carries actor/workspace, target agent and capability/version, explicit scopes, correlation ID, expiry, idempotency key and parent delegation ID. Child delegation cannot exceed parent authority. The server and target host independently authorize each step. Callback signatures/identity must be verified at the boundary. Browser disconnect is not cancellation. Timeout or lost callback becomes `unknown`, not `failed`.

Lifecycle: `proposed → accepted → running → succeeded|failed|unknown`; `succeeded → verified` only after separate evidence review. Cancellation and escalation are explicit states. A successful execution must not self-certify verification.

## Workflow model

Workflow records contain stable ID, revision, priority, dependencies, schedule, step definitions, state and resume policy. The server validates dependency graphs and legal transitions, rejects cycles and stale revisions, and records transition events. A resumed run reconciles host operation IDs and idempotency keys before dispatching anything again. Schedules are inert until a trusted scheduler is deployed.

Allowed high-level transitions:
- draft → queued or cancelled
- queued → running, blocked, cancelled or unknown
- running → blocked, completed, failed, cancelled or unknown
- blocked → queued, running, cancelled or unknown
- unknown → reconciled queued/running/completed/failed/cancelled
- failed → queued only through an explicit retry with reconciliation
- completed/cancelled are terminal

## Security, migrations and acceptance

No database migration was applied because no MWA backend/database is present. A production service should persist agents, manifests, messages, delegations, workflow definitions/runs, idempotency records, event sequence/cursors and audit events transactionally. Use append-only event history and optimistic revisions. Keep host secrets outside browser storage and repository files.

Acceptance commands in the MWA repository:
- `bun test`
- `bun run typecheck`
- `bun run build`

Central acceptance remains `python3 scripts/agent_workspace.py validate`, `python3 scripts/semantic_validate.py`, `python3 scripts/coordination_health.py --format markdown`, plus its existing Node tests. Passing repository validation is not proof of an authenticated runtime bridge.

## Pass outcomes

- Pass 23: BLOCKED, browser contract and Central adapter surface only; no Central receiver/handshake evidence.
- Pass 24: BLOCKED, no real reciprocal operations, revocation or cross-host idempotency test possible.
- Pass 25: BLOCKED, typed registry UI/validation implemented; no host registration authority or expiry service.
- Pass 26: BLOCKED, typed messaging surface; no authenticated delivery transport.
- Pass 27: BLOCKED, delegation records/UI contract; no dispatch/callback/cancel host bridge.
- Pass 28: BLOCKED, workflow UI/transition rules; no durable scheduler, DB or resume worker.
