---
name: 'WikiDocs'
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: 'Layered modular monolith behind a guarded API, with a static SPA client'
scope: 'The WikiDocs service: React SPA client, NestJS API, PostgreSQL, S3 media. Excludes the auth service, which is an external dependency.'
status: final
created: '2026-08-17'
updated: '2026-08-18'
binds: [FR-1..FR-36, UJ-1..UJ-5]
sources:
  - ../../prds/prd-WikiDocs-2026-08-15/prd.md
  - ../../prds/prd-WikiDocs-2026-08-15/addendum.md
  - ../../ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md
  - ../../ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md
companions: []
---

# Architecture Spine — WikiDocs

## Design Paradigm

**Layered modular monolith behind a guarded API, with a static SPA client.** One deployable NestJS service, internally split into modules that own their entities, each layered `controller → service → repository`. The client is a static React bundle holding no data access of its own. Not microservices: WikiDocs is *one* service in the team's network, alongside auth.

| Layer | Owns | May depend on |
| --- | --- | --- |
| `client` | Rendering, editing, routing | the API, over HTTP |
| `controller` | HTTP shape, guards, DTO validation | its own module's service |
| `service` | Domain logic, cross-module orchestration | own repository, other modules' services |
| `repository` | Data access, permission filtering | Drizzle, own module's tables, and the `articles` predicates (AD-7) — which read `articles`/`sections` by design |

## Invariants & Rules

```mermaid
graph TD
  B["Browser — React SPA"] --> CF["CloudFront"]
  CF --> S3S[("S3 — static bundle")]
  B -->|"JWT bearer"| G["API Gateway"]
  G --> L["NestJS on Lambda"]
  L --> R[("RDS PostgreSQL")]
  L -->|"issues presigned URL"| M[("S3 — media, private")]
  B -.->|"presigned URL only"| M
  L -->|"JWKS, cached"| A["Auth service — external, not yet built"]
  B -.->|"FORBIDDEN"| R
```

### AD-1 — Single data path

- **Binds:** all
- **Prevents:** a second query path that bypasses every guard and permission filter
- **Rule:** the client never reaches the database or S3 directly. All data access goes through the NestJS API. The client bundle is static and contains no credentials; the only S3 access it performs is following a presigned URL the API issued.

### AD-2 — Authorization is enforced in three places, not one

- **Binds:** all read and write paths
- **Prevents:** each mechanism's blind spot becoming a leak
- **Rule:** (a) NestJS **guards** at the controller layer gate route invocation; (b) every **repository method takes the actor as its first parameter** and applies filtering internally; (c) a **global exception filter** shapes all denials. All three are required — guards run before the query and cannot filter a result set.

### AD-3 — No unauthorized query signature may exist

- **Binds:** every repository module
- **Prevents:** a collection endpoint leaking rows through search, tag browse, random article, or landing assembly
- **Rule:** repository functions expose no overload that omits the actor. `findByTag(actor, tag)` — never `findByTag(tag)`. A repository is the only place a raw Drizzle query may appear. Enforced by lint rule and review.

### AD-4 — Denial is uniform and existence-preserving

- **Binds:** every endpoint
- **Prevents:** existence of restricted content leaking through status codes, payload shape, or error text
- **Rule:** actor holds `None` at the resource's level → **404**. Actor holds the level but lacks the Role → **403**. Shaped centrally in one exception filter, never per-handler; the filter has an explicit default branch so no unmapped exception (including a database constraint error carrying a title) can escape. **Enforced by a contract test asserting the absent-resource and forbidden-resource responses are byte-identical.**

### AD-5 — No shared cache of permission-filtered content

- **Binds:** every caching layer — CloudFront, API responses, client-side stores, HTTP headers
- **Prevents:** one member being served another member's permission view
- **Rule:** any response whose content depends on the actor's Grants is cached **per actor or not at all**. API responses carrying Grant-shaped content are marked `Cache-Control: private, no-store` and are never fronted by a CloudFront behaviour with a key that omits actor identity. The static bundle and Grant-independent assets cache freely. ETags are not derived from filtered result sets.

