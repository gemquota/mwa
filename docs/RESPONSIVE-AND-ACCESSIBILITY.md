# Responsive browser and accessibility acceptance

Pass 10 targets Chrome on mobile and desktop, with graceful degradation where browser capabilities are unavailable.

## Responsive layout rules

- Desktop: persistent navigation rail, adaptive content width and multi-column overview/catalogue.
- Tablet: reduced page gutters, flexible workspace/action toolbars and two-column summary layouts.
- Mobile: off-canvas navigation, compact top bar, single-column forms, two-column overview cards, full-width catalogue controls and scrollable dialogs.
- Very narrow screens: remove nonessential heading decoration and prevent status/auth controls from forcing horizontal overflow.
- Landscape phones: reduce vertical chrome and keep dialogs scrollable within the viewport.
- Safe-area insets are respected for notched devices and bottom gesture regions.

## Touch and keyboard

- Primary navigation and icon controls expose larger targets on coarse-pointer devices.
- Navigation drawer opens/closes with explicit controls, backdrop and Escape key.
- Current navigation item uses `aria-current="page"`; drawer control exposes expanded state.
- Skip-to-content link provides a keyboard path past repeated navigation.
- Visible focus indicators are retained and strengthened.
- Native controls remain keyboard-operable; no hover-only interaction is introduced.

## Accessibility and motion

- System-level `prefers-reduced-motion` is respected, in addition to the explicit device preference from Pass 8.
- Focus indicators are visible.
- Navigation and main content have accessible labels/targets.
- Layout must remain usable at 320 CSS px without horizontal page scrolling.
- Colour contrast and screen-reader announcements still require manual audit on the deployed build.

## Browser capability policy

- Core navigation and read-only shell must not depend on optional browser APIs.
- IndexedDB is feature-detected by the Pass 9 data module and reports an explicit unavailable error.
- Browser-local preferences may fail gracefully if storage is blocked.
- No service worker, background sync or push-notification capability is claimed.
- Supported baseline is current Chrome/Chromium on Android and desktop. Other engines are best-effort until separately tested.

## Verification boundary

The responsive CSS, touch sizing, keyboard drawer dismissal and skip navigation are implemented. CI can verify TypeScript and bundling but cannot prove actual touch ergonomics, viewport fit, screen-reader behavior or visual contrast. Device/browser matrix acceptance remains blocked until real Chrome mobile and desktop checks are recorded.
