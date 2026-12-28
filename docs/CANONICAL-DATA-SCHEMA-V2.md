# Canonical data schema v2 (superseded)

This document records the intermediate v2 design. The current implementation is IndexedDB schema version 3 and is specified in [CANONICAL-DATA-SCHEMA-V3.md](CANONICAL-DATA-SCHEMA-V3.md). Do not use this file as the current migration contract.

The v2 design introduced host-qualified record keys, provenance/origin and tombstone metadata, plus a separate records store to preserve the v1 key-path data. Version 3 subsequently added destination-qualified outbox idempotency and migration of outbox destination metadata.
