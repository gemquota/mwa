# Browser compatibility and runtime capability contract

## Target and boundary

MWA targets modern evergreen browsers, with mobile Chromium on Android as the primary touch-device acceptance target. Desktop Chromium, Firefox and Safari are secondary targets. This is a capability contract, not a promise that every browser/version has been physically tested.

The application must feature-detect browser APIs. User-agent strings are not a reliable capability or security boundary and must not be used to grant privileges.

## Required runtime primitives

- Secure context (isSecureContext).
- IndexedDB for the local workspace/cache layer.
- Web Crypto crypto.subtle for cryptographic browser operations.

If a required primitive is missing, runtime readiness is blocked. The application must not silently substitute insecure storage or pretend cryptographic operations succeeded.

## Optional capabilities and fallbacks

- BroadcastChannel: single-tab fallback; no cross-tab coordination claim.
- ResizeObserver: CSS viewport/layout fallback.
- IntersectionObserver: eager or non-lazy rendering fallback.
- Pointer Events: legacy mouse/touch interaction fallback where implemented.
- Touch input: not required; keyboard, mouse and assistive input remain valid.
- Clipboard write: expose manual-select/copy fallback.
- Service worker: no offline/background-delivery claim.
- Reduced-motion preference: honour the media query when available; its absence is not a failure.

## Runtime assessment

src/compatibility/runtime.ts provides a deterministic assessment function and a browser feature probe. Required failures block readiness; optional failures produce a degraded report. The report is diagnostic only and does not authorize host operations.

## Acceptance matrix

| Environment | Required evidence |
|---|---|
| Android Chrome on physical Moto g57 | navigation, touch/pointer, safe areas, IndexedDB persistence, keyboard fallback, reduced motion |
| Desktop Chromium | keyboard navigation, responsive layout, storage and reload persistence |
| Firefox | navigation, IndexedDB, pointer fallback and core workspace operations |
| Safari | secure context, IndexedDB, storage/reload and touch interaction |
| Private/restricted browsing | explicit storage failure state; no silent data-loss claim |

No physical-device browser matrix is claimed by this source-level pass. Record browser/version, OS/device, test date, viewport, storage mode and exact result for each manual run.

## Security

A runtime report is advisory. It does not establish user identity, host identity, permissions, origin trust or remote-host availability. Browser-local state remains untrusted input at every server boundary.
