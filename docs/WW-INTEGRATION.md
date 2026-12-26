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
