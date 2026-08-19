# Spine Review — Adversarial

**Target:** `ARCHITECTURE-SPINE.md` (WikiDocs, 2026-08-17, draft)
**Lens:** adversarial — construct component pairs one level below the spine that obey every AD to the letter and still build incompatibly or still leak.
**Context read:** `prd-WikiDocs-2026-08-15/prd.md`, `ux-WikiDocs-2026-08-16/EXPERIENCE.md`

---

## Overall verdict

The spine is well above average as a coordination artifact — AD-1, AD-2, AD-6, AD-7 and AD-10 are real invariants that a team could build against — but it is **not yet sufficient for its own hardest requirement**, because its authorization rules govern *query signatures and module boundaries* rather than *derived values and storage shape*, and every serious leak in this product lives in derived values and storage shape. Fourteen concrete attacks below each satisfy every AD as written; four are critical (redacted content reaches a legitimately-`Edit` member through three separate paths the PRD believes are closed; the search index makes redacted text matchable; article-title uniqueness is a free enumeration oracle over the `secret` corpus; preview environments plus the dev token issuer plus "no dev RDS" compose into a production-data exposure). One structural finding is worse than any single leak: **AD-7 forbids the cross-module join that permission filtering requires**, so every collection surface outside `articles/` must either duplicate the security predicate or filter after paginating — and the spine gives no third option. Ship-blocking as a build substrate; recoverable with roughly nine new or tightened ADs, all of which are cheap to state now and expensive to retrofit.

---

## Attack 1 — Two AD-7-compliant modules, two write paths to article content

### 1a. The approval path is a second content-mutation path

**Scenario.** `modules/articles` owns `Article`. `modules/revisions` owns `Revision`. `modules/review` owns `SuggestedChange`. Builder A implements the editor save as `ArticlesService.saveContent(actor, articleId, body, baseRevisionId)` — it checks the base revision still matches (FR-14 detect-and-warn), appends a `Revision`, and moves the head. Builder B implements FR-23 approval as `ReviewService.approve(actor, changeId)` → `RevisionsService.createFromSuggestion(...)` + `ArticlesService.setHead(...)`, because AD-7 says the revisions module owns `Revision` and the articles module owns `Article`, and B is scrupulously routing each write through its owner's service.

**ADs satisfied.** AD-6 ("all article content mutation goes through one service method that appends a `Revision`" — B appends a Revision through the owning service and never updates content in place). AD-7 (no module touches another module's repository; every write goes through the owning module's service). AD-2, AD-3 (both paths take the actor first).

**What breaks.** Two effective write paths to article content, which is exactly what AD-6 exists to prevent — and AD-6 does not prevent it, because it says *a* method appends a Revision without naming which module owns that method or forbidding a caller from composing the two owned writes itself. The concrete damage: the conflict precondition lives only in A's method. A Suggested Change submitted against revision 7 and approved after the article has advanced to revision 12 overwrites twelve revisions' worth of work with no conflict state, violating PRD §5 Durability ("no accepted edit is silently discarded by a concurrent save") — the invariant UJ-5 exists to protect. FR-20 rollback is a third caller with the same freedom.

Worse, B's decomposition forces a circular module dependency (`articles → revisions` for append, `revisions → articles` for head), which NestJS resolves with `forwardRef` — meaning the cycle is legal, invisible in review, and permanent.

**Closing AD.**
> **AD-6a — One writer, one precondition.** Exactly one service method in the whole system writes article content: `ArticlesService.appendRevision(actor, articleId, expectedHeadRevisionId, content, cause)`. Rollback, Suggested-Change approval, and editor save are *causes* passed to it, not alternative paths. `expectedHeadRevisionId` is mandatory and unconditionally checked; there is no overload that omits it. The `revisions` module is read-only with respect to article content — it owns query and diff, never insert.

### 1b. AD-7 forbids the join that permission filtering requires

**Scenario.** FR-29 tag browse and the Main Page's per-subsystem article counts (EXPERIENCE, UJ-1 step 4) are served by `modules/tags`. AD-3 requires `findArticlesByTag(actor, tagId)` and states "a repository is the only place a raw Drizzle query may appear." AD-7 states "a module may not import another module's repository." Permission filtering requires `WHERE articles.permission_level_ord <= :actorCeiling`, i.e. a join from `article_tags` to `articles`.

The tags repository therefore has exactly two legal implementations:

- **Builder A** writes the join inside the tags repository, duplicating the permission predicate. Nothing in the spine forbids reading another module's *table* from your own repository — AD-7 forbids importing its *repository*. Now the security-critical predicate exists in `articles/`, `tags/`, `flags/`, `review/`, `notifications/`, and `media/`. When section-level redaction (currently Deferred) adds a second clause, five of six copies get it and one does not.
- **Builder B** refuses the join, calls `ArticlesService.filterVisible(actor, ids)`, and filters in the tags *service*. Correct on AD-7, and it destroys pagination: `LIMIT 20 OFFSET 20` was applied in SQL over unfiltered rows, so page 2 silently omits rows, page counts are wrong, and — the actual leak — the shrinkage between "20 requested" and "13 returned" is a direct readout of how many `secret` articles carry the `brakes` tag. EXPERIENCE's "Tag detail, nothing accessible" state (a tag renders with no articles, never "3 hidden") is defeated by arithmetic.

**ADs satisfied.** AD-2 (guards ran, repository took the actor, exception filter shapes denials). AD-3 (actor-first signature — AD-3 mandates the *parameter*, never its use). AD-7 (no cross-module repository import).

**What breaks.** Every collection surface outside `modules/articles` — tag browse, tag counts, Main Page assembly (FR-27), flag queues, notification lists, reviewer assignment — has no correct home. This is the single most structurally important finding in this review, because it means AD-3 and AD-7 are in direct tension on the product's hardest requirement and the spine does not resolve it.

