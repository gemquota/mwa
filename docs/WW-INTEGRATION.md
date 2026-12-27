# WW integration

## Pass 22 implementation

MWA now provides a WW workspace that can connect to an existing local WW API using its `X-API-Key` header, query:
- `GET /api/v1/health`
- `GET /api/v1/runtime`

It also exposes the existing `POST /api/v1/providers/gemini/review` model-only review route. The API URL and key remain in React component memory and are not written to browser storage. The default URL is loopback port 8081 for same-device use.

## Critical boundary

The Gemini review endpoint bypasses WW's tool-execution loop. It does not grant workspace writes, shell execution, RAB or general tool access. The full WW tool runtime requires local terminal approval. This pass does not bypass or replace that approval mechanism.

## Network requirements

WW's CORS allowlist must include the MWA origin; the documented GitHub Pages origin is already included by default. The browser sends `X-API-Key`; the WW server currently configures credential-free CORS. Keep the API loopback-only or use a private HTTPS tunnel/VPN. Do not expose port 8081 publicly. On Android, allow Chrome's local network access prompt for the trusted MWA origin if required.

## Remaining work

No full MWA-to-WW operation/delegation adapter, remote approval relay, RAB bridge, durable event synchronization or independent verification transport is implemented. No physical Moto g57 browser-to-Termux test was run in this pass.

## Decision

**BLOCKED.** Authenticated health/runtime and model-only Gemini review client are implemented; full-capability WW integration and device acceptance remain outstanding.


## Extended WW capability discovery and execution

The audited WW 0.3.0 runtime exposes `GET /api/v1/runtime`, authenticated with `X-API-Key`. It now advertises `remote_tool_execution_enabled`, the explicit `remote_tools` list (`read_file`, `list_dir`), and a `privileged_operations` boundary describing device-local approval and lack of HTTP approval endpoint.

MWA exposes only those two remote read-only tools through `POST /tools/execute`, and WW must be configured with `WW_REMOTE_TOOLS_ENABLED=1`. Do not expose write, patch, Git mutation, shell, URL fetch, RAB device action or RAB UI action through this browser endpoint. The shared chat stream has tool lifecycle events, but privileged calls can block on WW's local terminal approval controller; MWA must not treat SSE as an approval bypass.

The MWA WW panel now records browser-side observations for health/runtime discovery, read-only tool dispatch/results, Gemini Web review and optional WW-local usage metering. Captured output is evidence of a response, not independent verification or a signed host audit event. Gemini requests use WW's authenticated web session and do not require a paid Gemini API key. No cookies are sent to MWA.

RAB remains reachable only through WW's device-side integration. The RAB task publisher mirrors status best-effort to the local console; it is not an MWA event subscription, and a MacroDroid acknowledgement is not outcome verification.
