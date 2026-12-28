# MWA — Muse Web App

MWA is the primary web product. It is a browser-native web port of the Muse Space experience, extended with cross-system integrations, orchestration, administration and observability.

## Repository boundaries

- `gemquota/mwa`: primary MWA product. Browser application and MWA-owned services/extensions live here.
- `gemquota/muse`: direct Muse Space implementation copy and shared Space baseline. Keep this repository independent; do not turn it into the MWA product.
- Muse native Android, WW and Central remain separate systems with explicit integration contracts.

## Current implementation

The browser shell includes Muse Space navigation, workspace/settings/chat/agent invocation surfaces, host registration, WW health/runtime and model-only Gemini review, Central/orchestration panels, execution trace and sync protocols, multi-agent DAG planning, integration resilience policies, an MCP server registry, automation definitions and project/milestone/task models.

Pass 43 adds browser-local IndexedDB content workspaces for Ideas, Goals, Feed, Library and Organise, including search, pin/archive, nested folders and local draft CRUD. These drafts are explicitly browser-profile-local, not shared or synced. Pass 44 upgrades the IndexedDB data model to schema v3 with host-qualified record identity, migration preservation, destination-scoped idempotency and conservative conflict handling. Pass 45 adds capability-based browser runtime readiness with required and optional feature checks. Pass 46 hardens host/delegation/event validation, retry and circuit-breaker behaviour, and MCP endpoint/risk policy. Pass 47 bounds retry amplification, validates circuit snapshots and bounds dead-letter/replay metadata. Pass 48 makes production readiness evidence-bound, rejecting pass states without attributable HTTPS evidence tied to a commit.

These are browser clients and local persistence contracts, not deployed backend services. The MWA API/backend, native Muse bridge, Central receiver, MCP transport and credential vault, durable scheduler/retry workers, shared project persistence, WW full-tool/RAB bridge and live reciprocal authentication are not yet deployed or verified. Real browser migration fixtures, backend schema adoption, physical device/browser matrix acceptance, live WW/Central/MCP acceptance, performance/load profiling, independent security review, accessibility acceptance and all production release gates remain open.

Latest MWA CI [run 52200917470](https://github.com/gemquota/mwa/actions/runs/52200917470) passed 79 tests across 15 files (142 assertions), TypeScript typecheck and Vite production build at tested revision `2936262923b6dc4625874c338d2b1c61c6218bef`. This verifies the client code and deterministic contracts, not a real browser database upgrade, physical browser matrix or live host integration.

## Architecture and acceptance contracts

- [Performance, security and reliability hardening](docs/PASS-47-PERFORMANCE-SECURITY-RELIABILITY.md)
- [Final acceptance and release blockers](docs/PASS-48-FINAL-ACCEPTANCE-AND-RELEASE.md)

- [Browser compatibility contract](docs/BROWSER-COMPATIBILITY.md)
- [Integration failure containment](docs/INTEGRATION-FAILURE-CONTAINMENT.md)

- [Canonical data schema v3](docs/CANONICAL-DATA-SCHEMA-V3.md)
- [Muse Space parity implementation](docs/MUSE-SPACE-PARITY-IMPLEMENTATION.md)
- [Pass 43–44 acceptance record](docs/PASS-43-44-ACCEPTANCE.md)
- [Central and orchestration integration](docs/CENTRAL-AND-ORCHESTRATION.md)

## Development

- `bun install`
- `bun run dev`
- `bun test`
- `bun run typecheck`
- `bun run build`

The shell is intentionally independent of the Muse-host-only `@hatch/space-sdk`. Browser-native implementations and delegated host operations are separated behind explicit adapters.
