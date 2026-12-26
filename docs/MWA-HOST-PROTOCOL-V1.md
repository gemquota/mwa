# MWA host protocol v1

**Protocol identifier:** `mwa-host/1`

## Purpose

A common, versioned envelope for MWA to discover independent hosts and request scoped operations. It does not merge identities or transfer host authority to MWA.

## Discovery

A host exposes `GET /.well-known/mwa-host` returning:
- protocol identifier, host ID, host kind and version;
- display name and observation timestamp;
- capability descriptors with stable IDs, versions, descriptions, risk and required scopes.

A descriptor is descriptive, not an authorization grant. MWA must validate schema, host identity, URL policy, protocol compatibility and freshness. Redirects and DNS/IP changes must be revalidated to prevent SSRF and rebinding.

## Delegation request

Each operation includes:
- request ID and correlation ID;
- unique idempotency key;
- MWA actor and workspace identity;
- exact host, capability ID and capability version;
- requested scopes, bounded input and expiry.

The target host authenticates the caller independently, checks revocation, actor mapping, workspace policy and scopes, then validates input against its own capability schema.

## Lifecycle

Host receipt states: `accepted`, `running`, `succeeded`, `failed`, `unknown`, `verified`.

- `unknown` is not failure.
- `succeeded` is not verified.
- Only a verifier with independent evidence may emit `verified`.
- Events have stable event IDs and monotonically increasing per-operation sequence numbers.
- Duplicate delivery is deduplicated by event ID; gaps require replay or a fresh snapshot.

## Security

- HTTPS required except explicit loopback HTTP for local development.
- Host credentials are server-side secrets, never browser localStorage or Vite environment values.
- Short-lived, audience-bound, scope-limited delegation credentials; no ambient bearer token forwarding.
- Idempotency, expiry, nonce/replay protection, audit, revocation and rate limits are mandatory.
- MWA and target host both enforce policy. MWA UI confirmation is not target authorization.
- Host adapters must protect against SSRF, DNS rebinding, redirect abuse and credential leakage.

## Compatibility

Unknown required fields, unsupported major versions and unrecognized privileged capability semantics fail closed. Additive optional fields are allowed within the same major version. Capability versions are immutable; breaking changes require a new version.

## Current implementation status

MWA has client-side TypeScript types and validators in `src/integrations/protocol.ts`, with tests in `protocol.test.ts`. This is not yet a deployed SDK, host server or transport.