### AD-6 — Article mutation is append-only and precondition-checked

- **Binds:** `articles`, `revisions`
- **Prevents:** content changing without an attributable record, and one member's save silently overwriting another's
- **Rule:** all content mutation appends a `Revision`; no in-place update path exists, and rollback appends rather than deletes. **Every write carries the base revision it was opened against; if the article has advanced, the write is rejected** and the reconcile flow runs (UJ-5). Optimistic concurrency, never last-write-wins.

### AD-7 — One module owns each entity; one shared security predicate

- **Binds:** all modules
- **Prevents:** conflicting write paths to one table, *and* six divergent copies of the visibility rule
- **Rule:** each entity has exactly one owning module, and cross-module *writes* go through the owning module's service. `audit_event` is owned by a dedicated `audit` module which exposes an append-only writer; no module writes audit rows directly. The `articles` module exports **two canonical security predicates** — `visibleArticles(actor)` and `visibleSections(actor)` — as composable query fragments. Other modules' repositories may compose them and may import nothing else from `articles`. There is exactly one expression of each. **Composition contract:** a predicate must **restrict** the result set and may never be weakened. It is composed as an `INNER JOIN` with the condition in `WHERE`; it may not appear in a `LEFT JOIN … ON` clause, be combined under `OR` or negated, be applied to a subquery whose outer query reintroduces the rows, or be omitted from any projection that returns a Section's or Article's fields. If a query cannot be written under those constraints, the predicate is not the problem — the query is.

### AD-8 — Identity arrives as a signed token, verified locally

- **Binds:** every authenticated request
- **Prevents:** the auth service becoming a per-request availability dependency for every app in the network
- **Rule:** auth signs JWTs asymmetrically (RS256/ES256) and publishes JWKS. WikiDocs caches the public keys and verifies locally — no auth call on the request path. The token carries `sub`, team affiliation, and grants **namespaced per application**.

### AD-9 — Grant revocation is bounded, not instant