**Closing ADs.**
> **AD-3a — One visibility predicate, composed not copied.** Article visibility is defined once, as a single exported Drizzle predicate builder `visibleArticles(actor)` in `common/authz/`, returning the level-ordinal comparison (and later the section clause). No module writes the predicate itself. A repository query that touches `articles` and does not compose `visibleArticles(actor)` fails lint and fails a schema test that enumerates every query in the codebase.

> **AD-7a — Owned tables, shared read scopes.** AD-7 governs *writes*. Any module may read another module's table **only** through the owning module's exported read scope (`visibleArticles(actor)` and peers), never by hand-rolling a join. Ownership of writes stays exclusive. This resolves the AD-3/AD-7 tension without reintroducing a second write path.

> **AD-3b — Filter before paginate, always.** `LIMIT`, `OFFSET`, `count`, and rank must be evaluated in the same SQL statement as the visibility predicate. No collection may be paginated or counted in one query and permission-filtered in another, in the service layer, or in the client.

### 1c. The Tag→overview relationship has no owner

EXPERIENCE Open Item 3 explicitly says "**Flag to architecture**." The spine draws `TAG ||--o| ARTICLE : "designates overview"` in the ER diagram and then never assigns it. Builder A adds `tags.overview_article_id` (owned by `tags/`). Builder B adds `articles.overview_for_tag_id` (owned by `articles/`). Builder C adds a `tag_overviews` join table owned by nobody. All three obey AD-7 — an entity has one owner, and this is a *relationship*, not an entity. The same gap covers `article_tags` itself: FR-17 tagging happens inside the editor (argues for `articles/`), FR-29 browse consumes it (argues for `tags/`), and if both modules write it you have precisely the conflicting write paths AD-7 was written to prevent, arrived at by obeying AD-7.

**Closing AD.**
> **AD-7b — Relationships are owned too.** Every join table and every foreign key has a named owning module recorded in the spine, not inferred from which entity feels primary. `article_tags` and `tag_overviews` are owned by `tags/`; `articles/` mutates them only through `TagsService`. The Landing Page invariant "a Tag without a designated overview Article cannot appear there" (FR-17/FR-27) is enforced by the tags module and nowhere else.

---

## Attack 2 — Read paths satisfying AD-2 and AD-3 that still leak

### 2a. Article title uniqueness is a free oracle over the `secret` corpus — **CRITICAL**

**Scenario.** FR-13: "Titles are unique; a collision is reported before the Article is created." A member with `{secret: None, trusted: View, everyone: Edit}` opens Create Article and types `2027 Rear Aero Package`. A `secret` article with that title exists.

**ADs satisfied.** All of them. This is a *write* precondition, not a read; no repository returns a row; nothing is cached; nothing is logged. AD-4 is satisfied because no 404 or 403 is involved — the response is a perfectly ordinary 409/validation error on the create form.

**What breaks.** The member has just learned that a `secret` article exists with that exact title. FR-3 says "no title, existence, metadata, or search hit leaks." Anyone with `Edit` at `everyone` — which is most of the team — can enumerate the entire secret title space by guessing, at zero cost and with no rate limit anywhere in the spine. And there is no way out by being clever: an actor-scoped uniqueness check makes the `INSERT` hit the global unique index, producing either a 500 (a timing and status leak, and possibly a Drizzle error body containing the colliding title — see 6c) or the same disclosure one layer down. **FR-13 and FR-3 are unsatisfiable together and the spine makes no decision.**

**Closing AD.**
> **AD-14 — Uniqueness never discloses.** Article titles are unique **within a Permission Level**, not globally; the slug carries a level-scoped disambiguator. A create collision is reported only when the colliding Article is visible to the actor under `visibleArticles(actor)`; otherwise creation succeeds. Every uniqueness, existence, or availability check reachable by an unprivileged actor — titles, slugs, tag names, reviewer names — is evaluated against the actor's visible set, never the global set. If a global constraint is unavoidable, the constraint violation is mapped by the exception filter to the same opaque failure as any other unmapped error and carries no offending value.

### 2b. Search matches redacted text even when snippets are clean — **CRITICAL**

**Scenario.** FR-9 and FR-32 both speak about *snippets*: "redacted Section text is excluded from search snippets." Builder A therefore stores one `tsvector` on `articles.search_vector` covering the full body, filters rows by article level (AD-3 obeyed, actor first), and strips redacted sections from the snippet before returning it. Meticulous, passes review, passes every test written from FR-32's wording.

**ADs satisfied.** AD-2, AD-3, AD-4, AD-13.

**What breaks.** The redacted section's *vocabulary* is still indexed. A member below the section's level searches `stall margin` — a phrase appearing only in the redacted section of an `everyone`-level article — and Brake Fluid comes back as a hit with a snippet drawn from visible text. The member has confirmed the phrase exists in content withheld from them, and can binary-search the redacted section's vocabulary one query at a time. Redaction is defeated by dictionary attack, and the requirement's own wording ("snippets") is what leads the builder into it. Ranking compounds it: `ts_rank` computed over the full document makes an article's *position* in the result list a function of redacted content.

**Closing AD.**
> **AD-15 — The search index is section-granular and level-tagged.** Full-text vectors are stored per Section with the Section's effective Permission Level ordinal, never per Article. The match predicate, the rank expression, and the snippet all read only sections satisfying `section_level_ord <= actor_ceiling`. An article that matches only on withheld sections does not appear in results at all. No search path may consult an article-level aggregate vector; none exists.

### 2c. AD-3 is signature-only, and therefore vacuous where it matters

**Scenario.** `countArticlesByTag(actor: Actor, tagId: Uuid): Promise<number>` — actor first, no overload omitting it, raw Drizzle confined to the repository. The body never references `actor`. Lint passes: the rule AD-3 names ("enforced by lint rule and code review") can check for the parameter's presence; it cannot check that the `WHERE` clause uses it.

