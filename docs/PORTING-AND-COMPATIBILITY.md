# MWA porting and compatibility contract

## Source and target

- Source baseline: `gemquota/muse`, the direct Muse Space implementation copy.
- Product target: `gemquota/mwa`, the primary browser application.
- The source repository remains independent. MWA may port or adapt source modules, but must not make MWA-specific product changes in the source copy.

## Porting classes

| Class | Meaning | Implementation rule |
|---|---|---|
| Browser-native | Capability can run in a normal browser | Implement directly in MWA with accessible browser UI and server API |
| Shared contract | Capability is data/workflow logic shared across surfaces | Preserve stable IDs, schemas, event semantics and lifecycle invariants |
| Host-delegated | Requires Muse Android, Space host, WW, provider or OS privilege | Invoke an authenticated adapter; show dispatch, acknowledgement, evidence and verification |
| MWA extension | New cross-system or administration capability | Implement in MWA without forcing it into the shared Space baseline |
| Accepted limitation | Cannot be reproduced in browser and no authorized host adapter exists | Expose the limitation explicitly; never simulate success |

## Source audit anchors

- Client entry and shell: `client/src/main.tsx`, `client/src/App.tsx`, `client/src/drawer.tsx`, `client/src/layout.tsx`.
- Functional surfaces: `client/src/chat.tsx`, `sections.tsx`, `files.tsx`, `work.tsx`, `tiles.tsx`, `tree.tsx`.
- Server contracts: `server/src/actions.ts`, `schema.ts`, `connector-operations.ts`, `integration.ts`, `connector-operations.ts`.
- Runtime constraints: `INTEGRATION-RUNTIME.md`, `CONNECTOR-OPERATIONS.md`, `IN-OUT-CAPABILITIES.md`.

## Porting constraints

1. Do not import the Muse-host-only `@hatch/space-sdk` into the browser product build. It is a private host dependency and ordinary external CI cannot validate it.
2. Port UI and domain behaviour in separable modules; replace host action macros with typed MWA API clients.
3. Keep the seven Space content kinds and stable entity identity compatible unless an explicit schema migration is approved.
4. Preserve folder hierarchy, pin/archive state, ordering, tile sizing and navigation state.
5. Preserve chat branching, peer identity, delivery status and source provenance.
6. Preserve task dispatch/executor/verification separation. Executor success is not verified completion.
7. Preserve connector proposal digest, approval binding, lease, execution and independent verification.
8. Preserve durable inbox/outbox, idempotency, retry and dead-letter semantics when transport is added.
9. Treat files as snapshots unless a connected host explicitly exposes a live file API.
10. Keep MWA-only orchestration and administration extensions in `gemquota/mwa`.

## Compatibility test layers

- Schema compatibility: fixtures round-trip between Space and MWA representations.
- Contract tests: request/response schemas, stable IDs, state transitions and error semantics.
- Component tests: navigation, folders, chat states, work lifecycle and connector approval.
- Adapter tests: auth scope, idempotency, timeout reconciliation, retries and revocation.
- End-to-end tests: real connected host, evidence capture and independent outcome verification.

## Current status

The initial MWA shell exists. No feature parity is claimed yet. The native Android application source and a live Muse host runtime were not available during this pass, so native-only behaviour remains unverified.
