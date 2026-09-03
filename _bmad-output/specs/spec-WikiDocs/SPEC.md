---
id: SPEC-WikiDocs
companions:
  - v1-scope.md
  - glossary.md
  - permission-model.md
  - requirements.md
  - success-metrics.md
  - accepted-risks.md
  - rejected-alternatives.md
  - ../../planning-artifacts/architecture/architecture-WikiDocs-2026-08-17/ARCHITECTURE-SPINE.md
  - ../../planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md
  - ../../planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md
sources:
  - ../../planning-artifacts/prds/prd-WikiDocs-2026-08-15/prd.md
  - ../../planning-artifacts/prds/prd-WikiDocs-2026-08-15/addendum.md
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents listed in frontmatter are for traceability — consult them only if you need narrative rationale or prose color this contract intentionally omits.

> **Release split (2026-08-22).** This document is the **v2** contract. Delivery was split: **v1** is a single-user wiki with no accounts and no permissions, scoped in [`v1-scope.md`](v1-scope.md); **v2** is this document in full. Nothing here is cancelled. Where this document says "v1" it means the permissioned release, now v2 — see `v1-scope.md` for the reading rule and the five structural seams v1 must build so the v2 retrofit stays cheap.

# WikiDocs

## Why

**A vision to realize, on top of a pain that recurs on a schedule.** TigerRacing is a ~40-person student Formula SAE team that replaces about a quarter of itself every year, so it loses knowledge structurally rather than accidentally. Fourteen years of documentation — onboarding material, systems maintenance, hard-won details about specific cars — sits across three disconnected file stores (Google, Microsoft, Kenesto) with no naming convention, no filtering, and no way to judge whether the author knew what they were talking about. Onboarding is heavy, deep knowledge leaves with the people who held it, and design mistakes recur; at yearly advisory boards, alumni routinely identify errors a pre-2018 document would have prevented.

WikiDocs replaces the file pile with persistent, editable article pages, so the same unit of knowledge stays at the same address across generations. What makes it worth building rather than buying — alongside cost and integration with the team's other planned in-house services — is the permission model: content carries an ordered sensitivity level, and each member holds a separate role at each level. That lets the organization restrict genuinely sensitive material while leaving the bulk of its knowledge open, and lets a non-lead member with deep expertise hold editing rights without being promoted.

The jobs this has to do, in the order they were named:

- **Get effective fast without burning a senior member's time** — a new member understands what a subteam does and why, on their own, in their first weeks.
- **Recover a specific detail mid-task** — a member who already has the vocabulary gets one number or procedure without opening three cloud drives or interrupting a lead.
- **Deposit knowledge that would otherwise leave** — a departing or graduated member writes down what only they know, at low friction.
- **Keep sensitive material sensitive** — some content stays restricted *without making the whole wiki feel locked*.
- **Trust what is on the page** — a reader acts on documentation without independently verifying it first.
- **Correct the record cheaply** — anyone who spots something wrong can say so in seconds, not in a rewrite.

## Capabilities

Grain is the feature, not the requirement. Each capability names the FRs it covers; the full requirement catalog with testable consequences is [`requirements.md`](requirements.md), and permission semantics used throughout are defined in [`permission-model.md`](permission-model.md).

- **CAP-1 — External identity consumption** *(FR-1, FR-2)*
  - **intent:** A Member reaches WikiDocs already authenticated by the organization's auth service, and arrives carrying their identity, team affiliation, and Grants.
  - **success:** No route serves any Article, search result, or Landing Page without a valid authenticated session; WikiDocs exposes no login, registration, or password-reset surface and stores no passwords; a Member with no affiliation resolves to the generic Landing Page rather than an error.

- **CAP-2 — Ordered permission levels and roles** *(FR-4, FR-5)*
  - **intent:** Content carries exactly one of three ordered sensitivity levels, and a Member's permitted actions are determined by the Role they hold at that level.
  - **success:** Levels cannot be created, deleted, renamed, or reordered by any actor; no Article exists without a level; each Role permits exactly the action set in [`permission-model.md`](permission-model.md) and nothing beyond it.

- **CAP-3 — Per-member grants** *(FR-6)*
  - **intent:** A Member holds one Grant per Permission Level, and their effective Role on any Article is read directly from the Grant at that Article's level.
  - **success:** No inheritance is computed across levels; a Grant set whose Role rises as sensitivity rises is rejected on save with a stated reason, enforced server-side rather than only in the assigning interface.

- **CAP-4 — Content classification and reclassification** *(FR-7, FR-8)*
  - **intent:** A Member with `Edit` can classify an Article at their ceiling or below, and can later change an existing Article's level within the same bound.
  - **success:** Permission Level is required at creation with no silent default; levels above the actor's ceiling are neither offered nor accepted server-side; every reclassification is recorded with actor and timestamp.