**ADs satisfied.** AD-3 literally and completely.

**What breaks.** Every derived value in the product — result totals, tag counts, revision counts, unread badges, "showing 1–20 of 47", the Main Page's per-subsystem counts — is exactly the kind of value a builder computes with a second, simpler query that takes the actor out of habit and ignores it. AD-3 protects the row-returning path and leaves the number-returning path wide open, and the numbers are what leak.

**Closing AD.** Covered by AD-3a above, plus:
> **AD-3c — Every count is a filtered count.** Any integer returned to a client that is derived from rows — totals, counts, badges, "N results", "N articles", "N revisions" — is produced by the same query, with the same visibility predicate, as the rows it describes. A `count` query that does not compose `visibleArticles(actor)` is a build failure, not a review finding.

### 2d. ETag, `Last-Modified`, and the revision list leak redaction activity

**Scenario.** AD-12 says the article endpoint returns article + tags + permission + TOC in one response. Builder A adds an `ETag` derived from `articles.updated_at` (or the head revision ID) for cheap conditional GETs — sensible on Lambda, where avoiding a re-render is real money. FR-19 and UJ-4 require the revision list (author, timestamp, count) at `View`.

**ADs satisfied.** AD-2, AD-3, AD-4, AD-5 (per-actor caching, or none), AD-12, AD-13.

**What breaks.** An editor changes *only* the `secret`-redacted section of an `everyone`-level article. A `View`-level reader polling the endpoint sees the `ETag` change while the body is byte-identical: a covert channel signalling exactly when withheld content is edited. The revision list makes it explicit rather than covert — the reader sees a new row with the current Brakes lead's name and today's date and no visible change, i.e. *who* touched the secret section and *when*, plus a running count of how much churn it carries. UJ-4's climax depends on this metadata being visible; FR-9's promise depends on it not being. The spine inherits both without noticing they collide, and AD-4's "result counts must not vary with what was filtered out" is violated by the revision count itself.

**Closing AD.**
> **AD-16 — Derived metadata is computed from the visible projection.** `ETag`, `Last-Modified`, "last edited", revision list entries, and revision counts are all computed from the Article **as the actor sees it**. A Revision whose diff against its predecessor touches only Sections withheld from the actor is absent from that actor's revision list and does not advance that actor's `ETag` or last-edited timestamp. Two readers at different levels legitimately see different revision counts; neither sees a count that includes what they cannot read.

### 2e. Internal-link labels leak titles the reader may not see

**Scenario.** FR-15: link targets are picked from existing Articles, not typed. Builder A stores the link in the rich-text document as `{type: "articleLink", articleId, label: "2027 Rear Aero Package"}` — denormalizing the label so rendering needs no join, which AD-12's one-request goal actively encourages. An Editor with `secret` access writes an `everyone`-level article and links out to a `secret` one.

**ADs satisfied.** All. No query is made at render time, so AD-2 and AD-3 have nothing to act on; the containing article is fully visible to the reader, so there is no denial to shape.

**What breaks.** The `secret` article's exact title is rendered in the body of an article the reader is entitled to read in full. FR-15 addresses only what happens when the link is *clicked* ("resolves per FR-3 — 404"), which is the wrong half. The same shape covers embedded media alt text, Flag anchor quotations, and any future transclusion. The root cause is that the spine's permission model is row-level while article *content* can carry references to other rows.

**Closing AD.**
> **AD-17 — Cross-references are resolved at render time, never denormalized.** Article content stores only the target's identifier for any reference to another entity. Titles, labels, and previews are resolved server-side through `visibleArticles(actor)` at render. A reference the actor cannot resolve renders as inert plain text with no label, no href, and no residue in the DOM — never as a broken link, a placeholder, or a stored label.

### 2f. Reviewer assignment requires a grant directory that does not exist

**Scenario.** FR-22: "Only Members holding `Edit` at that Article's level are assignable" — so the Suggest surface needs a picker listing them. FR-35: new Flags notify Members who can edit the Article — so the flag path needs the same list. AD-8 says grants arrive as claims in *the requester's own* token, and there is no auth call on the request path.

**ADs satisfied.** AD-1, AD-2, AD-3, AD-7, AD-8. The spine has no rule about this because the spine has no mechanism for it.

