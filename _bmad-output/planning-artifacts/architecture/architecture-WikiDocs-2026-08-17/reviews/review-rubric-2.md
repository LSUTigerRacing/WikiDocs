# Spine Review 2 — Rubric Walker

*Reviewed: ARCHITECTURE-SPINE.md (rewritten, updated 2026-08-18, 19 ADs, 313 lines) against `.memlog.md` (2026-08-18T02:34), `prd.md` rev 2 (final, 36 FRs), `addendum.md`, `EXPERIENCE.md`, `reconcile-inputs.md`, and the prior pass `reviews/review-rubric.md`.*

## Overall verdict

The rewrite closed the pass-1 criticals that mattered most. AD-14's *Article = ordered set of Section rows* is the right move and it is doing exactly the work claimed: it converts in-document redaction into ordinary row filtering, which the actor-first repository rule (AD-3) and the SQL-side predicate (AD-16) already enforce, and it retires three separate leak paths (render, TOC, search) with one decision. AD-6's base-revision precondition, AD-15's snapshot shape, AD-16's filter-before-paginate, AD-17's per-section level-tagged FTS, AD-18's single-issuer rule, and AD-19's no-async rule are all real, checkable, and each prevents a specific named divergence. Cost and monitoring — the two silent dimensions from pass 1 — are now covered.

Two things stop this from being a passing spine. First, **the deployment and CI/CD dimension is now entirely silent**: dropping Next.js also dropped Amplify Hosting, which was the memlog's single decision covering build, deploy, CI/CD, domains and previews, and nothing replaced it — the Conventions table still says migrations are "applied in CI" against a CI system that no document names. That is a load-bearing memlog decision lost in re-distillation, not a deferral. Second, **AD-14 and AD-15 compose into an undecided write path**: a Revision snapshots the whole section set, and the actor is guaranteed never to receive sections above their level, so what the save does with sections the client never held is the single most consequential undecided question in the document — and the Deferred list actively waves it away.

The remaining pattern is the same one pass 1 identified and the rewrite only half-absorbed: the ADs govern *query shape and module boundaries* beautifully, and the things that still fall through are *storage shape of derived and anchored values* — what is inside a Section's content field, where a Flag anchors, what a Revision's permission level is, where a Member's own row lives.

**Closure of pass-1 criticals:** both closed in substance, one only partially — content representation is decided at the Section granularity (which was the enforcement half) but not at the intra-Section granularity (which was the editor/diff/index half). See 1.1.

---

## 1. Does it fix the real divergence points for the level below, and miss none?

**Verdict: adequate.** The permission axis is now fully fixed, including the four leaks the adversarial pass found. The content axis is fixed at the row boundary and still open inside the row. Two new divergence points appear that no prior pass named.

### 1.1 [high] Intra-Section content representation is still undecided, and no editor is pinned

*(AD-14; Stack table; FR-14, FR-19, FR-31, FR-33, FR-15, FR-25)*

AD-14 fixes that an Article is an ordered set of Section rows "each with content and an optional permission level." It never says what `content` is. FR-14 requires multi-level headings, bold/italic, ordered and unordered lists, and tables, authored without exposing markup. That body is read or written by six independently-built units — the editor, the renderer, the diff computation (FR-19), the FTS indexer (AD-17 must extract text from it), the TOC generator (FR-33), and the internal-link resolver (FR-15) — and each implies a different answer if left open: an HTML string, ProseMirror/Tiptap JSON, markdown, or a further row decomposition. The Stack table names React, Vite, NestJS, Drizzle, Postgres, Node, esbuild and two unpinned AWS rows; there is no editor library anywhere in the document.

Pass 1 called this critical. The rewrite closed the half that governs *enforcement* — redaction now lands on a row boundary — and left the half that governs *construction*. Two developers still cannot build the editor and the TOC generator independently from this document.

Two concrete consequences the spine does not currently resolve:

- **FR-33 requires nested TOC entries** ("nesting reflects heading depth") and a three-heading floor. AD-14 says the TOC is "derived from the returned sections." If a Section is a heading unit, Section needs a depth ordinal and the schema does not have one; if a Section can contain its own sub-headings, then those sub-headings are inside `content` and the TOC must be extracted from the content format — which reopens redaction at sub-heading granularity. The document asserts one model in prose and implies the other.
- **FR-31 indexes "titles, body content, and Tags."** AD-17 says Postgres FTS indexes each section separately. Producing a `tsvector` requires a defined text-extraction from `content`; with the format open, one builder indexes raw HTML tags along with prose.

