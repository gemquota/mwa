# Native settings and auxiliary parity

## Pass 17 implementation

The MWA shell now includes:
- Help and documentation navigation with direct links to MWA, roadmap and WW source documentation.
- A five-step onboarding checklist stored locally in the current browser. It is a convenience checklist, not a security attestation.
- A notification inbox that reads server-owned notifications and marks items read only after API confirmation.
- A top-bar notification shortcut.

## Notification API contract

- `GET /api/v1/notifications` → `{ notifications: [{ id, title, body, createdAt, readAt, source }] }`
- `POST /api/v1/notifications/:id/read` → `204` or updated notification.

The API must derive the user and workspace from the authenticated session, enforce per-notification access, use idempotent read updates and preserve source/event provenance. Delivery, unread counts and retention remain server-owned.

## Existing settings reused

Pass 8's existing settings implementation remains authoritative for device theme/density/reduced-motion and account notification/agent-approval preferences. No second settings store was introduced.

## Remaining gaps

The native Android settings/onboarding/notification behaviour cannot be compared because native Muse source/runtime is unavailable. Notification API, delivery and push transport are not deployed.