**What breaks.** WikiDocs cannot answer "who holds `Edit` at `secret`?" from anything it has. Builder A caches every grant triple it sees in a token into `members`, so WikiDocs now stores a mirror of the authorization data it declared it does not own; the mirror is stale by construction (a member who has not logged in since March is frozen at March's grants), it is what FR-22 and FR-35 query, and therefore a revoked member remains assignable *and receives notifications naming `secret` articles* indefinitely. Builder B calls the auth service for a directory, violating AD-8's core promise and depending on an endpoint of a service that does not exist. Both builders ship; the modules do not compose; and A's mirror is a permanent, unbounded extension of AD-9's staleness window from one hour to forever.

**Closing AD.**
> **AD-18 — WikiDocs stores no grant mirror.** The `members` projection stores identifier and display name only — never Grants, never team affiliation as an authorization input. Any surface needing "who holds `Edit` here" (FR-22, FR-35 fan-out) resolves it through an explicit auth-service directory endpoint, called **off** the request path and cached with a stated TTL, or the feature degrades: reviewer assignment falls back to free-text-free "no reviewer" (FR-22 already permits submission without one) and Flag notifications fan out on next login rather than being pre-addressed. This is an integration requirement on the auth service and belongs in the contract alongside AD-8's claim shape.

### 2g. Notification badge counts and delivered text

Two leaks share one root. The unread badge (`countUnread(actor)` — AD-3 satisfied) counts rows including notifications about articles the actor can no longer see, so a Flag on a `secret` article silently increments a `None`-granted member's badge and the panel then shows fewer items than the badge claimed. And notification *text* — "D. Alvarez flagged a passage in **2027 Rear Aero Package**" — is composed at write time and stored, so it survives any later reclassification (FR-8) or revocation. EXPERIENCE is explicit: "a Flag on an Article they hold `None` on produces no notification at all, not a redacted one" — which is only achievable if permission is evaluated at *read* time, since it cannot be known at write time whether the recipient will still be permitted when they look.

**Closing AD.**
> **AD-19 — Notifications store references, not prose.** A notification row stores recipient, kind, and the referenced entity IDs. Its text is composed at read time through the same visibility predicate as any other read. Notifications referencing entities the actor cannot currently see are excluded from the list **and from the unread count**, in the same query. No notification body, subject, or preview ever contains article content, section content, or flag comment text.

### 2h. Random Article's cost is a function of what was filtered out

FR-30 promises "no timing or response difference reveals that eligible-but-inaccessible Articles were skipped," and AD-4 repeats it. The two implementations a builder actually reaches for both break it: `OFFSET floor(random() * total)` against a cached global total returns an empty response at a rate equal to the inaccessible fraction of the corpus; `WHERE id > :randomUuid ... LIMIT 1` with the visibility predicate makes latency proportional to the length of the run of inaccessible rows it scanned past. The spine states the requirement and supplies no mechanism.

**Closing AD.**
> **AD-20 — Sampling is over a pre-filtered set.** Because Grants are non-increasing (FR-6) and levels are a total order stored as an ordinal, an actor's visible article set is one of exactly three prefixes. Random selection draws from a per-ceiling materialized set — no rejection sampling, no post-filtering, no global total. The response is identical in shape, size distribution, and cost regardless of ceiling.

---

## Attack 3 — Caches that obey AD-5 and still cross actors

### 3a. AD-5 enumerates three caches; Next.js 16 has five

**Scenario.** AD-5 binds "CloudFront, API responses, Next.js `fetch`." Builder A writes the article page as a server component, is careful to pass `cache: 'no-store'` on every `fetch`, and considers AD-5 discharged. Elsewhere in the same route a colleague wraps a helper in `"use cache"`, or the route is statically analyzable and lands in the **Full Route Cache**, or a `generateStaticParams` was added for the top twenty articles to fix a cold-start complaint.

**ADs satisfied.** AD-5 as written — no `fetch` result is shared, and the API sets no shared cache headers.

**What breaks.** The Full Route Cache and the Data Cache are different caches from `fetch`, keyed by route and params with no actor component. The first requester to warm `/article/brake-fluid` is a `secret`-cleared lead; the rendered HTML — including redacted sections, the Edit tab, and any presigned media URL — is then served to everyone. The Router Cache adds a client-side variant that survives a logout within the same tab. AD-5's enumeration reads as exhaustive and is not, and the builder who complies with the list believes they are done.

### 3b. Amplify's CloudFront does not key on your cookie unless told to — and the spine never says where the token lives

**Scenario.** The spine's diagram shows `Browser → Next.js (Amplify Hosting) --JWT forwarded--> API Gateway`. For a top-level navigation to a server-rendered article page, the browser cannot set an `Authorization` header — so the token must be in a cookie, or the article must be client-rendered. The spine does not say which.

- **Builder A** puts the token in an `HttpOnly` cookie and server-renders. Amplify Gen 2 fronts the app with a CloudFront distribution the team does not directly author; a cache behaviour that does not include that cookie in the cache key will serve one member's rendered article to the next.
- **Builder B** keeps the token in memory/localStorage and fetches from the client. Nothing is cacheable, so B is safe — and B has also made every article page a client-side waterfall, defeating AD-12's entire rationale (one request per surface to avoid multiplying cold starts) and EXPERIENCE's "cold load renders structure before content, no spinners on the article body."

**ADs satisfied.** AD-1, AD-5, AD-8, AD-12 — by both builders, incompatibly.

### 3c. Browser and back/forward cache on a shared shop laptop

The PRD's own narrative puts members on shared machines ("Diego walks to a machine", "a shop laptop"). No AD requires `Cache-Control: private, no-store` on API responses or on server-rendered HTML. Member A logs out, Member B logs in, Member B presses Back: the bfcache or disk cache serves A's `secret` article. AD-5 is a server-side rule and the browser cache has no actor concept to key on.

### 3d. Reclassification and redaction changes have no invalidation story

AD-9 bounds *grant* staleness at one hour. Nothing bounds *classification* staleness. An article is reclassified `everyone → secret` at 14:00 under FR-8 because it now carries competition-sensitive data. Every per-actor cache entry, CDN object, and browser copy created before 14:00 keeps serving it — correctly per AD-5, since each was keyed to an actor who was entitled at the time. The dangerous direction of change is the one the spine does not model.

**Closing ADs for Attack 3.**
> **AD-5a — Cache keys are derived from the actor's grant vector, and the list of caches is closed.** Any response, fragment, or rendered route whose content depends on Grants is keyed by `(grant-vector, content-version)` — not by actor identity (needlessly expensive; FR-6's non-increasing rule makes the number of legal vectors small) and never by route alone. The rule binds **every** cache in the path, named exhaustively: CloudFront/Amplify behaviours, API Gateway caching, HTTP response headers, the browser HTTP cache and bfcache, Next.js `fetch`/Data Cache, the Full Route Cache, `use cache`/`unstable_cache`, ISR and `generateStaticParams`, and the client Router Cache. Where a cache cannot be keyed this way, it must be disabled for that route, and disabling it must be asserted by a test, not by intent.

> **AD-5b — Grant-shaped responses are `private, no-store`.** Every API response and every server-rendered page whose content depends on Grants carries `Cache-Control: private, no-store` and `Vary` on the identity-bearing header or cookie. Shared machines are an expected deployment, not an edge case.

