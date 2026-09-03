# Requirement Catalog

FR-1…FR-36, the stable cross-artifact identifiers. Both UX spines and the architecture spine's Capability→Architecture Map cite these IDs, so they are preserved unchanged. **IDs are never reused**; FR-10, FR-11, and FR-12 are retained as retired so existing references resolve. Capability grouping is in [`SPEC.md`](SPEC.md); permission semantics are in [`permission-model.md`](permission-model.md).

Where this catalog departs from the PRD it says so under **Corrected**, and the correction is always the architecture spine winning — it is the later artifact, it is `status: final`, and it binds FR-1…FR-36 explicitly.

## Identity and access integration

**FR-1 — External authentication.** An unauthenticated visitor cannot reach any Article, search result, or Landing Page, and is redirected to the external auth service.
- No route serves Article content without a valid authenticated session.
- WikiDocs stores no passwords and exposes no login, registration, or password-reset surface.
- Session invalidation at the auth service denies subsequent WikiDocs requests.

**FR-2 — Team affiliation supplied by auth.** The auth service supplies each Member's team/subteam affiliation alongside identity.
- Landing Page personalization reads affiliation from the auth-supplied profile, not from WikiDocs-local data.
- A Member with no affiliation resolves to the generic Landing Page (FR-28) rather than an error.

**FR-3 — Access denial semantics.** Denials distinguish "you may not know this exists" from "you may not do this."
- `None` at the Article's level → **404**; no title, existence, metadata, or search hit leaks.
- At least `View` but lacking the Role for the attempted action → **403**.
- Search, Random Article, tag browse, and link targets all obey the same rule.
- Actions a Member cannot perform are **absent, not disabled**.

## Permission model

**FR-4 — Ordered permission levels.** Exactly three, fixed and totally ordered: `secret` > `trusted` > `everyone`.
- Levels cannot be created, deleted, renamed, or reordered by any user, including Super Admin.
- Every Article has exactly one; none may exist without one.
- *Out of scope:* admin-defined custom levels.

**FR-5 — Roles.** `Edit` > `Comment` > `View` > `None`, evaluated relative to a Permission Level. Full action table in [`permission-model.md`](permission-model.md).

**FR-6 — Per-user grants.** Each Member holds exactly one Grant per Permission Level.
- Effective Role is the Role in the Grant at the Article's level; no inheritance is computed.
- Grants must be **non-increasing** as Permission Level rises; a violating set is rejected on save with a stated reason.
- Enforced server-side, not only in the assigning UI.

**FR-7 — Article classification on creation.** A Member may assign their `Edit` ceiling or any level below it.
- Higher levels are neither offered in the UI nor accepted server-side.
- Permission Level is required at creation with no silent default.

**FR-8 — Reclassification.** A Member with `Edit` at an Article's current level may change it, up to their own ceiling.
- Raising above the actor's ceiling is rejected.
- Recorded as an auditable event with actor and timestamp.
- *Assumption:* existing Revisions retain the level they were written under.
- *Open:* raising an Article above one of its Sections violates the Section level floor and requires reindexing — see [`SPEC.md`](SPEC.md) Open Question 6.

**FR-9 — Section redaction.** A Section may be hidden from Members below a specified level while the Article remains visible.
- A below-level Member renders the Article without that Section and **without a placeholder**.
- Redacted text is excluded from search snippets and results.
- A redacted Section's heading is excluded from the table of contents (FR-33) — a TOC listing a heading whose body is hidden discloses both that content was withheld and what it is called.
- Numbering and anchor links do not skip in a way that reveals a removal.
- **Corrected.** The PRD scoped redaction to "rendering and search indexing only", leaving editing and Revision history as article-level boundaries and naming the resulting history bypass an accepted risk. Under AD-14 a Section is a first-class row, so redaction is ordinary row filtering and applies uniformly to render, TOC, search, **diff, and rollback**. A Member with `Edit` at `everyone` never receives a `secret` Section at all. That accepted risk is closed; FR-19's list/diff split is retained on its own merits.
- *Deferred:* section-level **editing** permissions.

**FR-10 — Super Admin manages Admins. RETIRED.** Moved to the auth service.

**FR-11 — Admin manages grants. RETIRED.** Moved to the auth service. WikiDocs reads a Member's three Grants from the authenticated profile and applies them.
- **Corrected.** The PRD said grant changes take effect "on the Member's next request." AD-9 supersedes this: access tokens live one hour, so a grant change takes effect within one access-token lifetime. Recorded as an accepted risk rather than a fixed wording.

**FR-12 — Grant legibility. RETIRED FROM SCOPE, RETAINED AS AN INTEGRATION REQUIREMENT.** The screen moved to the auth service; the requirement did not. A non-technical officer must be able to answer *"what can this person see?"* from one screen in plain language. WikiDocs carries the reader-facing half itself as FR-36.

