# Validation and release gates

`src/release/readiness.ts` defines mandatory gates for CI, authentication/authorization, durable persistence and backup/restore, Muse/WW/Central host round trips, security/privacy, performance, reliability, desktop/Android device acceptance, accessibility, monitoring/alerting and rollback rehearsal. A required gate cannot pass on status alone: it must include an HTTPS evidence URI, capture timestamp, accountable operator, environment and a 40–64 character commit SHA. Malformed gate definitions and duplicate IDs fail closed. The client assessor records a decision; it is not an evidence store or deployment authorization service.

## Required commands

```sh
bun install --frozen-lockfile
bun test
bun run typecheck
bun run build
```

A passing browser CI run is not production acceptance. It does not prove live API authorization, durable storage, source federation, native Muse integration, WW device approval, Central runtime, backup restore, accessibility on physical devices, performance under load, or rollback. Record the exact commit, workflow run, test totals, environment, operator, timestamps and evidence links for every gate.

## Deployment runbook

1. Confirm all required readiness gates are PASS with durable evidence.
2. Freeze the release commit and verify the working tree/branch is clean.
3. Review environment variable names and provider origins; never commit secrets.
4. Take and verify a database backup; rehearse restore in a non-production environment.
5. Apply reviewed, reversible migrations.
6. Deploy the immutable build artifact and record its digest.
7. Run authenticated smoke tests for login, workspace isolation, knowledge provenance, host discovery and read-only operations.
8. Verify monitoring, error reporting, audit ingestion and alert delivery.
9. Keep the previous release available; rollback on authorization, data-integrity, audit or critical availability regression.
10. After rollback, reconcile queued events and inspect dead-letter records before re-enabling automation.

No deployment target, database, secret store, monitoring backend, migration runner or rollback mechanism is configured in this repository. This runbook is a release contract, not a claim that deployment occurred.