- **CAP-5 — Existence-preserving denial** *(FR-3)*
  - **intent:** A denial tells the Member either "you may not do this" or nothing at all, never "there is something here you may not see."
  - **success:** `None` at the resource's level returns 404 with no title, metadata, or search hit leaking through any surface; holding the level but lacking the Role returns 403; the two responses are byte-identical to a genuinely absent resource and to each other in timing and payload size; unavailable actions are absent from the interface rather than disabled.

- **CAP-6 — Section redaction** *(FR-9)*
  - **intent:** A Section within an Article can be withheld from Members below a specified level while the Article itself stays readable.
  - **success:** A below-level Member's rendering, table of contents, search snippets, diffs, and rollbacks all omit the Section with no placeholder, no heading, and no numbering or anchor gap that reveals a removal; a Section's level is always at or above its Article's.

- **CAP-7 — Plain-language access statement** *(FR-36)*
  - **intent:** A Member can tell, from any surface, what they are allowed to do on the content in front of them.
  - **success:** The statement reads as plain language about this content — *"You can read this article and flag details, but not edit it"* — never as Role or Grant jargon, and reflects effective access on the current Article rather than Grants in general.

- **CAP-8 — Article creation and rich-text authoring** *(FR-13, FR-14)*
  - **intent:** A Member with `Edit` creates and edits Articles in place without knowing markup.
  - **success:** Multi-level headings, paragraphs, bold/italic, ordered and unordered lists, and tables are all authorable without raw markup as the primary interface; creation requires a unique title and a Permission Level and produces an initial Revision attributed to the creator.

- **CAP-9 — Conflict-safe save** *(FR-14)*
  - **intent:** Two Members editing the same Article at different times both keep their work, without either needing to know the other was there.
  - **success:** A save against an advanced Article is refused, not merged and not overwritten; both versions render side by side with the notice naming who saved, when, and when the current Member opened their copy; no one-click destructive resolution exists; leaving a dirty editor is intercepted and confirmed. The design target is the stale tab left open for days, not simultaneous typing.

- **CAP-10 — Internal links and media** *(FR-15, FR-16)*
  - **intent:** A Member with `Edit` connects Articles to each other and embeds images and PDFs.
  - **success:** Link targets are picked from existing Articles rather than typed as URLs; a link to inaccessible content resolves per CAP-5 with nothing disclosed; no media URL is retrievable by a Member who receives 404 on the containing Article or who sits below the containing Section's level.

- **CAP-11 — Tagging** *(FR-17)*
  - **intent:** A Member with `Edit` labels an Article by topic, and the organization's top-level topics each point at one overview Article.
  - **success:** Existing Tags are suggested during tagging; an Article may carry several; Tags drive both search filtering and hierarchical browsing; a top-level system Tag without a designated overview Article cannot appear on the Landing Page.

- **CAP-12 — Reading aids** *(FR-33, FR-34)*
  - **intent:** A long Article is navigable and legible at the reader's preferred size.
  - **success:** The table of contents is derived from headings rather than hand-maintained, nests by heading depth, links to Sections, omits redacted ones, and renders only at three or more *visible* headings — absent below that, not empty. Text size persists across sessions for that Member and affects nobody else's view.

- **CAP-13 — Revision history and rollback** *(FR-18, FR-19, FR-20)*
  - **intent:** Every save is preserved, attributable, and reversible, and a reader can check whether an Article still describes the current car without needing anyone's permission.
  - **success:** Each Revision records author, timestamp, and full content state and is never modified or deleted; the Revision **list** (author, timestamp, count) is visible at `View`; **diffs require `Edit`**; rollback appends a new Revision attributed to whoever performed it rather than deleting intervening ones.

- **CAP-14 — Suggested changes with review** *(FR-21…FR-24)*
  - **intent:** A Member with real knowledge but only the `Comment` role contributes by proposal rather than direct edit.
  - **success:** A Suggested Change never alters the Article until approved; only Members holding `Edit` at that level are assignable as Reviewer; a reminder becomes available three days after assignment and is not offered before; approval produces a Revision crediting the original submitter, and rejection preserves the proposal and its outcome rather than discarding it.

- **CAP-15 — Flagging and triage** *(FR-25, FR-26)*
  - **intent:** Anyone who can read an Article can mark a specific detail as doubtful in seconds, and an Editor can act on it later.
  - **success:** Flagging requires only `View` with no Comment role; a Flag anchors to a specific Section rather than the whole Article and does not modify content; open Flags are visible to that Article's Editors, and resolving one records who and when.