**FR-36 — Plain-language access statement.** Every surface states the current Member's access to it in one sentence.
- Plain language, never Role or Grant jargon — *"You can read this article and flag details, but not edit it"*, never *"Role: View @ trusted"*.
- Reflects effective access on the Article in front of them, not Grants in general.

## Articles and authoring

**FR-13 — Create article.** A Member with `Edit` at any level can create an Article with a title and Permission Level.
- Titles are unique; a collision is reported before the Article is created.
- Creation produces an initial Revision attributed to the creator.
- *Known contradiction with FR-3:* accepted deliberately. See [`accepted-risks.md`](accepted-risks.md).

**FR-14 — Rich text editing.** A Member with `Edit` can compose and edit Article content without touching markup.
- Supported: multi-level headings, paragraph text, bold/italic, ordered and unordered lists, tables.
- Content is authored and rendered without the editor exposing raw markup as the primary interface.
- **Conflict handling — detect and warn on save.** If the Article changed after the Member opened the editor, saving is blocked, the Member is told, shown both versions, and asked to choose before any Revision is written. No edit is discarded without the author seeing it happen.
- **Resolution is side-by-side manual reconcile.** Both versions render as peers; the Member copies across what they need and saves a merged result. There is no one-click "keep mine". The notice names who saved, when they saved, and when the current Member opened their copy.
- **The design target is the stale tab** — an editor left open for days — not simultaneous typing.
- **Unsaved work is protected on navigation.** The draft lives client-side until save, which makes navigating away the only way to lose work in v1; leaving a dirty editor is intercepted and confirmed.
- *Out of scope:* real-time collaborative editing; automatic merging of divergent edits.

**FR-15 — Internal links.** A Member with `Edit` can link from one Article to another.
- Link targets are selected from existing Articles rather than typed as raw URLs.
- A link to inaccessible content resolves per FR-3 — 404, nothing disclosed.

**FR-16 — Media embedding.** A Member with `Edit` can embed images and attach PDFs.
- Images render inline; PDFs are downloadable or viewable by Members who can access the containing content.
- Media inherits access rules; no media URL is retrievable by a Member who receives 404 on the containing Article — **or who sits below the containing Section's level**.
- *Out of scope:* video, CAD/3D formats.

**FR-17 — Tagging.** A Member with `Edit` can attach Tags, choosing from existing ones or creating new ones.
- Existing Tags are suggested during tagging to limit near-duplicate creation.
- Tags drive both search filtering (FR-31) and hierarchical browsing (FR-29).
- An Article may carry multiple Tags.
- **A top-level system Tag designates one Article as its overview.** The Landing Page assembles itself from these (FR-27), so a Tag without a designated overview Article cannot appear there. A Tag→Article relationship, not a naming convention.

**FR-33 — Article table of contents.** Every Article renders a navigable TOC generated from its heading structure.
- Derived automatically from headings, not hand-maintained.
- Nesting reflects heading depth; entries link to their Section.
- Redacted Sections are omitted per FR-9.
- Renders only at three or more **visible** headings; below that it is absent, not empty.

**FR-34 — Reader display preferences.** A Member can adjust text size for their own reading.
- Persists across sessions for that Member.
- Affects only that Member's rendering, never Article content or another Member's view.
- *Out of scope:* typeface selection — deferred to v2.5. v1 sets Manrope as the single reading face.

## Revision history

**FR-18 — Revision recording.** Every save produces an immutable Revision.
- Each records author, timestamp, and full content state — the full ordered Section set.
- Revisions are never modified or deleted after creation.

**FR-19 — History viewing.** Split by Role: at least `View` sees the **Revision list**; comparing Revisions requires `Edit`.
- At `View`: author, timestamp, revision count. The sanity check — *is this current, and who wrote it* — without exposing content.
- At `Edit`: any two Revisions can be compared and their differences displayed, **filtered by Section level like any other read**.
- The split remains load-bearing for redaction discipline even though AD-14 now filters diffs by Section: it keeps content-shaped output off the `View` surface entirely.

**FR-20 — Rollback.** A Member with `Edit` can restore an Article to a prior Revision.
- Rollback creates a new Revision rather than deleting intervening ones, attributed to whoever performed it.
- Restoration is restricted to Sections the actor may see; Sections outside their visibility are left at current `head`.

## Change review workflow

**FR-21 — Submit suggested change.** A Member with `Comment` at an Article's level can submit one.
- It does not alter the Article until approved. Submitter and submission time are recorded.

**FR-22 — Assign reviewer.** A submitter can assign a specific Reviewer.
- Only Members holding `Edit` at that Article's level are assignable.
- A Suggested Change may be submitted without an assigned Reviewer.

**FR-23 — Approve or reject.** A Member with `Edit` at that level decides.
- Approval produces a new Revision (FR-18) crediting the original submitter.
- Rejection preserves the Suggested Change and its outcome rather than discarding it silently.

**FR-24 — Reviewer reminder.** A submitter can remind an assigned Reviewer after a fixed interval.
- Available three days after assignment; reminding before the interval elapses is not offered.

## Flagging

