# Files and resources

## Pass 15 browser capabilities

MWA now has an API-backed file catalogue, multipart upload, explicit text preview and provider-issued download links. File listing, upload, preview and download remain disabled until an authenticated API base is configured.

## API contract

- `GET /api/v1/files` → `{ files: FileEntry[] }`
- `POST /api/v1/files` multipart field `file` → created resource metadata
- `GET /api/v1/files/:fileId/preview` → `{ content }`

The server must validate size, media type, path, malware scanning policy, ownership, workspace scope and storage permissions. Download URLs must be short-lived and scoped. Never accept a client-supplied filesystem path as authority. Preview is explicit and must enforce content-type and size limits.

## Remaining gaps

No storage provider, upload backend, virus scanner, file database or host-side file bridge is deployed. This is not a live filesystem browser. Native Space's agent-pushed snapshot model remains a distinct source and must retain its as-of provenance.
