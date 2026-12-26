# Muse-to-MWA access contract

## Pass 20 objective

Expose selected MWA capabilities inside Muse without embedding a second copy of the MWA application.

## Proposed flow

1. Muse presents an MWA entry point in the appropriate Space/native surface.
2. User opens MWA through a first-party browser/deep-link handoff.
3. MWA establishes its own session using authorization code + PKCE.
4. A short-lived, single-use handoff nonce binds the launch context and prevents replay.
5. MWA maps the authenticated user to an existing workspace membership; no automatic membership or role grant.
6. Context is passed as a bounded reference (Space/chat/task IDs and provenance), not copied secrets or ambient credentials.
7. Any operation back into Muse is separately delegated to the Muse host and authorized there.

## Required endpoints/contracts

- MWA authorization entry point and PKCE callback.
- One-time handoff exchange with audience, expiry and nonce validation.
- Workspace membership resolution and explicit consent for context sharing.
- Audit event for launch, context disclosure and remote operation.

## Native limitation

The native Muse Android source/runtime is unavailable. No native menu item, deep link, Android intent or embedded browser integration is claimed implemented. MWA authentication backend and handoff service are also absent.

## Decision

**BLOCKED.** The flow and trust boundary are specified. Native integration and live identity exchange await the actual native source/runtime and deployed MWA identity service.