> **AD-5c — Content version participates in the key; classification changes invalidate immediately.** Reclassification (FR-8) and any redaction change bump the article's content version, invalidating every cached representation synchronously. No Grant-shaped cache carries a TTL longer than 60 seconds regardless.

> **AD-8a — The token's transport is fixed.** The access token reaches the Next.js server in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, and reaches NestJS as a bearer `Authorization` header set server-side. The claim shape — including the per-application grant namespace of AD-8 — is written normatively in `packages/contracts` and is the arbiter for the auth service, which does not yet exist to arbitrate for itself.

---

## Attack 4 — Redaction escapes

### 4a. `Edit` at a *lower* level defeats the FR-19 split entirely — **CRITICAL**

**Scenario.** Article "Brake Fluid" is classified `everyone`. One of its Sections is redacted to `secret`. A member holds `{secret: None, trusted: View, everyone: Edit}` — legal under FR-6, and the *most common* grant on the team, since `everyone` is where most content lives and the PRD's whole selling point (§4.2) is that a non-lead can hold `Edit` on open content.

**ADs satisfied.** All. The member holds `Edit` at the Article's Permission Level, which is what FR-19, FR-20, and FR-23 all key on. Guards pass, the repository takes the actor, the exception filter has nothing to shape.

**What breaks — three ways, all in v1 scope:**

1. **Diffs (FR-19).** The article-level diff contains the `secret` section verbatim. The PRD names this split as the mitigation for its own accepted risk ("the split is load-bearing for redaction") — but the split gates on `Edit`-at-the-*article's*-level, while redaction hides content at a *higher* level. The mitigation does not touch the case the feature exists for. §9 concedes it "remains a genuine gap for Edit-level Members" and then §10.2 defers it; the spine's Deferred list repeats the deferral without registering that it is a hole in the product's single hardest requirement, not a v2 nicety.
2. **Rollback (FR-20).** The member rolls back to revision 7. Either the editor loads revision 7's full content including the `secret` section (a direct read leak, worse than the diff because it is the default UI), or it loads the redacted projection — and saving then **permanently deletes** the redacted section, which AD-6's append-only rule preserves in history but removes from the live article for everyone including its rightful readers.
3. **Suggested Change approval (FR-23).** A `Comment`-level member submits a change authored against the redacted projection. Approval writes it as a Revision. If the stored content is a whole-article snapshot, approval silently deletes every section the submitter could not see. If it is a patch, the patch offsets are computed against a document the reviewer and the submitter saw differently.

Every write path taken by a member below a Section's level either **leaks the section or destroys it.** There is no third outcome, and the spine chooses neither.

**Closing AD.**
> **AD-21 — No content operation crosses a Section's level, in either direction.** A Section redacted above the actor's ceiling is invisible **and immutable** to that actor. Diffs, rollbacks, exports, and Suggested-Change previews are computed over the actor's visible projection only; a Revision whose changes lie entirely in withheld Sections is absent from that actor's history. Any write by an actor who cannot see every Section of the Article is applied as a **section-scoped patch** to the sections they could see — never as a whole-document replacement — and withheld sections are carried forward untouched and unread. If section-scoped patching is not built in v1, then redaction and editing are mutually exclusive in v1: an Article carrying a Redaction is editable only by members at or above the highest Section level in it, enforced server-side. Choose one; do not ship the ambiguity.

### 4b. Redaction anchors have no defined storage, and losing one fails open — **CRITICAL**

The ER diagram shows `SECTION ||--o| REDACTION`, implying Sections are rows. FR-33 says the table of contents is "derived automatically from headings, not hand-maintained," implying Sections are parsed from the rich-text body. FR-9 says "editing and Revision history remain article-level boundaries," implying Sections are not independently persisted. The spine's Deferred list then states outright: "Section-level permission storage — the storage shape is not fixed here."

Every redaction requirement in the product depends on that shape. Builder A parses sections from the body at render time and matches redactions by heading text or ordinal position — so renaming a heading, or inserting a section above it, **silently detaches the redaction and renders `secret` content in the clear to everyone.** Builder B persists section rows, and now the conflict detection, diff, and revision model must be section-granular, contradicting FR-9 and the Deferred entry. Two incompatible cores, and A's failure mode is silent and fail-open.

**Closing AD.**
> **AD-22 — Redaction anchors are stable identities, and anchor loss fails closed.** Every Section carries a stable identifier minted at creation, embedded in the content document, and carried unchanged through every Revision. A Redaction references that identifier — never heading text, never ordinal position. If a Redaction's anchor cannot be resolved in the current content, the surrounding content is withheld from every actor below the Redaction's level until an Editor at that level re-anchors it. Unresolvable never means visible.

### 4c. TOC anchors, section IDs, and the shape of the omission

FR-9 and EXPERIENCE both require that "section numbering and anchors do not skip in a way that reveals a removed Section" — a rule about the *rendered* output that a builder naturally implements by keeping IDs stable and hiding the entry. Stable IDs mean `<section id="s-7">` or a heading-slug anchor survives in the DOM with an empty body, or the anchor `#brake-bleed-procedure` appears in an internal link (FR-15) and leaks the withheld heading's text in a URL. The spine offers no rule about *where* redaction is applied.

**Closing AD.**
> **AD-23 — Redaction is applied at the repository boundary, not the renderer.** Withheld Sections never enter the API response in any form: no identifier, no anchor, no ordinal, no placeholder, no whitespace, no length hint. Serialization happens after filtering. Anchors are content-derived slugs whose absence is indistinguishable from a Section that never existed. No client code performs redaction, and no response contains data that client code would need to hide.

### 4d. Flags and their notifications carry quoted redacted text

