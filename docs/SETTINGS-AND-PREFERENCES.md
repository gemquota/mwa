# Settings and preferences

Pass 8 introduces deliberately scoped preferences. Device presentation must not silently become an account-wide setting, and account controls must not be simulated in browser storage.

## Device-scoped preferences

Stored in the current browser under `mwa.device-preferences.v1`:

- Theme: dark, light or operating-system preference.
- Interface density: comfortable or compact.
- Reduced motion: suppress non-essential transitions and animations.

These settings apply immediately and are not synced to other devices. Clearing browser storage resets them to defaults. Browser storage failure does not prevent the rest of MWA from loading.

## Account-scoped preferences

The authenticated MWA service owns:

- Email notification preference.
- In-app notification preference.
- Default agent approval requirement.
- Reserved nullable default agent ID for integration with the agent registry.

### API contract

- `GET /api/v1/users/me/preferences` returns `{ preferences: AccountPreferences }`.
- `PATCH /api/v1/users/me/preferences` accepts the account preference object and returns the authoritative updated object.

The API must derive the account identity from the authenticated session. It must reject attempts to read or modify another user's preferences, validate supported fields, enforce CSRF protections, and emit an audit event for changes to agent safeguards. The approval preference is a workflow default, not a substitute for target-system authorization or high-risk action policy.

## UI and failure behaviour

- Settings is a first-class navigation destination.
- Device settings remain usable if the account API is unavailable.
- Account preferences are not initialized from fabricated server data.
- Saving account preferences is disabled until the server has returned the current account settings. This prevents a failed read from turning default values into an accidental overwrite.
- Account save feedback is shown only after the server returns success.
- No local fallback claims that notification delivery or agent approval enforcement is active.

## Current implementation status

The browser UI, device persistence, theme/density/reduced-motion application and credentialed account API client are implemented in `src/settings/SettingsManagement.tsx`. The server endpoints, notification delivery, shared cross-device preferences and agent workflow enforcement are not deployed. No runtime integration test is possible until those services exist.
