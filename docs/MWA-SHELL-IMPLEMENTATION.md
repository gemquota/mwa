# MWA shell implementation

## Scope

First browser-native shell for the primary MWA product. The implementation deliberately starts independently of the Muse-host-only Space SDK.

## Implemented

- React 19 + TypeScript + Vite application entry.
- Responsive dark shell with desktop collapsible sidebar and mobile navigation drawer.
- Navigation groups for Workspace, Manage, Operate and System.
- All existing Muse Space areas plus MWA extensions for Agents, Knowledge, Activity and Administration.
- Overview dashboard with honest disconnected/zero-state indicators.
- Placeholder modules clearly marked as not implemented and not connected.
- Keyboard-visible button semantics, labels for icon controls, mobile scrim and Escape-friendly navigation affordance is a follow-up.

## Files

- `src/main.tsx`
- `src/App.tsx`
- `src/styles.css`
- `index.html`
- `package.json`
- `tsconfig.json`
- `vite.config.ts`

## Validation status

Source was committed to GitHub. No build, typecheck, browser rendering, accessibility audit or device acceptance was run in this environment. Therefore the shell is implemented in source but not yet verified as a deployable build.

## Known follow-ups

- Add route-addressable navigation and persisted route state.
- Add keyboard shortcut/search behaviour rather than decorative affordances.
- Add proper notifications and profile/auth states only when backed by real services.
- Add component and browser tests.
- Replace placeholder sections incrementally with ported functionality.
- Verify mobile layout on actual Android browser dimensions.
