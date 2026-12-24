# MWA — Muse Web App

MWA is the primary web product. It is a browser-native web port of the Muse Space experience, extended with cross-system integrations, orchestration, administration and observability.

## Repository boundaries

- `gemquota/mwa`: primary MWA product. Browser application and MWA-owned services/extensions live here.
- `gemquota/muse`: direct Muse Space implementation copy and shared Space baseline. Keep this repository independent; do not turn it into the MWA product.
- Muse native Android, WW and Central remain separate systems with explicit integration contracts.

## Current implementation

This repository starts with the MWA application shell. It does not yet claim feature parity, authentication, live Space data, or connected integrations.

## Development

- `bun install`
- `bun run dev`
- `bun run typecheck`
- `bun run build`

The shell is intentionally independent of the Muse-host-only `@hatch/space-sdk`. Browser-native implementations and delegated host operations will be added behind explicit adapters.