*Fix:* pin the content format in Stack (a structured JSON document with addressable heading nodes is the natural fit given FR-14's no-markup rule) and add one clause to AD-14 stating where heading depth lives and that the FTS text projection is derived from the same structure, not from re-parsing rendered output.

### 1.2 [critical] The write path for an actor who cannot see every Section is undecided — and the Deferred list dismisses it

*(AD-6 + AD-14 + AD-15 + Deferred item 6)*

Compose three rules that are individually correct:

- AD-14: "a member with `Edit` at `everyone` never receives a `secret` section to render, diff, or roll back."
- AD-15: "a `Revision` captures the full ordered set of sections at one save."
- AD-6: all content mutation appends a Revision; no in-place update path exists; rollback appends.

The actor's client therefore holds a *partial* section set, and every write produces a *complete* snapshot. Nothing in the document says how the withheld sections get into that snapshot. The two obvious implementations diverge catastrophically: (a) the API merges the client's visible sections over the current server-side state, preserving hidden rows; (b) the API writes the submitted section set as the new full state, silently destroying every `secret` section on the next save by an `everyone`-level editor. Implementation (b) is the naive reading of "captures the full ordered set" and it is permanent content loss, on the most common grant shape in the product (`{secret: None, …, everyone: Edit}`), through a path that violates no stated invariant.

Rollback has the same shape: FR-20 lets an `Edit` member restore a prior Revision whose hidden sections they never saw. Does the restore carry them forward, drop them, or resurrect a `secret` section the article no longer has?

Deferred item 6 makes this worse rather than better: "Section-level *editing* permissions. v1 redaction is read filtering (AD-14). Who may edit a section below their level is not decided." That is framed as a permission question deferred to v2. It is not — it is a v1 data-preservation question that every save exercises, and FR-9's Out of Scope defers *section-level editing permissions*, not *what happens to a section the editor could not see*. Pass 1 flagged the older version of this same bullet as [high] for narrowing the wrong thing; the narrowing happened, and the residue is worse because the surrounding decisions (AD-14, AD-15) now make the hole reachable.

*Fix:* one clause on AD-6 or AD-15 — a save submits only the sections the actor received; the server reconstructs the full snapshot by merging over current state, and sections above the actor's level are carried forward verbatim and are never deletable through a write the actor could not read. State the same rule for rollback. Then narrow Deferred item 6 to "who may *change the level of* a section," which really is v2.

### 1.3 [high] FR-25's Flag anchoring has no model, and the ER diagram contradicts it

*(ER diagram `ARTICLE ||--o{ FLAG`; Capability map row FR-21…FR-26; FR-25)*

FR-25 is explicit: "A Flag anchors to a specific location in the Article, not merely to the Article as a whole," entered as a selection mode over a passage. The ER diagram attaches FLAG to ARTICLE only. The capability map sends FR-21…FR-26 to `modules/review`, `modules/flags` governed by AD-7 alone, which is about entity ownership and says nothing about anchoring.

Three questions are open and each produces a different `flags` table: does a Flag reference a Section row, a character offset within a Section, or an addressable node id; does the anchor survive an edit (append-only revisions mean the section a Flag points at will be superseded); and can a Flag anchor to a Section the *triaging* Editor cannot see, or the *flagging* reader could? The last one is a live redaction question — AD-14 guarantees the reader never receives a `secret` section, so a Flag can only ever anchor inside what the flagger received, which is a constraint worth stating because it falls out of AD-14 for free.

*Fix:* attach FLAG to SECTION in the ER diagram, state the anchor granularity, and state the survives-an-edit rule (anchor to the Section identity rather than to a Revision, or accept that a Flag detaches when its Section is rewritten — either is fine, but one must be chosen).

### 1.4 [high] No audit home — repeat from pass 1, not closed

*(PRD §5 NFR "Auditability"; §6; AD-13)*

The word "audit" appears zero times in the spine. The PRD requires reclassifications, approvals, rollbacks and Flag resolutions recorded with actor and timestamp, and §6 explicitly retains those four for WikiDocs after grant-change audit moved to the auth service. AD-13 rules structured logs out of being that record ("logs carry request ID, actor ID, resource ID, and outcome" — a retention-bounded, content-free stream, not a queryable history). There is no audit entity in the ER diagram, no owning module in the source tree, no AD, no convention line.

Four modules (`articles` for reclassification, `review` for approvals, `revisions` for rollbacks, `flags` for resolutions) each need this, which is exactly the shape that produces four different answers. AD-6 covers rollback incidentally — a rollback *is* a Revision — but reclassification, approval and Flag resolution produce no Revision.

*Fix:* one line, either way — an `audit` entity and module row, or "each owning module records its audited events on its own tables with actor and timestamp." Pass 1 asked for this and the rewrite did not act on it.

### 1.5 [medium] Revision-level permission on reclassification is still answered by omission — repeat from pass 1

*(ER diagram; AD-15; FR-8's `[ASSUMPTION]`; PRD §10.2)*

FR-8 records an explicit assumption that existing Revisions retain the level they were written under, and PRD §10.2 keeps the retroactive-history question formally open. The ER diagram gives REVISION no level. AD-15 says diffs are "filtered by section level like any other read" without saying whether that is the section's level *now* or its level *in that snapshot*.

Under AD-14 this is sharper than it was in pass 1, because levels now live on Sections and Sections are snapshotted. Two builders will diverge: one stores each section snapshot's level as-written (so a section later downgraded to `everyone` stays hidden in old diffs), the other joins to the live Section (so raising a section to `secret` retroactively hides it everywhere, and lowering it retroactively exposes old text). Both are defensible; they produce different tables and different history repositories.

*Fix:* decide it on the section snapshot, or promote it to Open Questions. It is currently decided by omission in favour of whichever a builder types first.

### 1.6 [medium] No `members/` module — FR-34, FR-35 recipients, and attribution have no owner — repeat from pass 1

*(Capability map row 4; ER `MEMBER`; source tree)*

FR-34 (persisted per-Member text-size preference) is filed under "FR-13…FR-17, FR-33…FR-34 authoring → `modules/articles`, `modules/tags`." A display preference is not authoring and neither of those modules owns it. Meanwhile the ER note says "`Member` is a projection of the external auth identity, not an owned account," but the diagram gives MEMBER two relationships (`authors` REVISION, `raises` FLAG) — which requires a local row for foreign keys and for rendering an author name on a decade-old Revision without an auth call per row. And FR-35's notification recipients are the same question.

AD-7 ("each entity has exactly one owning module") is therefore violated by an entity the spine's own diagram contains.

*Fix:* add `modules/members/` owning the local projection — cached identity for attribution, display preferences, notification read state — and remap FR-34.

### 1.7 [medium] Internal link representation and FR-28's curated list have no home

*(FR-15; FR-28; Conventions "Data — URLs")*

The URL convention ("Article URLs carry the ID… nothing resolves by title") is a good addition and gets halfway there, but it governs *addressing*, not *storage inside content*. FR-15 requires link targets selected from existing Articles and a link to an inaccessible target resolving as 404 per FR-3 — which means links store an Article UUID resolved server-side through the security predicate at render, not an href baked into the body. With the content format open (1.1), one builder stores `<a href="/a/{uuid}">` and resolves nothing, and the 404 requirement is met only by accident of the target page's own guard, leaking the *title text* of an inaccessible article in the link label.

Separately, FR-28's generic fallback set is "maintained as a single curated list, not generated per team." FR-27's assembly is covered (the `TAG → designates overview` edge). FR-28's list has no entity, no table, no config home.

*Fix:* one convention line for links (store target UUID; resolve and permission-filter server-side at render; a link whose target is inaccessible renders as inert text carrying no title). One sentence or ER edge for the generic set.

### 1.8 [medium] Token transport and CORS posture across two origins is unstated

*(AD-8; diagram edge "JWT bearer")*

The SPA is served from CloudFront and calls API Gateway — two origins. The diagram's `JWT bearer` label implies an `Authorization` header rather than a cookie, which is a genuine improvement over pass 1 and effectively settles the cookie-vs-header question. Still unstated: where the token lives in the browser (memory vs `localStorage` — an XSS-durability decision), where the refresh happens and on whose clock, and the CORS allowlist posture between the two origins. `CORS` appears zero times in the document. This is a two-unit contract; the client team and the API team will each assume the other's model.

*Fix:* one convention line — token held in memory with refresh in a dedicated client module; API Gateway CORS allows exactly the CloudFront origin; no wildcard in production.

---

## 2. Is every AD's Rule enforceable, and does it prevent the divergence it claims?

**Verdict: adequate, improved.** AD-4's aspirational timing clause — pass 1's [high] — is gone, replaced by a byte-identical contract test, which is the right fix. AD-5 gained a positive default. AD-2, AD-3, AD-14, AD-16, AD-17, AD-18 are all mechanically checkable. Three rules remain aspirational, all three flagged in pass 1 and none acted on.

### 2.1 [medium] AD-11 is still unnumbered — repeat, verbatim unchanged

"Lambda **reserved concurrency** is capped and per-environment pool size bounded such that `max concurrency × pool size` stays well under the instance's connection ceiling." No cap, no pool size, no ceiling. "Well under" is not falsifiable, so this AD cannot fail a config review — which is the only place it could ever be enforced. `db.t4g.micro` lands near 80 connections; two developers pick two pool sizes and the invariant is violated at deploy with nothing detecting it.

This compounds with the new monitoring line, which says CloudWatch watches "RDS connection count against the AD-11 ceiling" — an alarm whose threshold is defined by an AD that states no number.

*Fix:* pin the arithmetic (e.g. reserved concurrency 10 × pool size 2 = 20 against a ~80 ceiling) so both the config review and the alarm have something to check.

### 2.2 [medium] AD-10's TTL is still unquantified, and the phrasing got softer

"a **presigned URL whose lifetime is short enough to be useless if shared**." That is a wish, not a rule — no reviewer can fail a PR against it, and it reads as guidance where the surrounding ADs read as invariants. Pass 1 asked for a number. It also still does not note the interaction with AD-9: an issued URL survives grant revocation for its full lifetime, layering a second staleness window under the accepted one-hour risk.

*Fix:* pin it (5 minutes is conventional) and add half a sentence to AD-9's accepted risk.

### 2.3 [medium] AD-3's enforcement is still "lint rule and review" — repeat

The rule itself is excellent and greppable (`find*(actor, …)`, raw Drizzle only in repositories). The enforcement clause names a lint rule that does not exist and a human process that is not a gate. Pass 1 asked for the concrete check.

*Fix:* name it — ESLint `no-restricted-imports` blocking `drizzle-orm` outside `*.repository.ts`, plus a signature check on exported repository functions, failing CI. (Which requires a CI system to exist — see 5.1.)

### 2.4 [medium] AD-7's entity→module mapping is still missing — repeat

"Each entity has exactly one owning module" is checkable only against a list of entities and owners. The source tree gives seven modules and one inline ownership note (`articles/` owns Article + Section). The ER diagram contains ARTICLE, SECTION, REVISION, SECTION_SNAPSHOT, TAG, FLAG, SUGGESTED_CHANGE, MEDIA, MEMBER. SECTION_SNAPSHOT has no named owner (presumably `revisions/`, but "presumably" is what AD-7 exists to eliminate) and MEMBER has none at all (1.6).

The other half of AD-7 — the single exported security predicate — is genuinely excellent and closes the adversarial critical cleanly. It is the ownership half that is unenforceable.

*Fix:* an entity→owning-module column in the Conventions table.

### 2.5 [low] AD-12 is still a preference, not a rule — repeat

"An endpoint returns what a surface needs in one request" has no violation condition and nothing diverges if it is ignored beyond a slower page. It is good guidance. It is also the one AD that would be equally at home in the Conventions table, and with no performance budget anywhere in the document (5.4) it points at nothing measurable.

*Fix:* sharpen (each UX surface maps to exactly one GET) or demote.

### 2.6 [low] AD-4 silently drops a stated PRD requirement without recording it

The rewrite correctly removed "timings must not vary," which was unachievable. But FR-30 requires that "no timing or response difference reveals that eligible-but-inaccessible Articles were skipped" and §5's NFR says timing is indistinguishable. The spine now does not satisfy those clauses and does not say so. Open Question 3 lists three PRD reconciliations needed; this is a fourth.

*Fix:* add it to Open Question 3, or to Accepted Risks — "timing side channels are not defended against; the PRD's timing clause is superseded by the byte-identical response test."

### 2.7 [low] AD-9 still argues with itself

"This tolerance is stated, not assumed" is a defence against a hypothetical objector, not a rule. Pass 1 asked for it to go. Trivial, but it is the one sentence in the ADs that is not doing work.

---

## 3. Could anything under Deferred let two units diverge?

**Verdict: thin — one deferral is actively dangerous.**

Seven of nine deferrals are clean and well-triggered: RLS, RDS Proxy (with the AD-11 trigger), rate limiting (with two named trigger conditions), App Runner, NestJS 12, mobile, multi-region. Article lifecycle is deferred with an explicit note that AD-6 is written so lifecycle can arrive as new states — that is exactly the right form for a deferral.

- **[critical] "Section-level *editing* permissions"** — see 1.2. This bullet defers a v1 data-preservation question as if it were a v2 permission feature.
- **[low] "App Runner / container migration"** is the only exit named for cold starts, and the memlog's rejected alternative (SST v3 + OpenNext) plus the reasons Aurora Serverless v2 was rejected (15-second resume, disqualifying for UJ-2) are gone from the document entirely. The cost envelope guards the price half of that decision; nothing guards the latency half. A future contributor reaching for Aurora Serverless v2 as "the cheaper, scale-to-zero option" has nothing in this document to stop them. *Fix:* one line under Deferred — "Aurora Serverless v2 rejected: ~15s resume latency defeats UJ-2."

---

## 4. Does it cover the PRD's capabilities?

**Verdict: adequate on enumeration, thin on discharge.**

Every live FR appears in a capability-map range: FR-1…FR-9 and FR-13…FR-36 are all covered, and FR-10/11/12 are correctly absent as retired. The map improved meaningfully — FR-9→AD-14, FR-14→AD-6, FR-19→conventions, FR-31/32→AD-17/AD-16 are all now pointed at rules that can actually enforce them, which was pass 1's central complaint.

Discharge gaps, all filed above: FR-34 has a home that does not own it (1.6); FR-25's anchoring requirement is not discharged by any listed AD and is contradicted by the ER diagram (1.3); FR-33's nesting and three-heading floor are not discharged by AD-14 as written (1.1); FR-15's link resolution and FR-28's curated list have no home (1.7); the PRD's Auditability NFR has no row at all (1.4).

- **[low] Retired FRs are still skipped silently.** Frontmatter binds `FR-1..FR-36`; three of those IDs are retired. One map row — "FR-10…FR-12 — retired to the auth service, no WikiDocs home" — closes it. Repeat from pass 1.
- **[low] The addendum's Supabase stack is still silently contradicted.** The addendum is listed as a source and explicitly asks the architect to reconcile its Supabase Auth note; the memlog does reconcile it (rejected on cost and idle-pause). The spine says nothing, so a reader holding both documents cannot tell the tension was seen. `reconcile-inputs.md` flagged this too and it was not acted on. Repeat from pass 1.
- **[nit] Factual slip.** "`Tag → designates overview` … does not exist in the PRD's data model." FR-17 states it explicitly: "This is a Tag→Article relationship, not a naming convention." The edge is right; the claim about its provenance is wrong.

---

## 5. Is every dimension the altitude owns decided, deferred, or open?

**Verdict: thin.** Pass 1's two silent dimensions are closed. Four new ones are silent, one of them severely.

**Closed from pass 1:**
- **Cost — closed.** The Conventions row ("target under ~$40/month at 40 members… changes that materially raise it need a deliberate decision") plus the Free Tier accepted risk gives the constraint teeth. It is terser than pass 1 asked for — no component breakdown — but the envelope and the escalation rule are the parts that bind, and both are present.
- **Monitoring — closed, with a caveat.** The Structural Seed names CloudWatch and three specific signals including the RDS connection count. The caveat: these are described, not specified — no alarm thresholds, no notification target, and the one threshold that is referenced points at AD-11's unnumbered ceiling (2.1). For a 40-person team this is proportionate; note it, do not re-litigate it.
- **Cold-start accepted risk — restored.** Pass 1 flagged its disappearance; it is back in Accepted Risks with the UJ-2 attribution intact.

### 5.1 [critical] Deployment, CI/CD, and infrastructure-as-code are entirely silent

*(whole document; Conventions "Migrations"; memlog PLATFORM decision)*

The memlog's PLATFORM decision was "AWS Amplify Hosting (Gen 2) for build/deploy/CI-CD/domains/PR-previews + RDS + S3 + Drizzle. **Binds: runtime, deployment pipeline. Prevents: divergence on where code runs and how it ships.**" When the currency review killed Next.js 16 on Amplify and the frontend became a Vite SPA, Amplify was correctly removed — and nothing replaced the four things it was carrying. The document now contains:

- No CI system. `CDK`, `Terraform`, `CloudFormation`, `SST`, `GitHub Actions` appear zero times.
- No deployment mechanism for either artifact — how the static bundle reaches S3 and invalidates CloudFront, how the NestJS Lambda is packaged and published.
- A Conventions row that reads "Migrations: Drizzle Kit, versioned, committed, **applied in CI**. Never by hand against production" — a rule whose enforcement point does not exist in any document.
- AD-3's "enforced by lint rule" (2.3) and AD-4's contract test, both of which are gates that need a gate to run in.
- No domain/TLS/custom-hostname decision, and the AD-5 CloudFront cache-behaviour rule needs a distribution configured by *something*.

"Where code runs and how it ships" is the definitional initiative-altitude dimension, and it is the one dimension the spine no longer answers. Two developers will produce a hand-rolled `aws s3 sync` script and a CDK app respectively, and the AD-18 containment rule (production trusts exactly one JWKS URL, dev issuer never deployed) is enforceable only if there is one deployment path that can be audited for it.

*Fix:* one Stack row and one Structural Seed paragraph — the IaC tool, the CI runner, the two deploy artifacts and their pipeline, and the statement that AD-18's trust list is set there and nowhere else.

### 5.2 [medium] Testing strategy is silent, and no test framework is pinned

`test` appears twice in the entire document, both times inside AD-4's contract-test clause. There is no test framework in the Stack table. This matters concretely here, not abstractly: NestJS 11 ships Jest, the client is Vite so Vitest is the natural fit, and NestJS 12 (Deferred) swaps to Vitest — so the two halves of the monorepo will be built on different runners by default, and `packages/contracts` is shared between them.

More importantly, AD-2/AD-3/AD-4/AD-14/AD-16 are the product's entire differentiator and each is stated as a structural rule with no statement of how compliance is demonstrated. `tools/dev-auth/` exists precisely so a `None`-at-`secret` actor can be minted — that is the enabling half of a verification rule that was never written.

*Fix:* pin one runner for both halves; one Conventions line — every collection endpoint carries a denial test proving a `None`-at-level actor's result set, count, and error body are indistinguishable from the absent case. This is also what makes AD-4 and AD-16 checkable rather than declared.

### 5.3 [medium] Media upload validation, and S3 media durability, are both silent

AD-10 governs media *read* access completely and well. The *write* path has nothing: no accepted MIME types, no size ceiling, no statement of whether a PDF is served `Content-Disposition: attachment` or rendered inline (an inline-rendered uploaded file on a CloudFront origin is an XSS vector, and FR-16 says PDFs are "downloadable or viewable"), no upload-path authorization statement (does the client PUT via a presigned upload URL, and is the article permission checked before issuing it?).

Separately, `versioning` appears zero times. RDS gets 7-day automated snapshots; S3 media gets nothing — no versioning, no deletion protection, no restore expectation. AD-6 makes article text unloseable and says nothing about the objects that text embeds. For a wiki whose value is an accumulating corpus, an accidental media deletion is unrecoverable content loss. Repeat from pass 1 ([low] there; raised here because AD-6's append-only guarantee now makes the asymmetry conspicuous).

*Fix:* one AD clause or convention line for upload (allowed types, size cap, `attachment` disposition, permission checked before the presigned PUT); enable S3 versioning and say so; add a one-line RDS restore expectation.

### 5.4 [medium] No performance budgets — repeat from pass 1

PRD §5 says outright: "The architecture workflow owns real budgets; these are the bars the product needs" — search within roughly two seconds, article rendering no slower than opening a file in the incumbent stores. §12 records under *Confirmed, not assumed* that v1 bars were stated in §5 rather than deferred wholesale. The spine contains no budget of any kind (`budget`, `p95`: zero occurrences). AD-12 exists to protect page-load latency and has nothing to point at; the monitoring line watches Lambda duration against no target.

*Fix:* three or four rows — warm search p95, article render p95, cold-start allowance — placed next to the cost envelope, which is the same kind of constraint and now has a good home.

### 5.5 [medium] Monorepo tooling, dependency management, and API versioning are silent

- The source tree asserts `apps/` + `packages/` with a shared `packages/contracts`. No package manager and no workspace tool are named anywhere (`npm`, `pnpm`, `workspace`: zero occurrences). Two developers, two lockfile formats, one broken shared package.
- The client is a cached static bundle in CloudFront and the API deploys independently. Nothing states an API compatibility rule or version prefix, so a browser holding a stale bundle against a changed API has no defined behaviour. `packages/contracts` is the right structure for this and the document never says what its versioning obligation is.
- No dependency-update policy (Renovate/Dependabot). Low on its own, but this is a team with *annual turnover* — the spine's own stated reason for several other decisions — and an unmaintained dependency tree is the predictable failure.

### 5.6 [low] Secrets rotation and data retention are unstated

"Secrets in AWS Secrets Manager. Never committed" is the right decision and covers storage; rotation of the RDS credential is not mentioned. Data retention is implicitly "forever" via AD-6's append-only rule, which is defensible and probably intended — but media retention after an article is edited to remove an embed is genuinely undefined (orphaned objects accumulate against the cost envelope). Both low at this scale; flagged so they are deferred rather than silent.

---

## 6. Is it appropriately terse, or has the rewrite added bloat?

**Verdict: strong.** 313 lines carrying a 36-FR product with 19 ADs — a 53-line growth against 6 new ADs, all six of which close a named critical. That is a good ratio and the rewrite did not pad. The ADs remain one paragraph each with a consistent Binds/Prevents/Rule shape; the Conventions table absorbed several things that would have been weak ADs (History access, cost envelope, URL shape), which is the right instinct.

**Are all 19 real divergence points?** Sixteen clearly are. Assessment of the rest:

- **AD-12** — not a real invariant (2.5). The only genuine candidate for removal.
- **AD-1** — its force shrank when Next.js was dropped. Half of it is now near-tautological: a static React bundle *cannot* hold a database connection, and there is no server-side render path to tempt anyone. The other half — "the only S3 access it performs is following a presigned URL the API issued" — is load-bearing and pairs with AD-10. *Keep, but it could compress to that second clause.*
- **AD-19** — a negative constraint rather than a divergence point in the usual sense, but it is doing real work: it prevents *invention* of a dimension, which is a distinct and legitimate job, and the memlog explicitly wanted it stated. Keep as-is.
- **AD-9** — a TTL value could look like a Conventions row, but it carries an accepted risk, a PRD supersession, and an open question, so its AD status is earned.

**Does any AD restate the PRD rather than constrain the build?** No. AD-4 is closest to FR-3, but it adds the central-filter requirement, the explicit default branch, and the byte-identical contract test — all three are build constraints the PRD does not state. AD-14 restates none of FR-9 and instead changes the data model that FR-9 implies, which is exactly what a spine should do.

**Residual trims:** AD-9's self-defence sentence (2.7); "deferred because policy debugging in SQL suits this team poorly" in the RLS bullet is rationale for an absent reader and belongs in the memlog.

---

## 7. Re-distillation fidelity against `.memlog.md`

**Verdict: adequate — one major loss, two minor.** Thirty-plus memlog decisions were checked; the great majority landed, including everything from the second reviewer gate (content model, revision shape, title-uniqueness risk, the AD-7 predicate resolution, pagination-after-predicate, optimistic concurrency, dev-issuer containment, per-section FTS, no background jobs) and all four version corrections.

- **[critical] The PLATFORM decision was dropped, not superseded.** See 5.1. Amplify was one decision carrying five obligations (runtime host, deploy pipeline, CI/CD, domains, previews); dropping the frontend framework correctly retired the *host* and silently retired the other four.
- **[medium] The esbuild bundling *rationale* was lost, leaving the row inert.** The memlog: "API bundled with esbuild — **load-bearing for the Lambda choice, roughly the difference between a 1s and 3s cold start**." The spine lists `esbuild 0.28.x` in the Stack and says nothing else. A builder can ship an unbundled Lambda with a `node_modules` tree, violate no rule in the document, and triple the cold start that Accepted Risks quantifies at 1–3s. *Fix:* one clause — the API deploys as a single esbuild-bundled artifact; unbundled deploys are not a valid build output.
- **[low] The rejected-alternatives set is gone** — Aurora Serverless v2 (15s resume, disqualifying for UJ-2), Supabase (cost + idle-pause), SST v3 + OpenNext. Rejections legitimately live in a memlog, but the Aurora one guards a decision the cost envelope alone does not (see §3).
- **[low] Workload sizing vanished** — "peak ~25 active members, 70–300 page views/day, DB under 1GB for years, media 2–10GB." This is what justifies `db.t4g.micro`, single-AZ, and no RDS Proxy. The cost envelope carries the conclusion; the sizing that produced it is what a future contributor needs to re-derive whether the conclusion still holds. One line next to the cost row would close it.

Nothing else load-bearing was dropped. Notably, the memlog items pass 1 flagged as lost — the cost envelope, the Postgres-FTS decision, and the cold-start accepted risk — are all restored.

---

## Mechanical checks

| Check | Result |
| --- | --- |
| Mermaid syntax | **Pass.** All three blocks parsed clean via `mermaid.parse()` (mermaid v11, jsdom). No shape, quoting, or cardinality errors. The `ARTICLE }o--o{ TAG` / `TAG ||--o| ARTICLE` pair is legal and renders as two distinct relationships. |
| AD IDs unique | **Pass.** AD-1 … AD-19, each defined exactly once (19 `### AD-` headings, 19 distinct IDs). |
| AD IDs contiguous | **Pass.** No gaps, no reuse. Cross-references in the Conventions table, source tree, capability map, Deferred and Open Questions all resolve to defined IDs. |
| Stack rows pinned | **Partial (7/9).** Pinned: React 19.x, Vite 7.x, NestJS 11.2.x, Drizzle 0.45.x, PostgreSQL 17.x, Node 24.x, esbuild 0.28.x — all currency-corrected and consistent with the memlog. Unpinned: `AWS Lambda + API Gateway — ` and `Amazon S3 + CloudFront — `. **API Gateway REST vs HTTP API is a real decision left open**: HTTP API is materially cheaper and has a different authorizer and payload-format model, and the spine now carries a $40/month envelope that the choice moves. Repeat from pass 1. Missing rows: no editor library (1.1), no test runner (5.2), no IaC/CI tool (5.1), no package manager (5.5). CloudWatch is named in prose but not in Stack. |
| Capability map vs. PRD FR list | **Pass on enumeration; four discharge gaps.** All live FRs (1–9, 13–36) appear in a range; FR-10/11/12 correctly absent but unmarked. Gaps: FR-34 (1.6), FR-25 anchoring (1.3), FR-33 nesting (1.1), FR-15/FR-28 (1.7), plus the PRD's Auditability NFR with no row at all (1.4). |
| Frontmatter | `updated: 2026-08-18` matches the memlog timestamp; `binds: FR-1..FR-36, UJ-1..UJ-5` overstates by three retired IDs; `companions: []` is consistent with the single-file spine. |

---

## Priority order for a third pass

1. **5.1** — name the deployment/CI/IaC path. Nothing else in the document is enforceable without it.
2. **1.2** — one clause fixing the partial-section write and rollback merge; narrow the Deferred bullet.
3. **1.1** — pin the content format and the editor; state where heading depth lives.
4. **1.3 / 1.4** — Flag anchoring model; audit home.
5. **2.1 / 2.2 / 2.3** — put numbers in AD-11 and AD-10, name the lint rule in AD-3. All three are one-line edits that convert aspiration into a gate.
6. **5.2 / 5.4** — test runner plus a denial-test convention; a four-row budget table beside the cost envelope.
