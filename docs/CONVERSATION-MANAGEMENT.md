# Conversation management

## Pass 13 browser capabilities

The MWA chat workspace now exposes server-backed pin/unpin, archive/unarchive, permanent deletion with a browser confirmation, archived filtering, pinned-first sorting and message-level branching. Whole-thread branching and message send/history remain from Pass 11.

## API contract

- `PATCH /api/v1/chats/:chatId` with `{ pinned?: boolean, archived?: boolean }` → `{ chat: ChatRecord }`
- `DELETE /api/v1/chats/:chatId` → `204`
- `POST /api/v1/chats/:chatId/messages/:messageId/branches` with `{ title }` → `{ chat: ChatRecord }`

The server must derive identity from the session, enforce workspace and per-chat authorization, audit destructive changes, preserve branch source-message lineage, and make retries safe. Deletion policy must explicitly define retention, legal hold and cascading behaviour. The browser does not optimistically claim success.

## Remaining gaps

The MWA API is not deployed. The source Space supports richer link lifecycle, peer sync, import and drawer ordering; these require authenticated host transport and are not represented as completed. No native Muse or browser E2E acceptance has been performed.
