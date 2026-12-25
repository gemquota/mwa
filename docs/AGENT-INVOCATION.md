# MWA Muse agent invocation

## Behaviour ported from Muse Space

The shared Space server action `startChatAbout` is the source contract: it verifies agent authority, creates a chat seeded with source context, creates a pending assistant message and work item, then calls the full agent via the host task executor. The agent returns its answer through the `appendAgentReply` callback. The action explicitly describes chat as full-agent, not a fast/model selection.

MWA therefore invokes the Muse host agent. It does not run an LLM in the browser, invent a local fallback, or claim access to native tools.

## Browser API contract

All endpoints require an authenticated MWA session and independent Muse-host authorization.

- `POST /api/v1/agents/muse/invocations`
  - Headers: `Idempotency-Key`, credentialed session.
  - Body: `{ prompt, context: { chatId? }, executionMode: "full-agent" }`
  - Response: `{ invocationId, chatId, status }`
- `GET /api/v1/agents/muse/invocations/:id/events`
  - Credentialed SSE stream with `data: JSON` frames.
  - Event types: `status`, `tool.started`, `tool.completed`, `output`, `completed`, `failed`.
  - Tool names and summaries must be filtered by the host's disclosure policy. Do not expose secrets, raw credentials, or unauthorized arguments.
- `POST /api/v1/agents/muse/invocations/:id/cancel`
  - Requests host cancellation. A browser abort only stops observation; it does not prove the remote task stopped.

The server must bind invocation, chat and actor IDs from the authenticated session; enforce workspace and host scopes; verify current Muse agent authority; deduplicate idempotency keys; append immutable audit events; and preserve source/context provenance. Tool execution stays on the owning host and each tool performs its own permission check. MWA's general login does not grant host or tool authority.

## Client behaviour

The Agents page accepts an instruction and optional existing chat context, creates a host-tracked invocation, consumes an SSE event stream, displays status/tool events/output, and distinguishes host-reported completion/failure from stream loss. A stream ending without a terminal event is ambiguous and is reported as such. Stop requests host cancellation after aborting the browser stream.

## Gaps

- No MWA API implementation or deployed host bridge exists yet. This pass adds a typed-by-contract browser client, not the service.
- The current shared Space `startChatAbout` action is asynchronous callback-based and does not expose an SSE tool trace. A bridge must create a durable invocation projection from host task/evidence events. It must not fabricate tool events.
- Streaming assistant text is shown only if the host bridge emits `output` events. The source Space's final callback may instead deliver one complete reply.
- Native Muse Android permissions and tool catalogue remain unverified.
- End-to-end execution and cancellation are unverified without the host adapter.
