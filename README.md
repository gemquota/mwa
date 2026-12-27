# MWA — Muse Web App

MWA is the primary web product. It is a browser-native web port of the Muse Space experience, extended with cross-system integrations, orchestration, administration and observability.

## Repository boundaries

- `gemquota/mwa`: primary MWA product. Browser application and MWA-owned services/extensions live here.
- `gemquota/muse`: direct Muse Space implementation copy and shared Space baseline. Keep this repository independent; do not turn it into the MWA product.
- Muse native Android, WW and Central remain separate systems with explicit integration contracts.

## Current implementation

The browser shell includes Muse Space navigation, workspace/settings/chat/agent invocation surfaces, host registration, WW health/runtime and model-only Gemini review, Central/orchestration panels, execution trace and sync protocols, multi-agent DAG planning, integration resilience policies, an MCP server registry, automation definitions and project/milestone/task models. Connectors, Work and Projects expose local draft workspaces. These are UI clients and contracts, not durable services. The MWA API/backend, native Muse bridge, Central receiver, MCP transport and credential vault, durable scheduler/retry workers, shared project persistence, WW full-tool/RAB bridge and live reciprocal authentication are not yet deployed or verified.

See [Central and orchestration integration](docs/CENTRAL-AND-ORCHESTRATION.md) for endpoint contracts, security boundaries and acceptance gaps.

## Development

- `bun install`
- `bun run dev`
- `bun run typecheck`
- `bun run build`

The shell is intentionally independent of the Muse-host-only `@hatch/space-sdk`. Browser-native implementations and delegated host operations will be added behind explicit adapters.