- **Binds:** authorization freshness
- **Prevents:** an unstated and therefore unbounded staleness window
- **Rule:** access tokens live **1 hour**; refresh tokens are revocable server-side. A grant change takes effect within one access-token lifetime. This tolerance is stated, not assumed. *(Supersedes FR-11's "next request" wording.)*

### AD-10 — Media inherits article permission by construction

- **Binds:** `media`, S3
- **Prevents:** a media URL outliving or bypassing the permission check on its containing article
- **Rule:** the media bucket blocks all public access. The API verifies permission on the **containing Section** — not merely the containing Article — then issues a presigned URL with a **5-minute** lifetime. Media inside a redacted Section is unreachable by a member below that Section's level. No object is reachable without a presigned URL.

### AD-11 — Database connections are bounded by construction

- **Binds:** Lambda runtime, RDS
- **Prevents:** connection exhaustion taking the whole wiki down under a spike or runaway loop
- **Rule:** Lambda **reserved concurrency** is capped and per-environment pool size bounded such that `max concurrency × pool size` stays well under the instance's connection ceiling. Exhaustion fails closed — requests are rejected, never served unfiltered. RDS Proxy becomes mandatory if the cap is raised past the ceiling.

### AD-12 — Endpoints are composed to a surface's needs

- **Binds:** API surface
- **Prevents:** client fan-out multiplying cold starts per page load
- **Rule:** an endpoint returns what a surface needs in one request (article + visible sections + tags + permission + TOC together), rather than fine-grained resources the client must combine.

### AD-13 — Logs and errors never carry content

- **Binds:** all logging and error paths
- **Prevents:** logs and error messages becoming an unmonitored permission bypass
- **Rule:** structured logs carry request ID, actor ID, resource ID, and outcome. Never section content, revision diffs, or article titles at a level the reader lacks. Database errors are caught and re-shaped before they surface.

### AD-14 — Sections are first-class rows; redaction is row filtering

- **Binds:** `articles`, `sections`, `revisions`, search, TOC
- **Prevents:** four surfaces each re-implementing an in-document redaction filter, and any of them missing it
- **Rule:** an Article is an **ordered set of `Section` rows**, each with content and an optional permission level. Redaction is not a special case: a section the actor may not see is simply a row the repository does not return. The table of contents is derived from the returned sections, so a redacted heading is **structurally absent** rather than filtered out. This holds regardless of the actor's Role on the containing article — a member with `Edit` at `everyone` never receives a `secret` section to render, diff, or roll back.
- **Level floor:** a Section's level is always **at least** its Article's level. A `secret` Article cannot contain an `everyone` Section. Without this floor a below-level member could match a permissive section inside a restricted article and learn the article exists.
- **Positions are server-owned and never leave the API.** A Section has a stable, opaque `id`; ordering reaches the client only as the *sequence* of ids it receives. No ordinal is ever serialized, so there is no gap to read and nothing to renumber. Reordering is expressed by submitting a new sequence of visible ids (AD-25), and the server splices withheld Sections back by their stored neighbours — a withheld Section keeps its position relative to the visible Sections that surrounded it, and ties resolve toward the earlier neighbour.
- **Visible-count thresholds:** any rule counting sections (such as FR-33's "table of contents renders at three or more headings") counts **visible** sections only.

### AD-15 — A Revision snapshots the whole section set

- **Binds:** `revisions`
- **Prevents:** ambiguity about what "the article at time T" means once content is split across rows
- **Rule:** a `Revision` captures the full ordered set of sections at one save, satisfying FR-18's "full content state". Diffs are computed between two Revisions and filtered by section level like any other read.
- **A Revision is written from the resulting state of `head` after applying the submitted operations (AD-25)** — never from a client-supplied document. A Section the actor did not operate on is not rewritten, so it cannot be reverted or destroyed regardless of what changed while their editor was open. Carry-forward is therefore a *consequence* of the write model rather than a rule anyone must remember.
- **Rollback follows the same path.** Restoring Revision *n* is expressed as the operations that transform `head` into *n* **restricted to Sections the actor may see**; Sections outside their visibility are left at `head`. A below-level member can never roll back content they cannot read.

### AD-16 — Filtering precedes pagination, in SQL

- **Binds:** every paginated or counted endpoint
- **Prevents:** short pages and totals reporting how many rows were hidden
- **Rule:** the security predicate is applied **inside the query**, before `LIMIT`/`OFFSET` and before any count. Filtering a fetched page in the service layer is forbidden. Result counts, page sizes, and "has more" flags are computed over the filtered set only.

### AD-17 — The search index is per-section and level-tagged

- **Binds:** search
- **Prevents:** redacted vocabulary remaining matchable, making a hidden section enumerable one query at a time
- **Rule:** Postgres full-text search indexes **each section separately**, tagged with the **maximum of the section's level and its article's level** (see AD-14's floor). The filter is applied in the query, not to the rendered snippet — a member below that level cannot match the text at all. Article titles and tags are indexed at the **article's** level, so a title never surfaces to a member who cannot see the article.

### AD-18 — Exactly one trusted token issuer in production

- **Binds:** deployment, auth verification
- **Prevents:** a development grant-minting issuer being trusted by production
- **Rule:** production trusts a **single configured JWKS URL**, asserted at startup — the API refuses to boot if more than one issuer is configured or if the configured issuer is a loopback or private address. Every token is validated for signature, `iss`, `aud`, and expiry; a token failing any check is rejected, never downgraded to anonymous. The local dev issuer is never deployed to AWS.

### AD-19 — No asynchronous infrastructure in v1

- **Binds:** all modules
- **Prevents:** a builder inventing a scheduler, queue, and worker tier that nothing requires
- **Rule:** every v1 behaviour is synchronous with the request that causes it. FR-24's three-day reminder is submitter-triggered with an elapsed-time gate; notifications are written by the action producing them. No EventBridge, no SQS, no worker Lambda. Revisit only when a requirement genuinely cannot be satisfied in-request.

### AD-20 — Infrastructure and delivery are code

- **Binds:** deployment, CI, all environments
- **Prevents:** hand-built infrastructure nobody can reproduce, and enforcement rules with nowhere to run
- **Rule:** all AWS resources are declared in **AWS CDK (TypeScript)** in the same repository. **GitHub Actions** is the only path to production: it runs the AD-3 lint gate, the AD-4 contract test, the test suite, Drizzle migrations, and the deploy. No resource is created by console click; no migration is applied by hand.

### AD-21 — Section content is markdown, sanitized on write

- **Binds:** `sections`, editor, renderer, diff, search, TOC
- **Prevents:** six consumers of the same field each assuming a different format, and stored XSS
- **Rule:** Section content is stored as **markdown**, authored through a WYSIWYG editor so no member touches markup (FR-14). It is **sanitized server-side on write** against an allow-list; the client renders sanitized output and never `dangerouslySetInnerHTML`s raw content. Markdown is the single source for diffing, full-text extraction, heading structure, and link parsing.

### AD-22 — The browser never holds a durable credential

- **Binds:** client, auth
- **Prevents:** a stolen credential remaining usable outside the victim's live session. It does **not** prevent an on-origin XSS acting as the victim while they are using the app — only AD-21's sanitization and the CSP reduce that
- **Rule:** the access token lives **in memory only** — never `localStorage`, never `sessionStorage`. The refresh token is an **httpOnly, Secure, SameSite cookie** unreadable by JavaScript. A strict **Content-Security-Policy** is served with the application shell. Combined with AD-21's sanitization, a script injected into article content has no credential to steal and no origin to run from.

### AD-23 — The API reaches the internet without a NAT Gateway

- **Binds:** networking, cost
- **Prevents:** a $32.85/month line item that alone breaks the cost envelope
- **Rule:** the JWKS fetch (AD-8) must not require a NAT Gateway, and RDS must never be publicly reachable. The function runs **inside the VPC in private subnets**; RDS accepts connections only from the function's security group. Outbound JWKS is served from **cached keys refreshed through a lightweight egress path** — a VPC endpoint where the issuer is an AWS-hosted service, otherwise keys are mirrored into **Secrets Manager (reached by VPC endpoint)** by a scheduled refresh, so the request path never needs public internet. Migrations (AD-20) run from a **CI job executed inside the VPC**, not from a GitHub-hosted runner reaching a private database. A NAT Gateway is provisioned only by a deliberate decision that also revises the cost envelope.

### AD-24 — Client routing must not rewrite API denials

- **Binds:** CloudFront, AD-4
- **Prevents:** the standard SPA deep-link fix silently converting 403/404 into `200 + HTML`
- **Rule:** the SPA fallback (unmatched path → `index.html`) is implemented by a **CloudFront Function scoped to non-API paths**, never as a distribution-wide custom error response. API responses reach the client with their status intact, or AD-4's uniform denial contract is void.

### AD-25 — Writes are per-Section operations applied to `head`

- **Binds:** `articles`, `sections`, `revisions`, the editor
- **Prevents:** a client-supplied document silently reverting or deleting Sections the actor never saw
- **Rule:** a write submits **explicit operations against stable Section ids** — `update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])` — never a whole document. The server applies them to **current `head`**, not to the revision the editor was opened against. An operation naming a Section the actor cannot see is rejected outright. Because untouched Sections are absent from the payload, they are never rewritten: a concurrent edit to a `secret` Section survives a save by a member who cannot see it, by construction.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming — entities | PRD Glossary terms verbatim: `Article`, `Section`, `Revision`, `PermissionLevel`, `Role`, `Grant`, `Tag`, `Flag`, `SuggestedChange`, `Reviewer`, `Member` |
| Naming — modules | One directory per owned entity, plural |
| Naming — repository methods | Actor first, always: `find*(actor, …)` |
| Data — identifiers | UUID v7 primary keys, time-ordered for index locality. **Generated application-side** — native `uuidv7()` is PostgreSQL 18, unavailable on burstable RDS classes |
| Data — URLs | Article URLs carry the **ID**, with an optional slug for readability. Nothing resolves by title |
| Data — timestamps | `timestamptz`, UTC, ISO 8601 at the boundary. Absolute dates in UI, never relative |
| Data — permission levels | Ordered enum `secret > trusted > everyone`, stored as an ordinal so comparison is `<=` |
| Errors | Domain errors thrown by services; HTTP shaping only in the global exception filter (AD-4) |
| History access | Revision **list** at `View`; **diffs** at `Edit` (FR-19). Two Role floors on one surface — deliberate, and it protects redaction |
| Auth | JWT verified against cached JWKS (AD-8); actor context request-scoped and injected, never global |
| Config | Environment variables via Lambda config; secrets in AWS Secrets Manager. Never committed |
| Migrations | Drizzle Kit, versioned, committed, applied in CI. Never by hand against production |
| Local dev | PostgreSQL in Docker, **major version pinned to match RDS** |
| Audit records | Reclassifications, approvals, rollbacks and Flag resolutions are written to a dedicated `audit_event` table by the acting module's service — never to logs, which AD-13 disqualifies. Actor, action, resource, timestamp; no content |
| Testing | AD-4's byte-identical denial test and a per-repository test asserting the actor parameter filters are contract tests, run in CI (AD-20). Permission behaviour is tested with dev-issuer tokens minted at each Role |
| API versioning | Path-prefixed (`/v1`). The client and API deploy together, so v1 is expected to be the only version for the foreseeable future |
| Cost envelope | Target **under ~$40/month** at 40 members — roughly $17–19 verified for CloudFront, S3, Lambda, API Gateway and RDS, with headroom. A NAT Gateway (+$32.85) would break it on its own; see AD-23. Cost is the PRD's first build-vs-buy justification, so changes that materially raise it need a deliberate decision |

## Stack

| Name | Version |
| --- | --- |
| React | 19.x |
| Vite | 8.x |
| NestJS | 11.2.x |
| Drizzle ORM | 0.45.x (1.0 in release-candidate; do not adopt yet) |
| PostgreSQL | 17.x (RDS `db.t4g.micro` — PG 18 is unavailable on burstable classes) |
| Node.js | 24.x (`nodejs24.x` on Lambda; enters Maintenance 2026-10-20) |
| AWS Lambda + API Gateway | — |
| Amazon S3 + CloudFront | — |
| esbuild | 0.28.x |
| AWS CDK | 2.x |
| TipTap (or equivalent WYSIWYG) | current |

## Structural Seed

### Deployment and environments

```mermaid
graph LR
  subgraph "Local development"
    D1["Vite dev server"]
    D2["NestJS local"]
    D3[("PostgreSQL — Docker, version-pinned")]
    D4["Dev token issuer — never deployed"]
    D1 --> D2 --> D3
    D2 --> D4
  end
  subgraph "AWS production"
    P0["CloudFront"]
    P1[("S3 — static bundle")]
    P2["API Gateway"]
    P3["Lambda — NestJS"]
    P4[("RDS PostgreSQL")]
    P5[("S3 — media, private")]
    P0 --> P1
    P0 --> P2 --> P3
    P3 --> P4
    P3 --> P5
  end
  P3 -->|"single trusted JWKS"| X["Auth service — not yet built"]
```

Production runs on AWS; development runs entirely local. **There is no dev RDS instance and no preview environment that targets production.** Backups are RDS automated snapshots with **7-day retention explicitly configured**, not left to a console default; restore is a new instance from a snapshot, and the restore path is exercised once before launch. Revisions are never deleted, so the database *is* the content archive. Monitoring is CloudWatch: Lambda errors and duration, RDS connection count against the AD-11 ceiling, and 4xx/5xx rates at API Gateway.

### Core entities

```mermaid
erDiagram
  ARTICLE ||--o{ SECTION : "ordered set of"
  ARTICLE ||--o{ REVISION : "has"
  REVISION ||--o{ SECTION_SNAPSHOT : "captures"
  ARTICLE }o--o{ TAG : "carries"
  SECTION ||--o{ FLAG : "anchors"
  ARTICLE ||--o{ SUGGESTED_CHANGE : "receives"
  SECTION ||--o{ MEDIA : "embeds"
  TAG ||--o| ARTICLE : "designates overview"
  SUGGESTED_CHANGE ||--o| REVISION : "becomes when approved"
  MEMBER ||--o{ REVISION : "authors"
  MEMBER ||--o{ FLAG : "raises"
```

`Section` carries a permission level at or above its Article's (AD-14) — this is where redaction lives. A `Flag` anchors to a **Section**, so a flag on a redacted section is invisible to members below that level along with the section itself. `Member` is a projection of the external auth identity, not an owned account. `Tag → designates overview` is what makes the landing page assemblable and does not exist in the PRD's data model.

### Source tree

```text
wikidocs/
  apps/
    client/               # Vite + React SPA — no data access (AD-1)
    api/                  # NestJS
      src/
        modules/
          articles/       # owns Article + Section; exports the security predicate (AD-7)
          revisions/
          tags/
          flags/
          review/
          notifications/
          media/
        auth/             # JWT verification, JWKS cache, actor context
        common/
          guards/         # route-level authorization (AD-2a)
          filters/        # uniform denial shaping (AD-4)
      drizzle/            # schema + versioned migrations
  packages/
    contracts/            # shared DTOs and token shape
  tools/
    dev-auth/             # local token issuer — never deployed (AD-18)
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| FR-1…FR-3 identity, denial semantics | `auth/`, `common/filters/` | AD-4, AD-8, AD-18 |
| FR-4…FR-8, FR-36 permission model | `common/guards/`, every repository | AD-2, AD-3, AD-7 |
| FR-9 section redaction | `modules/articles` (Section rows) | **AD-14**, AD-17 |
| FR-13…FR-17, FR-33…FR-34 authoring | `modules/articles`, `modules/tags` | AD-6, AD-14 |
| FR-14 conflict handling | `modules/articles` | **AD-6** |
| FR-18…FR-20 revision history | `modules/revisions` | AD-6, **AD-15** |
| FR-19 list/diff Role split | `modules/revisions` | AD-3, conventions |
| FR-21…FR-26 review and flagging | `modules/review`, `modules/flags` | AD-7 |
| FR-27…FR-30 discovery and landing | `modules/tags`, `modules/articles` | AD-3, AD-12, **AD-16** |
| FR-31…FR-32 search | `modules/articles` | **AD-17**, AD-16 |
| FR-35 notifications | `modules/notifications` | AD-7, AD-19 |
| FR-16 media | `modules/media`, S3 | AD-10 |

## Accepted Risks

- **Article title uniqueness is an enumeration oracle.** FR-13 requires globally unique titles with collisions reported before creation. Any member with create rights can therefore probe titles and learn which `secret` articles exist. This **contradicts FR-3's invisibility rule** and was accepted deliberately: every actor is a vetted team member, and the leak is a title rather than content. The alternative — scoping uniqueness to the actor's visible set — was considered and rejected. *Revisit if WikiDocs ever admits a less-trusted tier.*
- **Grant revocation lags up to one hour** (AD-9). A departed member retains prior access, including `trusted` and `secret` reads, until their access token expires. There is no kill switch.
- **Cold starts of roughly 1–3 seconds** land on the first request after each idle period, several times a day — disproportionately on UJ-2's quick-lookup user. Accepted in exchange for near-zero idle cost.
- **The 12-month AWS Free Tier no longer applies** to accounts created after 2025-07-15; new accounts get a 6-month plan plus credits. The steady-state bill, not a free year, is the real number.

## Deferred

- **Postgres row-level security.** Additive under the repository rule; deferred because policy debugging in SQL suits this team poorly.
- **RDS Proxy.** Unnecessary at ~1–3 concurrent environments; mandatory if AD-11's cap is raised past the connection ceiling.
- **Rate limiting.** Forty authenticated members behind an auth service is a low-abuse surface. Becomes required if the title oracle above is ever exploited in volume, or if the tier widens.
- **App Runner / container migration.** The exit if Lambda cold starts prove intolerable; changes no module structure.
- **NestJS 12.** The release PR merged to `master` on 2026-08-14; npm still publishes `12.0.0-alpha.5`. It carries a CommonJS→ESM migration plus Vitest and Rspack swaps. Bind 11.x and re-evaluate once 12 is stable.
- **Section-level *editing* permissions.** v1 redaction is read filtering (AD-14) and writes are carry-forward (AD-15), so a below-level member can neither read nor destroy a restricted Section. Whether they may ever *edit* one is not decided.
- **Mobile delivery.** A PRD v3 item; no responsive decisions belong here yet.
- **Article lifecycle** (delete, archive, merge). A PRD non-goal; AD-6's append-only rule is written so lifecycle can arrive as new states rather than deletion.
- **Multi-region, HA, read replicas.** Single-region single-AZ is correct at 40 members.
- **CI enforcement of AD-7, AD-14 and AD-25.** AD-4 has a contract test; the three hardest structural rules are currently enforced by review alone. A custom lint rule (repository signatures, predicate composition, no whole-document writes) is the obvious next hardening step.
- **Idempotency and transaction boundaries on multi-row writes.** AD-25's operation batches should be atomic; the isolation level and retry semantics are not fixed here.
- **`SuggestedChange` grain.** `Flag` moved to Section; whether a Suggested Change targets a Section or an Article is undecided, and it inherits AD-25's operation model either way.

## Open Questions

1. **The auth service does not exist.** WikiDocs hard-depends on it. Mitigated by the dev issuer and the fixed contract (AD-8, AD-18), not removed — nothing goes live until auth does. *Principal external risk.*
2. **Targeted freshness check for `secret`?** AD-9 accepts an hour of lag uniformly. A token-version check applied only to `secret` access would keep everyday reads fast while making the most sensitive content revoke quickly. Undecided.
3. **PRD corrections needed.** FR-11's "next request" is superseded by AD-9. FR-13's global uniqueness is now a documented accepted risk contradicting FR-3. FR-9's redaction is implemented as Section rows, and FR-25's Flag anchors to a Section rather than an Article — both change the data model the PRD implies. All should be reconciled upstream.
4. **Draft loss on token expiry.** AD-9's one-hour expiry can land mid-edit, and the UX spine protects the unsaved client-side draft as its most important state. The refresh must be silent and must not discard the draft; the mechanism is not yet specified.
5. **Revision list metadata on redacted edits.** The Revision list is visible at `View` (FR-19). An edit that touched only a `secret` Section still produces a list entry with author and timestamp, telling a `View` reader that hidden content changed. Suppressing it weakens the audit trail; keeping it leaks activity. Undecided.
6. **Section reclassification vs. the level floor.** FR-8 lets an Article's level change. Raising an Article above one of its Sections violates AD-14's floor, and AD-17's index tag is derived from both — so reclassification must re-evaluate section levels and reindex. The rule is not written.
7. **Whether a member may classify a Section above their own ceiling.** Under AD-25 they could create a Section at a level they cannot then see, making it permanent and invisible to them. Probably should be rejected; not yet decided.
8. **Notification content and grant mirroring.** AD-19 writes notifications synchronously, but deciding *who* should receive one (FR-26: editors of an article) requires knowing others' grants, which AD-8 supplies only for the current actor. Either notifications are resolved at read time against the reader's own grants, or WikiDocs needs a grant mirror. Undecided, and it is the one place AD-19's synchronous model is under real strain.
