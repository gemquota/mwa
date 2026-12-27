# Administration and capability governance

`src/admin/capabilityPolicy.ts` provides a deterministic decision model for workspace/principal/host/capability/risk-scoped grants. It rejects missing identity, absent host authorization, missing/mismatched grants, revocation, invalid/future grant timestamps and expiry. Privileged capabilities require host-local or per-operation approval evidence. Audit envelopes require actor, action, target, timestamp, correlation ID and at least one before/after snapshot.

MWA administrator status is not host authority. Every target host remains the final authorization authority and can deny, revoke or expire its own grants. Production must persist immutable audit records server-side, authenticate administrators, enforce separation of duties, protect secrets in a vault, and expose revocation/diagnostic operations through authenticated APIs. This change adds a policy evaluator, not a privileged remote control plane.