- **CAP-16 — Discovery without a query** *(FR-27…FR-30)*
  - **intent:** A first-week Member who does not yet know the vocabulary can still find out what exists.
  - **success:** The Landing Page is a system surface — not editable, no Revisions — assembled from top-level system Tags and their overview Articles, showing the Member's team's generalist Articles before niche ones plus a deliberate sample of niche ones; a Member with no affiliation gets a single curated generic set rather than an error or an empty page; Tag browsing lists every accessible Article carrying that Tag; Random Article draws only from accessible Articles, with no timing or response difference revealing that others were skipped.

- **CAP-17 — Keyword search with permission filtering** *(FR-31, FR-32)*
  - **intent:** A Member who already has the word finds the specific detail in under a minute.
  - **success:** Titles, body content, and Tags are all searchable, with an exact or near-exact title match ranking first; results contain no content at levels where the Member holds `None` and no redacted Section text in snippets; result counts, page sizes, and "has more" flags are computed over the filtered set so they never reveal how many rows were withheld.

- **CAP-18 — In-app notifications** *(FR-35)*
  - **intent:** Reviewer assignments, reminders, and new Flags reach the person who needs to act on them.
  - **success:** Each of those three events produces a notification visible from any page, markable read, and non-recurring once actioned; a notification never discloses content the recipient cannot access.

## Constraints

- **Authentication is external, and the auth service does not yet exist.** WikiDocs consumes identity, team affiliation, and three Grants; it owns authorization only and has no surface for changing anyone's access. Nothing ships to production before the auth service does.
- **Every access decision is enforced server-side.** Content a Member may not see is never sent to the client and hidden in the UI — Articles, redacted Sections, search results, media URLs, TOC entries, and Random Article eligibility alike.
- **Denial is uniform.** Status code, timing, and payload size for `None`-level content are indistinguishable from genuinely nonexistent content.
- **Grants are non-increasing as Permission Level rises.** A Role at a more sensitive level may never exceed the Role at a less sensitive one.
- **Permission Levels are fixed at exactly three and totally ordered.** Not creatable, deletable, renameable, or reorderable by anyone including Super Admin — the total order is what makes "create at any level below your ceiling" well-defined.
- **Trust-by-default.** No staleness banners, verification stamps, applicability tagging, or author-expertise display. Correctness is maintained by exception through Flagging; a per-article freshness ritual contradicts this and is not a v1 fix.
- **The architecture spine is binding.** AD-1…AD-25 in [`ARCHITECTURE-SPINE.md`](../../planning-artifacts/architecture/architecture-WikiDocs-2026-08-17/ARCHITECTURE-SPINE.md) constrain implementation — most sharply AD-14 (Sections are first-class rows, redaction is row filtering), AD-25 (writes are per-Section operations applied to current `head`, never whole documents), and AD-19 (no queues, schedulers, or worker tiers in v1).
- **Both UX spines win on conflict with any mock, wireframe, or Figma import.** [`DESIGN.md`](../../planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md) owns how it looks; [`EXPERIENCE.md`](../../planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md) owns how it works, including UJ-1…UJ-5.
- **Cost stays under roughly $40/month at 40 members.** Cost is the first build-vs-buy justification; a change that materially raises it reopens the decision to build.
- **WCAG AA contrast, verified by measurement.** Metadata carries meaning here — a reader calibrates trust by reading a timestamp — so it may not be styled as decorative grey. **Permission level is never communicated by colour alone**: border weight, style, and a lock glyph carry it, so the scale survives colour-vision differences and greyscale.
- **Search returns within roughly two seconds** at the expected corpus size (low thousands of Articles). A slow answer sends the Member back to interrupting a lead.
- **Glossary terms are used verbatim** in prose, interface copy, and code identifiers. See [`glossary.md`](glossary.md).
- **Desktop web only in v1**, and **notifications are in-app only** — no external delivery channel and therefore no deliverability surface.

## Non-goals

- **Not an authentication system.** Accounts, login, Grant assignment, Admin management, and the Super Admin all live in the auth service.
- **Not an administration console.** WikiDocs has no surface for changing anyone's access.
- **Not a public wiki.** No unauthenticated access to any surface, in any form — no preview for recruits, no external tier for sponsors.
- **Not a real-time collaborative editor.** No live co-editing and no automatic merging of divergent edits; the Member resolves, the system does not guess.
- **Not a general-purpose ACL system.** Three fixed ordered levels. Per-subteam lateral scoping ("Powertrain content isn't Brakes' business") is a different feature.
- **No Article lifecycle in v1.** No delete, archive, supersede, or merge, and therefore no resolution path for duplicate coverage.
- **Not a legacy-document importer in v1.** The GPT wrapper that reads the three incumbent stores is v3, and is also where historical-accuracy triage happens.
- **Not a mobile application.** Desktop-first in v1; no native app currently planned.
- **Not a documentation quality enforcer.** Writing guides and workshops are process interventions the organization runs, not product features.
- **Deferred, not rejected:** editor dashboard, article linking verifier, lookup refinement beyond keyword search, semantic search (v3); reader typeface selection (v2.5); video and CAD/3D media (no current plan).

