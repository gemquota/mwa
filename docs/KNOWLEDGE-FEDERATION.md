# Federated knowledge contract

The browser-side contract in `src/knowledge/federatedSearch.ts` normalizes Muse, MWA, WW and Central results. Each source is workspace-scoped, explicitly enabled and freshness-bounded. Remote endpoints require HTTPS except localhost development endpoints.

A result is eligible only when its source is enabled for the requested workspace, the record belongs to that workspace and the authenticated actor is in the record's allowed-actor set. Freshness is derived from `observedAt` and the source's `maxAgeSeconds`; stale results remain visible and are labelled rather than silently discarded. Results carry a source/record citation envelope. Citation identity must match the record identity.

This module is a deterministic policy/normalization layer, not a search transport. A server adapter must authenticate each source independently, enforce source ACLs before returning content, preserve original provenance, sign or otherwise protect evidence, and return observed/indexed timestamps. Browser filtering is defense in depth, never an authorization boundary. No cross-system search endpoint is deployed by this change.
