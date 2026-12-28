# Passes 43–44 acceptance record

## Pass 43 — Muse Space parity gaps

The verified shared Space baseline includes seven top-level content kinds and a unified folder tree. MWA already had dedicated Spaces and Chat workspaces but Ideas, Goals, Feed, Library and Organise routed to placeholders. These are now functional browser-local content workspaces backed by IndexedDB, with explicit local-only labels and no false remote-sync claims.

Acceptance still outstanding: native Android source/runtime parity audit, live Muse inventory/agent callback, real feed provider, connector operations, cross-device persistence, and physical mobile/desktop accessibility tests.

## Pass 44 — architecture/data model corrections

The old local record key could collide when different hosts reused an entity ID. IndexedDB schema v3 introduces deterministic ownership/host/kind identity, tombstones distinct from archive, richer provenance and delivery states, a composite workspace-scoped outbox key, migration preservation and conservative conflict handling.

Acceptance still outstanding: real browser upgrade from v1 IndexedDB fixtures, backend schema/migration coordination, server-side transactional outbox, cross-host conflict resolution and backup/restore rehearsal.
