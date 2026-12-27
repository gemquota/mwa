# WW, execution evidence and cross-system synchronization

## WW capability contract (verified from source)

WW 0.3.0 exposes an authenticated local FastAPI service using `X-API-Key`:
- `GET /api/v1/health`
- `GET /api/v1/runtime`
- `POST /api/v1/providers/gemini/review` (Gemini Web session, model-only)
- `POST /api/v1/chat/stream` (shared conversation runtime, SSE)
- `POST /tools/execute` (opt-in remote read-only tool allowlist)
- `GET /sessions`, `GET /session/{id}`, `GET /stats`, `GET /api/v1/stats/metering`

Remote direct tool execution is disabled unless `WW_REMOTE_TOOLS_ENABLED=1`; the policy allowlist currently exposes only `read_file` and `list_dir`. Writes, shell, Git mutation, network tools and RAB device/UI actions are not exposed by this remote endpoint. They remain in the local conversation runtime and require WW's device-local approval controller. There is no HTTP approval endpoint. Do not route these privileged operations from MWA.

The SSE chat endpoint can emit text and tool lifecycle events. It is not equivalent to a safe remote privileged-execution API: its approval controller is terminal-local and may block on local input. MWA should not use it to bypass that boundary. Direct read-only tool calls are the supported browser remote surface.

## Execution trace model

Execution events carry stable event/operation IDs, monotonically increasing per-stream sequence, source, actor/workspace, correlation, UTC time, summary and evidence references. Duplicates are ignored; sequence gaps are surfaced for reconciliation. A timeout or missing event produces unknown, not failed. A succeeded execution remains unverified until a separate review references both result evidence and an independent verification record.

MWA's browser WW workspace records local observations of request dispatch, API response and captured output. Those browser traces are diagnostic observations, not signed host events or durable server audit records.

## Multi-agent coordination

A coordination plan is a dependency DAG. Validation rejects duplicate IDs, missing dependencies, self-dependencies and cycles. Parallel waves contain only nodes whose dependencies are complete. Barrier failure blocks dependent work. Aggregate state preserves failed and unknown states; a successful child does not make the overall plan verified.

Conflict handling requires explicit ownership of output paths/resources, revision preconditions and a merge/review barrier. Synthesis is a separate work item that consumes child outputs and evidence references. The browser planner is a planning aid; the server/host must enforce all constraints.

## Gemini via WW

Gemini uses WW's authenticated browser session, not a paid Gemini API key. The MWA client records provider, session/conversation IDs, response time and error class. Quota/metering is read from WW's existing `/api/v1/stats/metering` endpoint when available; it is not a contractual Google quota API and may be absent when telemetry has not been initialized. No cookie or session token enters MWA.

## Central mapping

Central's canonical forward message/thread store is:
- `shared/communications/messages.jsonl`
- `shared/communications/threads.jsonl`

Work, reviews, decisions and events are canonical in `shared/work/items.jsonl`, `shared/work/reviews.jsonl`, `shared/decisions.jsonl`, and `shared/state/events.jsonl`. Legacy `log.jsonl` must not be rewritten to invent thread certainty. Agent IDs in these records remain claims without authenticated runtime identity.

The MWA API adapter contract maps Central message/thread IDs, sender principal, recipient, type, content, source references, provenance and reply_to. It maps work items to MWA workflow/delegation references, reviews to independent verification records, and Central events to sequenced MWA event envelopes. Central currently has no always-on authenticated receiver/queue; repository updates are Git operations and are not live transport.

## Bidirectional synchronization contract

A production sync service must provide:
- subscription identity, scopes and cursor
- at-least-once delivery with stable event IDs
- idempotent receipt and per-source sequence ordering
- explicit acknowledgement only after durable append
- retry with bounded backoff and dead-letter visibility
- cursor checkpoint after successful processing
- reconciliation endpoint for cursor gaps and stale projections
- tombstone/archive propagation and schema-version negotiation
- append-only audit, origin IDs and loop prevention

The browser IndexedDB store is a disposable cache/outbox, not authoritative shared persistence. This pass adds client-side event validation/deduplication/gap detection only; no production sync worker or host subscription service exists.
