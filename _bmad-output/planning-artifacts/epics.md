---
stepsCompleted: ["step-01-validate-prerequisites", "step-02-design-epics", "step-03-create-stories", "step-04-final-validation"]
inputDocuments:
  - ../specs/spec-WikiDocs/SPEC.md
  - ../specs/spec-WikiDocs/v1-scope.md
  - ../specs/spec-WikiDocs/requirements.md
  - ../specs/spec-WikiDocs/permission-model.md
  - ../specs/spec-WikiDocs/glossary.md
  - ../specs/spec-WikiDocs/accepted-risks.md
  - ../specs/spec-WikiDocs/success-metrics.md
  - ../specs/spec-WikiDocs/rejected-alternatives.md
  - architecture/architecture-WikiDocs-2026-08-17/ARCHITECTURE-SPINE.md
  - architecture/architecture-WikiDocs-2026-08-17/SOLUTION-DESIGN.md
  - ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md
  - ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md
  - ux-designs/ux-WikiDocs-2026-08-16/validation-report.md
  - ux-designs/ux-WikiDocs-2026-08-16/mockups/key-main-page.html
  - ux-designs/ux-WikiDocs-2026-08-16/mockups/key-article.html
  - ux-designs/ux-WikiDocs-2026-08-16/mockups/key-search-results.html
  - ux-designs/ux-WikiDocs-2026-08-16/mockups/key-editor-conflict.html
supersededSources:
  - prds/prd-WikiDocs-2026-08-15/prd.md
  - prds/prd-WikiDocs-2026-08-15/addendum.md
---

# WikiDocs - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for WikiDocs, decomposing the requirements from the SPEC, UX Design, and Architecture requirements into implementable stories.

**Source authority.** [`SPEC.md`](../specs/spec-WikiDocs/SPEC.md) and its companions are the canonical contract for *what it must do*; the FR catalog is [`requirements.md`](../specs/spec-WikiDocs/requirements.md) and permission semantics are [`permission-model.md`](../specs/spec-WikiDocs/permission-model.md). The UX spines (`DESIGN.md` / `EXPERIENCE.md`) own *how it looks* and *how it works* and win on conflict with any mock. The architecture spine (`ARCHITECTURE-SPINE.md`) is the build contract and wins over `SOLUTION-DESIGN.md`, which is narrative rationale.

**`prd.md` and `addendum.md` are superseded sources, not inputs.** They are retained for narrative rationale only. Where they disagree with `requirements.md`, the SPEC wins — it is the later artifact and it corrected the PRD against the architecture spine explicitly. The PRD predates AD-14 (Sections as first-class rows) and therefore states several access boundaries at Article grain that are now Section grain: FR-9 (redaction reach), FR-16 (media), FR-25 (Flag anchor), FR-33 (visible-heading count), FR-11 (revocation timing), and §9's "redaction bypass via history" accepted risk, which is closed. Do not decompose stories from PRD wording.

## Release Scope — epics below are v1 only

Delivery is split. **v1 is a single-user wiki: no accounts, no auth service, no Permission Levels, no Roles, no Grants.** The permissioned product is v2 and its contract is `SPEC.md` in full. Canonical scope document: [`v1-scope.md`](../specs/spec-WikiDocs/v1-scope.md).

**Rationale.** Two blockers both trace to an auth service that does not exist: nothing ships to production before it does, and reviewer assignment plus Flag notification need other Members' Grants that the token does not carry (SPEC Open Question 4). A single-user v1 removes the dependency rather than working around it, and also clears draft-loss-on-token-expiry, the NAT Gateway cost pressure, and the alum-ceiling decision off the critical path.

**In v1** — FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-29, FR-30, FR-31, FR-33, FR-34, each with its permission clauses removed per `v1-scope.md`, plus one v1-only home surface (recent Articles + Tag list) that FR-27 later replaces.

**Deferred to v2** — FR-1…FR-9, FR-36, FR-21…FR-28, FR-32, FR-35, and with them AD-2, AD-4, AD-5, AD-8, AD-9, AD-18, AD-22, AD-23, the `audit` module, and the two security predicates.

### The five seams — binding on v1 stories

Cheap now, expensive-to-impossible later. **A story that drops one of these is a defect, not a simplification.** Full reasoning in `v1-scope.md`.

- **S1 — Sections are first-class rows** with a stable opaque id, server-owned position, and a `permission_level` column v1 always writes as `everyone` and never reads. Not a markdown blob on the Article. *(AD-14)*
- **S2 — Repository methods take the actor first** from the first commit; in v1 the actor is the single user and changes no behaviour. *(AD-3)*
- **S3 — Search index rows are per Section**, not per Article. Level tagging defers; row grain does not. *(AD-17)*
- **S4 — Writes are per-Section operations applied to `head`**; a Revision snapshots the full ordered Section set. Never a whole-document write. *(AD-6, AD-15, AD-25)*
- **S5 — `author_id` on every Revision, and a one-row `members` table.** ⚠️ Not reversible — Revisions written without an author cannot be backfilled, and FR-18 plus UJ-4 depend on that attribution.

**Open, decide before v1 deploys.** "Not a public wiki" is a hard non-goal and single-user v1 has no authentication, so it must not be deployed to a public URL as-is. Working assumption: **v1 runs local-only**, which removes the infrastructure epic entirely and defers AD-11, AD-20, AD-23, AD-24 to v2. Alternative is one shared password in front of the whole app. Seams are unaffected either way.

## Requirements Inventory

The catalog below is the **full v2 contract**, retained deliberately and unabridged — it is the destination, and the audit that corrected it against the architecture spine is not worth re-doing later. **v1 epics draw only from the In-v1 list above.** Every other FR stays here as the v2 target.


### Functional Requirements

FR IDs are global and stable across all WikiDocs artifacts. **Retired IDs are never reused** — FR-10, FR-11, and FR-12 are retained as retired so upstream references resolve. **33 FRs are active.**

**Identity and Access Integration (§4.1)**

FR-1: External authentication — an unauthenticated visitor cannot reach any Article, search result, or Landing Page, and is redirected to the external auth service. WikiDocs stores no passwords and exposes no login, registration, or password-reset surface; session invalidation at the auth service denies subsequent requests.

FR-2: Team affiliation supplied by auth — the auth service supplies each Member's team/subteam affiliation alongside identity. Landing Page personalization reads affiliation from the auth-supplied profile, never from WikiDocs-local data; a Member with no affiliation resolves to FR-28 rather than an error.

FR-3: Access denial semantics — denials distinguish "you may not know this exists" (404, no title/metadata/search-hit leak) from "you may not do this" (403). Search, Random Article, tag browse, and link targets all obey the same rule. **Actions a Member cannot perform are absent, not disabled.**

**Permission Model (§4.2)**

FR-4: Ordered permission levels — exactly three, fixed and totally ordered: `secret` > `trusted` > `everyone`. Not creatable, deletable, renamable, or reorderable by any user including Super Admin. Every Article has exactly one.

FR-5: Roles — `Edit` > `Comment` > `View` > `None`, evaluated relative to a Permission Level. `Edit` adds create/edit Articles, compare Revisions (diffs), rollback, approve/reject Suggested Changes, resolve Flags. `Comment` adds submit Suggested Changes, assign a Reviewer, remind a Reviewer. `View` permits reading Articles, viewing the Revision **list**, and raising Flags. `None` permits nothing and hides existence per FR-3.

FR-6: Per-user grants — each Member holds exactly one Grant per Permission Level (three total). Effective Role is the Grant at the Article's level; no inheritance is computed. **Grants must be non-increasing as Permission Level rises**, enforced server-side, rejected on save with a reason — not only in the admin UI.

FR-7: Article classification on creation — a creating Member may assign their `Edit` ceiling or any level below it. Higher levels are not offered in the UI and are rejected server-side if submitted. Permission Level is required at creation with no silent default.

FR-8: Reclassification — a Member with `Edit` at an Article's current level may change that level, up to their own ceiling. Raising above the actor's ceiling is rejected. Recorded as an auditable event with actor and timestamp.

