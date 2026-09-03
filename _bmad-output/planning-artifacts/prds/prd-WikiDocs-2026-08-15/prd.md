---
title: WikiDocs
status: final
created: 2026-08-15
updated: 2026-08-17
---

# PRD: WikiDocs

## 0. Document Purpose

This PRD defines WikiDocs, a permissioned documentation wiki for organizations with high member turnover. It is written for the builder, for TigerRacing leadership evaluating adoption, and for the downstream architecture, UX, and epic-breakdown workflows that consume it.

Structure: vocabulary is fixed in the Glossary (§3) and used verbatim everywhere else; features are grouped with functional requirements nested and numbered globally (FR-1…FR-36) so downstream artifacts have stable references; user journeys are numbered UJ-1…UJ-5 and referenced inline by FRs. Inferences are tagged `[ASSUMPTION]` inline and indexed in §12. FR IDs are unique and stable but not in document order, and **retired IDs are never reused** — FR-33 and FR-34 were appended to §4.4 after the Figma reconciliation, and FR-10 through FR-12 are retained as retired so existing references resolve.

Implementation choices — tech stack, development sequencing, the authentication boundary, and the rationale behind rejected alternatives — live in `addendum.md` alongside this document. This PRD states capabilities; the addendum states means.

**Downstream design exists.** The UX spines — [`DESIGN.md`](../../ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md) (visual identity) and [`EXPERIENCE.md`](../../ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md) (information architecture, states, interactions, flows) — were produced from this PRD and then fed decisions back into it. They own *how it looks* and *how it works*; this PRD owns *what it must do*. Where they specify presentation, they are authoritative and this document does not duplicate them.