**FR-25 — Raise a flag.** Any Member with at least `View` can Flag a specific detail and attach a comment.
- Flagging requires only `View`; no Comment role is needed.
- Raising a Flag does not modify Article content.
- **Corrected.** The PRD anchored a Flag to "a specific location in the Article". A Flag anchors to a **Section**, so a Flag on a redacted Section is invisible to below-level Members along with the Section itself.
- *Assumption:* Flagging is entered as a mode from the Article's Flag tab, in which the Member selects the passage.

**FR-26 — Flag triage.** Members with `Edit` at an Article's level can see and resolve its Flags.
- Open Flags are visible to that Article's Editors.
- Resolving a Flag records who resolved it and when.

## Discovery and navigation

**FR-27 — Personalized landing page.** The Landing Page surfaces a curated set for the Member's team affiliation.
- **A system surface, not an Article.** Not editable, no Edit affordance, no Revisions. Assembles from top-level system Tags and their designated overview Articles (FR-17).
- Generalist Articles for the Member's team appear before niche ones.
- It also surfaces a sample of niche Articles — deliberate passive exposure, so a first-week Member sees the *range* of what exists.
- Only Articles the Member can access appear.

**FR-28 — Generic landing fallback.** A Member with no team affiliation sees a generic curated starter set.
- Absence of affiliation never produces an error or an empty page.
- The generic set is one curated list, not generated per team.

**FR-29 — Tag hierarchy browsing.** A Member can browse Articles by Tag without typing a query.
- Selecting a Tag lists all Articles carrying it that the Member can access.
- A Tag whose Articles are all inaccessible renders as an empty Tag, never as "3 hidden".

**FR-30 — Random article.** A Member can jump to a random accessible Article.
- Only Articles at levels where the Member holds at least `View` are eligible.
- No timing or response difference reveals that ineligible Articles were skipped.

## Search

**FR-31 — Full-text search.** A Member can search Article titles, body content, and Tags by keyword.
- Both categorical queries (a team or system name) and specific queries (a component name) return results.
- An exact or near-exact title match ranks first.
- Tag matches are included, not only title and body matches.
- Results indicate which Article each hit belongs to.
- *Out of scope:* semantic or embedding-based search.

**FR-32 — Permission-filtered results.** Results contain only content the searching Member can access.
- Articles at `None` levels never appear, including as titles or snippet fragments.
- Redacted Section content (FR-9) is excluded from snippets.
- Result counts do not differ in a way that reveals the existence of filtered content — filtering happens inside the query, before any count or page bound.

## Notifications

**FR-35 — In-app notifications.** A Member can see notifications addressed to them within WikiDocs.
- Reviewer assignment (FR-22), Reviewer reminders (FR-24), and new Flags on Articles the Member can edit (FR-26) all produce a notification.
- Visible from any page, not only from the Article that generated them.
- A notification never discloses content the recipient cannot access.
- Can be marked read and do not reappear once actioned.
- *Out of scope:* email, SMS, and any external delivery channel.
- *Open:* determining recipients requires knowing other Members' Grants — see [`SPEC.md`](SPEC.md) Open Question 4.

## Cross-cutting non-functional requirements

- **Authorization is server-side.** Content a Member may not see is never sent to the client and hidden in the UI — Articles, redacted Sections, search results, media URLs, TOC entries, Random Article eligibility.
- **Denial is uniform.** Response codes, timing, and payload size for `None`-level content are indistinguishable from genuinely nonexistent content.
- **Auditability.** Reclassifications, approvals, rollbacks, and Flag resolutions are recorded with actor and timestamp. Grant-change and Admin-appointment audit belongs to the auth service.
- **Durability.** No Revision is lost, and no accepted edit is silently discarded by a concurrent save.
- **Accessibility.** WCAG AA contrast for all text, verified by measurement. Metadata carries meaning and may not be styled as decorative grey. **Permission level is never communicated by colour alone** — border weight, style, and a lock glyph carry it. Every interactive element is keyboard reachable with a visible focus state. Reader text sizing (FR-34) is an accessibility affordance, not a preference toy.
- **Browser support.** Current desktop browsers. Mobile is out of scope for v1.
- **Performance.** Search returns within roughly two seconds at the expected corpus size (low thousands of Articles). Article rendering should not feel slower than opening a file in the incumbent stores.

## Integration and dependencies

- **Auth service (hard dependency, not yet built).** Supplies stable Member identity, team/subteam affiliation, and the Member's three Grants. The affiliation field is load-bearing: FR-27 does not function without it, and FR-28 exists because it can be absent.
- **Grant legibility is a requirement *on* the auth service.** Retired FR-12 moved there with its constraint attached: a non-technical officer must be able to answer "what can this person see?" from one screen, in plain language rather than a three-by-four grid.
- **Incumbent file stores.** Documentation currently lives in Google, Microsoft, and Kenesto. v1 does not read from, write to, or migrate them; content arrives by hand. The v3 GPT wrapper is the migration path.
