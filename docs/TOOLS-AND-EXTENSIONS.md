# Tools and extensions

## Pass 16 browser capabilities

MWA now has a tool catalogue view, connection state, declared scopes and risk labels, a JSON operation composer and an explicit user confirmation gate before submitting an operation.

## API contract

- `GET /api/v1/tools` → `{ tools: ToolRecord[] }`
- `POST /api/v1/tools/:toolId/operations` with `Idempotency-Key`, `{ payload, confirmed: true }` → `{ operationId, status }`

The API must independently authenticate and authorize the user, validate tool schema and scope, bind the operation to an idempotency key, enforce policy and approval thresholds, audit the exact target and payload digest, and distinguish prepared, approved, executing, succeeded, failed, unknown and independently verified states. Browser confirmation is not server authorization. Tool execution must occur in the owning host/provider, never in the MWA browser.

## Remaining gaps

No live tool registry, MCP server, connector adapter or operation executor is configured. The UI cannot claim connection or execution unless the server returns it. Independent verification remains a separate lifecycle step.
