# Knowledge and memory interfaces

## Pass 14 browser capabilities

MWA now has a knowledge search surface that displays source identity, source URI and observation time for each result. It also reads the server-defined memory retention policy. Search and policy data are never fabricated locally.

## API contract

- `POST /api/v1/knowledge/search` with `{ query, limit }` → `{ results: KnowledgeHit[] }`
- `GET /api/v1/knowledge/memory-policy` → `{ retention, updatedAt }`

Every result must be permission-filtered before it reaches the browser and include stable source provenance. The policy endpoint is read-only in this pass. Memory deletion, correction, retention enforcement and cross-source indexing remain server-owned capabilities, not UI promises.

## Remaining gaps

No knowledge index, memory store, policy engine or API is deployed. The current UI is an authenticated API client contract only. Native Muse memory semantics remain unverified.
