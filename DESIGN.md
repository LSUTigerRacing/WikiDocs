# WikiDocs — Design Document

Everything needed to pick this project up: what it is, what ships when, how it's built, and what's still undecided. This is the consolidated, standalone record — it replaces the planning artifacts it was distilled from.

**Status:** planning complete, build not started.

---

## Contents

1. [Why this exists](#1-why-this-exists)
2. [What it does](#2-what-it-does)
3. [The permission model](#3-the-permission-model)
4. [Release plan — v1 to v3](#4-release-plan--v1-to-v3)
5. [The five seams v1 must build](#5-the-five-seams-v1-must-build)
6. [Architecture](#6-architecture)
7. [The decision that reshaped the design](#7-the-decision-that-reshaped-the-design)
8. [Design system](#8-design-system)
9. [Experience rules](#9-experience-rules)
10. [Non-goals](#10-non-goals)
11. [Rejected alternatives](#11-rejected-alternatives)
12. [Accepted risks](#12-accepted-risks)
13. [Open questions](#13-open-questions)
14. [Build plan](#14-build-plan)
15. [Glossary](#15-glossary)
16. [Success metrics](#16-success-metrics)

---

## 1. Why this exists

TigerRacing is a ~40-person student Formula SAE team that replaces about a quarter of itself every year, so it loses knowledge structurally rather than accidentally.

Fourteen years of documentation — onboarding material, systems maintenance, hard-won details about specific cars — sits across three disconnected file stores (Google, Microsoft, Kenesto) with no naming convention, no filtering, and no way to judge whether the author knew what they were talking about. Onboarding is heavy, deep knowledge leaves with the people who held it, and design mistakes recur. At yearly advisory boards, alumni routinely identify errors a pre-2018 document would have prevented.

WikiDocs replaces the file pile with persistent, editable article pages, so the same unit of knowledge stays at the same address across generations.

**What makes it worth building rather than buying** — alongside cost and integration with the team's other planned in-house services — is the permission model: content carries an ordered sensitivity level, and each member holds a separate role at each level. That lets the organization restrict genuinely sensitive material while leaving the bulk of its knowledge open, and lets a non-lead member with deep expertise hold editing rights without being promoted.

### The six jobs, in the order they were named

- **Get effective fast without burning a senior member's time** — a new member understands what a subteam does and why, on their own, in their first weeks.
- **Recover a specific detail mid-task** — a member who already has the vocabulary gets one number or procedure without opening three cloud drives or interrupting a lead.
- **Deposit knowledge that would otherwise leave** — a departing or graduated member writes down what only they know, at low friction.
- **Keep sensitive material sensitive** — some content stays restricted *without making the whole wiki feel locked*.
- **Trust what is on the page** — a reader acts on documentation without independently verifying it first.
- **Correct the record cheaply** — anyone who spots something wrong can say so in seconds, not in a rewrite.

---

## 2. What it does

If you know Wikipedia, you already know most of this. The resemblance is deliberate — members arrive already knowing how to read the page, and that familiarity is worth more than originality here.

### Reading

- Articles at permanent addresses, with a table of contents generated from the heading structure.
- A home page showing the shape of what exists — topics, overview articles, and a deliberate sample of niche ones — so someone three weeks in can find out what their subteam actually does.
- Keyword search over titles, body content and tags. Exact or near-exact title matches rank first. Returns within roughly two seconds at the expected corpus size (low thousands of articles).
- Browse by tag, or jump to a random article.
- Reader text size, persisted across sessions. This is an accessibility affordance, not a preference toy.

### Writing

- A rich-text editor covering multi-level headings, paragraphs, bold/italic, ordered and unordered lists, and tables. Nobody touches markup.
- Internal links are picked from existing articles rather than typed as URLs.
- Images render inline; PDFs are attached.
- Tags, with existing ones suggested during tagging to limit near-duplicate creation.

### History and correction

- Every save produces an immutable revision recording author, timestamp, and full content state. Revisions are never modified or deleted.
- Compare any two revisions; roll back to a prior one — which **appends** a new revision rather than deleting intervening ones.
- **Flags.** Anyone who can read a page can mark one passage as doubtful in seconds. It doesn't modify content; it tells the editors. Resolving one records who and when.
- **Suggested changes.** A member with real knowledge but only comment rights proposes a change, optionally assigning a reviewer. A reminder becomes available three days after assignment. Approval produces a revision crediting the original submitter; rejection preserves the proposal and its outcome rather than discarding it.

### Conflict handling

Two members editing the same article at different times both keep their work, without either needing to know the other was there.

A save against an advanced article is **refused** — not merged, not overwritten. Both versions render side by side, and the notice names who saved, when they saved, and when the current member opened their copy. There is deliberately **no one-click "keep mine"** — that button discards another member's work for the price of a misclick.

The design target is the **stale tab** left open for days, not simultaneous typing, which is rare on a team this size.

---

## 3. The permission model

The differentiator, and the single hardest engineering requirement in the product. Everything else bends around it.

Most tools have one dial: are you allowed in, or not. WikiDocs has two, crossed.

### Dial one — Permission Level (how sensitive is the content)

Every article carries exactly one of three fixed, totally ordered levels:

| Level | Rank | Meaning |
|---|---|---|
| `secret` | most sensitive | Restricted material. Its existence is hidden from members granted `None`. |
| `trusted` | middle | Sensitive but not secret. |
| `everyone` | least sensitive | The default posture; the bulk of the wiki should live here. |

The order is hardcoded and unchangeable by any actor, including the Super Admin. It is not a preference — **the total order is what makes "create at any level below your ceiling" a well-defined operation.** Levels cannot be created, deleted, renamed, or reordered.

### Dial two — Role (what may you do)

Always evaluated *relative to a level*:

| Role | Permits |
|---|---|
| `Edit` | Everything `Comment` permits, plus creating and editing articles, **comparing revisions (diffs)**, rolling back, approving or rejecting suggested changes, and resolving flags |
| `Comment` | Everything `View` permits, plus submitting suggested changes, assigning a reviewer, and reminding a reviewer |
| `View` | Reading articles, **viewing the revision list** (author, timestamp, count — not diffs), and raising flags |
| `None` | Nothing. Existence is hidden. |

### Crossing them — Grants

A **Grant** binds one level to one role for one member. Every member holds exactly three — one per level. Their effective role on any article is read directly from the grant at that article's level. **No inheritance is computed across levels.**

Worked example — a member holding `{secret: None, trusted: View, everyone: Edit}`:

| Article level | Effective role | What they experience |
|---|---|---|
| `everyone` | `Edit` | Full authoring, diffs, rollback, approvals |
| `trusted` | `View` | Reads it, sees the revision list, can flag — no Edit affordance is rendered at all |
| `secret` | `None` | **404.** No title, no metadata, no search hit, no link target, never selected by Random Article |

That third row is the whole point, and it is why this is hard. The rule is not "block the page" — it is **leave no trace**. A search result, a tag listing, a table-of-contents entry, a media URL, a revision timestamp, a notification, a result count, even **gaps in a numbering sequence** all reveal information. A wiki that blocks the article page and leaks the title through search has not protected anything.

### Two rules that keep it coherent

**Monotonicity — grants are non-increasing as level rises.** A member's role at a more sensitive level may never exceed their role at a less sensitive one. `{secret: Edit, trusted: None, everyone: None}` is rejected on save with a stated reason — enforced server-side, not only in the assigning interface.

**Ceilings.** A member's ceiling is the highest level at which they hold `Edit`. It bounds two operations: they may classify a new article at their ceiling or below, and they may reclassify an existing article up to their ceiling. Higher levels are neither offered nor accepted server-side. There is no silent default — level is a required field at creation. Every reclassification is audited with actor and timestamp.

### Denial semantics

| Actor's grant at the resource's level | Response | Meaning |
|---|---|---|
| `None` | **404** | *You may not know this exists.* |
| At least `View`, lacking the role for the action | **403** | *You may not do this.* |

The 404 must be **indistinguishable from a genuinely absent resource** in status, timing, and payload size — and the 403 and 404 shapes are asserted byte-identical by contract test. Search, Random Article, tag browse, link targets, media URLs, TOC entries, notifications, and result counts all obey the same rule.

The 403 governs direct requests. In the interface, **actions a member cannot perform are absent, not disabled** — a `View`-only member sees no Edit tab at all rather than a greyed one.

### Section redaction

A **section** within an article can be withheld from members below a specified level while the article itself stays readable.

Redaction is not an extra permission system. A section is a first-class row carrying its own level, so a section the actor may not see is **simply a row the repository does not return**.

- A section's level is always **at or above** its article's level. Without this floor, a below-level member could match a permissive section inside a restricted article and thereby learn the article exists.
- The table of contents is derived from the sections actually returned, so a redacted heading is **structurally absent** rather than filtered out afterwards.
- Any rule that counts sections — such as the TOC rendering at three or more headings — counts **visible** sections only.
- This holds regardless of role on the containing article: a member with `Edit` at `everyone` never receives a `secret` section to render, diff, or roll back.
- Media inside a redacted section is unreachable by a member below that section's level; permission is verified on the containing **section**, not merely the containing article.
- A flag anchors to a section, so a flag on a redacted section is invisible along with it.

A below-level member's rendering shows **no placeholder, no heading, and no numbering or anchor gap** that reveals a removal.

### What WikiDocs does not own

Grant *assignment* is not a WikiDocs surface. A single hardcoded Super Admin and all grant management live in the organization's auth microservice. WikiDocs reads a member's three grants from the authenticated profile and enforces them; it exposes no way to change them, and grant-change audit belongs to the auth service.

**That service does not exist yet. It is the single biggest risk in the project.**

A grant change takes effect within one access-token lifetime — **bounded at one hour**, not instant. There is no kill switch.

### Grant legibility — a requirement on the auth service

A non-technical officer must be able to answer *"what can this person see?"* from one screen, in plain language rather than a three-by-four grid. This was the founding worry behind the product. The screen moved to the auth service; the requirement did not. WikiDocs carries the reader-facing half itself — every surface states the current member's access in one plain sentence.

---

## 4. Release plan — v1 to v3

Delivery was split. **v1 is a single-user wiki with no accounts and no permissions; v2 is the full product above.** Nothing is cancelled — everything deferred is deferred, not dropped.

Release numbers were renumbered on 2026-08-22: old `v2`→`v3`, old `v1.5`→`v2.5`. `v1` was deliberately *not* renumbered, because most occurrences remained true of the new v1.

| Release | What it is |
|---|---|
| **v1** | Single-user wiki. One person, one corpus, no accounts, no permissions. Usable notetaker-grade product. |
| **v2** | The permissioned product — grants, roles, levels, redaction, review workflow, the auth service. |
| **v2.5** | Reader typeface selection. |
| **v3** | Legacy importer, mobile, editor dashboard, article-linking verifier, lookup refinement, semantic search. |

### Why the split

Two blockers stalled epic breakdown, both rooted in a service that does not exist:

- The auth service is unbuilt, and nothing ships to production before it does.
- Reviewer assignment and flag notification need *other* members' grants, which the token supplies only for the current actor.

A single-user v1 removes both by removing the dependency. It also clears three more items off the critical path: draft loss on token expiry, the NAT Gateway pressure on the cost envelope, and the alum-ceiling decision.

**What v1 does not do: validate the differentiator.** Both headline metrics measure a 40-person team. v1 is a technical de-risking release, not a product-market one — flat adoption numbers from it say nothing about the permission model.

### v1 — in scope

Everything below, with permission clauses removed:

| Feature | v1 form |
|---|---|
| Create article | Unique title. **No permission level field** — the column exists and is always `everyone`. |
| Rich-text authoring | Headings, paragraphs, bold/italic, lists, tables. Conflict detect-and-warn on save **retained** — it protects the stale tab across two browser tabs, not two people. |
| Internal links | Targets picked from existing articles |
| Media | Images inline, PDFs attached |
| Tagging | Existing tags suggested. **No top-level system tag or overview-article designation** — that exists to assemble the personalized landing page. |
| Revisions | Immutable, author + timestamp + full ordered section set |
| History | **No role split** — list and diffs both available |
| Rollback | Appends a new revision |
| Tag browsing | — |
| Random article | — |
| Search | Keyword full-text over titles, body, tags |
| Table of contents | Three or more headings |
| Reader text size | Persisted |

**Plus one v1-only surface:** a plain home page — recent articles and the tag list. Scaffolding that the personalized landing page replaces in v2.

### v1 — deployment posture (unresolved)

"Not a public wiki. No unauthenticated access to any surface, in any form" is a hard non-goal, and a single-user v1 has no authentication. **It must not be deployed to a public URL as-is.**

*Working assumption until overridden:* v1 runs **local-only** — no AWS deployment, no CDK stack, no RDS. This matches the existing posture (development runs entirely local; there is no dev RDS instance), removes the v1 infrastructure epic entirely, and defers the cloud architecture decisions to v2 alongside auth.

The alternative — deploy behind a single shared password or HTTP basic auth — is a small addition if v1 needs to be reachable by others. Reversible either way; the seams are unaffected.

### v2 — deferred from v1

Identity, affiliation, and denial semantics · levels, roles, and grants · classification and reclassification · section redaction · the plain-language access statement · suggested changes, reviewers, and reminders · flags and triage · the personalized and generic landing pages · permission-filtered results · notifications.

Architecture deferred with them: three-place authorization, uniform denial shaping, the permission cache rules, token verification and JWKS, bounded revocation, the media permission check, the security predicates, the search index level tag, the single-issuer assertion, the browser credential rules, and the NAT-free egress path. The `audit_event` table and `audit` module defer too — v1 has no auditable authorization events.

Because v1 runs local-only, **all AWS infrastructure lands in v2**: CDK stack, Lambda, RDS, CloudFront, API Gateway, the CI deploy path, connection bounding, and the SPA routing fix.

### v2.5 — reader typeface selection

A single scoped feature extending the existing text-size preference. Explicitly *not* licence to introduce a second typeface before then.

### v3 — the long tail

- **Legacy importer.** A GPT wrapper that reads the three incumbent stores. This is also where historical-accuracy triage happens. Note the tension it inherits: imported content is machine-processed and was *not* authored by a fellow engineer in-product, which is the premise trust-by-default rests on.
- **Mobile.** Deferred despite the highest-frequency journey (a spec lookup mid-task) naturally happening on a phone at the car. Flagged as the first thing to re-examine if adoption stalls. When mobile work begins, **that flow is the one to design first** — search, article read, jump-to-section, and flag — not a shrunken home page.
- Editor dashboard · article-linking verifier · lookup refinement beyond keyword search · semantic search.
- **Article lifecycle** (delete, archive, supersede, merge). Not formally scheduled, but named as the most likely v3 addition — see [Accepted risks](#12-accepted-risks).

### No current plan

Video and CAD/3D media · native mobile app · per-subteam lateral scoping · rate limiting · Postgres row-level security · RDS Proxy · container migration off Lambda. The last four are deferred-with-a-trigger rather than rejected; each has a named condition that would make it necessary.

---

## 5. The five seams v1 must build

Cheap now, expensive-to-impossible later. **A v1 story that drops one of these is a defect, not a simplification.**

### S1 — Sections are first-class rows

A `sections` table: `article_id`, stable opaque `id`, server-owned position, `content`, and a `permission_level` column that v1 always writes as `everyone` and never reads. **Not a markdown blob on the article.**

*Why:* the blob model was tried and rejected — see [section 7](#7-the-decision-that-reshaped-the-design). Converting later means rebuilding the editor, revisions, diff, rollback, and the search index at once.

### S2 — Repository methods take the actor first

`findByTag(actor, tag)` from the first commit. In v1 the actor is the single user and the parameter changes no behaviour.

*Why:* retrofitting this touches every repository method and every call site simultaneously — the change most likely to miss one and leak.

### S3 — Search index rows are per section, not per article

Level tagging defers; row grain does not.

*Why:* changing what an index row *means* forces query, snippet, and ranking logic to change together.

### S4 — Writes are per-section operations applied to `head`

`update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])`. **Never a whole document.** Revisions snapshot the full ordered section set.

*Why:* also simply the right design for single-user undo and history.

### S5 — `author_id` on every revision, and a `members` table with one row

⚠️ **Not reversible.** Revisions written without an author cannot be backfilled — that attribution is gone permanently, and the entire point of the product depends on it. One column, one row.

---

## 6. Architecture

**Paradigm:** layered modular monolith behind a guarded API, with a static SPA client. One deployable NestJS service, internally split into modules that own their entities, each layered `controller → service → repository`. The client is a static React bundle holding no data access of its own.

Not microservices — WikiDocs is *one* service in the team's network, alongside auth.

### Layers

| Layer | Owns | May depend on |
|---|---|---|
| `client` | Rendering, editing, routing | the API, over HTTP |
| `controller` | HTTP shape, guards, DTO validation | its own module's service |
| `service` | Domain logic, cross-module orchestration | own repository, other modules' services |
| `repository` | Data access, permission filtering | Drizzle, own module's tables, and the shared security predicates |

### Shape

```
Browser (React SPA) ──> CloudFront ──> S3 (static bundle)
       │
       │ JWT bearer
       ▼
  API Gateway ──> NestJS on Lambda ──> RDS PostgreSQL
                        │
                        ├── issues presigned URL ──> S3 (media, private)
                        └── JWKS, cached ──────────> Auth service (external)

Browser ──X──> RDS            (forbidden — no second data path)
Browser ┄┄┄┄> S3 media        (presigned URL only)
```

### Stack

| Layer | Choice | Version |
|---|---|---|
| **Frontend** | React | 19.x |
| | Vite | 8.x |
| | TipTap (or equivalent WYSIWYG) | current |
| **Backend** | NestJS | 11.2.x — **not 12** yet. 12 was alpha when this was planned and carries a CommonJS→ESM migration; it has since gone stable, so moving is an open decision |
| | Node.js | 24.x (`nodejs24.x` on Lambda; enters Maintenance 2026-10-20) |
| | Drizzle ORM | 0.45.x — **not 1.0**, release-candidate |
| | esbuild | 0.28.x — **v2 only**, for bundling the compiled output onto Lambda. Never the build tool: it emits no decorator metadata, which breaks Nest's dependency injection |
| **Data** | PostgreSQL | 17.x on RDS `db.t4g.micro` — **not 18**, unavailable on burstable classes |
| | Postgres full-text search | — |
| | S3 | media, private |
| **Infra** | AWS Lambda + API Gateway | — |
| | S3 + CloudFront | — |
| | AWS CDK (TypeScript) | 2.x |
| | GitHub Actions | the only path to production |

No UI system is inherited — WikiDocs is built from primitives against the design tokens, not on shadcn, MUI, or an internal system.

Two version pins are deliberate: NestJS 12 and Drizzle 1.0 both look newer, and neither is a drop-in upgrade. Drizzle 1.0 is still a release candidate; NestJS 12 went stable after planning, so revisiting that pin is a decision to make deliberately, before real code piles up — not an upgrade to take in passing. PostgreSQL 17-not-18 has a knock-on effect — no native `uuidv7()`, so IDs are generated application-side.

### Source tree

```
wikidocs/
  frontend/               # Vite + React SPA — no data access
  backend/                # NestJS
    src/
      modules/
        articles/         # owns Article + Section; exports the security predicates
        revisions/
        tags/
        flags/
        review/
        notifications/
        media/
      auth/               # JWT verification, JWKS cache, actor context
      common/
        guards/           # route-level authorization
        filters/          # uniform denial shaping
    database/             # Docker setup, schema, versioned migrations, connection pool + Drizzle client
  packages/
    contracts/            # shared DTOs and token shape
  tools/
    dev-auth/             # local token issuer — never deployed
```

### Authorization is enforced in three places, not one

Each layer covers what the others structurally cannot. **All three are required.**

| Layer | Answers | Catches |
|---|---|---|
| **Guard** (controller) | May you invoke this route? | Direct access to a forbidden article |
| **Repository signature** | Which rows may you see? | Leaks through search, tags, random, landing |
| **Exception filter** | What does a denial look like? | Inconsistent errors that reveal existence |

**Guards alone are not enough, and that is structural rather than a preference.** A guard runs *before* the query. Asked for `GET /articles?tag=brakes`, it correctly answers "yes, you may browse tags" — and then the query returns fourteen rows, one of which is `secret`. The guard was right; the leak happened after it.

The fix is a rule about function signatures:

```ts
articlesRepo.findByTag(actor, 'brakes')   // the only signature that exists
```

There is no `findByTag(tag)` to call by accident. A developer who forgets permissions cannot get the code to compile — a much better guarantee than a developer who remembers.

### The binding rules

**Data path**

- The client never reaches the database or S3 directly. All data access goes through the API. The bundle is static and contains no credentials; the only S3 access it performs is following a presigned URL the API issued.
- A repository is the **only** place a raw Drizzle query may appear.

**Authorization**

- Repository functions expose no overload that omits the actor. Enforced by lint rule and review.
- The `articles` module exports **two canonical security predicates** — `visibleArticles(actor)` and `visibleSections(actor)` — as composable query fragments. Other modules may compose them and may import nothing else from `articles`. **There is exactly one expression of each.**
- **Composition contract:** a predicate must *restrict* the result set and may never be weakened. It is composed as an `INNER JOIN` with the condition in `WHERE`; it may not appear in a `LEFT JOIN … ON` clause, be combined under `OR` or negated, be applied to a subquery whose outer query reintroduces the rows, or be omitted from any projection that returns a section's or article's fields. *If a query cannot be written under those constraints, the predicate is not the problem — the query is.*
- **Filtering precedes pagination, in SQL.** The predicate is applied inside the query, before `LIMIT`/`OFFSET` and before any count. Filtering a fetched page in the service layer is forbidden — short pages report how many rows were hidden.
- Denial is shaped centrally in one exception filter, never per-handler, with an explicit default branch so no unmapped exception (including a database constraint error carrying a title) can escape.
- **No shared cache of permission-filtered content.** Any response whose content depends on the actor's grants is cached per actor or not at all. ETags are never derived from filtered result sets.
- **Logs and errors never carry content.** Structured logs carry request ID, actor ID, resource ID, and outcome — never section content, revision diffs, or titles at a level the reader lacks. Database errors are caught and re-shaped before they surface.

**Content and mutation**

- All content mutation **appends** a revision. No in-place update path exists; rollback appends rather than deletes.
- Every write carries the base revision it was opened against. If the article has advanced, the write is **rejected** and the reconcile flow runs. Optimistic concurrency, never last-write-wins.
- Writes submit **explicit operations against stable section ids**, applied to current `head` — not to the revision the editor was opened against. An operation naming a section the actor cannot see is rejected outright. Because untouched sections are absent from the payload, they are never rewritten.
- A revision is written from the resulting state of `head` after applying the submitted operations — never from a client-supplied document.
- **Rollback** is expressed as the operations that transform `head` into the target revision, **restricted to sections the actor may see**. Sections outside their visibility are left at `head`.
- Section content is stored as **markdown**, authored through a WYSIWYG editor, **sanitized server-side on write** against an allow-list. The client renders sanitized output and never `dangerouslySetInnerHTML`s raw content. Markdown is the single source for diffing, full-text extraction, heading structure, and link parsing.

**Sections and positions**

- **Positions are server-owned and never leave the API.** A section has a stable, opaque `id`; ordering reaches the client only as the *sequence* of ids it receives. No ordinal is ever serialized, so there is no gap to read and nothing to renumber.
- Reordering is expressed by submitting a new sequence of visible ids, and the server splices withheld sections back by their stored neighbours — a withheld section keeps its position relative to the visible sections that surrounded it, ties resolving toward the earlier neighbour.

**Search**

- Postgres full-text search indexes **each section separately**, tagged with the **maximum of the section's level and its article's level**. The filter is applied in the query, not to the rendered snippet — a member below that level cannot match the text at all.
- Article titles and tags are indexed at the **article's** level, so a title never surfaces to a member who cannot see the article.

**Identity (v2)**

- Auth signs JWTs asymmetrically (RS256/ES256) and publishes JWKS. WikiDocs caches the public keys and verifies locally — **no auth call on the request path**, so auth does not become a per-request availability dependency.
- The token carries `sub`, team affiliation, and grants **namespaced per application**.
- Access tokens live **1 hour**; refresh tokens are revocable server-side.
- Production trusts a **single configured JWKS URL**, asserted at startup — the API refuses to boot if more than one issuer is configured or if the configured issuer is a loopback or private address. A token failing signature, `iss`, `aud`, or expiry is rejected, never downgraded to anonymous. **The local dev issuer is never deployed.**
- The access token lives **in memory only** — never `localStorage`, never `sessionStorage`. The refresh token is an **httpOnly, Secure, SameSite cookie**. A strict CSP is served with the application shell.

**Media**

- The media bucket blocks all public access. The API verifies permission on the **containing section**, then issues a presigned URL with a **5-minute** lifetime. No object is reachable without one.

**API surface**

- An endpoint returns what a surface needs in one request — article + visible sections + tags + permission + TOC together — rather than fine-grained resources the client must combine. This keeps client fan-out from multiplying cold starts per page load.
- API versioning is path-prefixed (`/v1`).

**Infrastructure (v2)**

- **No asynchronous infrastructure.** Every behaviour is synchronous with the request that causes it. The three-day reviewer reminder is submitter-triggered with an elapsed-time gate; notifications are written by the action producing them. No EventBridge, no SQS, no worker Lambda. Revisit only when a requirement genuinely cannot be satisfied in-request.
- All AWS resources declared in **CDK** in the same repository. **GitHub Actions is the only path to production**, running the lint gate, the byte-identical denial contract test, the test suite, migrations, and the deploy. No resource created by console click; no migration applied by hand.
- Lambda **reserved concurrency** is capped and pool size bounded such that `max concurrency × pool size` stays well under the instance's connection ceiling. Exhaustion **fails closed** — requests are rejected, never served unfiltered.
- The function runs **inside the VPC in private subnets**; RDS accepts connections only from the function's security group and is never publicly reachable. JWKS is served from cached keys refreshed through a lightweight egress path, so the request path never needs public internet. Migrations run from a **CI job executed inside the VPC**. **A NAT Gateway is provisioned only by a deliberate decision that also revises the cost envelope.**
- The SPA deep-link fallback is a **CloudFront Function scoped to non-API paths**, never a distribution-wide custom error response — the standard fix would silently convert 403/404 into `200 + HTML` and void the denial contract.

### Conventions

| Concern | Convention |
|---|---|
| Entity naming | Glossary terms verbatim: `Article`, `Section`, `Revision`, `PermissionLevel`, `Role`, `Grant`, `Tag`, `Flag`, `SuggestedChange`, `Reviewer`, `Member` |
| Module naming | One directory per owned entity, plural |
| Repository methods | Actor first, always: `find*(actor, …)` |
| Identifiers | UUID v7 primary keys, time-ordered for index locality. **Generated application-side** |
| URLs | Article URLs carry the **ID**, with an optional slug for readability. **Nothing resolves by title** |
| Timestamps | `timestamptz`, UTC, ISO 8601 at the boundary. **Absolute dates in UI, never relative** |
| Permission levels | Ordered enum stored as an ordinal so comparison is `<=` |
| Errors | Domain errors thrown by services; HTTP shaping only in the global exception filter |
| Auth context | Request-scoped and injected, never global |
| Config | Environment variables; secrets in AWS Secrets Manager. Never committed |
| Migrations | Drizzle Kit, versioned, committed, applied in CI. Never by hand against production |
| Local dev | PostgreSQL in Docker, **major version pinned to match RDS** |
| Audit records | Written to a dedicated `audit_event` table by the acting module's service — never to logs. Actor, action, resource, timestamp; **no content** |
| Testing | The byte-identical denial test and a per-repository actor-parameter test are contract tests run in CI. Permission behaviour is tested with dev-issuer tokens minted at each role |
| Cost envelope | **Under ~$40/month at 40 members** — roughly $17–19 verified, with headroom. A NAT Gateway (+$32.85) would break it on its own |

### Environments and operations

Production runs on AWS; development runs **entirely local**. There is no dev RDS instance and no preview environment that targets production.

Backups are RDS automated snapshots with **7-day retention explicitly configured**, not left to a console default. Restore is a new instance from a snapshot, and the restore path is exercised once before launch. Revisions are never deleted, so the database *is* the content archive.

Monitoring is CloudWatch: Lambda errors and duration, RDS connection count against the concurrency ceiling, and 4xx/5xx rates at API Gateway.

### Core entities

```
ARTICLE ||--o{ SECTION          : "ordered set of"
ARTICLE ||--o{ REVISION         : "has"
REVISION ||--o{ SECTION_SNAPSHOT: "captures"
ARTICLE }o--o{ TAG              : "carries"
SECTION ||--o{ FLAG             : "anchors"
ARTICLE ||--o{ SUGGESTED_CHANGE : "receives"
SECTION ||--o{ MEDIA            : "embeds"
TAG     ||--o| ARTICLE          : "designates overview"
SUGGESTED_CHANGE ||--o| REVISION: "becomes when approved"
MEMBER  ||--o{ REVISION         : "authors"
MEMBER  ||--o{ FLAG             : "raises"
```

`Section` carries a permission level at or above its article's — this is where redaction lives. A `Flag` anchors to a **section**. `Member` is a projection of the external auth identity, not an owned account. `Tag → designates overview` is what makes the landing page assemblable.

---

## 7. The decision that reshaped the design

**The most important call in the architecture.** It explains why several rules above look unusual, and it is worth reading once.

Early drafts stored an article as one blob of text, with redacted sections tracked separately. An adversarial review found that this fails in four places at once — the renderer, the table of contents, search snippets, and diffs each had to re-implement the same filter, and any one of them forgetting is a leak. Worse, renaming a heading silently detached its redaction, **failing open**.

The fix was to change the data model:

> **A section is a row, with its own permission level.**

Once sections are rows, redaction stops being a special case and becomes **ordinary row filtering** — which the repository rule already enforces:

| Surface | How redaction works now |
|---|---|
| Rendering | The repository never returns the row |
| Table of contents | Derived from returned sections, so the heading is *structurally absent* |
| Search | Index per section, filtered at query time — the text is not matchable |
| Diffs | Per-section, so a below-level editor never receives it |

One modelling decision closed three separate security holes using machinery already in place.

### The bug it introduced, and what actually fixed it

Worth knowing, because it shows how subtle this area is.

If an editor only *receives* the sections they can see, then saving the article writes back only those sections — **silently destroying every `secret` section in it**. That is a data-loss path on the most common permission shape on the team.

The first fix was a rule: *carry withheld sections forward*. A later review round found that rule was itself broken — it carried forward from the revision the editor was *opened* against, which meant a concurrent edit to a hidden section got silently reverted instead. **The same bug in a new costume.**

What actually fixed it was changing **what a save is**. A write no longer submits a document; it submits **operations** — *update this section, insert after that one, delete this one* — against stable section IDs, applied to the current state:

```
update(id-A, "…")              not:   PUT /articles/42 { sections: [...] }
insert(after: id-A, "…")
reorder([id-C, id-A])
```

A section nobody touched is simply absent from the request, so the server never writes it. The `secret` section survives **because nothing referred to it** — not because a rule said to protect it.

> That is the difference between a guarantee and a reminder, and it is the thing to internalize from this project: **the rules that hold up are the ones where the wrong thing is impossible to express, not the ones where it is forbidden.**

The same move fixed reordering. The client never receives a position number at all — only a sequence of IDs — so there is no gap to reveal where hidden sections sit, and nothing to renumber.

---

## 8. Design system

WikiDocs is **reading-first**. The core act is not clicking around — it is one person reading two thousand words about brake fluid and coming away able to act. Everything visual serves that.

The direction is named **Deep Ink**: warm paper grounds, high-contrast text, and almost no filled colour anywhere in the interface.

The brand purple behaves like an **ink** rather than a brand wash. It appears in the wordmark, in links, in tag chips, and as the 2px underline on an active tab — and essentially nowhere else. There are no coloured headers, no gradient panels, no tinted cards. **When the eye finds colour on a WikiDocs page, that colour is almost always something to click.**

The register is **collegiate technical, not corporate**. Warm neutrals rather than blue-greys keep it from feeling like enterprise software, which matters for a tool built by students who have to want to open it. But nothing is decorative: an article page is a document, and it should look like one.

### Colour tokens

```yaml
# light
ground:        '#FBFAF7'   # the page
surface:       '#FFFEFC'   # anything raised onto it — cards, header, editor canvas
fill:          '#F3F0EA'   # recessed — search inputs, editor toolbars, table headers
ink:           '#1C1720'   # near-black with a violet bias
ink-soft:      '#6E6472'   # secondary prose, inactive tabs
ink-faint:     '#786F66'   # metadata, timestamps, section labels
rule:          '#E6E1DA'   # component edges
rule-soft:     '#F0ECE5'   # within-content division
rule-strong:   '#C9C2B8'   # control boundaries — badge borders, ghost buttons
accent:        '#510087'   # the fixed brand purple, supplied by the team
alert:         '#8A5F0B'   # save conflicts ONLY
alert-surface: '#FBF6EA'

# dark
ground-dark:        '#16131A'
surface-dark:       '#1E1A23'
fill-dark:          '#262030'
ink-dark:           '#EDE9F0'
ink-soft-dark:      '#A79EB2'
ink-faint-dark:     '#8F8699'
rule-dark:          '#302A38'
rule-soft-dark:     '#262030'
rule-strong-dark:   '#3D3547'
accent-dark:        '#C6A3EF'
alert-dark:         '#E0B473'
alert-surface-dark: '#2A2213'
```

The **warmth is the single most identity-carrying decision in the palette** — a neutral grey ground would make this any documentation tool.

Dark mode is a warm-neutral dark, not blue-black — it retains the violet bias so the two modes read as one system. The swap happens **at the token layer, not per component**.

### Measured contrast

Load-bearing pairs, verified rather than assumed. Target is WCAG AA (4.5:1 normal text, 3:1 large text and UI boundaries).

| Pair | Light | Dark |
|---|---|---|
| `ink` on `ground` | 16.9:1 | 15.3:1 |
| `ink-soft` on `ground` | 5.4:1 | — |
| `ink-faint` on `ground` | 4.7:1 | 5.3:1 |
| `accent` on `ground` | 11.8:1 | 8.7:1 (`accent-dark`) |
| **raw `accent` on `ground-dark`** | — | **1.5:1 — forbidden** |

`ink-faint` was darkened from an earlier `#8B8278` (3.6:1, failing) specifically because a reader parses a *"last edited"* timestamp to decide whether an article is current. **Metadata in this product carries meaning, so it must be readable, not decorative grey.**

### Typography

**Manrope throughout**, weights 400–800. A geometric sans with enough width in the lowercase to hold up at body sizes for long reads, and enough character at 800 to carry a title without a second display face. A deliberate single-family system — a serif body was considered and rejected.

The one exception is **`meta` and `label`, which are monospace**. Everything mechanical uses it: timestamps, revision counts, article counts, section labels, and the permission badge.

> *If it is a machine fact, it is monospace; if it is a human sentence, it is Manrope.*

```yaml
display:    Manrope 2rem    / 800 / lh 1.08 / ls -0.035em
title:      Manrope 1.72rem / 800 / lh 1.14 / ls -0.03em
heading:    Manrope 1.24rem / 700 / lh 1.25 / ls -0.02em
subheading: Manrope 1rem    / 700 / lh 1.35
body:       Manrope 0.94rem / 400 / lh 1.6
ui:         Manrope 0.84rem / 500 / lh 1.45
meta:       monospace 0.74rem / 400 / ls 0.02em
label:      monospace 0.63rem / 700 / ls 0.13em
```

The ramp is deliberately short. Articles are written by engineers under time pressure, not designers; a deep type scale would only be applied inconsistently.

Body text holds to a **66ch measure**. Titles and headings take `text-wrap: balance`. Uppercase labels always carry their tracking — uppercase without tracking is the fastest way to make this system look unconsidered.

**Reader text sizing** (small / medium / large) scales `body` and its descendants **only**. Chrome, labels, and metadata never scale — a member who sets Large wants the article bigger, not the navigation.

### Spacing and layout

```yaml
spacing:  1:4px  2:8px  3:12px  4:16px  5:22px  6:30px
gutter:      26px      # standing page margin
rail-left:   216px     # table-of-contents rail
rail-right:  200px     # appearance rail
measure:     66ch      # body text column cap

rounded:  sm:3px  md:5px  lg:6px  full:9999px   (default 5px)
```

The article is a **three-column shell**: TOC rail, a fluid centre column capped at the measure, and an appearance rail. Rails are separated by `rule-soft` hairlines, **never by background changes** — the page reads as one sheet of paper with divisions, not as three panels.

The home page drops the left rail (no TOC on a surface with no headings) and keeps the right one, so the appearance control stays in a constant screen position across surfaces.

Spacing is a 4px-based scale. Sibling groups are laid out with flex or grid `gap` rather than per-element margins.

**v1 is desktop-first at a 1180px content maximum.** Layouts must reflow rather than break — rails stack above content below roughly 900px — but no mobile-specific design is in scope.

### Elevation and shape

**There is essentially no elevation.** No shadows on cards, panels, tiles, or the header. Depth is expressed entirely through the two-step tonal relationship between `ground` and `surface`, plus hairline rules. The single licensed shadow is on genuinely floating layers — a modal or overlay — and even then it stays soft and low-contrast. *A documentation wiki that casts shadows everywhere looks like a dashboard, and this is not a dashboard.*

Radii are small and consistent: `sm` on badges and inline marks, `md` on buttons, inputs, and toolbars, `lg` on cards and tiles. **`full` is used only on tag chips** — their pill shape is what distinguishes a tag from a button at a glance, and it is the one place the system permits a fully round form.

### Components

**Header.** Persistent across every surface — the one fixed thing. Wordmark in `accent` with the "TigerRacing Encyclopedia" lockup beneath at `label` scale, a full-width search field on `fill`, a notifications bell with unread count, and the account cluster.

**Tab bar.** The article's mode switcher, rendered conditionally by role. Rest `ink-soft`; active `ink` at weight 700 with a 2px `accent` underline. **No pills, no boxes, no background fills** — tabs are text with a rule beneath.

| Role | Tabs rendered |
|---|---|
| `View` | Article · History · Flag |
| `Comment` | Article · History · Flag · Suggest |
| `Edit` | Article · Edit · History · Flag · Suggest |
| `None` | *no page — 404* |

**Permission badge.** Directly beneath the article title, always present at every level including `everyone` — so the absence of restriction is itself visible, and members learn the scale by seeing all three. Non-interactive. **Monochrome by decision** — form carries the meaning, not colour:

| Level | Border | Glyph | Weight |
|---|---|---|---|
| `everyone` | 1px solid `rule-strong` | none | 700 |
| `trusted` | 2px solid `rule-strong` | lock | 700 |
| `secret` | 2px double `rule-strong` | lock | 800 |

The scale is deliberately monotonic: **more restriction reads as more border.** The lock appears only on restricted levels, so its presence alone signals *this is not open*.

**Tag chip.** Pill, transparent fill, `rule-strong` hairline, label in `accent`. Always links to tag browse.

**Table-of-contents rail.** Generated from headings, two levels deep. Top-level entries in `accent`, nested in `ink-soft` and indented. Renders only at three or more **visible** headings — absent below that, not empty.

**Appearance panel.** Right rail, persistent. Three radio options for text size, the selected one marked with a 4px `accent` ring. Below it, the plain-language permission line for the current surface.

**Conflict alert.** The amber exception. Full-width band above the reconcile columns, 3px `alert` left edge on `alert-surface`. Headline states what happened in one sentence; body names who saved, when, and when the reader opened their copy.

**Article card.** Shared shell for the home page's primary block and the search result row: `surface` on a `rule` hairline at `lg`. Title at `heading` in `accent` when it links; a `label` kicker above when the card needs a category ("Brakes · start here"); supporting prose at `body` in `ink-soft`. Nested lists separated by `rule-soft` hairlines with the timestamp right-aligned in `meta`.

**Tag tile.** The home page grid unit, one per top-level system tag: `subheading` name, one line of `body` description in `ink-faint`, article count in `meta` `accent`. **Tiles are uniform; no tile is ever visually promoted** — the grid's job is to show the territory evenly.

**Buttons.** Exactly two styles. `button-primary` filled `accent` with `surface` text, **at most one per screen**, always the action that commits. `button-ghost` transparent with a `rule-strong` hairline for everything else — including destructive-adjacent actions (Discard), which require confirmation and **never** use primary styling, which would invite the misclick. There is no third button style.

### Do's and don'ts

**Do** keep colour scarce enough that finding it means something. **Do** use rule weights instead of reaching for shadows or background fills. **Do** let the article column breathe at the measure — full-width body text is the fastest way to make a long article unreadable. **Do** scale only body text with the reader's size preference.

**Don't use colour to indicate permission level.** This was explicitly decided: permission reads through border weight, style, and the lock glyph. *A future contributor will be tempted to make `secret` red — the whole point is that classification is not a warning, and a wiki speckled with red badges reads as hostile.*

**Don't use `alert` for anything except save conflicts.** Its value is entirely in its rarity. If a WikiDocs page is amber, work is at risk.

**Don't use raw `accent` on dark grounds** — use `accent-dark`.

**Don't reintroduce filled colour panels for content regions.** The lavender and yellow blocks in the original Figma frames were placeholders, not a system.

**Don't add a second typeface.** Reader typeface *selection* is a scoped v2.5 feature extending the existing size preference — it is not licence to introduce a display face now.

---

## 9. Experience rules

### Information architecture

**Entry** — Auth service *(external)* → Main Page (a **system surface, not an article**: not editable, no Edit tab, no revisions, assembled from top-level system tags) · Main Page (generic) for a member with no affiliation.

**Discovery** — Tag index (the "territory" view) · Tag detail · Search results · Random Article *(an action, not a surface)*.

**Read** — Article (TOC rail, role-variable tab bar, tags, permission badge, body) · History · Editor · Conflict resolve *(a state of the editor, not a destination)*.

**Contribute** — Flag detail · Suggested change · Review decision · Flag triage.

**Chrome** — Header (identical on every surface) · Appearance panel · Notifications.

### Voice and tone

WikiDocs speaks like **a competent teammate explaining something, not like a system reporting status.** It is written for someone who may be three weeks into their first engineering team, so **it never assumes vocabulary it has not given them.**

**Main Page tagline:** *"Everything TigerRacing knows, in one place."*

This replaced a placeholder carried over from Wikipedia — *"the free encyclopedia that anyone can edit"* — which contradicted two explicit non-goals and would have been the first thing a new member read. **No product copy may imply public access or unrestricted editing.**

- Permission is described in plain sentences, never role jargon: *"You can read this article and flag details, but not edit it."* — never *"Role: View @ trusted."*
- Denials never apologise and never hint. A 403 says what the member can do instead; a 404 is indistinguishable from a genuinely missing page and says nothing about permissions at all.
- The conflict alert leads with reassurance, because the member's instinct at that moment is that they have lost work: *"This article changed while you were editing it."* then *"Nothing has been saved or lost."*
- Empty states explain the next action rather than the absence.
- **Timestamps are absolute, not relative.** *"Last edited 14 Feb 2026"* — a wiki spanning fourteen years cannot afford "2 years ago."

### State patterns

| State | Behaviour |
|---|---|
| **404 — invisible** | Indistinguishable from a genuinely nonexistent page in body, status, timing, and payload size. Never mentions permissions. |
| **403 — forbidden** | Says what the member *can* do. |
| **Teamless home page** | Distinct copy and a distinct primary article ("How TigerRacing is put together"), not an emptied version of the personalized page. |
| **Redacted section** | Absent from the rendered article, the TOC, and search snippets. No placeholder, no gap, no "content hidden" marker. |
| **Save blocked (conflict)** | Save refused, both versions side by side, nothing written until the member saves a merged result. |
| **No open flags** | Shows the article is clean rather than an empty table. |
| **Search, no results** | Offers tag browse as the fallback — the query failed, but the territory is still browsable. Names the missing thing and invites writing it. |
| **Unsaved changes on navigate away** | Intercepted and confirmed. The draft is client-side, making this the **only** way a member can lose work in v1 — it must be hard to do by accident. |
| **Cold load** | Article and search render structure before content — rails, tab bar, and title area hold their space so the page does not reflow under the reader. **No spinners on the article body.** |
| **Tag detail, nothing accessible** | Renders as a tag with no articles. **Never says "3 hidden"** — that would leak existence. |
| **Notifications, empty** | States that nothing needs attention, rather than showing an empty list. |
| **Suggested change lifecycle** | Four states, all visible to the submitter: *submitted* · *awaiting review* (reminder after three days) · *approved* (folded into a revision, submitter credited) · *rejected* (preserved with its outcome). |

### Accessibility floor

- **Keyboard.** Every interactive element reachable and operable with a visible focus state. Tab order follows reading order: header, left rail, content, right rail.
- **Focus is never suppressed.** `:focus-visible` renders an `accent` outline at 2px with offset.
- **Permission is never colour-alone.** Satisfied structurally — the badge uses border weight, style, and a glyph, so the scale survives any colour-vision difference and greyscale printing.
- **Contrast** meets WCAG AA, verified by measurement. `ink-faint` is restricted to metadata and never carries meaning available nowhere else.
- **Reader text sizing** is a first-class accessibility affordance: three steps, persisted, affecting body text throughout.
- **Motion** minimal by default; `prefers-reduced-motion` disables what exists.
- **Structure.** Articles use real heading hierarchy — the TOC is generated from it, so correct headings and correct navigation are the same problem.
- **Images carry alt text**; the authoring flow prompts for it on insert rather than allowing a silent skip.

### Key journeys

**UJ-1 — A first-year finds out what Brakes actually does.** Arrives at the Main Page from an onboarding link. *From your subsystem* presents the Brakes overview as the front door with five real articles beneath it. Internal links carry them onward. *Explore the team* shows all six subsystems with article counts — **the territory they could not have searched for, because they did not have the words.**
→ *Climax:* they can answer "what does Brakes do" without asking a senior member, and trust it because team engineers wrote it.

**UJ-2 — A member gets the spec without interrupting a lead.** Header search, `brake fluid`, exact title match ranks first, jump via the TOC to the spec section.
→ *Climax:* the number, in under a minute. Search works here **because they already had the word** — retrieval, not discovery.
→ *Edge:* the value contradicts what they were told. They open the Flag tab, click that passage, leave a comment — available at `View`, no comment role needed.

**UJ-3 — An alum writes down what only she knew.** Logs in (alumni retain accounts), searches to the article, adds a section on a 2023 failure, saves.
→ *Climax:* knowledge that existed in exactly one head is now attributed, in revision history, reachable by someone who will never meet her.
→ *Edge:* if the alum ceiling lands on `Comment`, this becomes a suggested change with a reviewer.

**UJ-4 — A reader sanity-checks whether an article is current.** Opens History, sees who changed it and when, sees it was edited six weeks ago by the current lead, proceeds.
→ *Climax:* he calibrates trust without needing anyone's permission or attention.
→ *Boundary:* the revision **list** is visible at `View`; **full diffs remain at `Edit`**, because article-level diffs contain redacted section text.

**UJ-5 — Two people collide on the same article.** One opens the editor at 14:02 and is pulled away. Another edits and saves at 15:47. The first returns and saves — refused. Both versions render side by side; the alert names who saved, when, and when she opened hers. She copies his change across and saves the merged result.
→ *Climax:* two people's work ends up in the same article and neither had to know the other was there.

### Wikipedia as reference, and the deliberate departures

| Wikipedia | WikiDocs | Why |
|---|---|---|
| Anyone can edit | Role-gated per permission level | The permission model is the reason this exists rather than Confluence |
| Public | Authenticated members only | Explicit non-goal |
| Main Page is an editable article | Main Page is a system surface | Personalization per subteam and hand-editing don't compose |
| Talk pages for disputes | Flags, anchored to a passage | Lower cost; the person who spots a problem often can't fix it |
| Citations are the trust mechanism | Attribution + trust-by-default | Fellow engineers wrote it; verification ritual costs time better spent on the car |

---

## 10. Non-goals

- **Not an authentication system.** Accounts, login, grant assignment, admin management, and the Super Admin all live in the auth service.
- **Not an administration console.** WikiDocs has no surface for changing anyone's access.
- **Not a public wiki.** No unauthenticated access to any surface, in any form — no preview for recruits, no external tier for sponsors.
- **Not a real-time collaborative editor.** No live co-editing and no automatic merging of divergent edits; the member resolves, the system does not guess.
- **Not a general-purpose ACL system.** Three fixed ordered levels. Per-subteam lateral scoping ("Powertrain content isn't Brakes' business") is a different feature.
- **No article lifecycle in v1.** No delete, archive, supersede, or merge, and therefore no resolution path for duplicate coverage.
- **Not a legacy-document importer in v1.** The GPT wrapper that reads the three incumbent stores is v3.
- **Not a mobile application.** Desktop-first; no native app currently planned.
- **Not a documentation quality enforcer.** Writing guides and workshops are process interventions the organization runs, not product features.
- **Trust-by-default.** No staleness banners, verification stamps, applicability tagging, or author-expertise display. Correctness is maintained by exception through flagging; a per-article freshness ritual contradicts this and is not a v1 fix.
- **Deferred, not rejected:** editor dashboard, article linking verifier, lookup refinement beyond keyword search, semantic search (v3); reader typeface selection (v2.5); video and CAD/3D media (no current plan).

---

## 11. Rejected alternatives

Recorded so they are not re-proposed as though new. Each carries the reason, because the reason is what tells a future reader whether the rejection still holds.

### Build vs. buy

**Confluence and Notion** — rejected on three grounds: **cost**, **inability to shape the permissioning model**, and **integration with future in-house apps**. The permission model is the load-bearing one — an ordered sensitivity scale crossed with a per-level role, letting a non-lead with deep expertise hold editing rights without promotion, is not something either product expresses.

### Content-trust mechanisms

The staleness problem — a 2019 spec read as current by a newcomer — was worked through explicitly and **every mechanism was rejected for v1**:

| Option | Disposition |
|---|---|
| Attribution + last-edited date only | Weak signal; a typo fix falsely refreshes a spec page |
| Explicit verification stamps + staleness banners | **Rejected** — ongoing human cost collides with engineer time being spent on the car |
| Applicability / car-year tagging | **Rejected** — deferred, may revisit |
| Author-expertise display (role + era) | **Rejected** — deferred, may revisit |

**Adopted instead:** trust-by-default with correction *by exception* via flagging.

### Orientation

**Guided onboarding reading lists** ("new to Brakes? read these five, in order") were the most direct attack on onboarding weight, and were rejected on **editorial cost** — they require per-subteam curation every year. Adopted instead: a curated home page personalized by team plus browsable tag hierarchy, since the latter falls nearly free out of the already-planned tagging feature.

### Interface

- **Colour-coded permission levels** — rejected in favour of monochrome form differentiation, so the scale survives colour-vision differences and greyscale. Accepted cost: restriction creep is not visible at a glance and must be measured instead.
- **Editable Main Page** — editable *and* per-team personalized do not compose.
- **Destructive conflict resolution** ("keep mine" / "keep theirs") — discards another member's work with nothing but a confirmation attached.
- **Dead controls** — a greyed-out Edit tab, rejected in favour of absence.
- **Wikipedia's tagline** — contradicts two non-goals.
- **References and footnotes** — out for v1.

### Architecture

- **AWS Amplify Gen 2** — its hosting supports Next.js only up to 15, imposing a framework version ceiling for benefits a private, SSR-free app cannot use.
- **Next.js** — dropped entirely for a Vite + React SPA. SEO is irrelevant (every page requires auth); server components fetching data are forbidden (the client may not touch the database); server rendering is weakened because identity is a browser-held token. What remained was *browser → Next server → API → database*, where a static app gives *browser → API → database*.
- **Supabase** — dropped for AWS; the Pro tier is $25/month and the free tier pauses when idle.
- **Aurora Serverless v2** — roughly 15 seconds to resume from idle, which defeats the quick-lookup journey outright.
- **Postgres row-level security** — deferred rather than rejected: additive under the repository rule, but policy debugging in SQL suits this team poorly.
- **NAT Gateway** — $32.85/month alone breaks the cost envelope that justifies building rather than buying.

### Adoption — routed to process, not product

Concerns about wiki-style documentation failing in practice were routed to **process**: a house guide on writing documentation (prompts like *"list the top 5 things that matter at tech inspection for ___"*) and documentation-writing workshops if quality proves poor.

**Badly written docs are the main failure mode**, and a newcomer cannot tell *"I'm not ready for this"* from *"this is badly written"* — but rewriting them costs engineer time better spent on the car. The writing-prompt idea may eventually warrant a product hook (template scaffolding on article creation); it is not one in v1.

---

## 12. Accepted risks

Deliberate costs, each with the reasoning that made it acceptable and the condition that should reopen it. **These are not open questions — they were decided.**

### Product

**Mobile deferred.** The highest-frequency journey is plausibly a spec lookup mid-task, which naturally happens on a phone at the car. v1 forces a walk to a laptop. *Reopen if adoption stalls; this is the first thing to re-examine.*

**Trust-by-default may age badly.** The product ships **no staleness signal at all**. The accepted failure mode is a member reading a spec written for a car that no longer exists and treating it as current — with *more* confidence than before, because it now comes from the official system. Routing this to the v3 importer covers imported legacy content but **not** content that goes stale inside WikiDocs after launch. Relatedly, **author-expertise verification — named as part of the incumbent pain — is not solved in v1** beyond revision attribution, which shows *who* wrote something but says nothing about their standing.

**Articles accumulate with no way to retire them.** With no delete, archive, supersede, or merge, obsolete articles and duplicate coverage build up with no remedy. **This is structurally the same failure that produced the current file mess, relocated inside a better system.** Bounded for now by small corpus size and by editing in place usually being the right answer — but it becomes real as the wiki ages, and it is the most likely v3 addition.

**In-app-only notification is weakest where it is needed most.** It reaches a member who visits WikiDocs and nobody else — exactly wrong for an alum with no daily reason to open it. Email is the obvious escalation.

### Security and permissions

**Article title uniqueness is an enumeration oracle.** Titles are globally unique with collisions reported before creation, so any member with create rights can probe titles and learn which `secret` articles exist. This **contradicts the invisibility rule** and was accepted deliberately: every actor is a vetted team member, and the leak is a title rather than content.

> **Do not "fix" this by scoping uniqueness to the actor's visible set.** That alternative was considered and rejected as producing a wiki where two members disagree about what exists.

*Reopen if WikiDocs ever admits a less-trusted tier.*

**Grant revocation lags up to one hour.** Access tokens live one hour; a departed member retains prior access until theirs expires. **There is no kill switch.** The tolerance is stated rather than assumed, which is the point — the alternative was an unbounded and unexamined staleness window.

### Operational

**Cold starts of roughly 1–3 seconds** land on the first request after each idle period, several times a day — disproportionately on the quick-lookup journey that can least afford it. Accepted in exchange for near-zero idle cost, which is the build-vs-buy justification. The exit, if it proves intolerable, is a container platform (~$15/month, always warm) and **it changes no module structure**.

**The 12-month AWS Free Tier no longer applies** to accounts created after 2025-07-15; new accounts get a six-month plan plus credits. The steady-state bill, not a free year, is the real number the ~$40/month envelope is measured against.

### Closed

**Redaction bypass via history — no longer a risk.** Earlier drafts accepted that section redaction was read-only while revision history was article-level, so an `Edit`-level member reading diffs would see redacted content. Under the sections-as-rows model, diffs are filtered by section level like any other read. The list-at-`View` / diffs-at-`Edit` split is retained **on its own merits**, not as this mitigation.

---

## 13. Open questions

Blockers are marked; the rest carry a revisit condition rather than a due date.

### Blockers

1. **The auth service does not exist.** WikiDocs hard-depends on it. Mitigated by a dev token issuer and a fixed contract — WikiDocs is fully buildable and testable before auth exists, and going live becomes a configuration change. Not removed. ***Principal external risk.***
2. **Alum permission ceiling.** Keep grants, freeze at a lower ceiling, or drop to comment-only? Comment-only doubles as a knowledge-transfer mechanism. *Before permissions are implemented. Now also an auth-service question.*
3. **Draft loss on token expiry.** The one-hour access token can expire mid-edit, and the unsaved client-side draft is the most protected state in the experience. The silent refresh must not discard it; **the mechanism is unspecified.**
4. **Notification recipients require others' grants.** Deciding who to notify of a flag means knowing other members' grants, which the token supplies only for the current actor. Either notifications resolve at read time against the reader's own grants, or WikiDocs needs a grant mirror. *The one place the synchronous model is under real strain.*

### Non-blocking

5. **Retroactive history classification.** When an article's level is raised, do existing revisions inherit it? *(Working assumption: they retain the level they were written under.)* *Resolve when revision history is built.*
6. **Section reclassification vs. the level floor.** Raising an article above one of its sections violates the floor, and the search index tag derives from both — so reclassification must re-evaluate section levels and reindex. **The rule is not written.**
7. **May a member classify a section above their own ceiling?** They could create a section they cannot then see, making it permanent and invisible to them. Probably rejected; not decided.
8. **Revision list metadata on redacted edits.** An edit touching only a `secret` section still produces a list entry visible at `View`, telling a reader that hidden content changed. Suppressing it weakens the audit trail; keeping it leaks activity.
9. **Targeted freshness check for `secret`.** Revocation lag is accepted at one hour uniformly; a token-version check scoped to `secret` access would revoke the most sensitive content quickly while keeping everyday reads fast.
10. **Request-access path.** `secret` content is undiscoverable by design, so a member who legitimately needs access has no in-product way to learn it exists. Acceptable, or is a request path needed?
11. **Tag governance.** Editors create tags freely with no merge, rename, or dedup tooling — and the home page assembles from top-level system tags, so sprawl degrades the entry surface that carries the orientation metric. **Structural, not cosmetic.**
12. **Article rename and inbound links.** Titles are unique and links point at articles; nothing specifies what happens to inbound links when a title changes. A live concern for a wiki meant to run for years.
13. **Audit trail readability.** Reclassifications, approvals, rollbacks, and flag resolutions are recorded with actor and timestamp, but **nothing lets a human view that record.**
14. **Flag volume.** Flagging at `View` maximizes signal but invites noise, and no triage tooling exists at MVP. *Revisit if volume outgrows manual handling.*
15. **Does in-app-only notification actually reach an alum?** A graduated member has no daily reason to open WikiDocs, so an assigned review could sit indefinitely. Email is the obvious escalation.

### Blocking a specific story

16. **Diff visual language.** Additions, removals, and moves must be distinguishable, but nothing specifies what a diff looks like — and the palette forbids the obvious answer. Amber is reserved exclusively for save conflicts, and the accent is never used to indicate state or severity, so red/green is out. Decide a neutral treatment (background weight, gutter mark, glyph — the same approach permission level uses), or licence an explicit exception to the colour rule. **Resolve before Epic 3 starts.**

### Assumptions in force

- The auth service can supply team/subteam affiliation. **If it cannot, the personalized home page collapses into the generic fallback for everyone** and the orientation metric weakens materially.
- Flagging is entered as a mode from the article's Flag tab, in which the member selects the passage the flag attaches to. *Overturnable in favour of an inline hover control.*
- Alumni retain accounts after graduation; only their permission ceiling is open.

---

## 14. Build plan

Four epics, 21 stories, **v1 only**. Dependencies run strictly forward — each epic builds on earlier ones and none requires a later one. Nothing has been started.

Epic count is deliberately low: the design is heavily specified and settled, so direction changes between epics are unlikely, and every epic touches the same core files. Finer splits would churn the same code rather than isolate risk.

### Epic 1 — Read an article *(7 stories)*

A person can create a bare article and read it properly: real typography, the three-column shell, a working table of contents, and a text size that persists.

**Carries all five seams.** The schema is written once, here.

Also in scope: the monorepo laid out per the source tree; Drizzle schema and versioned migrations against local PostgreSQL 17 in Docker; the full design token system; persistent header; three-column shell; no-elevation rules; cold-load structure-before-content; the accessibility floor; dark mode at the token layer; reader text sizing.

**Authoring here is a plain markdown textarea**, not the WYSIWYG editor. Storage is already markdown, so Epic 2 replaces the input surface without touching the write path or the schema. **This is what makes Epic 1 standalone rather than a scaffolding epic with no user outcome.**

Plus a bare article index route so articles are reachable — Epic 4 replaces it.

### Epic 2 — Author and connect content *(6 stories)*

Writing feels like a document editor — nobody touches markup, nothing is lost to a stale tab, and articles stop being islands.

TipTap WYSIWYG covering headings, paragraphs, bold/italic, lists, and tables; markdown sanitized server-side on write; writes submitted as per-section operations against current `head`; conflict detect-and-warn with side-by-side manual reconcile; unsaved-changes navigation interception.

Internal link targets picked from existing articles; images inline and PDFs attached via presigned URLs; alt text prompted on insert rather than silently skippable; tags created or chosen from existing suggestions.

*Merged from a previously separate "connect content" epic — links, media, and tagging are all editor insertions against the same files, and splitting them would have reopened the editor three times.*

### Epic 3 — Trust the history *(3 stories)*

Every save is recoverable and attributable. Undo for a wiki, and the answer to *"is this still current, and who wrote it?"*

Revision list showing author, timestamp, and count; diff between any two revisions; rollback expressed as the operations that transform `head` into the target, appending a new revision.

**No role split in v1** — list and diffs are both open, because there are no roles yet. The split arrives in v2 and changes only the guard, not the surface.

> ⚠️ **Blocked** on the diff visual language — see [Open questions #16](#blocking-a-specific-story).

### Epic 4 — Find things *(5 stories)*

Retrieval and browsing — the point at which a pile of articles becomes a corpus someone can actually use.

PostgreSQL full-text search over the per-section index rows written since Epic 1, covering titles, body, and tags, with exact or near-exact title matches ranking first; tag browsing; random article; the v1 home surface listing recent articles and the tag set; article card and tag tile components; header search with no typeahead and query retention on the results surface; empty states that name the next action.

**Not in scope:** permission filtering of results and the personalized or generic landing page. Both are v2 — they need grants and team affiliation respectively.

### Known gaps in guidance

- **History, tag index, and tag detail have no mockups.** They're composable from the component and state rules, but with thinner guidance than Epics 1 and 2 receive. History is the first candidate if a mock is wanted — it has the one genuinely unusual rule (list at `View`, diffs at `Edit`).
- **v1 deployment posture is unconfirmed.** Interacts with the media-upload story, which sits outside the application and would bypass a shared-password gate. Decide before anything ships; blocks no story.

---

## 15. Glossary

Fixed vocabulary, used **verbatim** in prose, interface copy, and code identifiers. **Do not introduce synonyms.**

- **Article** — A single wiki page at a stable address; the atomic unit of documentation. Carries exactly one permission level, zero or more tags, an ordered set of sections, and an ordered list of revisions.
- **Section** — A heading-delimited division within an article, and **a first-class row rather than a span of text**. Carries its own permission level, always at or above its article's. Redaction lives here.
- **Revision** — An immutable snapshot of an article's full ordered section set at one save, with author and timestamp.
- **Permission Level** — An ordered classification of content sensitivity. Exactly three, ranked: `secret` > `trusted` > `everyone`.
- **Role** — What a member may do to content: `Edit` > `Comment` > `View` > `None`. Always evaluated relative to a permission level.
- **Grant** — The mapping of one permission level to one role for one member. Every member holds exactly three.
- **Tag** — A named label attached to an article, used for both filtering and hierarchical browsing. A **top-level system tag** additionally designates one article as its overview, which is what makes the home page assemblable.
- **Flag** — A reader-raised marker on a specific section, with an attached comment, queued for editor review. Does not propose replacement text.
- **Suggested Change** — A concrete proposed edit submitted by a member holding `Comment`, requiring approval by a member holding `Edit` before it becomes a revision.
- **Reviewer** — A member assigned to decide on a specific suggested change.
- **Redaction** — A section withheld from members below its permission level, while the containing article remains visible.
- **Member** — An authenticated person in the organization, identified by the external auth service. **A projection of that external identity, not an owned account.**
- **Editor** — Shorthand for a member holding `Edit` at a given article's level. Not a separate status; always relative to specific content.
- **Admin / Super Admin** — **Not WikiDocs concepts.** They exist in the auth service, which owns grant assignment.
- **Landing Page / Main Page** — The authenticated entry surface. **A system surface, not an article:** not editable, no Edit affordance, no revisions.
- **Table of Contents** — The navigable outline of an article, derived from the headings of the sections the reader actually receives.

**Terms deliberately not used:** *Permission* on its own — always **Permission Level** or **Grant**, which are different things. *Page* — the unit is an **Article**; *page* is reserved for browser surfaces.

---

## 16. Success metrics

### The headline signal

A first-year member, asked at the end of their first month *"did you find out what your subteam does through WikiDocs, or by asking someone?"*, answers **WikiDocs** — and more than half of the first post-launch cohort does the same.

Within one competition cycle, a majority of active members name WikiDocs rather than Google, Microsoft, or Kenesto as their first stop for a spec, with sustained search volume past the novelty period confirming it.

### Primary

**SM-1 — Unassisted orientation.** A new member can identify what their subteam does and find at least one relevant article without asking a senior member.
*Instrument:* one question asked of every new member at the end of their first month. *Target:* more than half answer WikiDocs in the first cohort after launch.

**SM-2 — Displacement of the file stores.** Members reach for WikiDocs before the incumbent stores.
*Instrument:* search query volume — does it sustain past the novelty period? — paired with the same cohort question at end of term.

### Secondary

**SM-3 — Authoring friction.** Members do not report that writing a new article is complicated. *Instrument:* absence of recurring complaints, **paired with an activity floor** — silence from an unused editor looks identical to silence from a good one.

**SM-4 — Subdivision coverage.** Every subdivision has at least one well-documented article about a core component, within one year of launch.

**SM-5 — Cross-generational accumulation.** Articles receive substantive edits from members who did not author them, including alumni. **This is the accumulation mechanism working** rather than each generation starting fresh. Observational in v1 — one cycle of data is needed before a meaningful threshold can be set.

### Counter-metrics — do not optimize

**SM-C1 — Article count.** A rising number of articles is not success if they are stubs. Counterbalances SM-4.

**SM-C2 — Restriction creep.** The share of articles classified above `everyone` should stay low. **If the permission model gets used defensively — everything marked `trusted` because it feels safer — the product becomes a locked cabinet and defeats SM-1 and SM-2 directly.** This counterbalances the entire permission feature, which is also the product's differentiator, so it is **the metric most worth watching**.

> *Known limitation:* the interface deliberately renders permission level monochrome rather than colour-coded, which means restriction creep is **not visible at a glance**. SM-C2 has to be measured, not noticed. If it starts moving the wrong way, the cheapest instrument is a report, not a restyle.

**SM-C3 — Edit volume.** Frequent edits are not inherently good; churn on the same passage may indicate a disagreement that flags and suggested changes are failing to resolve. Counterbalances SM-5.