FR-9: Section redaction — a Section may be hidden from Members below a specified level while the Article remains visible, with **no placeholder**. Under AD-14 a Section is a first-class row, so redaction is ordinary row filtering and applies **uniformly to rendering, the table of contents, search, diff, and rollback**. Redacted text is excluded from search snippets. **A redacted Section's heading is excluded from the table of contents (FR-33)** — a TOC listing a heading whose body is hidden discloses both that content was withheld and what it is called. Numbering and anchors do not skip in a way that reveals a removal. A Member with `Edit` at `everyone` never receives a `secret` Section at all. *Deferred:* section-level **editing** permissions.

FR-36: Plain-language access statement — every surface states the current Member's access to it in one sentence, in plain language, never Role or Grant jargon. Reflects effective access on the Article in front of them, not Grants in general.

**Administration — retired to the auth service (§4.3)**

FR-10: Super Admin manages Admins — **RETIRED.** Moved to the auth service.

FR-11: Admin manages grants — **RETIRED.** WikiDocs reads Grants from the authenticated profile and applies them; no surface for changing them. *(Its "next request" wording is superseded by AD-9's one-hour bound.)*

FR-12: Grant legibility — **RETIRED FROM SCOPE, RETAINED AS AN INTEGRATION REQUIREMENT** on the auth service (§6). WikiDocs carries the reader-facing half as FR-36.

**Articles and Authoring (§4.4)**

FR-13: Create article — a Member with `Edit` at any level can create an Article with a title and Permission Level. Titles are unique; a collision is reported before creation. Creation produces an initial Revision attributed to the creator. *Known contradiction with FR-3:* global title uniqueness is a title-enumeration oracle over `secret` Articles, **accepted deliberately** — see [`accepted-risks.md`](../specs/spec-WikiDocs/accepted-risks.md). Do not "fix" it by scoping uniqueness to the actor's visible set; that alternative was considered and rejected.

FR-14: Rich text editing — compose and edit without touching markup. Supported: multi-level headings, paragraph text, bold/italic, ordered and unordered lists, tables. **Conflict handling is detect-and-warn on save** — if the Article advanced, saving is blocked, both versions are shown, and the Member chooses before any Revision is written. **Resolution is side-by-side manual reconcile** with no one-click "keep mine"; the notice names who saved, when, and when the current Member opened their copy. **Unsaved work is protected on navigation** — leaving a dirty editor is intercepted and confirmed.

FR-15: Internal links — link from one Article to another. Targets are selected from existing Articles, not typed as raw URLs. A link to an inaccessible Article resolves per FR-3 (404, nothing disclosed).

FR-16: Media embedding — embed images and attach PDFs. Images render inline; PDFs are downloadable/viewable by Members who can access the containing content. Media inherits access rules; no media URL is retrievable by a Member who receives 404 on the containing Article — **or who sits below the containing Section's level**. Permission is verified on the containing **Section**, not merely the containing Article (AD-10).

FR-17: Tagging — attach Tags, choosing existing or creating new. Existing Tags are suggested during tagging to limit near-duplicates. Tags drive search filtering (FR-31) and hierarchical browsing (FR-29). An Article may carry multiple Tags. **A top-level system Tag designates one Article as its overview** — a Tag→Article relationship, not a naming convention, and the basis of FR-27.

FR-33: Article table of contents — navigable, generated automatically from heading structure, not hand-maintained. Nesting reflects heading depth; entries link to their Section. Redacted Sections are omitted per FR-9. **Renders only at three or more *visible* headings; below that it is absent, not empty.** Any rule counting Sections counts visible Sections only (AD-14).

FR-34: Reader display preferences — a Member can adjust text size for their own reading. Persists across sessions for that Member; affects only their rendering, never Article content or another Member's view. *(Typeface selection is deferred to v2.5.)*

**Revision History (§4.5)**

FR-18: Revision recording — every save produces an immutable Revision recording author, timestamp, and full content state. Revisions are never modified or deleted after creation.

FR-19: History viewing — **split by Role.** At `View`: the Revision list shows author, timestamp, and revision count. At `Edit`: any two Revisions can be compared and their differences displayed, **filtered by Section level like any other read** (AD-15). The split remains load-bearing for redaction discipline even though diffs are now Section-filtered — it keeps content-shaped output off the `View` surface entirely.

FR-20: Rollback — a Member with `Edit` can restore an Article to a prior Revision. Rollback creates a new Revision rather than deleting intervening ones, attributed to the Member who performed it. **Restoration is restricted to Sections the actor may see**; Sections outside their visibility are left at current `head` (AD-15), so a below-level Member can never roll back content they cannot read.

**Change Review Workflow (§4.6)**

FR-21: Submit suggested change — a Member with `Comment` can submit a Suggested Change. It does not alter the Article until approved; submitter and submission time are recorded.

FR-22: Assign reviewer — a submitter can assign a specific Reviewer. Only Members holding `Edit` at that Article's level are assignable. A Suggested Change may be submitted without an assigned Reviewer.

FR-23: Approve or reject — a Member with `Edit` can approve or reject. Approval produces a new Revision (FR-18) **crediting the original submitter**. Rejection preserves the Suggested Change and its outcome rather than discarding it silently.

FR-24: Reviewer reminder — a submitter can remind an assigned Reviewer. The reminder becomes available **three days** after assignment; reminding earlier is not offered.

**Flagging (§4.7)**

FR-25: Raise a flag — any Member with at least `View` can Flag a specific detail within an Article and attach a comment. **No Comment role is needed.** **A Flag anchors to a Section**, not to the Article as a whole — so a Flag on a redacted Section is invisible to below-level Members along with the Section itself. Raising a Flag does not modify Article content. *Assumption:* Flagging is entered as a mode from the Article's Flag tab, in which the Member selects the passage.

FR-26: Flag triage — Members with `Edit` at an Article's level can see and resolve its Flags. Resolving records who resolved it and when.

**Discovery and Navigation (§4.8)**

FR-27: Personalized landing page — surfaces a curated set of Articles for the Member's team affiliation. **The Landing Page is a system surface, not an Article** — not editable, no Edit affordance, no Revisions. It assembles from top-level system Tags and their designated overview Articles (FR-17). Generalist Articles appear before niche ones; a sample of niche Articles is also surfaced as deliberate passive exposure. Only accessible Articles appear.

FR-28: Generic landing fallback — a Member with no team affiliation sees a generic curated starter set. Absence of affiliation never produces an error or an empty page. The generic set is a single curated list, not generated per team.

FR-29: Tag hierarchy browsing — browse Articles by Tag without typing a query. Selecting a Tag lists all accessible Articles carrying it, surfacing the shape of a topic area.

FR-30: Random article — jump to a random accessible Article. Only levels where the Member holds at least `View` are eligible, and **no timing or response difference reveals that ineligible Articles were skipped.**

**Search (§4.9)**

FR-31: Full-text search — search Article titles, body content, and Tags by keyword. Both categorical and specific queries return results. An exact or near-exact title match ranks first. Tag matches are included. Results indicate which Article each hit belongs to.

FR-32: Permission-filtered results — results contain only accessible content. Articles at `None` levels never appear, including as titles or snippet fragments. Redacted Section content is excluded from snippets. **Result counts do not differ in a way that reveals filtered content.**

**Notifications (§4.10)**

FR-35: In-app notifications — Reviewer assignment (FR-22), Reviewer reminders (FR-24), and new Flags on editable Articles (FR-26) all produce a notification. Visible from any page, not only the originating Article. **A notification never discloses content the recipient cannot access.** Markable read; does not reappear once actioned. No email, SMS, or external channel in v1.

### NonFunctional Requirements

The PRD states these as prose bullets in §5 rather than numbered items. They are numbered here for traceability; the wording is the PRD's.

NFR-1: **Authorization is server-side.** Every access decision is enforced on the server. Content a Member may not see is never sent to the client and hidden in the UI — this applies to Articles, redacted Sections, search results, media URLs, and Random Article eligibility.

NFR-2: **Denial is uniform.** Response codes, timing, and payload size for `None`-level content are indistinguishable from genuinely nonexistent content.

NFR-3: **Auditability.** Reclassifications, approvals, rollbacks, and Flag resolutions are recorded with actor and timestamp. *(Grant-change and Admin-appointment audit moved to the auth service.)*

NFR-4: **Durability.** No Revision is lost, and no accepted edit is silently discarded by a concurrent save.

NFR-5: **Accessibility.** WCAG AA contrast for all text, verified by measurement rather than assumption. **Permission level is never communicated by colour alone** — border weight, style, and a lock glyph carry it, so the scale survives colour-vision differences and greyscale. Every interactive element is keyboard reachable with a visible focus state. Reader text sizing (FR-34) is an accessibility affordance, not a preference toy.

NFR-6: **Browser support.** Current desktop browsers. Mobile is out of scope for v1.

NFR-7: **Performance.** Search returns within roughly two seconds at the expected corpus size (low thousands of Articles). Article rendering should not feel slower than opening a file in the incumbent stores.

### Additional Requirements

Technical requirements from the architecture spine (AD-1…AD-25), its Consistency Conventions, Stack, and Structural Seed. These constrain how stories are implemented and several of them *are* stories.

**Starter template / greenfield setup**

- **No third-party starter template is specified.** The project is greenfield with a prescribed monorepo layout that Epic 1 Story 1 must create verbatim: `apps/client` (Vite + React SPA), `apps/api` (NestJS, with `src/modules/{articles,revisions,tags,flags,review,notifications,media}`, `src/auth`, `src/common/{guards,filters}`, `drizzle/`), `packages/contracts` (shared DTOs and token shape), `tools/dev-auth` (local token issuer, never deployed).
- Pinned stack: React 19.x, Vite 8.x, NestJS 11.2.x (**not** 12 — still alpha), Drizzle ORM 0.45.x (**not** 1.0-rc), PostgreSQL 17.x, Node.js 24.x, esbuild 0.28.x, AWS CDK 2.x, TipTap or equivalent WYSIWYG.

**Architecture decisions that shape implementation**

- **AD-1 Single data path** — the client never reaches the database or S3 directly; the only S3 access it performs is following an API-issued presigned URL. The bundle is static and holds no credentials.
- **AD-2 Three-place authorization** — (a) NestJS guards at the controller layer, (b) every repository method takes the actor as its first parameter and filters internally, (c) a global exception filter shapes all denials. All three are required.
- **AD-3 No unauthorized query signature may exist** — `findByTag(actor, tag)`, never `findByTag(tag)`. A repository is the only place a raw Drizzle query may appear. **Enforced by lint rule and review.**
- **AD-4 Uniform, existence-preserving denial** — `None` at the level → 404; level held but Role lacking → 403. Shaped centrally in one exception filter with an explicit default branch. **Enforced by a contract test asserting absent-resource and forbidden-resource responses are byte-identical.**
- **AD-5 No shared cache of permission-filtered content** — actor-dependent responses are cached per actor or not at all; `Cache-Control: private, no-store`; never fronted by a CloudFront behaviour whose key omits actor identity; ETags never derived from filtered result sets.
- **AD-6 Append-only, precondition-checked mutation** — all content mutation appends a Revision; no in-place update path; rollback appends. Every write carries the base revision it was opened against; if the Article advanced, the write is rejected and reconcile runs. Optimistic concurrency, never last-write-wins.
- **AD-7 One module owns each entity; one shared security predicate** — `audit_event` is owned by a dedicated `audit` module exposing an append-only writer. The `articles` module exports exactly two canonical predicates, `visibleArticles(actor)` and `visibleSections(actor)`. **Composition contract:** composed as `INNER JOIN` with the condition in `WHERE`; never in `LEFT JOIN … ON`, never under `OR`, never negated, never applied to a subquery whose outer query reintroduces the rows, never omitted from a projection returning Section or Article fields.
- **AD-8 Identity as a locally verified signed token** — auth signs JWTs asymmetrically (RS256/ES256) and publishes JWKS; WikiDocs caches public keys and verifies locally with no auth call on the request path. The token carries `sub`, team affiliation, and grants **namespaced per application**.
- **AD-9 Bounded grant revocation** — access tokens live **1 hour**; refresh tokens are revocable server-side. A grant change takes effect within one access-token lifetime. *(Supersedes FR-11's "next request".)*
- **AD-10 Media inherits article permission by construction** — the media bucket blocks all public access; the API verifies permission on the **containing Section**, then issues a presigned URL with a **5-minute** lifetime. No object is reachable without one.
- **AD-11 Bounded database connections** — Lambda reserved concurrency capped and pool size bounded so `max concurrency × pool size` stays well under the instance ceiling. Exhaustion **fails closed** — requests are rejected, never served unfiltered.
- **AD-12 Surface-composed endpoints** — one request returns article + visible sections + tags + permission + TOC together, rather than fine-grained resources the client must combine.
- **AD-13 Logs and errors never carry content** — structured logs carry request ID, actor ID, resource ID, outcome. Never section content, revision diffs, or above-level titles. Database errors are caught and re-shaped before surfacing.
- **AD-14 Sections are first-class rows; redaction is row filtering** — an Article is an ordered set of `Section` rows each with an optional permission level. **Level floor:** a Section's level is always at least its Article's level. **Positions are server-owned and never leave the API** — a Section has a stable opaque `id`; no ordinal is ever serialized; reordering submits a new sequence of visible ids and the server splices withheld Sections back by stored neighbours, ties resolving toward the earlier neighbour. **Visible-count thresholds:** any rule counting sections (FR-33's three-heading rule) counts **visible** sections only.
- **AD-15 A Revision snapshots the whole section set** — captures the full ordered set at one save. Diffs are computed between Revisions and filtered by section level like any other read. A Revision is written from the resulting state of `head` after applying submitted operations, never from a client-supplied document. **Rollback** is expressed as the operations transforming `head` into Revision *n*, **restricted to Sections the actor may see**; Sections outside their visibility stay at `head`.
- **AD-16 Filtering precedes pagination, in SQL** — the predicate is applied inside the query before `LIMIT`/`OFFSET` and before any count. Filtering a fetched page in the service layer is forbidden. Counts, page sizes, and "has more" flags are computed over the filtered set only.
- **AD-17 Per-section, level-tagged search index** — Postgres FTS indexes each section separately, tagged with the **maximum of the section's level and its article's level**. The filter is applied in the query, not to the rendered snippet. Article titles and tags are indexed at the **article's** level.
- **AD-18 Exactly one trusted token issuer in production** — a single configured JWKS URL, asserted at startup; the API **refuses to boot** if more than one issuer is configured or if the issuer is a loopback or private address. Every token is validated for signature, `iss`, `aud`, and expiry; a failing token is rejected, never downgraded to anonymous. The dev issuer is never deployed to AWS.
- **AD-19 No asynchronous infrastructure in v1** — every behaviour is synchronous with its causing request. FR-24's three-day reminder is submitter-triggered with an elapsed-time gate; notifications are written by the action producing them. No EventBridge, SQS, or worker Lambda.
- **AD-20 Infrastructure and delivery are code** — all AWS resources in AWS CDK (TypeScript) in the same repository. **GitHub Actions is the only path to production**, running the AD-3 lint gate, the AD-4 contract test, the test suite, Drizzle migrations, and the deploy. No console-click resources; no hand-applied migrations.
- **AD-21 Section content is markdown, sanitized on write** — authored through a WYSIWYG editor so no member touches markup; **sanitized server-side on write** against an allow-list; the client renders sanitized output and never `dangerouslySetInnerHTML`s raw content. Markdown is the single source for diffing, full-text extraction, heading structure, and link parsing.
- **AD-22 The browser never holds a durable credential** — the access token lives **in memory only** (never `localStorage`/`sessionStorage`); the refresh token is an **httpOnly, Secure, SameSite cookie**; a strict **Content-Security-Policy** is served with the application shell.
- **AD-23 Internet reach without a NAT Gateway** — the function runs inside the VPC in private subnets; RDS accepts connections only from the function's security group and is never publicly reachable. JWKS is served from cached keys refreshed through a lightweight egress path (VPC endpoint, or keys mirrored into Secrets Manager reached by VPC endpoint). **Migrations run from a CI job executed inside the VPC**, not from a GitHub-hosted runner.
- **AD-24 Client routing must not rewrite API denials** — the SPA fallback is a **CloudFront Function scoped to non-API paths**, never a distribution-wide custom error response.
- **AD-25 Writes are per-Section operations applied to `head`** — `update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])`, never a whole document. Applied to current `head`, not the revision the editor was opened against. **An operation naming a Section the actor cannot see is rejected outright.**

**Conventions binding on every story**

- Entity names use PRD Glossary terms verbatim; one module directory per owned entity, plural; repository methods actor-first.
- **UUID v7 primary keys, generated application-side** (native `uuidv7()` is PG 18, unavailable on burstable RDS).
- **Article URLs carry the ID** with an optional slug for readability. **Nothing resolves by title.**
- `timestamptz`, UTC, ISO 8601 at the boundary. **Absolute dates in UI, never relative.**
- Permission levels stored as an **ordinal** so comparison is `<=`.
- Domain errors thrown by services; HTTP shaping only in the global exception filter.
- Actor context is request-scoped and injected, never global.
- Config via environment variables; secrets in AWS Secrets Manager; never committed.
- Migrations via Drizzle Kit, versioned, committed, applied in CI.
- Local dev: PostgreSQL in Docker, **major version pinned to match RDS**.
- Audit records written to a dedicated `audit_event` table by the acting module's service — never to logs. Actor, action, resource, timestamp; **no content**.
- **Testing:** AD-4's byte-identical denial test and a per-repository actor-parameter test are contract tests run in CI. Permission behaviour is tested with dev-issuer tokens minted at each Role.
- API versioning is path-prefixed (`/v1`).
- **Cost envelope: under ~$40/month at 40 members.** A NAT Gateway (+$32.85) breaks it on its own.

**Infrastructure, environments, and operations**

- Production on AWS; development entirely local. **No dev RDS instance and no preview environment that targets production.**
- Backups are RDS automated snapshots with **7-day retention explicitly configured**; the restore path is exercised once before launch.
- Monitoring is CloudWatch: Lambda errors and duration, RDS connection count against the AD-11 ceiling, and 4xx/5xx rates at API Gateway.

**Integration and dependency requirements**

- **The auth service does not exist yet and is a hard dependency.** It must supply stable identity, team/subteam affiliation, and the Member's three Grants. Mitigated by the dev issuer and the fixed token contract — WikiDocs must be fully buildable and testable before auth exists, with going live a configuration change.
- Grant legibility is a requirement *on* the auth service, carried forward from retired FR-12.
- Incumbent file stores (Google, Microsoft, Kenesto) are not read from, written to, or migrated in v1. Content arrives by hand.

**Data-model additions not present in the PRD**

- `Section` as a first-class row carrying its own permission level (AD-14).
- `Tag → designates overview Article` (FR-17, required by FR-27's assembly).
- `Flag` anchors to a **Section**, not an Article (AD-25/ERD) — so a flag on a redacted Section is invisible along with it.
- `audit_event` table owned by a dedicated `audit` module.
- `Member` is a projection of the external auth identity, not an owned account.

### UX Design Requirements

Extracted from `DESIGN.md` (visual identity) and `EXPERIENCE.md` (behaviour) as one contract. **Both spines win on conflict with any mock or Figma import.**

UX-DR1: **Design token system.** Implement the full token set from `DESIGN.md` frontmatter as the single source of truth — colours (22 light + dark tokens), the eight-step typography ramp (display, title, heading, subheading, body, ui, meta, label), the 4px spacing scale plus `gutter`/`rail-left`/`rail-right`/`measure`, and four radii. No component may hardcode a value that exists as a token.

UX-DR2: **Persistent header.** Wordmark in `{colors.accent}` with the "TigerRacing Encyclopedia" lockup beneath at `{typography.label}` scale, a full-width search field on `{colors.fill}`, a notifications bell with unread count, and the account cluster. **Identical on every surface** — the one fixed thing.

UX-DR3: **Role-variable tab bar.** Article tabs render conditionally on the Member's Role at that Article's level: `View` → Article · History · Flag; `Comment` → adds Suggest; `Edit` → adds Edit; `None` → no page (404). **Unavailable tabs are absent, not disabled.** Rest `{colors.ink-soft}`, active `{colors.ink}` at weight 700 with a 2px `{colors.accent}` underline. No pills, boxes, or background fills.

UX-DR4: **Permission badge.** Always present directly beneath the article title at every level including `everyone`, non-interactive, **monochrome**: `everyone` = 1px solid border, no glyph, weight 700; `trusted` = 2px solid, lock glyph, weight 700; `secret` = 2px double, lock glyph, weight 800. The scale is monotonic — more restriction reads as more border.

UX-DR5: **Tag chip.** Pill (`{rounded.full}` — the only fully round form in the system), transparent fill, `{colors.rule-strong}` hairline, label in `{colors.accent}`. Always links to Tag detail. Rendered under the permission badge on Articles and as Main Page tile labels.

UX-DR6: **Table-of-contents rail.** Generated from heading structure, **two levels deep**, top-level entries in `{colors.accent}` and nested in `{colors.ink-soft}`, indented. **Renders only at three or more *visible* headings** (AD-14). A redacted Section's heading never appears, and numbering/anchors must not skip in a way that reveals the omission.

UX-DR7: **Appearance panel.** Right rail, persistent across surfaces so it holds a constant screen position. Three radio options for text size, the selected one marked with a 4px `{colors.accent}` ring. **Below it, the plain-language permission line for the current surface** (FR-36).

UX-DR8: **Conflict alert.** The palette's only amber element. Full-width band above the reconcile columns, 3px `{colors.alert}` left edge on `{colors.alert-surface}`. Leads with reassurance — *"This article changed while you were editing it."* then *"Nothing has been saved or lost."* — and names **all four facts**: what happened, who saved, when they saved, and when the current Member opened their copy. Never offers a one-click resolution that discards either side.

UX-DR9: **Article card.** Shared shell for the Main Page primary block and the search result row: `{colors.surface}` on a `{colors.rule}` hairline at `{rounded.lg}`. Title at `{typography.heading}` in `{colors.accent}` when it links; a `{typography.label}` kicker above when the card needs a category; supporting prose at `{typography.body}` in `{colors.ink-soft}`. Nested lists separated by `{colors.rule-soft}` hairlines with the timestamp right-aligned in `{typography.meta}`.

UX-DR10: **Tag tile.** Main Page grid unit, one per top-level system Tag: `{typography.subheading}` name, one line of `{typography.body}` description in `{colors.ink-faint}`, article count in `{typography.meta}` `{colors.accent}`. **Tiles are uniform; no tile is ever visually promoted** — the grid's job is to show the territory evenly.

UX-DR11: **Buttons.** Exactly two styles. `button-primary` filled `{colors.accent}` with `{colors.surface}` text, **at most one per screen**, always the action that commits. `button-ghost` transparent with a `{colors.rule-strong}` hairline for everything else, including destructive-adjacent actions (Discard), which require confirmation and never use primary styling.

UX-DR12: **Notifications panel.** Bell carries an unread count; opens a panel listing Reviewer assignments, three-day reminders, and new Flags on editable Articles. **A notification never discloses content the recipient cannot access** — a Flag on an Article they hold `None` on produces no notification at all, not a redacted one. Items are markable read and do not reappear once actioned.

UX-DR13: **Flag mode.** `[ASSUMPTION]` The Flag tab enters an annotation mode on the Article: the Member clicks the specific passage the flag anchors to, then writes the comment. Overturnable in favour of an inline hover control with no tab.

UX-DR14: **Article three-column shell.** `{spacing.rail-left}` (216px) TOC rail, a fluid centre column capped at `{spacing.measure}` (66ch), and a `{spacing.rail-right}` (200px) appearance rail. Rails separated by `{colors.rule-soft}` hairlines, **never by background changes** — one sheet of paper with divisions, not three panels. The Main Page drops the left rail and keeps the right.

UX-DR15: **Essentially no elevation.** No shadows on cards, panels, tiles, or the header. Depth comes from the `{colors.ground}`/`{colors.surface}` two-step and hairline rules. The single licensed shadow is on genuinely floating layers (modal/overlay), soft and low-contrast.

UX-DR16: **Denial and existence states.** 404-invisible is indistinguishable from a genuinely nonexistent page in body, status, timing, and payload size, and never mentions permissions. 403-forbidden says what the Member *can* do instead. A redacted Section is absent from the rendered Article, the TOC, and search snippets — **no placeholder, no gap, no "content hidden" marker**. Tag detail with nothing accessible renders as a Tag with no Articles and **never says "3 hidden."**

UX-DR17: **Editor protection states.** Save-blocked renders the conflict state with both versions side by side as peers and nothing written until the Member saves a merged result. **Unsaved-changes-on-navigate is intercepted and confirmed** — the draft is client-side, making this the only way to lose work in v1, and it must be hard to do by accident.

UX-DR18: **Empty states explain the next action rather than the absence.** Teamless Main Page gets distinct copy and its own primary article ("How TigerRacing is put together"), not an emptied personalized page. No-open-flags shows the article is clean rather than an empty table. Search-with-no-results offers tag browse as the fallback, names the missing thing, and invites writing it. Empty notifications state that nothing needs attention.

UX-DR19: **Cold load.** Article and Search render structure before content — rails, tab bar, and title area hold their space so the page does not reflow under the reader. **No spinners on the article body.**

UX-DR20: **Suggested Change lifecycle.** Four states, all visible to the submitter: *submitted* (no Reviewer), *awaiting review* (Reviewer assigned, reminder available after three days), *approved* (folded into a Revision, submitter credited), *rejected* (preserved with its outcome, never silently discarded).

UX-DR21: **Accessibility floor.** Every interactive element keyboard reachable and operable with a visible focus state; tab order follows reading order (header, left rail, content, right rail). `:focus-visible` renders a `{colors.accent}` outline at 2px with offset and is **never suppressed**. Permission is never colour-alone. Contrast meets WCAG AA against measured values — `ink-faint` is restricted to metadata and never carries meaning available nowhere else; **raw `{colors.accent}` on dark grounds is forbidden (1.49:1)**. `prefers-reduced-motion` disables what motion exists. Articles use real heading hierarchy — correct headings and correct TOC navigation are the same problem. **Images carry alt text and the authoring flow prompts for it on insert rather than allowing a silent skip.**

UX-DR22: **Voice and tone.** WikiDocs speaks like a competent teammate explaining something, never a system reporting status. Main Page tagline: *"Everything TigerRacing knows, in one place."* **No product copy may imply public access or unrestricted editing.** Permission described in plain sentences, never role jargon. Denials never apologise and never hint. **Timestamps are absolute, never relative** — a wiki spanning fourteen years cannot afford "2 years ago."

UX-DR23: **Dark mode.** A warm-neutral dark retaining the violet bias so both modes read as one system. The accent lightens to `{colors.accent-dark}`; the raw `#510087` fails legibility on dark and must never be used there. Swap happens at the token layer, not per component.

UX-DR24: **Reader text sizing behaviour.** Three steps (small / medium / large), persisted per Member across sessions and surfaces, scaling `{typography.body}` and its descendants **only** — chrome, labels, and metadata never scale.

UX-DR25: **Header search behaviour.** Present on every surface in the same position. Submitting navigates to the Search results surface rather than showing an inline dropdown — **v1 has no typeahead**. On the results surface the field **retains the query** rather than clearing, so a Member can refine instead of retyping.

UX-DR26: **Desktop-only responsive posture.** v1 targets desktop web at a 1180px content maximum. Layouts must **reflow rather than break** — rails stack above content below roughly 900px — but no mobile-specific design is in scope and no mobile mocks exist.

### FR Coverage Map

Covers the **v1 slice only** — the 13 in-v1 FRs plus the v1 home surface. The remaining FRs in the inventory above are the v2 target and are intentionally unmapped here.

- **FR-13** Create article → Epic 1 (title + Permission Level column defaulted, initial Revision), Epic 2 (creation from the rich editor)
- **FR-14** Rich text editing → Epic 2
- **FR-15** Internal links → Epic 2
- **FR-16** Media embedding → Epic 2
- **FR-17** Tagging → Epic 2
- **FR-18** Revision recording → Epic 1 (write path + snapshot shape), Epic 2 (Revisions from per-Section operations)
- **FR-19** History viewing → Epic 3
- **FR-20** Rollback → Epic 3
- **FR-29** Tag hierarchy browsing → Epic 4
- **FR-30** Random article → Epic 4
- **FR-31** Full-text search → Epic 4
- **FR-33** Article table of contents → Epic 1
- **FR-34** Reader display preferences → Epic 1
- **v1 home surface** (recent Articles + Tag list) → Epic 4, replacing Epic 1's bare article index

**Seam coverage.** S1, S2, S4, S5 land in Epic 1's schema and repository layer. S3 is split deliberately: the per-Section index **row shape** is written in Epic 1 and populated by every write from then on; the query that reads it arrives in Epic 4. No epic may defer a seam to a later epic.

**Deferred to v2, unmapped by design:** FR-1…FR-9, FR-36, FR-21…FR-28, FR-32, FR-35.

## Epic List

Four epics, v1 only. Dependencies run strictly forward — each epic builds on earlier ones and none requires a later one.

Epic count is deliberately low. The architecture and UX spines are both `status: final` and heavily specified, so direction changes between epics are unlikely; and every epic touches `modules/articles` and `modules/sections`, so finer splits would churn the same files rather than isolate risk.

### Epic 1: Read an Article

A person can create a bare Article and read it properly — real typography, the three-column shell, a working table of contents, and a text size that persists.

**FRs covered:** FR-13 (create, title only), FR-18 (initial Revision recorded), FR-33, FR-34

**Carries all five seams.** The schema is written once, here: Sections as first-class rows with stable opaque ids and server-owned positions (S1), actor-first repository signatures (S2), per-Section write operations with Revisions snapshotting the full ordered Section set (S4), `author_id` on every Revision plus a one-row `members` table (S5), and the per-Section search index row shape (S3) — populated from this epic onward even though nothing queries it until Epic 4.

**Also in scope:** the monorepo laid out per the architecture spine's source tree; Drizzle schema and versioned migrations against local PostgreSQL 17 in Docker; the full design token system (UX-DR1); persistent header (UX-DR2); three-column article shell (UX-DR14); no-elevation rules (UX-DR15); cold-load structure-before-content (UX-DR19); accessibility floor — keyboard, focus-visible, measured AA contrast (UX-DR21); dark mode at the token layer (UX-DR23); reader text sizing behaviour (UX-DR24).

**Authoring here is a plain markdown textarea**, not the WYSIWYG editor. Storage is already markdown per AD-21, so Epic 2 replaces the input surface without touching the write path or the schema. This is what makes Epic 1 standalone rather than a scaffolding epic with no user outcome.

**Plus** a bare article index route so Articles are reachable. Epic 4 replaces it with the real home surface.

### Epic 2: Author and connect content

Writing feels like a document editor — nobody touches markup, nothing is lost to a stale tab, and Articles stop being islands: they link to each other, carry images and PDFs, and get labelled with Tags.

**FRs covered:** FR-14, FR-15, FR-16, FR-17, plus FR-13 and FR-18 completed

**Editing:** TipTap WYSIWYG covering multi-level headings, paragraphs, bold/italic, ordered and unordered lists, and tables; markdown sanitized server-side on write against an allow-list, with the client never rendering raw content (AD-21); writes submitted as per-Section operations against current `head` (AD-25); conflict detect-and-warn with side-by-side manual reconcile and no destructive one-click resolution (UX-DR8); unsaved-changes navigation interception (UX-DR17); at most one primary button per screen (UX-DR11); voice and tone rules including absolute timestamps (UX-DR22).

**Connecting:** internal link targets picked from existing Articles rather than typed as URLs; images inline and PDFs attached, stored in private S3 and served by API-issued presigned URLs with a 5-minute lifetime (AD-10, minus the permission check that arrives in v2); alt text prompted on image insert rather than silently skippable (UX-DR21); Tags created or chosen from existing suggestions, rendered as tag chips (UX-DR5).

*Merged from a previously separate "Connect content" epic: links, media, and tagging are all editor insertions against the same files, and splitting them would have reopened the editor three times.*

### Epic 3: Trust the history

Every save is recoverable and attributable. Undo for a wiki, and the answer to *"is this still current, and who wrote it?"*

**FRs covered:** FR-19, FR-20

**In scope:** the Revision list showing author, timestamp, and count; diff between any two Revisions; rollback expressed as the operations that transform `head` into the target Revision, appending a new Revision rather than deleting intervening ones (AD-15). **No Role split in v1** — the list and diffs are both open, because there are no Roles yet. The split arrives with FR-19 in v2 and changes only the guard, not the surface.

### Epic 4: Find things

Retrieval and browsing — the point at which a pile of Articles becomes a corpus someone can actually use.

**FRs covered:** FR-31, FR-29, FR-30, plus the v1 home surface

**In scope:** PostgreSQL full-text search over the per-Section index rows written since Epic 1, covering titles, body, and Tags, with exact or near-exact title matches ranking first; tag browsing; random Article; the v1 home surface listing recent Articles and the Tag set, replacing Epic 1's bare index; article card and tag tile components (UX-DR9, UX-DR10); header search behaviour with no typeahead and query retention on the results surface (UX-DR25); empty states that name the next action, including search-with-no-results falling back to tag browse (UX-DR18).

**Not in scope:** permission filtering of results (FR-32) and the personalized or generic Landing Page (FR-27, FR-28). Both are v2 — they need Grants and team affiliation respectively.

## Epic 1: Read an Article

A person can create a bare Article and read it properly — real typography, the three-column shell, a working table of contents, and a text size that persists. This epic writes the schema once and carries all five v1 seams.

**Binding on every story in this epic:** repository methods take the actor as their first parameter (S2, AD-3), even though v1's actor is the single user and the parameter changes no behaviour. A repository is the only place a raw Drizzle query may appear.

### Story 1.1: Project scaffold and design tokens

As a developer,
I want the monorepo, local database, and design token system standing exactly as the architecture and UX spines prescribe,
So that every later story starts from the prescribed structure instead of negotiating it.

**Acceptance Criteria:**

**Given** an empty repository
**When** the scaffold is created
**Then** the tree matches the architecture spine's source tree — `apps/client` (Vite + React), `apps/api` (NestJS with `src/modules/`, `src/auth/`, `src/common/{guards,filters}`, `drizzle/`), `packages/contracts`, `tools/dev-auth`
**And** `tools/dev-auth` is created empty with a README noting it is a v2 artifact
**And** pinned versions are React 19.x, Vite 8.x, NestJS 11.2.x, Drizzle ORM 0.45.x, Node.js 24.x, esbuild 0.28.x — not NestJS 12, not Drizzle 1.0-rc

**Given** the scaffold exists
**When** local development starts
**Then** PostgreSQL 17 runs in Docker with its major version pinned to match the eventual RDS target
**And** Drizzle Kit migrations are versioned and committed, applied by command rather than by hand-edited SQL

**Given** the UX spine's `DESIGN.md` frontmatter
**When** the token layer is implemented
**Then** all 22 colour tokens, the eight-step typography ramp, the 4px spacing scale with `gutter`/`rail-left`/`rail-right`/`measure`, and the four radii exist as the single source of truth
**And** no component hardcodes a value that exists as a token
**And** dark mode swaps at the token layer rather than per component, with raw `{colors.accent}` never applied to dark grounds

**Given** any surface
**When** it renders
**Then** the persistent header shows the wordmark in `{colors.accent}` with the "TigerRacing Encyclopedia" lockup beneath, and a search field on `{colors.fill}` that is present but inert until Epic 4
**And** the notifications bell and account cluster are absent, because both are v2 surfaces
**And** no shadows appear on cards, panels, tiles, or the header — depth comes from the ground/surface two-step and hairline rules

**Given** any interactive element
**When** it receives keyboard focus
**Then** `:focus-visible` renders a 2px `{colors.accent}` outline with offset, never suppressed
**And** measured contrast for `ink`, `ink-soft`, and `ink-faint` against `ground` and `surface` meets WCAG AA, verified rather than assumed
**And** `prefers-reduced-motion` disables whatever motion exists

**Given** the viewport
**When** the layout renders
**Then** content is capped at a 1180px maximum
**And** below roughly 900px the rails stack above the content rather than breaking
**And** no mobile-specific design is built — v1 is desktop web, and reflow is the whole responsive requirement

### Story 1.2: Create an Article with a title

As a writer,
I want to create a new Article by giving it a title,
So that a place exists to put knowledge before I have written any of it.

**Acceptance Criteria:**

**Given** the schema
**When** this story is implemented
**Then** an `articles` table exists with a UUID v7 primary key generated application-side, a title, `timestamptz` created/updated stamps, and a `permission_level` column stored as an ordinal and always written as `everyone` in v1
**And** a `members` table exists holding exactly one row, the single v1 user
**And** no other tables are created by this story

**Given** I am on the article index
**When** I create an Article with a title that no Article currently uses
**Then** the Article is created and appears in the index
**And** its URL carries the Article's ID alone — the spine's optional readability slug is not implemented, and nothing resolves by title
**And** the Article has no body yet; the editor arrives in Story 1.3 and the read surface in Story 1.4

**Given** an Article already uses a title
**When** I try to create another with the same title
**Then** the collision is reported before the Article is created, and no row is written

**Given** any Article exists
**When** I open the bare article index route
**Then** every Article is listed with its title and an absolute timestamp, never a relative one
**And** this index is explicitly temporary scaffolding that Epic 4's home surface replaces

### Story 1.3: Write Section content, with every save appending a Revision

As a writer,
I want to write an Article's body and have each save preserved as an immutable Revision,
So that my work is recorded, attributed, and recoverable from the first thing I ever write.

**Acceptance Criteria:**

**Given** the schema
**When** this story is implemented
**Then** a `sections` table exists where each Section is a first-class row carrying `article_id`, a stable opaque UUID v7 `id`, a server-owned position, markdown `content`, and its own `permission_level` column that v1 always writes as `everyone` and never reads
**And** a `revisions` table exists recording `article_id`, `author_id`, a `timestamptz`, and the full ordered Section set at that save
**And** an Article's body is **never** stored as a single markdown blob on the `articles` row

**Given** I am editing an Article
**When** the client submits a save
**Then** it submits explicit per-Section operations against stable Section ids — `update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])` — never a whole document
**And** the server applies them to current `head`
**And** a Section absent from the payload is not rewritten

**Given** a save is applied
**When** the Revision is written
**Then** it is written from the resulting state of `head` after applying the operations, never from a client-supplied document
**And** it records `author_id` for the acting Member
**And** no in-place update path to Section content exists anywhere in the codebase

**Given** an Article created in Story 1.2 that has never been saved
**When** I make its first save
**Then** an initial Revision is written attributed to the creator, completing FR-13's "creation produces an initial Revision"
**And** an Article with an empty Section set is a legitimate Revision, not an error

**Given** any Revision exists
**When** any later operation runs
**Then** that Revision is never modified and never deleted

**Given** I am writing content
**When** I use the editor in this story
**Then** it is a plain markdown textarea per Section, which Epic 2 replaces with the WYSIWYG editor without changing the write path or the schema

**Given** Section positions
**When** the API serializes an Article
**Then** no ordinal is ever sent to the client — ordering reaches it only as the sequence of Section ids

### Story 1.4: Read an Article in the three-column shell

As a reader,
I want an Article rendered as a document rather than a form,
So that I can read two thousand words about brake fluid without fighting the page.

**Acceptance Criteria:**

**Given** an Article with Sections
**When** I open it
**Then** it renders in the three-column shell — a 216px `{spacing.rail-left}` rail, a fluid centre column capped at `{spacing.measure}` (66ch), and a 200px `{spacing.rail-right}` rail
**And** rails are separated by `{colors.rule-soft}` hairlines, never by background changes

**Given** Section content stored as markdown
**When** it renders
**Then** the client renders sanitized output and never `dangerouslySetInnerHTML`s raw content
**And** the Article uses real heading hierarchy rather than styled text

**Given** the API serves an Article
**When** the client requests it
**Then** one request returns the Article with its Sections and everything the surface needs, rather than fine-grained resources the client must combine

**Given** an Article is loading
**When** the page first paints
**Then** the rails, tab area, and title hold their space so the page does not reflow under me
**And** no spinner appears on the article body

**Given** the article page
**When** I navigate by keyboard
**Then** tab order follows reading order — header, left rail, content, right rail

**Given** v1 has no Permission Levels
**When** the article page renders
**Then** the permission badge and the role-variable tab bar are absent, both being v2 surfaces

### Story 1.5: Navigate a long Article by its table of contents

As a reader,
I want a contents rail generated from the Article's headings,
So that I can jump straight to the section I need instead of scrolling for it.

**Acceptance Criteria:**

**Given** an Article whose Sections carry three or more headings
**When** I open it
**Then** a table of contents renders in the left rail, derived automatically from heading structure rather than hand-maintained
**And** it nests two levels deep, with top-level entries in `{colors.accent}` and nested entries in `{colors.ink-soft}`, indented

**Given** an Article with fewer than three headings
**When** I open it
**Then** no table of contents renders at all — it is absent, not an empty rail

**Given** the count that decides whether the table of contents renders
**When** it is computed
**Then** it counts **visible** Sections only, so that v2's redaction changes nothing about this rule

**Given** a table of contents entry
**When** I activate it by mouse or keyboard
**Then** the view moves to that Section
**And** anchors are derived from the Section's stable id rather than from mutable heading text

### Story 1.6: Set my reading text size

As a reader,
I want to choose a text size that stays chosen,
So that a long Article is legible without me zooming the whole browser every visit.

**Acceptance Criteria:**

**Given** the right rail
**When** an Article renders
**Then** an appearance panel offers three text-size options, the selected one marked with a 4px `{colors.accent}` ring
**And** the panel holds the same screen position across surfaces

**Given** I choose a text size
**When** I return in a later session
**Then** the choice still applies
**And** it is stored against the Member row rather than only in the browser, so v2's multi-user case needs no migration

**Given** a text size is applied
**When** the page renders
**Then** it scales `{typography.body}` and its descendants only
**And** chrome, labels, and metadata never scale

### Story 1.7: Index Section content for search

As a reader who will search later,
I want every Section indexed as it is written,
So that Epic 4's search covers everything in the wiki rather than only what was written after search shipped.

**Acceptance Criteria:**

**Given** the schema
**When** this story is implemented
**Then** the PostgreSQL full-text search index has one row **per Section**, not per Article
**And** Article titles and Tags are indexed at the Article level
**And** the index row carries a level column, unused in v1, that v2 populates with the maximum of the Section's level and its Article's level

**Given** a Section is created, updated, or deleted
**When** the write is applied
**Then** its index row is created, updated, or deleted in the same request
**And** no scheduler, queue, or worker performs the update

**Given** this story ships
**When** it is complete
**Then** no user-facing behaviour has changed — this is a seam story, and Epic 4 is where it becomes visible

## Epic 2: Author and connect content

Writing feels like a document editor — nobody touches markup, nothing is lost to a stale tab — and Articles stop being islands: they link to each other, carry images and PDFs, and get labelled with Tags.

**Binding on every story in this epic:** writes remain per-Section operations applied to current `head` (S4, AD-25), and Section content remains markdown sanitized server-side on write (AD-21). No story here introduces a whole-document write or a client-trusted HTML path.

### Story 2.1: Write an Article in a rich text editor

As a writer,
I want to format an Article the way I would in a document editor,
So that I can write documentation without learning markup first.

**Acceptance Criteria:**

**Given** I am editing an Article
**When** the editor loads
**Then** it is a WYSIWYG editor replacing Story 1.3's textarea, with no raw markup as the primary interface
**And** the write path, per-Section operations, and schema are unchanged from Story 1.3

**Given** the editor
**When** I format content
**Then** multi-level headings, paragraph text, bold, italic, ordered lists, unordered lists, and tables are all authorable
**And** each is stored as markdown

**Given** I save content
**When** the server receives it
**Then** the markdown is sanitized server-side against an allow-list before it is written
**And** the stored content is the sanitized form, so every later consumer reads the same safe value

**Given** sanitized content
**When** the client renders it
**Then** it never uses `dangerouslySetInnerHTML` on raw content

**Given** an Article with several Sections
**When** I edit it
**Then** each Section is editable in place, and adding, deleting, or reordering Sections emits the corresponding per-Section operation

**Given** the editor is open
**When** I look at the page
**Then** at most one `button-primary` is present and it is the action that commits
**And** Discard uses ghost styling and requires confirmation, never primary styling

### Story 2.2: Be warned instead of overwriting a stale copy

As a writer,
I want a save against an out-of-date copy refused rather than applied,
So that nothing I or anyone else wrote is silently destroyed by a tab left open since Tuesday.

**Acceptance Criteria:**

**Given** I opened the editor against a given Revision
**When** I save and the Article has not advanced
**Then** the save applies normally

**Given** I opened the editor against a given Revision
**When** I save and the Article has advanced since
**Then** the save is refused and no Revision is written
**And** the write is rejected by the server, not prevented by the client

**Given** a save was refused
**When** the conflict state renders
**Then** an amber band appears above the reconcile columns — the only amber element in the product — with a 3px `{colors.alert}` left edge on `{colors.alert-surface}`
**And** it leads with reassurance: what happened, then that nothing has been saved or lost
**And** it names all four facts: what happened, who saved, when they saved, and when I opened my copy

**Given** the conflict state
**When** both versions render
**Then** they render side by side as peers — theirs live, mine unsaved
**And** I reconcile manually and save a merged result
**And** no one-click resolution exists that discards either side

**Given** v1 has a single user
**When** this story is tested
**Then** the target case is the same person in two browser tabs, which is the stale-tab scenario the design targets — not simultaneous typing

### Story 2.3: Not lose unsaved work by navigating away

As a writer,
I want leaving a dirty editor to require confirming,
So that the one way to lose work in v1 is hard to do by accident.

**Acceptance Criteria:**

**Given** an editor with unsaved changes
**When** I navigate away, close the tab, or follow a link
**Then** the navigation is intercepted and I must confirm before it proceeds

**Given** an editor with no unsaved changes
**When** I navigate away
**Then** nothing is intercepted

**Given** the draft
**When** it exists before a save
**Then** it lives client-side and nothing is written to the server until save, and the interface says so where it matters

### Story 2.4: Link one Article to another

As a writer,
I want to link to another Article by picking it,
So that a reader following a reference lands on the right page and the link keeps working when titles change.

**Acceptance Criteria:**

**Given** I am editing an Article
**When** I insert an internal link
**Then** I choose the target from a picker over existing Articles rather than typing a URL

**Given** an inserted internal link
**When** it is stored
**Then** it references the target Article's ID, so renaming the target's title does not break it

**Given** a rendered Article containing an internal link
**When** a reader activates it
**Then** they land on the target Article

**Given** an internal link whose target no longer exists
**When** the Article renders
**Then** the link resolves to a plain 404 with nothing disclosed about the target

### Story 2.5: Embed images and attach PDFs

As a writer,
I want to put a diagram or a datasheet in an Article,
So that documentation carries the artifact and not just a description of it.

**Acceptance Criteria:**

**Given** the schema
**When** this story is implemented
**Then** a `media` table exists recording the owning **Section**, not merely the owning Article, so v2's permission check has a place to live

**Given** I insert an image
**When** it uploads
**Then** it renders inline in the Article body
**And** the authoring flow prompts for alt text on insert rather than allowing a silent skip

**Given** I attach a PDF
**When** a reader opens it
**Then** it is downloadable or viewable

**Given** stored media
**When** it is served
**Then** v1 serves it from a **public static uploads folder** with no access control and no expiring URL
**And** this is a **deliberate throwaway**: media in v1 exists to prove images and PDFs render and format correctly, not as a feature anyone depends on
**And** v2 replaces it wholesale with private S3, API-issued presigned URLs at a 5-minute lifetime, and the containing-Section permission check (AD-10). The serving path is expected to be rewritten, not extended

**Given** the throwaway serving path
**When** v2 arrives
**Then** the `media` table's owning-Section reference survives the rewrite unchanged, which is why it is recorded now — reconstructing which Section an image belonged to after the fact is manual work

**Given** the open deployment decision
**When** v1 is deployed anywhere other than local-only
**Then** the public uploads folder bypasses a shared-password gate, since static files sit outside the application. Local-only deployment makes this moot; the shared-password option does not

### Story 2.6: Tag an Article by topic

As a writer,
I want to label an Article with topics,
So that it can be found by subject rather than only by remembering its title.

**Acceptance Criteria:**

**Given** the schema
**When** this story is implemented
**Then** a `tags` table and an Article-to-Tag join exist
**And** an Article may carry several Tags

**Given** I am tagging an Article
**When** I type
**Then** existing Tags are suggested, so near-duplicates are less likely to be created
**And** I may create a new Tag when none fits

**Given** an Article carrying Tags
**When** it renders
**Then** each Tag appears as a pill chip with a transparent fill, a `{colors.rule-strong}` hairline, and a label in `{colors.accent}` — the only fully round form in the system
**And** each chip renders as a link to that Tag's route
**And** because Story 4.3 builds the browse surface behind that route, this story ships it as a minimal list of the Tag's Articles — enough that the chip is never dead, and Story 4.3 replaces it with the full surface including tiles and empty states

**Given** v1 has no Landing Page
**When** Tags are created
**Then** no Tag is marked top-level or system, and no Tag designates an overview Article — both exist to assemble the v2 Landing Page

## Epic 3: Trust the history

Every save is recoverable and attributable. Undo for a wiki, and the answer to *"is this still current, and who wrote it?"*

**v1 has no Role split.** FR-19 gates the Revision list at `View` and diffs at `Edit`; with no Roles in v1, both are open. The split arrives in v2 as a guard on surfaces this epic already builds — it changes who may call them, not what they do.

### Story 3.1: See an Article's revision history

As a reader,
I want to see who changed an Article and when,
So that I can judge whether it still describes the current car before I act on it.

**Acceptance Criteria:**

**Given** an Article with Revisions
**When** I open its History
**Then** I see every Revision listed with its author and an absolute timestamp, plus the total revision count
**And** timestamps are absolute dates, never relative — a wiki spanning fourteen years cannot afford "2 years ago"

**Given** the Revision list
**When** it renders
**Then** it is ordered newest first
**And** it shows no content — author, timestamp, and count only

**Given** an Article created but never edited since
**When** I open its History
**Then** the single initial Revision from Story 1.3 appears, attributed to its creator

### Story 3.2: Compare two Revisions

As a writer,
I want to see exactly what changed between two Revisions,
So that I can understand an edit without reading the whole Article twice.

**Acceptance Criteria:**

**Given** an Article with two or more Revisions
**When** I select any two from the history
**Then** their differences are displayed

**Given** a diff
**When** it is computed
**Then** it is computed per Section from the stored markdown, not from rendered HTML
**And** it is assembled from the Sections the repository returns, so v2's Section-level filtering applies to it with no change to the diff logic itself

**Given** two Revisions with Sections added, removed, or reordered between them
**When** the diff renders
**Then** additions, removals, and moves are each distinguishable

### Story 3.3: Roll an Article back to a prior Revision

As a writer,
I want to restore an Article to how it was,
So that a bad edit costs a click rather than a rewrite.

**Acceptance Criteria:**

**Given** a prior Revision
**When** I roll back to it
**Then** the rollback is expressed as the per-Section operations that transform current `head` into that Revision
**And** it appends a **new** Revision rather than deleting the intervening ones
**And** the new Revision is attributed to whoever performed the rollback, not to the original author

**Given** a rollback has been performed
**When** I open the history
**Then** every intervening Revision is still listed and still comparable

**Given** the rollback path
**When** it is implemented
**Then** it uses the same operation model as an ordinary save, so v2's "restricted to Sections the actor may see" rule becomes a filter on the operation set rather than a separate code path

## Epic 4: Find things

Retrieval and browsing — the point at which a pile of Articles becomes a corpus someone can actually use.

**Not in this epic:** permission filtering of results (FR-32) and the personalized or generic Landing Page (FR-27, FR-28). Both are v2 — one needs Grants, the other needs team affiliation.

### Story 4.1: Search for an Article by keyword

As a reader,
I want to type a word I already know and get the Article containing it,
So that I can recover one specific detail without opening three cloud drives or interrupting anyone.

**Acceptance Criteria:**

**Given** the per-Section index rows written since Story 1.7
**When** I submit a search
**Then** results are drawn from Article titles, Section body content, and Tags
**And** the search runs as a PostgreSQL full-text query against the index, not a `LIKE` scan

**Given** a query that exactly or nearly matches an Article title
**When** results rank
**Then** that Article ranks first

**Given** any result
**When** it renders
**Then** it indicates which Article the hit belongs to
**And** it uses the shared article-card shell — `{colors.surface}` on a `{colors.rule}` hairline at `{rounded.lg}`, title at `{typography.heading}` in `{colors.accent}`

**Given** a corpus in the low thousands of Articles
**When** I search
**Then** results return in roughly two seconds or better

**Given** counts, page sizes, and any "has more" flag
**When** they are computed
**Then** they are computed inside the query rather than over a fetched page, so v2 can add the security predicate without restructuring pagination

### Story 4.2: Search from anywhere and refine without retyping

As a reader,
I want the search field present on every surface and holding my query when results load,
So that refining a search costs a word instead of a retype.

**Acceptance Criteria:**

**Given** any surface
**When** it renders
**Then** the header search field is present in the same position, activating the inert field from Story 1.1

**Given** I submit a query
**When** the results load
**Then** I navigate to the search results surface — there is no inline dropdown and no typeahead in v1
**And** the field retains my query rather than clearing

**Given** a query returning nothing
**When** the results surface renders
**Then** it names the missing thing, offers tag browse as the fallback, and invites writing the Article
**And** it does not render an empty list with no next action

### Story 4.3: Browse Articles by Tag

As a reader,
I want to open a Tag and see everything under it,
So that I can learn the shape of a topic area without knowing what to search for.

**Acceptance Criteria:**

**Given** a Tag chip anywhere in the product
**When** I activate it
**Then** I land on that Tag's browse surface listing every Article carrying it

**Given** a Tag with no Articles
**When** I open it
**Then** it renders as a Tag with no Articles and states the next action
**And** it never renders a count of Articles not shown

**Given** the full Tag set
**When** I open the Tag index
**Then** each Tag renders as a uniform tile — `{typography.subheading}` name, one line of description in `{colors.ink-faint}`, article count in `{typography.meta}` `{colors.accent}`
**And** no tile is ever visually promoted above another

### Story 4.4: Jump to a random Article

As a reader,
I want a control that opens an Article at random,
So that I stumble into things I would never have known to look for.

**Acceptance Criteria:**

**Given** any Article exists
**When** I activate Random Article
**Then** I land on one, chosen at random

**Given** the selection query
**When** it runs
**Then** eligibility is decided inside the query rather than by fetching and filtering, so v2 adds the grant check without changing the selection mechanism

### Story 4.5: Land on a home surface that shows what exists

As a reader,
I want an entry page showing recent Articles and the available Tags,
So that arriving at WikiDocs shows me the territory instead of an empty search box.

**Acceptance Criteria:**

**Given** I open the application root
**When** the home surface renders
**Then** it lists recently edited Articles with absolute timestamps, and the full Tag set as tiles
**And** it replaces the bare article index from Story 1.2

**Given** the home surface
**When** it renders
**Then** it drops the left rail and keeps the right one, so the appearance panel holds a constant screen position across surfaces

**Given** the home surface
**When** it renders its tagline
**Then** it reads *"Everything TigerRacing knows, in one place."*
**And** no copy anywhere in the product implies public access or unrestricted editing — Wikipedia's *"the free encyclopedia that anyone can edit"* contradicts two non-goals and is explicitly rejected
**And** the product speaks like a competent teammate explaining something, never like a system reporting status

**Given** an empty corpus
**When** the home surface renders
**Then** it explains the next action rather than the absence

**Given** this surface
**When** it is built
**Then** it is explicitly the v1 stand-in for FR-27 and FR-28 — it carries no team personalization, no generalist-before-niche ordering, and no niche sampling, all of which need affiliation from the auth service
