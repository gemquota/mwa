# Muse Space parity implementation (Pass 43)

## Scope

The native Android Muse repository/runtime was not available. The verified baseline is the shared Muse Space implementation in `gemquota/muse/client/src`. This pass targets the highest-value browser-native content/organization gap visible in MWA: ideas, goals, feed topics/items, Library references and unified nested-folder organization.

## Implemented

- `src/parity/SpaceContentWorkspace.tsx`: functional Ideas, Goals, Library, Feed and Organise routes.
- `src/parity/spaceContent.ts`: content validation, normalization, pinned/recent ordering, text filtering, archive filtering and nested-folder cycle detection.
- Browser-profile-scoped IndexedDB drafts with explicit local-only provenance. Content is not represented as synced or shared.
- Create/edit metadata operations: create content, source URL, goal due date, pin/unpin, move between folders, archive/restore and delete.
- Nested folder creation and folder filtering; the organiser searches across the supported content kinds.
- Existing MWA Spaces and Chats continue to use their separate authenticated API workspaces.

## Deliberate delegation / gaps

The following Space capabilities remain host-delegated or blocked: full agent chat, real Muse inventory sync, live feed search/refresh, external connector operations, peer-Muse delivery, chat history import, platform Space launch, file snapshot refresh and agent dispatch. The browser does not fabricate these capabilities.

The local browser profile is not an authenticated account or workspace identity. Local drafts are not synced, backed up or visible on another device. Shared persistence requires the authenticated MWA service and a host adapter.

## Acceptance

- Pure model tests cover content validation, folder-cycle/missing-parent detection, filtering, archive handling and pinned ordering.
- MWA CI must pass unit tests, typecheck and production build.
- Physical Chrome mobile/desktop acceptance and live Muse host parity remain separate release gates.