The original Figma drafts ([file `hPiMBIU40iqSOL7Upd3OQt`](https://www.figma.com/design/hPiMBIU40iqSOL7Upd3OQt/WikiDocs?node-id=1-18), frames `1:18` and `17:74`) are superseded by those spines and retained only as history. Requirements first surfaced by them remain marked *(from Figma draft)*.

## 1. Vision

Organizations with annual turnover lose knowledge structurally, not accidentally. TigerRacing has operated for 14 years and produced a decade of documentation — onboarding material, systems maintenance, hard-won details about specific cars — spread across three disconnected file stores with no naming convention, no filtering, and no way to judge whether the author knew what they were talking about. The practical result is that onboarding is heavy, deep knowledge dies with the people who held it, and design mistakes recur. At yearly advisory boards, alumni routinely identify errors that a document written before 2018 would have prevented.

WikiDocs replaces the file pile with persistent, editable article pages. The same unit of knowledge stays at the same address across generations: a member in 2019 writes it, a member in 2023 corrects it, an alum in 2026 adds the failure mode nobody documented, and a freshman in 2027 reads the accumulated result without knowing any of them existed. Tags make articles findable by topic rather than by filename. Revision history makes every change attributable and reversible.

What separates WikiDocs from Confluence or Notion is its permission model. Content carries an ordered sensitivity level; members hold a separate role at each level determining what they may do with content there. This lets an organization keep genuinely sensitive material restricted while leaving the bulk of its knowledge open, and lets a non-lead member with deep expertise hold editing rights without being promoted. Combined with cost and the ability to integrate with the organization's other in-house services, that is the reason to build rather than buy.

## 2. Target User

### 2.1 Jobs To Be Done

- **Get effective fast without burning a senior member's time.** A new member needs to understand what a subteam does and why, on their own, in their first weeks.
- **Recover a specific detail mid-task.** A member who already has the vocabulary needs one number or procedure without opening three cloud drives or interrupting a lead.
- **Deposit knowledge that would otherwise leave.** A departing or graduated member needs a low-friction way to write down what only they know.
- **Keep sensitive material sensitive.** The organization needs some content restricted to selected members, without making the entire wiki feel locked.
- **Trust what is on the page.** A reader needs to act on documentation without independently verifying it first.
- **Correct the record cheaply.** Anyone who spots something wrong needs a way to say so that costs them seconds, not a rewrite.

### 2.2 Non-Users (v1)

- **The public.** WikiDocs is not a public-facing wiki in any sense; every page requires an authenticated organization member.
- **Prospective members and recruits.** No unauthenticated preview surface.
- **Sponsors and external partners.** No external-guest access tier in v1.

### 2.3 Key User Journeys

#### UJ-1. Sam finds out what Brakes actually does, without asking anyone.

- **Persona + context:** Sam, first-year, joined three weeks ago with no automotive background. Knows they were placed on Brakes; does not yet know what that entails or what decisions the subteam owns.
- **Entry state:** Authenticated through the org auth service (account provisioned on joining). Arrives at the WikiDocs landing page from an onboarding link. Team affiliation = Brakes, supplied by auth.
- **Path:**
  1. Landing page surfaces a curated set for Brakes, generalist articles first.
  2. Opens **Brakes (System Overview)** and reads it through; it links out to Calipers, Brake Lines, Brake Fluid.
  3. Follows the Calipers link, skims, backs out — now aware calipers involve tradeoffs someone decided.
  4. Browses the `brakes` tag to see the whole territory rather than one article.
  5. Hits Random Article out of curiosity, lands on Aero, reads part of it.
- **Climax:** Sam can answer *"what does Brakes do"* without having asked a senior member, and trusts what they read because team engineers wrote it.
- **Resolution:** Sam arrives at the next Brakes meeting with context and asks a second-order question instead of a first-order one. Returns when the next unknown appears.
- **Edge case:** Sam has no subteam assigned yet. The landing page falls back to a generic curated starter set shown to every teamless member.

#### UJ-2. Diego gets the spec without interrupting a lead.

- **Persona + context:** Diego, four months in, on Brakes, mid-task. He has the vocabulary — has heard "brake bias," has watched a line get bled — and needs one specific value he half-remembers.
- **Entry state:** Authenticated, on a shop laptop. The natural context is a phone at the car, but v1 is desktop-first, so in v1 Diego walks to a machine. See §9 Accepted Risks.
- **Path:**
  1. Opens WikiDocs, goes to search, types `brake fluid`.
  2. Results rank the **Brake Fluid** article first.
  3. Jumps to the spec section and reads the value.
- **Climax:** He has the number in under a minute, without interrupting anyone or opening three cloud drives. Search works here precisely *because he already had the word* — this is retrieval, not discovery.
- **Resolution:** Back to the task. Over time, searching WikiDocs replaces asking a senior member as the reflex.
- **Edge case:** The value contradicts what he was told in person. Diego flags that specific detail with a comment for an Editor to review later — available to him at View level, no Comment role required.

#### UJ-3. Maya writes down what only she knew, two years after graduating.

- **Persona + context:** Maya, graduated 2024, former Brakes lead, now working full-time. She debugged a failure in 2023 whose lesson never got written down anywhere.
- **Entry state:** Still holds an account post-graduation. Her permission ceiling is an open question (§10).
- **Path:**
  1. Logs in, searches to the **Brake Fluid** article.
  2. Adds a section on the 2023 failure and what it cost.
  3. Saves.
- **Climax:** Knowledge that existed in exactly one head is now in the article, attributed, and in revision history — reachable by someone who will never meet her.
- **Resolution:** Future members build on it without knowing she existed. This is the accumulation the product exists to produce.
- **Edge case:** If the alum ceiling lands on Comment, her contribution becomes a Suggested Change needing Editor approval, and she can remind the assigned reviewer after three days if it stalls.

#### UJ-4. Diego checks whether an article still describes the current car.

- **Persona + context:** Diego again, mid-task, about to act on something he just read. He needs to know whether it reflects this year's car or a car that no longer exists.
- **Entry state:** Reading an Article at `View`.
- **Path:**
  1. Opens the History tab.
  2. Reads the Revision list — author, timestamp, revision count.
  3. Sees it was edited six weeks ago by the current Brakes lead, and proceeds.
- **Climax:** He calibrates trust without needing anyone's attention or permission — the sanity check that trust-by-default (§4.7) otherwise leaves him no way to perform.
- **Boundary:** the Revision **list** is visible at `View`; **diffs require `Edit`** (FR-19). The split exists to protect redaction.

#### UJ-5. Two members collide on the same article.

- **Persona + context:** Maya opens the editor at 14:02 and is pulled onto the car. D. Alvarez edits and saves the same Article at 15:47.
- **Entry state:** Maya returns to a browser tab holding a copy of the Article as it was ninety minutes ago.
- **Path:**
  1. Maya saves. The save is refused.
  2. Both versions render side by side; the notice names who saved, when, and when she opened hers.
  3. She copies his change across into her draft.
  4. She saves the merged result.
- **Climax:** two people's work ends up in the same Article and neither had to know the other was there.
- **Edge case:** she closes the tab instead — the only way to lose work in v1, and therefore the one navigation that must be intercepted (FR-14).

## 3. Glossary

- **Article** — A single wiki page at a stable address, the atomic unit of documentation. Carries exactly one Permission Level, zero or more Tags, and an ordered list of Revisions.
- **Section** — A heading-delimited division within an Article. May carry a Redaction.
- **Revision** — An immutable snapshot of an Article's content at one save, with author and timestamp. Articles have one or more.
- **Permission Level** — An ordered classification of content sensitivity. Exactly three exist, ranked: `secret` > `trusted` > `everyone`. Every Article has exactly one.
- **Role** — What a user may do to content: `Edit` > `Comment` > `View` > `None`. Ranked, and always evaluated relative to a Permission Level.
- **Grant** — The mapping of one Permission Level to one Role for one user. Every user holds exactly one Grant per Permission Level, so every user has exactly three.
- **Tag** — A named label attached to an Article, used for both filtering and hierarchical browsing. Created freely by Editors or chosen from existing Tags.
- **Flag** — A reader-raised marker on a specific detail within an Article, with an attached comment, queued for Editor review. Does not propose replacement text.
- **Suggested Change** — A concrete proposed edit to an Article submitted by a user holding the Comment role, requiring approval by a user holding Edit before it becomes a Revision.
- **Reviewer** — A user assigned to decide on a specific Suggested Change.
- **Redaction** — A Section hidden from readers below a specified Permission Level, while the containing Article remains visible.
- **Member** — An authenticated person in the organization, identified by the external auth service.
- **Editor** — Shorthand for a Member holding the `Edit` Role at a given Article's Permission Level. Not a separate status; always relative to specific content.
- **Admin** — A Member who may modify other Members' Grants. **Not a WikiDocs concept** — Admins exist in the auth service, which owns Grant assignment (§4.3, §6). Retained here because retired requirements and the integration contract refer to the term.
- **Super Admin** — The single hardcoded account in the auth service that may appoint and remove Admins. Likewise external to WikiDocs.
- **Landing Page** — The authenticated entry surface, curated per the Member's team affiliation. Distinct from an Article.
- **Table of Contents** — The navigable outline of an Article, generated from its Sections' headings.

## 4. Features

### 4.1 Identity and Access Integration

**Description:** WikiDocs does not authenticate anyone. Account creation and login are owned by a separate auth service in the organization's planned service network. WikiDocs consumes an authenticated identity and owns everything after it — authorization, Grants, and access decisions. Realizes the entry state of UJ-1, UJ-2, and UJ-3.

**Functional Requirements:**

#### FR-1: External authentication

An unauthenticated visitor cannot reach any Article, search result, or Landing Page, and is redirected to the external auth service.

**Consequences (testable):**
- No route serves Article content without a valid authenticated session.
- WikiDocs stores no passwords and exposes no login, registration, or password-reset surface.
- Session invalidation at the auth service denies subsequent WikiDocs requests.

#### FR-2: Team affiliation supplied by auth

The auth service supplies each Member's team/subteam affiliation alongside identity. Realizes UJ-1.

**Consequences (testable):**
- Landing Page personalization reads affiliation from the auth-supplied profile, not from WikiDocs-local data.
- A Member with no affiliation resolves to the generic Landing Page (FR-28) rather than an error.
- `[ASSUMPTION]` The auth service can supply team/subteam affiliation. If it cannot, FR-27 collapses into FR-28 for everyone and SM-1 weakens materially.

#### FR-3: Access denial semantics

Denials distinguish "you may not know this exists" from "you may not do this."

**Consequences (testable):**
- A Member whose Grant at an Article's Permission Level is `None` receives a 404; no title, existence, metadata, or search hit leaks.
- A Member who holds at least `View` at that level but lacks the Role for the attempted action receives a 403.
- Search, Random Article, tag browse, and link targets all obey the same rule — a `secret` Article never appears to a `None`-granted Member through any surface.
- **Actions a Member cannot perform are absent, not disabled.** A `View`-only Member sees no Edit affordance at all rather than a greyed one. The 403 governs direct requests; the interface simply does not offer the control.

### 4.2 Permission Model

**Description:** The model separates *what content is* from *what a Member may do with it*. Content carries a Permission Level; Members carry a Role at each Permission Level. This is what lets a non-lead Member with deep expertise hold `Edit` on open content without being given access to sensitive content, and it is the core reason for building rather than buying. Levels are hardcoded and totally ordered — that ordering is what makes "create at any level below your ceiling" well-defined.

**Functional Requirements:**

#### FR-4: Ordered permission levels

Exactly three Permission Levels exist, fixed and totally ordered: `secret` > `trusted` > `everyone`.

**Consequences (testable):**
- Levels cannot be created, deleted, renamed, or reordered by any user, including Super Admin.
- Every Article has exactly one Permission Level; none may exist without one.

**Out of Scope:**
- Admin-defined custom levels — the "below what you can edit" rule requires a total order, and admin-assigned ranking reintroduces exactly the complexity this decision avoids.

#### FR-5: Roles

A Role defines permitted actions at a given Permission Level: `Edit` > `Comment` > `View` > `None`.

**Consequences (testable):**
- `Edit` permits everything `Comment` permits, plus creating and editing Articles, **comparing Revisions (diffs)**, rolling back Revisions, approving or rejecting Suggested Changes, and resolving Flags.
- `Comment` permits everything `View` permits, plus submitting Suggested Changes, assigning a Reviewer, and reminding a Reviewer.
- `View` permits reading Articles, **viewing the Revision list** (author, timestamp, count — but not diffs, see FR-19), and raising Flags.
- `None` permits nothing and hides existence per FR-3.

#### FR-6: Per-user grants

Each Member holds exactly one Grant per Permission Level.

**Consequences (testable):**
- A Member's effective Role on an Article is the Role in their Grant at that Article's Permission Level — no inheritance across levels is computed.
- A Member with `{secret: None, trusted: View, everyone: Edit}` can edit `everyone` Articles, read `trusted` Articles, and receives 404 for `secret` Articles.
- **Grants must be non-increasing as Permission Level rises.** A Member's Role at a more sensitive level may never exceed their Role at a less sensitive one.
- A combination such as `{secret: Edit, trusted: None, everyone: None}` — full rights over the most sensitive content, no access to the most open — is rejected on save rather than stored, and the Admin is told why.
- The constraint is enforced server-side, not only in the admin UI.

#### FR-7: Article classification on creation

A Member creating an Article may assign it their `Edit` ceiling or any Permission Level below it.

**Consequences (testable):**
- A Member with `Edit` at `secret` may create Articles at `secret`, `trusted`, or `everyone`.
- A Member with `Edit` only at `everyone` may create Articles at `everyone` only; higher levels are not offered in the UI and are rejected server-side if submitted.
- Permission Level is a required field at creation with no silent default.

#### FR-8: Reclassification

A Member with `Edit` at an Article's current level may change that Article's Permission Level, up to their own ceiling.

**Consequences (testable):**
- Raising an Article above the actor's own ceiling is rejected.
- Reclassification is recorded as an auditable event with actor and timestamp.
- `[ASSUMPTION]` Existing Revisions retain the level they were written under; the retroactive-history question is deferred (§10.2).

#### FR-9: Section redaction (read-only)

A Section within an Article may be hidden from Members below a specified Permission Level while the Article itself remains visible.

**Consequences (testable):**
- A Member below the Section's level renders the Article without that Section and without a conspicuous placeholder indicating removed content.
- Redaction applies to rendering and search indexing only; editing and Revision history remain article-level boundaries.
- Redacted Section text is excluded from search snippets and results for Members below its level.
- **A redacted Section's heading is excluded from the table of contents (FR-33) for Members below its level.** A TOC that lists a heading whose body is hidden discloses both that content was withheld and what it is called — defeating the redaction entirely.
- Section numbering and anchor links do not skip in a way that reveals a removed Section.

**Out of Scope:**
- Section-level editing permissions, section-level history filtering, and per-section merge handling. See §10.2 — article-level history is a known bypass for redacted content in v1.

#### FR-36: Plain-language access statement

Every surface states the current Member's access to it in one sentence.

**Consequences (testable):**
- The statement uses plain language, never Role or Grant jargon — *"You can read this article and flag details, but not edit it"*, never *"Role: View @ trusted"*.
- It reflects the Member's actual effective access on the Article in front of them, not their Grants in general.
- This is the reader-facing survivor of retired FR-12: the assignment screen left for the auth service, but a Member's need to know what they can do did not.

### 4.3 Administration — relocated to the auth service

**Description:** Role and Permission Level *assignment* is **not a WikiDocs surface**. A single hardcoded Super Admin and all Grant management live in the organization's auth microservice; WikiDocs consumes Grants and never sets them. This changed after the PRD was first finalized — see §13.

FR-10, FR-11, and FR-12 are retained below as **retired** rather than deleted, so that existing references from the UX spines and IA diagram continue to resolve. Their IDs are never reused.

#### FR-10: Super Admin manages Admins — RETIRED

*Moved to the auth service.* WikiDocs has no concept of appointing or removing Admins.

#### FR-11: Admin manages grants — RETIRED

*Moved to the auth service.* WikiDocs reads a Member's three Grants from the authenticated profile and applies them; it exposes no surface for changing them. Grant changes take effect on the Member's next request.

#### FR-12: Grant legibility — RETIRED FROM SCOPE, RETAINED AS AN INTEGRATION REQUIREMENT

*The screen moved; the requirement did not.* "Do not make this incomprehensible to a non-technical officer" was the founding worry behind this whole product, and relocating the screen does not answer it. It is restated as a constraint on the auth service in §6, and WikiDocs carries the reader-facing half itself: **every surface states the current Member's access in a plain sentence** (see FR-36).

### 4.4 Articles and Authoring

**Description:** Articles behave like wiki pages: persistent addresses, editable in place by anyone with the Role, built up over time rather than replaced. Authoring happens in a rich-text editor requiring no knowledge of markup or code. Realizes UJ-3.

**Functional Requirements:**

#### FR-13: Create article

A Member with `Edit` at any level can create a new Article with a title and Permission Level.

**Consequences (testable):**
- Titles are unique; a collision is reported before the Article is created.
- Creation produces an initial Revision attributed to the creator.

#### FR-14: Rich text editing

A Member with `Edit` can compose and edit Article content without touching markup.

**Consequences (testable):**
- Supported: multi-level headings, paragraph text, bold/italic, ordered and unordered lists, and tables.
- Content is authored and rendered without the editor exposing raw markup as the primary interface.
- **Conflict handling — detect and warn on save.** If the Article changed after the Member opened the editor, saving is blocked and the Member is told the Article changed underneath them, shown both versions, and asked to choose before any Revision is written. No edit is discarded without the author seeing it happen.
- **Resolution is side-by-side manual reconcile.** Both versions render as peers; the Member copies across what they need and saves a merged result. There is no one-click "keep mine" — nothing may silently discard another Member's work. The conflict notice names who saved, when they saved, and when the current Member opened their copy.
- **The design target is the stale tab** — an editor left open for days and saved against an old copy — not simultaneous typing.
- **Unsaved work is protected on navigation.** The draft lives client-side until save, which makes navigating away the only way to lose work in v1; leaving a dirty editor is intercepted and confirmed.

**Out of Scope:**
- Real-time collaborative editing. Two people editing simultaneously is handled by conflict detection, not live merge.
- Automatic merging of divergent edits. The Member resolves; the system does not guess.

#### FR-15: Internal links

A Member with `Edit` can link from one Article to another.

**Consequences (testable):**
- Link targets are selected from existing Articles rather than typed as raw URLs.
- A link to an Article the reader cannot access resolves per FR-3 — 404, with nothing about the target disclosed.
- Realizes UJ-1 step 3, where following links is the primary navigation mode.

#### FR-16: Media embedding

A Member with `Edit` can embed images and attach PDFs.

**Consequences (testable):**
- Images render inline in the Article body.
- PDFs are downloadable or viewable by Members who can access the containing Article, and are subject to the same access rules.
- Media inherits the access rules of its containing Article; no media URL is retrievable by a Member who receives 404 on that Article.

**Out of Scope:**
- Video and CAD/3D formats.

#### FR-17: Tagging

A Member with `Edit` can attach Tags to an Article, choosing from existing Tags or creating new ones.

**Consequences (testable):**
- Existing Tags are suggested during tagging to limit near-duplicate creation.
- Tags drive both search filtering (FR-31) and hierarchical browsing (FR-29).
- An Article may carry multiple Tags.
- **A top-level system Tag designates one Article as its overview.** The Landing Page assembles itself from these (FR-27), so a Tag without a designated overview Article cannot appear there. This is a Tag→Article relationship, not a naming convention.

#### FR-33: Article table of contents *(from Figma draft)*

Every Article renders a navigable table of contents generated from its heading structure.

**Consequences (testable):**
- The table of contents is derived automatically from headings, not hand-maintained by authors.
- Nesting reflects heading depth, and entries link to their Section.
- Redacted Sections are omitted per FR-9.
- The table of contents renders only when the Article has three or more headings; below that it is absent, not empty.

#### FR-34: Reader display preferences *(from Figma draft)*

A Member can adjust text size for their own reading.

**Consequences (testable):**
- The preference persists across sessions for that Member.
- It affects only that Member's rendering and never Article content or any other Member's view.

**Out of Scope:**
- **Typeface selection — deferred to v2.5.** v1 sets Manrope as the single reading face. Letting Members choose among a curated set of typefaces is wanted but not MVP; the preference mechanism built here is what it will extend.

### 4.5 Revision History

**Description:** Every save is preserved. History is what makes editing safe enough that members will actually do it, and it is what makes a decade of accumulated knowledge auditable rather than merely long. Supports UJ-3's climax — attribution is what makes a contribution meaningful to whoever reads it later.

**Functional Requirements:**

#### FR-18: Revision recording

Every save produces an immutable Revision.

**Consequences (testable):**
- Each Revision records author, timestamp, and full content state.
- Revisions are never modified or deleted after creation.

#### FR-19: History viewing

Revision history is split by Role. A Member with at least `View` at an Article's level can see its **Revision list**; comparing Revisions requires `Edit`. Realizes UJ-4.

**Consequences (testable):**
- At `View`: the Revision list shows author, timestamp, and revision count. This is the sanity check — *is this current, and who wrote it* — without exposing content.
- At `Edit`: any two Revisions can be compared and their differences displayed.
- **The split is load-bearing for redaction.** Article-level diffs contain redacted Section text (FR-9), so exposing diffs at `View` would let any reader retrieve content the rendered page withholds. Gating diffs at `Edit` preserves the bound described in §9.

#### FR-20: Rollback

A Member with `Edit` can restore an Article to a prior Revision.

**Consequences (testable):**
- Rollback creates a new Revision rather than deleting intervening ones.
- The rollback is attributed to the Member who performed it.

### 4.6 Change Review Workflow

**Description:** Members with the Comment role contribute through proposal rather than direct edit. This is the mechanism that lets people with real knowledge but limited standing — including alumni, depending on §10.1 — contribute without unsupervised write access. Realizes the UJ-3 edge case.

**Functional Requirements:**

#### FR-21: Submit suggested change

A Member with `Comment` at an Article's level can submit a Suggested Change.

**Consequences (testable):**
- A Suggested Change does not alter the Article until approved.
- The submitter and submission time are recorded.

#### FR-22: Assign reviewer

A submitter can assign a specific Reviewer to a Suggested Change.

**Consequences (testable):**
- Only Members holding `Edit` at that Article's level are assignable.
- A Suggested Change may be submitted without an assigned Reviewer.

#### FR-23: Approve or reject

A Member with `Edit` at an Article's level can approve or reject a Suggested Change.

**Consequences (testable):**
- Approval produces a new Revision (FR-18) crediting the original submitter.
- Rejection preserves the Suggested Change and its outcome rather than discarding it silently.

#### FR-24: Reviewer reminder

A submitter can remind an assigned Reviewer after a fixed interval.

**Consequences (testable):**
- The reminder becomes available three days after assignment.
- Reminding before the interval elapses is not offered.

### 4.7 Flagging

**Description:** WikiDocs assumes content is correct. Readers may act on what they see without verifying it, because fellow engineers wrote it — there are no staleness banners, verification stamps, or freshness rituals. Correctness is maintained *by exception*: anyone who can read an Article can mark a specific detail as doubtful at near-zero cost. This is deliberately cheaper than a Suggested Change, because the person most likely to notice a problem is often the person least equipped to fix it. Realizes the UJ-2 edge case.

**Functional Requirements:**

#### FR-25: Raise a flag

Any Member with at least `View` on an Article can Flag a specific detail within it and attach a comment.

**Consequences (testable):**
- Flagging requires only `View`; no Comment role is needed.
- A Flag anchors to a specific location in the Article, not merely to the Article as a whole. `[ASSUMPTION]` Flagging is entered as a mode from the Article's Flag tab, in which the Member selects the passage the Flag attaches to.
- Raising a Flag does not modify Article content.

#### FR-26: Flag triage

Members with `Edit` at an Article's level can see and resolve its Flags.

**Consequences (testable):**
- Open Flags are visible to Editors of that Article.
- Resolving a Flag records who resolved it and when.

### 4.8 Discovery and Navigation

**Description:** The hardest user to serve is the one who cannot search, because searching requires already knowing the word. A first-week member does not know that brake fluid is a decision anyone makes, so no ranking improvement will help them — they never type the query. Discovery is therefore a separate mechanism from search, and it is the mechanism that carries SM-1. Realizes UJ-1.

**Functional Requirements:**

#### FR-27: Personalized landing page

The Landing Page surfaces a curated set of Articles selected for the Member's team affiliation.

**Consequences (testable):**
- **The Landing Page is a system surface, not an Article.** It is not editable, has no Edit affordance, and carries no Revisions. It assembles itself from the top-level system Tags and their designated overview Articles (FR-17).
- Generalist Articles for the Member's team appear before niche ones.
- The page also surfaces a sample of niche Articles — deliberate passive exposure, so a first-week Member sees the *range* of what exists rather than only the entry points.
- Only Articles the Member can access appear; no `None`-level content is referenced.
- Realizes UJ-1 step 1.

#### FR-28: Generic landing fallback

A Member with no team affiliation sees a generic curated starter set.

**Consequences (testable):**
- The absence of affiliation never produces an error or an empty page.
- The generic set is maintained as a single curated list, not generated per team.

#### FR-29: Tag hierarchy browsing

A Member can browse Articles by Tag without typing a query.

**Consequences (testable):**
- Selecting a Tag lists all Articles carrying it that the Member can access.
- Browsing surfaces the shape of a topic area rather than a single result.
- Realizes UJ-1 step 4.

#### FR-30: Random article

A Member can jump to a random accessible Article.

**Consequences (testable):**
- Only Articles at Permission Levels where the Member holds at least `View` are eligible.
- No `secret` Article is ever selected for a Member granted `None` there, and no timing or response difference reveals that eligible-but-inaccessible Articles were skipped.
- Realizes UJ-1 step 5.

### 4.9 Search

**Description:** Search serves the member who already has the vocabulary and needs a specific detail — a fundamentally different job from discovery. It is a retrieval tool, and v1 treats it as one. Realizes UJ-2.

**Functional Requirements:**

#### FR-31: Full-text search

A Member can search Article titles, body content, and Tags by keyword.

**Consequences (testable):**
- Both categorical queries (a team or system name) and specific queries (a component name) return results.
- An exact or near-exact Article title match ranks first.
- Tag matches are included in results, not only title and body matches.
- Results indicate which Article each hit belongs to.

**Out of Scope:**
- Semantic or embedding-based search. Vague natural-language questions are served by the Landing Page and Tag browsing instead.

#### FR-32: Permission-filtered results

Search results contain only content the searching Member can access.

**Consequences (testable):**
- Articles at levels where the Member holds `None` never appear, including as titles or snippet fragments.
- Redacted Section content (FR-9) is excluded from snippets for Members below that Section's level.
- Result counts do not differ in a way that reveals the existence of filtered content.

### 4.10 Notifications

**Description:** Three requirements elsewhere in this document — Reviewer assignment, the three-day reminder, and Flag triage — assume a message reaches a person. This feature is that mechanism. v1 keeps it inside the product: no email, no external service, no deliverability surface. The trade-off is honest and worth stating — an in-app-only channel reaches a Member who visits WikiDocs and nobody else, which is weakest exactly where it is needed most (an alum like Maya, who has no daily reason to open it).

**Functional Requirements:**

#### FR-35: In-app notifications

A Member can see notifications addressed to them within WikiDocs.

**Consequences (testable):**
- Reviewer assignment (FR-22), Reviewer reminders (FR-24), and new Flags on Articles the Member can edit (FR-26) all produce a notification.
- Notifications are visible from any page, not only from the Article that generated them.
- A notification never discloses content the recipient cannot access — a Flag on a `secret` Article produces no notification for a Member granted `None` there.
- Notifications can be marked read and do not reappear once actioned.

**Out of Scope:**
- Email, SMS, and any external delivery channel. See §10 — this is the first thing to revisit if review requests go stale.

## 5. Cross-Cutting Non-Functional Requirements

- **Authorization is server-side.** Every access decision is enforced on the server. Content a Member may not see is never sent to the client and hidden in the UI — this applies to Articles, redacted Sections, search results, media URLs, and Random Article eligibility.
- **Denial is uniform.** Response codes, timing, and payload size for `None`-level content are indistinguishable from genuinely nonexistent content.
- **Auditability.** Grant changes, Admin appointments, reclassifications, approvals, rollbacks, and Flag resolutions are all recorded with actor and timestamp.
- **Durability.** No Revision is lost, and no accepted edit is silently discarded by a concurrent save.
- **Accessibility.** WCAG AA contrast for all text, verified by measurement rather than assumption — metadata carries meaning in this product (UJ-4 turns on reading a timestamp) and may not be styled as decorative grey. **Permission level is never communicated by colour alone**; it is carried by border weight, style, and a lock glyph, so the scale survives colour-vision differences and greyscale. Every interactive element is keyboard reachable with a visible focus state. Reader text sizing (FR-34) is an accessibility affordance, not a preference toy.
- **Browser support.** Current desktop browsers. Mobile is out of scope for v1 (§9).
- **Performance.** Search returns within roughly two seconds at the expected corpus size (low thousands of Articles), because UJ-2 is a mid-task interruption and a slow answer sends Diego back to asking a lead. Article rendering should not feel slower than opening a file in the incumbent stores. The architecture workflow owns real budgets; these are the bars the product needs.

## 6. Integration and Dependencies

- **Auth service (hard dependency).** Supplies stable Member identity, team/subteam affiliation, and the Member's three Grants. WikiDocs owns neither authentication nor authorization *assignment* — it consumes Grants and enforces them. The affiliation field is load-bearing: FR-27 does not function without it, and FR-28 exists because it can be absent.
- **Grant legibility is a requirement *on* the auth service.** Retired FR-12 moved there, and it moves with its constraint attached: a non-technical officer must be able to answer "what can this person see?" from one screen, in plain language rather than a three-by-four grid. This PRD cannot enforce it, but it records it, because it was the founding worry behind the product and relocating a screen does not resolve it.
- **Audit of Grant changes** now belongs to the auth service. WikiDocs retains audit for the events it owns: reclassification, approvals, rollbacks, and Flag resolutions.
- **Incumbent file stores.** Documentation currently lives in Google, Microsoft, and Kenesto. v1 does not read from, write to, or migrate them; content arrives by hand. The v3 GPT wrapper is the migration path.

## 7. Non-Goals

- **Not a real-time collaborative editor.** No Google-Docs-style live co-editing.
- **Not a public wiki.** No unauthenticated access, in any form, to any surface.
- **Not an authentication system.** Accounts and login belong to the auth service.
- **Not a legacy-document importer in v1.** The GPT wrapper that reads old documentation and inserts it is v3.
- **Not a mobile application.** Desktop-first in v1; no native app at any point currently planned.
- **Not a general-purpose ACL system.** Levels are fixed at three and ordered. Per-subteam lateral scoping ("Powertrain content isn't Brakes' business") is a different feature and is not in v1.
- **Not an administration console.** Role and Permission Level assignment, Admin management, and the Super Admin concept all live in the auth service. WikiDocs has no surface for changing anyone's access.
- **Not a documentation quality enforcer.** Writing guides and workshops are process interventions the organization runs, not product features.
- **No Article lifecycle in v1.** Articles can be created and edited but not deleted, archived, superseded, or merged. Duplicate coverage of the same component has no resolution path in v1. See §9.
- **No external notification channel.** In-app only; no email or SMS.

## 8. MVP Scope

### 8.1 In Scope

- Article creation and rich-text editing: headings, paragraphs, lists, tables, internal links
- Auto-generated per-Article table of contents
- Reader text-size preference
- Images and PDF attachments
- Tagging, with tag-based browsing, and an overview Article designated per top-level system Tag
- Keyword full-text search
- Revision history — list at `View`, diffs and rollback at `Edit`
- Auth integration and Grant-based authorization
- Three ordered Permission Levels and four Roles
- Section redaction (read-only)
- Suggested Changes with Reviewer assignment and three-day reminders
- Flagging at View level, with Editor triage
- Plain-language access statement on every surface
- In-app notifications for assignments, reminders, and flags
- Personalized and generic Landing Pages assembled from system Tags, Random Article
- Side-by-side conflict reconcile in the editor

### 8.2 Out of Scope for MVP

- **GPT wrapper for legacy ingestion** — v3. Also where historical-accuracy triage happens.
- **Mobile / responsive** — v3. See §9.
- **Editor dashboard** — v3. Flags and Suggested Changes are workable without a consolidated queue at MVP scale.
- **Article linking verifier** — v3. `[NOTE FOR PM]` This one is emotionally load-bearing in the original statement; the concern that Brakes silently fails to link to Calipers is real. Worth revisiting if the timeline permits.
- **Reader typeface selection** — v2.5. Text sizing ships in v1 (FR-34); choosing among a curated set of faces extends it later.
- **Lookup refinement beyond keyword search** — v3.
- **Video and CAD/3D media** — no current plan.
- **Custom permission levels** — no current plan; revisit only if a concrete need appears.
- **Article lifecycle** (delete, archive, supersede, merge) — deliberate v1 cut; see §9 for the risk it carries.
- **Administration surfaces** — role and Grant assignment belong to the auth service, not WikiDocs. See §7 and §13.
- **Email or external notifications** — in-app only in v1.

## 9. Accepted Risks

- **Mobile deferred.** UJ-2 — a spec lookup mid-task — is plausibly the highest-frequency journey in the product, and it naturally happens on a phone at the car. v1 forces a walk to a laptop, which is friction sitting directly on top of SM-2. If adoption stalls, this is the first thing to re-examine.
- **Redaction bypass via history.** Section redaction is read-only while Revision history is article-level, so a Member reading diffs sees redacted content. The bound is deliberate and now explicit: **diffs require `Edit`** (FR-19), even though the Revision list is open at `View`. Extending history to readers without that split would have made every redacted Section retrievable in two clicks by anyone who could open the page — worse than not having the feature, because it would still look like protection. It remains a genuine gap for Edit-level Members. Tracked as §10.2.
- **Trust-by-default may age badly.** The product deliberately ships no staleness signal. The failure mode this accepts is a Member reading a spec written for a car that no longer exists and treating it as current — with more confidence than before, because it now comes from the official system. Routing this to the v3 wrapper covers imported legacy content but not content that goes stale inside WikiDocs after launch. Relatedly, **author-expertise verification — named as part of the incumbent pain in §1 — is not solved in v1** beyond Revision attribution (FR-18), which shows *who* wrote something but says nothing about their standing.
- **Articles accumulate with no way to retire them.** With no delete, archive, supersede, or merge (§7), obsolete Articles and duplicate coverage of the same component build up over time with no remedy. This is structurally the same failure that produced the current file mess, relocated inside a better system. Bounded for now by small corpus size and the fact that editing in place is usually the right answer — but it becomes real as the wiki ages, and it is the most likely v3 addition.

## 10. Open Questions

*Five questions that stood here at first finalize were closed by the UX run and are recorded in §13 rather than repeated. What remains:*

1. **Alum permission ceiling.** On graduation, does a Member keep their Grants, get frozen at a lower ceiling, or drop to Comment-only? Comment-only doubles as a knowledge-transfer mechanism by routing alum contributions through a current member. Now also an **auth-service** question, since Grants live there. *Owner: Ricky. Must resolve before RBAC implementation.*
2. **Retroactive history classification.** When an Article's Permission Level is raised, do existing Revisions inherit the new level? *Owner: Ricky. Resolve when Revision history is built.*
3. **Request-access path.** `secret` content is undiscoverable by design, so a Member who legitimately needs access has no in-product way to learn it exists. Acceptable, or is a request path needed?
4. **Flag volume.** Flagging at `View` maximizes signal but invites noise, and no triage tooling exists at MVP. Revisit if volume outgrows manual handling.
5. **Tag governance — escalated.** Editors create Tags freely with no merge, rename, or deduplication tooling. This was a browsing-quality question at first finalize; it is now **structural**, because the Landing Page assembles itself from top-level system Tags (FR-27) and each needs a designated overview Article (FR-17). Tag sprawl no longer just degrades search — it degrades the entry surface that carries SM-1.
6. **Can anyone read the audit trail?** FR-8, FR-20, and FR-26 record actor and timestamp, but no requirement lets a human view that record. Narrowed since first finalize: Grant-change audit moved to the auth service, so this covers only WikiDocs-owned events.
7. **Article rename and inbound links.** Titles are unique (FR-13) and links point at Articles (FR-15). Nothing specifies what happens to inbound links when a title changes — a live concern for a wiki meant to run for years.
8. **Does in-app-only notification actually reach an alum?** FR-35 reaches Members who visit WikiDocs. Maya (UJ-3) has no daily reason to open it, so an assigned review could sit indefinitely. Email is the obvious escalation.

## 11. Success Metrics

**Primary**

- **SM-1: Unassisted orientation.** A new Member can identify what their subteam does and find at least one relevant Article without asking a senior member. **Instrument:** one question asked of every new member at the end of their first month — *"did you find what your subteam does through WikiDocs, or by asking someone?"* Target: more than half answer WikiDocs in the first cohort after launch. *Validates FR-27, FR-28, FR-29, FR-15.*
- **SM-2: Displacement of the file stores.** Members reach for WikiDocs before the incumbent Google/Microsoft/Kenesto stores. **Instrument:** search query volume (does it sustain past the novelty period?) paired with the same cohort question asked at end of term. Target: WikiDocs is the stated default first stop for a majority of active members within one competition cycle. *Validates FR-31, FR-32.*

**Secondary**

- **SM-3: Authoring friction.** Members do not report that writing a new Article is complicated. Measured by absence of recurring complaints — paired with an activity floor, since silence from an unused editor looks identical to silence from a good one. *Validates FR-13, FR-14, FR-16, FR-17.*
- **SM-4: Subdivision coverage.** Every subdivision has at least one well-documented Article about a core component. Target: full coverage within one year of launch. *Validates FR-13, FR-7.*
- **SM-5: Cross-generational accumulation.** Articles receive substantive edits from Members who did not author them, including alumni. This is the perpetual-soup mechanism working rather than each generation starting fresh. Observational rather than targeted in v1 — one cycle of data is needed before a meaningful threshold can be set. *Validates FR-18, FR-21, FR-23.*

**Counter-metrics (do not optimize)**

- **SM-C1: Article count.** A rising number of Articles is not success if they are stubs. Counterbalances SM-4 — subdivision coverage must not be satisfied by one-paragraph placeholders.
- **SM-C2: Restriction creep.** The share of Articles classified above `everyone` should stay low. If the permission model gets used defensively — everything marked `trusted` because it feels safer — the product becomes a locked cabinet and defeats SM-1 and SM-2 directly. Counterbalances the entire permission feature.
- **SM-C3: Edit volume.** Frequent edits are not inherently good; churn on the same passage may indicate a disagreement that Flags and Suggested Changes are failing to resolve. Counterbalances SM-5.

## 12. Assumptions Index

- **§4.2 / FR-8** — On reclassification, existing Revisions retain the Permission Level they were written under. See §10.2.
- **§4.7 / FR-25** — Flagging is entered as a mode from the Article's Flag tab, in which the Member selects the passage the Flag attaches to. Reconciles Flag-as-tab with detail-level anchoring; overturnable in favour of an inline hover control.
- **§4.1 / FR-2** — The auth service can supply team/subteam affiliation. If it cannot, FR-27 collapses into FR-28 for everyone and SM-1 weakens materially. *Tagged inline.*

**Confirmed, not assumed** *(recorded here because earlier drafts treated them as open):* alumni retain accounts after graduation (§2.3, only the ceiling is open per §10.1); v1 performance bars are stated in §5 rather than deferred wholesale to architecture.

## 13. Revision Record

**2026-08-17 — reconciled with the UX run** (`ux-WikiDocs-2026-08-16`). The PRD was `final`; UX work changed two requirements and answered five open questions, so it was reopened and updated rather than left to drift out of date.

**Changed**

| What | From | To |
|---|---|---|
| §4.3 Administration | FR-10/11/12 owned by WikiDocs | Retired — assignment moved to the auth service. IDs retained, never reused. FR-12's constraint restated in §6 |
| FR-19 History | Required `Edit` | Revision list at `View`, diffs at `Edit` — the split protects redaction |
| FR-14 Editing | Detect-and-warn, resolution unspecified | Side-by-side manual reconcile, no destructive option; unsaved-work interception added |
| FR-27 Landing | "Curated set", assembly unstated | System surface, not editable; assembles from top-level system Tags |
| FR-17 Tagging | Tags label Articles | Top-level system Tags designate an overview Article — a new Tag→Article relationship |
| FR-3 Denial | 403 semantics only | Unavailable actions are absent, not disabled |

**Added:** FR-36 (plain-language access statement), UJ-4 (sanity-checking currency), UJ-5 (collision), an accessibility NFR, and §13.

**Closed by the UX run:** permission level is always visible via a monochrome badge; History, Flag, and Suggest are tabs alongside Article and Edit, rendered by Role; Tags appear under the Article title; references/footnotes are out for v1; the Edit affordance is hidden rather than disabled for `View`-only Members.

**Escalated:** tag governance (§10.5) moved from a browsing-quality concern to a structural one, because the entry surface now assembles from Tags.
