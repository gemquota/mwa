# MWA chat functionality

## Scope delivered in Pass 11

The browser-owned chat surface now has distinct main, all-conversation and side-conversation views. It supports conversation search, selecting a thread, loading message history, creating main/side conversations, sending a message with a client-generated idempotency identifier, and creating a branch from a selected thread.

The component is intentionally server-backed. It does not seed demo conversations, claim a message was sent before the API confirms it, or treat a local browser cache as the authoritative chat store.

## API contract expected by the browser

All requests use same-origin or configured `VITE_MWA_API_BASE_URL`, credentialed cookies, JSON and authenticated server-side identity.

- `GET /api/v1/chats` → `{ chats: ChatRecord[] }`
- `POST /api/v1/chats` with `{ kind: "main" | "side", title: string }` → `{ chat: ChatRecord }`
- `GET /api/v1/chats/:chatId/messages` → `{ messages: ChatMessage[] }`
- `POST /api/v1/chats/:chatId/messages` with `{ content, clientMessageId }` → `{ message: ChatMessage }`
- `POST /api/v1/chats/:chatId/branches` with `{ title }` → `{ chat: ChatRecord }`

The server must derive the actor from the authenticated session, authorize workspace membership and chat access on every request, enforce message size/rate limits, persist idempotency keys, and return stable IDs/timestamps. Branch creation must preserve source lineage and workspace scope. Message delivery to Muse/WW peers is a separate host adapter and must expose queued/delivered/failed status rather than silently implying remote delivery.

## Data shapes

`ChatRecord`: `id`, `title`, `kind` (main/side/peer/channel), `updatedAt`, optional `unreadCount` and `host`.

`ChatMessage`: `id`, `role` (user/assistant/agent/system), `content`, `createdAt`, optional delivery status.

## Known gaps

- The MWA API/backend is not deployed or connected. With no API base configured the UI explicitly reports that chat is unavailable.
- The Space source has richer peer sync, linked Muse chat lifecycle, channel adapters, queued outbound messages, history import, reorder and branch lineage. This pass establishes the browser chat workflow, not those host transports.
- No native Muse Android runtime is available for parity testing.
- No browser end-to-end or physical-device test has been performed in this pass.
