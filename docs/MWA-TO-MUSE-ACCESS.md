# MWA-to-Muse access contract

## Pass 21 objective

Allow MWA to discover and invoke supported Muse Space capabilities through an authenticated host adapter, with operation IDs, provenance and evidence.

## Host API contract

- `GET /.well-known/mwa-host` returns the `mwa-host/1` descriptor.
- `GET /api/v1/mwa/capabilities` returns the current capability set and revision.
- `POST /api/v1/mwa/operations` accepts a validated delegation envelope and idempotency key.
- `GET /api/v1/mwa/operations/:operationId` returns current state and evidence cursor.
- `GET /api/v1/mwa/operations/:operationId/events` streams sequenced lifecycle/evidence events.
- `POST /api/v1/mwa/operations/:operationId/cancel` requests cancellation; it is not proof that execution stopped.

## Security and lifecycle

Muse host authenticates MWA independently, maps the delegated MWA actor, enforces host-side permissions and revocation, validates scopes and payload, and records audit evidence. The browser never receives host credentials. Callback writes require validated operation identity and source provenance. Unknown outcomes remain unresolved until a fresh observation; execution and verification are separate.

## Source limitations

The Space implementation has action callbacks and agent authority checks, but no deployed MWA host adapter or authenticated external transport is established by those source files. Native Android runtime is also unavailable.

## Decision

**BLOCKED.** MWA host registry UI and the shared protocol client contract are implemented. Muse-side endpoint adapter, authenticated transport and end-to-end tests are not.
