# Pass 46: WW, Central and MCP integration failure containment

## Objective

Harden the browser-side integration boundary against malformed hosts, stale credentials, replay, ambiguous outcomes, unsafe MCP endpoints and concurrent retry storms. This pass improves deterministic contracts. It does not deploy host adapters or grant browser authority.

## Work

- Validate host descriptors and delegation requests more strictly, including identity tokens, non-empty scopes, endpoint safety and credential-free remote URLs.
- Add sequenced host-event validation. A verification event must carry evidence and a distinct verifier identity; executor state events cannot claim verified.
- Require evidence metadata on a verified delegation receipt.
- Validate retry policies and attempt numbers. Authorization, permission and validation failures remain non-retryable.
- Make half-open circuit-breaker probes single-flight so concurrent callers cannot all probe a recovering host.
- Restrict MCP HTTP/SSE endpoints to HTTPS or loopback HTTP, reject embedded URL credentials/fragments, and require explicit write scope plus separate privileged approval for higher-risk tools.
- Rotate credential references by forcing server rediscovery. No secret material is stored in the browser model.

## Failure semantics

- Timeout, connection loss or missing callback => unknown; reconcile before retry.
- Authentication/permission/validation rejection => terminal until corrected; never automatic retry.
- Rate limit/transient failure => bounded retry under policy.
- Circuit open => fail closed until cooldown and a single half-open probe.
- MCP endpoint change or credential rotation => unverified until rediscovery.
- Execution success is not verification. Verification requires separately attributed evidence review.

## Acceptance

- Unit tests cover malformed policies, concurrent half-open probe exclusion, unsafe endpoints, risk grants, host event sequencing and non-self-certifying verification.
- CI typecheck and production build must pass.
- Live WW, Central and MCP acceptance remains blocked until authenticated host adapters, real credentials, endpoint policies, revocation and end-to-end evidence are available.