## Success signal

A first-year member, asked at the end of their first month *"did you find out what your subteam does through WikiDocs, or by asking someone?"*, answers **WikiDocs** — and more than half of the first post-launch cohort does the same. Within one competition cycle, a majority of active members name WikiDocs rather than Google, Microsoft, or Kenesto as their first stop for a spec, with sustained search volume past the novelty period confirming it.

The guard on that signal is that the share of Articles classified above `everyone` stays low. If the permission model gets used defensively — everything marked `trusted` because it feels safer — the product becomes a locked cabinet and defeats both metrics directly. Full metric set, instruments, and counter-metrics: [`success-metrics.md`](success-metrics.md).

## Assumptions

- The auth service can supply team/subteam affiliation. If it cannot, CAP-16's personalized Landing Page collapses into the generic fallback for everyone and the orientation metric weakens materially.
- On reclassification, existing Revisions retain the Permission Level they were written under.
- Flagging is entered as a mode from the Article's Flag tab, in which the Member selects the passage the Flag attaches to. Overturnable in favour of an inline hover control.
- Alumni retain accounts after graduation; only their permission ceiling is open.
- Grant legibility for a non-technical officer — *"what can this person see?"* answerable from one screen, in plain language — is a requirement **on the auth service**. This spec records it because it was the founding worry behind the product and relocating the screen does not resolve it; it cannot enforce it.

## Open Questions

Blockers are marked; the rest carry a revisit condition rather than a due date.

1. **(blocker)** **The auth service does not exist.** WikiDocs hard-depends on it. Mitigated by a dev token issuer and a fixed contract, not removed. *Principal external risk.*
2. **(blocker)** **Alum permission ceiling.** Keep Grants, freeze at a lower ceiling, or drop to Comment-only? Comment-only doubles as a knowledge-transfer mechanism. *Owner: Ricky — before RBAC implementation. Now also an auth-service question.*
3. **(blocker)** **Draft loss on token expiry.** The one-hour access token can expire mid-edit, and the unsaved client-side draft is the most protected state in the UX spine. The silent refresh must not discard it; the mechanism is unspecified.
4. **(blocker)** **Notification recipients require others' grants.** Deciding who should be notified of a Flag means knowing other Members' Grants, which the token supplies only for the current actor. Either notifications resolve at read time against the reader's own Grants, or WikiDocs needs a Grant mirror.
5. **Retroactive history classification.** When an Article's level is raised, do existing Revisions inherit it? *Resolve when Revision history is built.*
6. **Section reclassification vs. the level floor.** Raising an Article above one of its Sections violates the floor, and the search index tag derives from both — so reclassification must re-evaluate Section levels and reindex. The rule is not written.
7. **May a Member classify a Section above their own ceiling?** They could create a Section they cannot then see, making it permanent and invisible to them. Probably rejected; not decided.
8. **Revision list metadata on redacted edits.** An edit touching only a `secret` Section still produces a list entry visible at `View`, telling a reader that hidden content changed. Suppressing it weakens the audit trail; keeping it leaks activity.
9. **Targeted freshness check for `secret`.** Revocation lag is accepted at one hour uniformly; a token-version check scoped to `secret` access would revoke the most sensitive content quickly while keeping everyday reads fast.
10. **Request-access path.** `secret` content is undiscoverable by design, so a Member who legitimately needs access has no in-product way to learn it exists. Acceptable, or is a request path needed?
11. **Tag governance.** Editors create Tags freely with no merge, rename, or dedup tooling — and the Landing Page now assembles from top-level system Tags, so sprawl degrades the entry surface that carries the orientation metric. Structural, not cosmetic.
12. **Article rename and inbound links.** Titles are unique and links point at Articles; nothing specifies what happens to inbound links when a title changes. A live concern for a wiki meant to run for years.
13. **Audit trail readability.** Reclassifications, approvals, rollbacks, and Flag resolutions are recorded with actor and timestamp, but nothing lets a human view that record.
14. **Flag volume.** Flagging at `View` maximizes signal but invites noise, and no triage tooling exists at MVP. *Revisit if volume outgrows manual handling.*
15. **Does in-app-only notification actually reach an alum?** A graduated Member has no daily reason to open WikiDocs, so an assigned review could sit indefinitely. Email is the obvious escalation.
