# Muse-to-MWA parity acceptance plan

## Pass 18 verification result

This pass performs a source-grounded matrix review and establishes repeatable acceptance gates. It does not claim complete parity: the native Android Muse source/runtime is unavailable, and several MWA server/provider dependencies remain absent.

## Automated browser checks

Run from `gemquota/mwa`:
- `bun test`
- `bun run typecheck`
- `bun run build`

The current unit suite covers the SSE event parser and MWA host protocol validation. These tests validate parsing and client contract guards, not remote service behaviour.

## Manual acceptance matrix

| Journey | Expected evidence | Current disposition |
|---|---|---|
| Sign-in/session | Server session, cookie flags, 401/403 tests | Blocked: no auth backend |
| Workspace/Space | CRUD, membership isolation, refresh | Blocked: no MWA API |
| Main/side chat | Create, send, history, branch, pin/archive/delete | UI/contracts only |
| Full Muse agent | Host spawn, streamed events, cancellation receipt | UI/contracts only |
| Knowledge | Permission-filtered search with source provenance | UI/contracts only |
| Files | Upload, preview, scoped download, malware scan | UI/contracts only |
| Tools | Scope validation, approval, host execution, independent verification | UI/contracts only |
| Settings | Device preferences and server account preference round-trip | Device side implemented; account API absent |
| Notifications | List/read lifecycle and delivery | UI/contracts only |
| Muse host bridge | Discovery, handshake, delegation and audit | Contract only |
| WW | Authenticated health/runtime and Gemini review | Browser connector implemented; device acceptance pending |
| Central | Authenticated event exchange and sync | Blocked: no live bridge |

## Security acceptance requirements

- Every API derives the principal from a server-validated session or host credential.
- Workspace scope and remote host scope are independently checked.
- Browser confirmation never substitutes for target authorization.
- Mutations use idempotency keys and append-only audit evidence.
- Unknown outcomes remain unknown until fresh evidence resolves them.
- Execution success and independent verification remain distinct.
- Host discovery rejects insecure remote HTTP, untrusted origins and unsafe redirects.
- Secrets never enter Vite variables, URLs, localStorage or logs.

## Native Muse disposition

Native-only claims remain **unverified**, not absent. Required evidence includes onboarding, notification delivery, background work, permissions, Android intents/share sheet, file access, media/voice, accessibility and lifecycle behaviour. No source/runtime was available to run these comparisons.

## Exit

Pass 18 is **BLOCKED** pending native source/runtime, MWA backend and provider-backed end-to-end tests. The matrix is a useful audit baseline, not a substitute for acceptance evidence.