FR-25 anchors a Flag to a specific passage; the assumption in §12 has the member selecting the passage. A member who *can* see the `secret` section flags a passage inside it. FR-26 shows open Flags to "Members with `Edit` at an Article's level" — the `everyone`-Edit member from 4a — and FR-35 notifies them. The Flag's anchor text and comment quote the withheld passage directly into the flag queue and the notification panel. AD-13 keeps it out of logs; nothing keeps it out of the two surfaces built to display it.

**Closing AD.** Covered by AD-19 (references, not prose) and AD-21 (no content operation crosses a Section's level), extended:
> **AD-21a — A Flag inherits the effective level of the Section it anchors to,** not the Article's. It is visible only to actors at or above that level, and it is excluded from flag queues, counts, and notifications below it.

### 4e. Unmentioned surfaces: export, print, copy, word count

The spine and PRD never mention export or print. A PDF export is a near-certain early request for a product whose media story is "images and PDFs," and the natural implementation renders the *stored* document server-side, bypassing the render-time redaction path entirely. Related derived values — reading time, word count, "N sections" — are all computed from the full document by default.

**Closing AD.** Covered by AD-23 (filter before serialize) — but the spine should name export, print, and copy explicitly in the Deferred list as **not built**, so that the first person to build one knows it is a permission surface and not a formatting task.

---

## Attack 5 — AD-9's one-hour TTL: the worst realistic consequence

**The security worst case.** A member is removed for cause at 14:00 — the realistic version for this organization is a member leaving mid-season for a rival team, and the PRD's `secret` level exists precisely for competition-sensitive material. The auth service revokes their Grants immediately and their refresh token with them. Their access token was minted at 13:59. AD-8 guarantees WikiDocs makes **no auth call on the request path**, so for 59 minutes WikiDocs cannot be told, and AD-9 makes this intentional and unbounded-by-any-override: **the spine provides no revocation input to WikiDocs at all.** There is no kill switch, no denylist, no token-version check, no way for an officer to do anything but wait.

Fifty-nine minutes is not a theoretical window. The corpus is "low thousands of Articles" (PRD §5). At two requests per second a scripted pull takes under twenty minutes, and AD-12 helpfully bundles article + tags + permission + TOC into one request per article. The exfiltration is complete, and it is complete on exactly the content class the entire product exists to protect.

**It compounds with AD-10.** Presigned media URLs issued during that window are bearer capabilities with no actor binding and no revocation, and AD-10 says only "short-lived" — no number. Whatever their TTL, they outlive the token, so the PDFs and images leave too, and they keep working after the account is dead.

**It compounds with AD-5.** Effective staleness is token TTL *plus* cache TTL. AD-5 permits per-actor caching with no stated maximum age, so a revoked member's cached views can be served past 14:59 by a cache that is doing exactly what AD-5 permits.

**The everyday worst case is different and arguably worse for the product.** FR-14's stated design target is "an editor left open for days," and EXPERIENCE names the client-side draft as the thing the product protects hardest: "nothing is written until save," "navigating away is the **only** way to lose work in v1, and it must be hard to do by accident." Maya opens the editor, writes for three hours, and saves. Her token expired two hours ago. The save 401s, the frontend redirects to the external auth service — and that redirect is a navigation away from a dirty editor, which destroys the draft *without* the interception EXPERIENCE requires. **AD-9's one-hour TTL breaks the single invariant the UX spine protects most carefully, and the spine mentions no refresh flow on the frontend whatsoever.**

**Third-order.** Grant *elevation* is also delayed an hour, so FR-36's plain-language access statement — the reader-facing survivor of the founding grant-legibility worry — displays a stale answer while the officer's auth-service screen displays the new one, with no surface anywhere explaining the discrepancy.

**Closing ADs.**
> **AD-9a — `secret` access is revocable within seconds.** Read or write access to `secret`-level content additionally requires a token-version or denylist check against a small, cached-with-short-TTL revocation set. Everyday `everyone` and `trusted` traffic keeps the one-hour local-verification path; the most sensitive class does not. This closes the spine's own Open Question 2, which is not an open question but the mitigation for its largest stated risk.

> **AD-9b — Silent refresh, and the draft survives auth.** The frontend refreshes the access token in the background before expiry. A 401 on save never navigates: the editor holds the draft, prompts re-authentication in place, and retries. No authentication event may destroy client-side work — the interception rule in FR-14 binds the auth path exactly as it binds the navigation path.

> **AD-10a — Presigned URLs are bounded and non-cacheable.** Presigned media URLs expire in **five minutes**, are never embedded in any cacheable response, are issued through a `private, no-store` redirect, and are re-issued per request. Reclassification and revocation are not retroactive over them, so the TTL is the entire bound and must be short enough to state.

> **AD-13a — Access logs are content.** S3 server access logs, CloudFront access logs, and API Gateway access logs record full request URIs including presigned signatures and article slugs. They fall under AD-13: retention is bounded, access is restricted to the same audience as `secret` content, and query strings are excluded where the log format permits.

---

## Attack 6 — AD-11's connection cap at the boundary

### 6a. The arithmetic is wrong for Lambda, and both builders satisfy it

AD-11 requires `max concurrency × pool size` to stay "well under the instance's connection ceiling." Two problems.

**The ceiling is not abstract.** On `db.t4g.micro` (1 GiB), RDS's default `max_connections` formula yields roughly **112**, minus RDS's own reserved superuser slots — call it ~108 usable. That number has to absorb CI migrations, an occasional `psql`, and monitoring. The spine should state it, because "well under" against an unstated ceiling is not a constraint.

**The multiplication is wrong.** Lambda containers persist after an invocation returns and hold their pool open until reaped — minutes to hours. Steady-state connections are therefore `warm containers × pool size`, and warm container count exceeds concurrent-request count after any spike drains. The correct Lambda pattern is **pool size = 1**, which the spine never says. So: Builder A sets pool size 10 (an ordinary server default) with reserved concurrency 5 — 50 connections, comfortably "well under" 108, and after a traffic spike leaves 30 warm containers, 300 connections against a ceiling of 108. Builder B sets pool size 1 with concurrency 50 — also compliant, and correct. Both obey AD-11; one takes the wiki down and, because AD-11 explicitly forbids RDS Proxy, has no recovery lever short of a redeploy.

### 6b. What happens at the cap — mostly fail-safe, with one fail-open branch

At the reserved-concurrency ceiling Lambda throttles and API Gateway returns 429; server components rendering an article get a rejected fetch and Amplify serves an error page. That is fail-*closed* on content (nothing leaks) and fail-*open* on availability (the wiki is down for everyone). Acceptable, and worth stating so nobody "fixes" it with a fallback that serves stale or unfiltered content.

The dangerous branch is inside the repository. A pool-acquisition timeout throws mid-query. A builder who catches it and returns `[]` has made every collection silently empty — safe for leaks, terrible for trust, and indistinguishable from "you have no access," which is the one thing EXPERIENCE says a tag page must never imply. A builder who lets it propagate hits 6c.

### 6c. AD-4 defines two mappings and leaves the default branch undefined — the leak lives there

AD-4 specifies `None` → 404 and "holds the level, lacks the Role" → 403, "shaped centrally in one exception filter." It says nothing about the **default branch**: an unmapped error. NestJS's default is a 500 whose body, under a non-production configuration or a naive filter, can carry the exception message — and a Drizzle/`pg` error message contains the failing SQL and its bound parameters, i.e. article titles, slugs, and search terms. AD-13 governs logs; nothing governs error *responses*. The unique-constraint violation from Attack 2a arrives here carrying the colliding `secret` title.

**Closing ADs.**
> **AD-11a — Pool size is one; the ceiling is a number.** Each Lambda container holds at most one database connection. The instance's `max_connections` is recorded explicitly in the spine (~108 usable on `db.t4g.micro`), and reserved concurrency across **all** functions and environments sharing the instance is capped at 60% of it. Connection budget is stated per environment, and any new environment sharing the instance re-derives it.

> **AD-11b — Saturation fails closed and says so.** A pool-acquisition timeout or database error propagates; it is never swallowed into an empty result set. Throttled and saturated states surface as an explicit service-unavailable response distinct from both 404 and 403, so that "the wiki is busy" is never rendered as "you have no access."

> **AD-4a — The exception filter's default branch is opaque.** Any error not explicitly mapped produces a fixed-shape 500 carrying a request ID and nothing else — no message, no SQL, no parameters, no stack, in any environment. Mapping is allow-list: an error type must be explicitly registered to produce any other status. Database constraint violations are unmapped by definition.

> **AD-4b — Say what "uniform" can actually mean.** AD-4's "result counts, timings, and error bodies must not vary with what was filtered out" is literally unsatisfiable for collection endpoints — a permission-filtered list *is* a count that varies with the actor. Restate it as: **status, body shape, and body size are identical for "absent" and "withheld"; no response exposes the count, size, or existence of filtered-out rows; timing is not treated as an in-scope channel at this threat model, and that limitation is stated rather than promised away.** An unverifiable promise is worse than a bounded one, because it stops anyone from looking.

---

## Attack 7 — What the spine does not mention that two builders must invent

### 7a. Preview environments + no dev RDS + a grant-minting dev issuer — **CRITICAL**

Three statements the spine makes plainly, composed:

- "Amplify provides per-branch preview environments for the frontend."
- "**There is no dev RDS instance.**"
- `tools/dev-auth/` — "local token issuer — stands in for the auth service."

A preview frontend must call *some* API. The only deployed API is production, backed by the RDS instance holding every `secret` article. So either previews are useless, or every PR preview URL is a fully functional frontend onto production data. And previews will not authenticate: the external auth service will not have preview origins in its redirect allow-list, so the fastest unblock is to point the preview at `dev-auth` — a signing key that mints arbitrary Grants, including `{secret: Edit}`. Nothing in the spine says that key must be impossible to deploy, that its public key must never appear in a production JWKS trust list, or that the production JWKS source must be pinned rather than configured by environment variable. It is a single env var between a convenience and a total authorization bypass.

**Closing AD.**
> **AD-24 — The dev issuer cannot be trusted in production, structurally.** The production JWKS source is compiled in or held in Secrets Manager with an explicit issuer allow-list; it is never assembled from an environment variable that a preview or staging config could extend. `tools/dev-auth/` is excluded from every production build artifact by the bundler configuration, and a startup assertion fails hard if a dev issuer is present in the trust list. Preview environments never target the production API or the production database; if no non-production API exists, preview environments serve fixtures or are disabled. This is stated because the spine's own three facts compose into the bypass by default.

### 7b. No system of record boundary for search

The spine never names a search implementation. AD-1 forbids the *frontend* from reaching the database, and says nothing about a second store. Builder A, told "search in two seconds" and looking at `db.t4g.micro`, reaches for OpenSearch — creating a second copy of every article body, including `secret` content and redacted sections, with its own permission model, its own credentials, and no repository layer to route through. Builder B uses Postgres `tsvector`. Both comply.

**Closing AD.**
> **AD-1a — One system of record, no secondary content store.** Article content, Section content, and Revisions exist in exactly one datastore. No search index, cache, analytics pipeline, or export target may hold article or section text outside Postgres. If search performance forces a secondary index, it stores identifiers and level ordinals only, never text — and adopting one reopens this spine.

### 7c. No audit table has an owner

PRD §5 requires auditability for reclassification, approvals, rollbacks, and Flag resolutions; AD-13 forbids putting content in logs, so audit must be a table. The source tree lists six modules and none of them is `audit/`. Builder A scatters audit columns and tables through each owning module; Builder B creates a central `audit_events` table owned by nobody, violating AD-7 by having no owner. And audit rows reference `secret` articles, so reading them needs the same visibility predicate as anything else — PRD Open Question 6 asks whether anyone can read the audit trail and gets no answer here.

**Closing AD.**
> **AD-25 — Audit is an owned, append-only, permission-filtered entity.** A seventh module `audit/` owns `AuditEvent`; every other module writes through `AuditService.record(actor, kind, subjectRef, at)` in the same transaction as the change it records. Audit events store references and outcomes, never content (AD-13 applies unchanged). Reading the audit trail is subject to `visibleArticles(actor)` and is gated at `Edit` on the subject's level.

### 7d. Fail-closed claim handling is nowhere stated

AD-8 fixes the token's provenance and says grants are "namespaced per application." It does not fix the claim shape, does not say what happens when a grant for a level is missing or carries an unrecognised role string, and does not say whether WikiDocs re-validates FR-6's non-increasing constraint. A builder defaulting a missing claim to `view` is a plausible, sympathetic mistake — it makes local development work — and it is the mistake that matters. A token asserting `{secret: Edit, trusted: None, everyone: None}` — rejected at the auth service per FR-6, but WikiDocs must not depend on that — should be clamped, not honored.

**Closing AD.**
> **AD-8b — Claims fail closed and are clamped locally.** A missing, malformed, or unrecognised grant claim resolves to `None`. WikiDocs independently enforces FR-6's non-increasing rule on every token, clamping any role at a higher level to the role held at the level below. The exact claim shape is normative in `packages/contracts` and is the contract the auth service is built against, since WikiDocs is currently its only consumer.

### 7e. Smaller gaps two builders will resolve differently

- **URL shape and rename.** UUID v7 PKs are the stated convention, but a wiki's proposition is persistent human addresses. Slug or UUID? On rename, 301 (leaking that an article moved) or 404? PRD Open Question 7, unanswered here — and slug collision reintroduces Attack 2a in the URL namespace.
- **Transaction boundaries across modules.** `FlagsService.raise()` calls `NotificationsService.create()` per AD-7. Same transaction or not? Drizzle transactions do not cross service boundaries by themselves; the default is a silently lost notification.
- **No rate limiting anywhere.** The title oracle (2a), the search-vocabulary attack (2b), and the random-article timing channel (2h) all require volume. At 40 users, a limit strict enough to kill enumeration is invisible to legitimate use. It is the cheapest defense in the document and it is absent.
- **Idempotency on save.** AD-6 is append-only, so a double-click writes two Revisions and the second one conflicts with the first — surfacing UJ-5's conflict UI against yourself.
- **Next.js route protection.** AD-1 and AD-2 correctly put enforcement in the API, which leaves unstated whether an unauthenticated request gets the app shell. FR-1 says no route serves content without a session; nothing says the shell is empty.
- **Reading-time, word-count, and "N sections" derived values** are computed from the full document by default and are all quiet redaction channels (see AD-23).

---

## Summary of proposed ADs

| # | Closes | Severity |
|---|---|---|
| AD-1a | Second content store (search) | High |
| AD-3a / AD-3b / AD-3c | One visibility predicate; filter before paginate; every count filtered | Critical (structural) |
| AD-4a / AD-4b | Opaque default error branch; honest restatement of "uniform" | High |
| AD-5a / AD-5b / AD-5c | Closed cache list, grant-vector keys, `private, no-store`, version-based invalidation | Critical |
| AD-6a | One writer, one conflict precondition | High |
| AD-7a / AD-7b | Shared read scopes; relationships have owners | Critical (structural) |
| AD-8a / AD-8b | Token transport and claim shape; fail-closed clamping | High |
| AD-9a / AD-9b | Fast revocation for `secret`; silent refresh that preserves the draft | Critical |
| AD-10a | Presigned URL TTL and non-cacheability | High |
| AD-11a / AD-11b | Pool size 1, stated ceiling; saturation fails closed | Medium |
| AD-13a | Access logs are content | Medium |
| AD-14 | Uniqueness never discloses | Critical |
| AD-15 | Section-granular, level-tagged search index | Critical |
| AD-16 | Derived metadata from the visible projection | High |
| AD-17 | Cross-references resolved at render, never denormalized | High |
| AD-18 | No grant mirror; directory is an auth-service contract | High |
| AD-19 | Notifications store references, not prose | High |
| AD-20 | Sampling over a pre-filtered set | Medium |
| AD-21 / AD-21a | No content operation crosses a Section's level; Flags inherit Section level | Critical |
| AD-22 | Stable redaction anchors; anchor loss fails closed | Critical |
| AD-23 | Redaction applied at the repository boundary | Critical |
| AD-24 | Dev issuer structurally untrusted in production; previews never touch production | Critical |
| AD-25 | Audit is an owned, filtered, append-only entity | Medium |

## Upstream corrections this review implies

1. **FR-19's split does not do what the PRD says it does** (Attack 4a). The claim that gating diffs at `Edit` "protects redaction" is false for the most common grant vector on the team. The PRD's §9 accepted risk should be re-scoped, or AD-21 should be adopted and the risk closed.
2. **FR-13 and FR-3 are unsatisfiable together** (Attack 2a). One of them must change; the PRD should say which.
3. **FR-32's wording — "excluded from snippets" — actively misleads the implementer** (Attack 2b). It should read "excluded from the index, the match, the rank, and the snippet."
4. **PRD Open Question 6 (audit readability) and Open Question 7 (rename and inbound links)** both need answers before the schema is written, not after.
5. **Spine Open Question 2 is not a question.** A targeted freshness check for `secret` is the mitigation for the spine's own largest accepted risk; leaving it open leaves a 59-minute unrevokable window over exactly the content the product exists to protect.
