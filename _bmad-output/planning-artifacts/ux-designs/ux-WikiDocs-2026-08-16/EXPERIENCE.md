---
name: WikiDocs
description: Behavior spine — information architecture, states, interactions, accessibility, and flows for TigerRacing's permissioned documentation wiki.
status: final
updated: 2026-08-17
sources:
  - ../../prds/prd-WikiDocs-2026-08-15/prd.md
  - ../../prds/prd-WikiDocs-2026-08-15/addendum.md
design: ./DESIGN.md
---

# WikiDocs — Experience

Visual identity is governed by [`DESIGN.md`](./DESIGN.md); this document references its tokens as `{colors.accent}`, `{typography.body}`, and so on, and does not restate values. IA diagram: [`wireframes/ia-2026-08-16.excalidraw`](wireframes/ia-2026-08-16.excalidraw). Screen references: [`mockups/`](mockups/).

**Both spines win on conflict with any mock or Figma import.**

## Foundation

**Form factor.** Desktop web, v1. Mobile is deferred to v2 — a decision recorded as an accepted risk in the PRD, because the highest-frequency journey (UJ-2, a spec lookup mid-task) naturally happens on a phone at the car and v1 forces a walk to a laptop.

**UI system.** None inherited. WikiDocs is built from primitives against `DESIGN.md` rather than on shadcn, MUI, or an internal system.

**Authentication is external.** Identity, login, and **role/permission assignment** all live in a separate auth microservice. WikiDocs consumes an authenticated identity plus the member's team affiliation and their three Grants; it never sets them. There is no admin surface in WikiDocs. `[NOTE FOR UX]` The grant-assignment screen still exists somewhere — it moved, it did not disappear. The PRD's legibility requirement (plain-language access statements, not a raw matrix, answerable from one screen) should travel with it to whoever designs that service.

**Vocabulary** is fixed by the PRD Glossary — Article, Section, Revision, Permission Level, Role, Grant, Tag, Flag, Suggested Change, Reviewer, Redaction, Member, Editor, Landing Page, Table of Contents — and used verbatim here.

## Information Architecture

Five groups, plus two states every surface resolves through.

### Entry
- **Auth service** *(external)* — identity + team affiliation.
- **Main Page** — the authenticated entry surface. **A system surface, not an Article: it is not editable and has no Edit tab.** Assembled from top-level system Tags.
- **Main Page (generic)** — the fallback for a Member with no team affiliation.

### Discovery
- **Tag index** — all top-level system Tags. The "territory" view.
- **Tag detail** — every accessible Article carrying one Tag.
- **Search results** — keyword, permission-filtered.
- **Random Article** — an action, not a surface; reachable from the Main Page.

### Read
- **Article** — table-of-contents rail, role-variable tab bar, tags, permission badge, body.
- **History** — revision list, and diffs where permitted.
- **Editor** — rich text, reached via the Edit tab.
- **Conflict resolve** — a state of the Editor, not a separate destination.

### Contribute
- **Flag detail** — an annotation mode on the Article.
- **Suggested change** — submit and optionally assign a Reviewer.
- **Review decision** — approve or reject.
- **Flag triage** — resolve open Flags.

### Cross-cutting chrome
- **Header** — wordmark, search, notifications, account. Identical on every surface.
- **Appearance panel** — text size; persists per Member across sessions and surfaces.
- **Notifications** — assignments, reminders, new Flags.

### Surface closure
Every surface is reached by at least one flow below, and every stated need has a surface. Two closure gaps were found and resolved during discovery: **History** had no journey (resolved — Viewers now use it for sanity checks, see UJ-4) and **Conflict resolve** had none (resolved — see UJ-5). A third, the grant-administration surface, was closed by moving it out of WikiDocs entirely.

## Voice and Tone

WikiDocs speaks like **a competent teammate explaining something, not like a system reporting status.** It is written for someone who may be three weeks into their first engineering team, so it never assumes vocabulary it has not given them.

**Main Page tagline:** *"Everything TigerRacing knows, in one place."*

This replaces the placeholder `"the free encyclopedia that anyone can edit"` carried over from Wikipedia in the original Figma frame. That line contradicted two explicit PRD non-goals — WikiDocs is not public, and unrestricted editing is exactly what the permission model exists to prevent. **No product copy may imply public access or unrestricted editing.**

**Rules:**
- Permission is described in plain sentences, never in role jargon. *"You can read this article and flag details, but not edit it."* — never *"Role: View @ trusted."*
- Denials never apologise and never hint. A 403 says what the Member can do instead; a 404 is indistinguishable from a genuinely missing page and says nothing about permissions at all.
- The conflict alert leads with reassurance, because the Member's instinct at that moment is that they have lost work: *"This article changed while you were editing it."* then *"Nothing has been saved or lost."*
- Empty states explain the next action rather than the absence. The teamless Main Page does not say "no subsystem assigned" and stop.
- Timestamps are absolute, not relative. *"Last edited 14 Feb 2026"* — a wiki spanning fourteen years cannot afford "2 years ago."

## Component Patterns

Visual specs live in `DESIGN.md`; what follows is behavior.

### Role-variable tab bar
The Article's tabs render conditionally on the Member's Role at that Article's Permission Level. **Unavailable tabs are absent, not disabled** — no dead controls.

| Role | Tabs rendered |
|---|---|
| `View` | Article · History · Flag |
| `Comment` | Article · History · Flag · Suggest |
| `Edit` | Article · Edit · History · Flag · Suggest |
| `None` | *no page — 404* |

### Permission badge
Always present on an Article, directly under the title, at every level including `everyone`. Non-interactive. Paired with the plain-language line in the appearance rail, which is the reader-facing survivor of the PRD's grant-legibility requirement.

### Tag chip
Links to Tag detail. Rendered under the title on Articles and as tile labels on the Main Page.

### Table of contents
Generated from headings, two levels, at three or more headings. **A redacted Section's heading never appears** — a TOC listing a heading whose body is hidden discloses both that content was withheld and what it is called. Section numbering and anchors must not skip in a way that reveals the omission.

### Flag mode
`[ASSUMPTION]` The Flag tab enters an annotation mode on the Article: the Member clicks the specific passage the flag anchors to, then writes the comment. This reconciles "Flag is a tab" with the PRD requirement that a Flag anchors to a specific detail rather than the whole Article. Overturnable — the alternative is an inline control on hover with no tab at all.

### Appearance panel
Text size persists per Member across sessions and surfaces. Scales `{typography.body}` and descendants only, never chrome.

### Header search
Present on every surface, always in the same position. Submitting navigates to Search results rather than showing an inline dropdown — v1 has no typeahead. On the Search results surface the field retains the query rather than clearing, so a Member can refine instead of retyping.

### Conflict alert
Renders only in the save-blocked state. States what happened, who saved, when they saved, and when the current Member opened their copy — all four, because the Member's first question is "how far behind am I?" Never offers a one-click resolution that discards either side.

### Notifications
Bell in the header carries an unread count. Opens a panel listing Reviewer assignments, three-day reminders, and new Flags on Articles the Member can edit. **A notification never discloses content the recipient cannot access** — a Flag on an Article they hold `None` on produces no notification at all, not a redacted one. Items are markable read and do not reappear once actioned.

### Buttons
One `button-primary` per screen at most, always the action that commits. Everything else is `button-ghost`. Destructive-adjacent actions (Discard) use ghost styling and require confirmation — never primary styling, which would invite the misclick.

## State Patterns

| State | Behavior |
|---|---|
| **404 — invisible** | Member has `None` at the Article's level. Indistinguishable from a genuinely nonexistent page in body, status, timing, and payload size. Never mentions permissions. |
| **403 — forbidden** | Member has the level but not the Role for the attempted action. Says what they *can* do. |
| **Teamless Main Page** | No affiliation from auth. Distinct copy and a distinct primary article ("How TigerRacing is put together"), not an emptied version of the personalized page. |
| **Redacted section** | Absent from the rendered Article, from the table of contents, and from search snippets. No placeholder, no gap, no "content hidden" marker. |
| **Save blocked (conflict)** | The Article changed after the Editor was opened. Save is refused, both versions shown side by side, nothing written until the Member saves a merged result. |
| **No open flags** | Flag triage shows the article is clean rather than an empty table. |
| **Search, no results** | Offers tag browse as the fallback — the query failed, but the territory is still browsable. Names the missing thing and invites writing it. |
| **Unsaved changes on navigate away** | The Editor's draft is client-side, so leaving loses it. Navigation away from a dirty Editor is intercepted and confirmed. This is the **only** way a Member can lose work in v1, and it must be hard to do by accident. |
| **Cold load** | Article and Search render structure before content — rails, tab bar, and title area hold their space so the page does not reflow under the reader. No spinners on the article body. |
| **Tag detail, nothing accessible** | A Tag whose Articles the Member cannot see renders as a Tag with no Articles. It never says "3 hidden" — that would leak existence, violating the 404 rule. |
| **Notifications, empty** | States that nothing needs their attention, rather than showing an empty list. |
| **Suggested Change lifecycle** | Four states, all visible to the submitter: *submitted* (no Reviewer), *awaiting review* (Reviewer assigned, reminder available after three days), *approved* (folded into a Revision, submitter credited), *rejected* (preserved with its outcome, never silently discarded). |

## Interaction Primitives

**Detect-and-warn on save.** The Editor holds the revision it was opened against. On save, if the Article has advanced, the save is refused and the conflict state renders. The design target is the **stale tab** — an editor left open for days, then saved against a copy from Tuesday — not simultaneous typing, which is rare on a team this size.

**Side-by-side manual reconcile.** The conflict state shows *their version (now live)* and *your version (unsaved)* as peers. The Member copies across what they need and saves a merged result. **There is no "keep mine" — nothing may silently discard another Member's work**, which is the entire reason detect-and-warn was chosen over last-write-wins.

**Nothing is written until save.** The Editor's draft lives client-side. The conflict state says so explicitly, because a Member who thinks their work is already gone will behave differently from one who knows it is still in front of them.

**Permission is enforced server-side.** No surface renders content the Member may not see and hides it client-side. This applies to Articles, redacted Sections, search results, media URLs, and Random Article eligibility.

**Random Article respects Grants.** Only Articles at levels where the Member holds at least `View` are eligible, and no timing or response difference reveals that others were skipped.

## Inspiration & Anti-patterns

**Wikipedia is the reference product, and the resemblance is deliberate** — persistent article addresses, a Contents rail, mode tabs, tag-like categories, and a Random Article control. Members arrive already knowing how to read a Wikipedia page, and that familiarity is worth more than originality here.

**Where WikiDocs deliberately departs:**

| Wikipedia | WikiDocs | Why |
|---|---|---|
| Anyone can edit | Role-gated per Permission Level | The permission model is the reason this exists rather than Confluence |
| Public | Authenticated members only | Explicit PRD non-goal |
| Main Page is an editable article | Main Page is a system surface | Personalization per subteam and hand-editing don't compose |
| Talk pages for disputes | Flags, anchored to a passage | Lower cost; the person who spots a problem often can't fix it |
| Citations are the trust mechanism | Attribution + trust-by-default | Fellow engineers wrote it; verification ritual costs time better spent on the car |

**Anti-patterns — explicitly rejected during this run:**

- **Wikipedia's tagline.** `"the free encyclopedia that anyone can edit"` was carried into the first Figma draft. It contradicts two non-goals and would be the first thing a new member reads. Replaced.
- **Saturated panel fills.** The lavender and yellow content blocks in the landing draft. They read as placeholders and compete with prose at article length. The palette carries almost no filled colour as a direct result.
- **Colour-coded permission.** Considered and rejected — see *Permission Legibility*.
- **A single article previewed inline as "your subsystem."** The original landing draft rendered one full article body. It cannot show a newcomer the range of what exists, which is the entire job of that surface.
- **Dead controls.** An `Edit` tab greyed out for View-only members was considered and rejected in favour of absence.

## Permission Legibility

*Product-specific section. The permission model is the reason WikiDocs exists rather than Confluence, and it is also the thing most likely to confuse people.*

Three commitments:

1. **Every Article states its level.** The badge is always present, including on `everyone` content — so the absence of restriction is itself visible, and members learn the scale by seeing all three.
2. **Every surface explains access in a sentence.** The appearance rail carries a plain-language line for the current surface. No Member should have to reason about Grants to understand what they can do.
3. **Restriction is never styled as danger.** Classification is a fact, not a warning. Colour is not used; form carries the scale. A wiki whose restricted pages look alarming teaches members to avoid them.

**Known limitation.** Because permission carries no colour, restriction creep — the counter-metric SM-C2 in the PRD, where members classify defensively until the wiki is a locked cabinet — is **not visible at a glance**. This was an accepted trade against visual quietness. If SM-C2 starts moving the wrong way, the cheapest instrument is a report, not a restyle.

## Accessibility Floor

- **Keyboard.** Every interactive element reachable and operable by keyboard, with a visible focus state. Tab order follows reading order: header, rail, content, right rail.
- **Focus is never suppressed.** `:focus-visible` renders a `{colors.accent}` outline at 2px with offset.
- **Permission is never colour-alone.** Already satisfied structurally — the badge uses border weight, style, and a glyph, so the scale survives any colour-vision difference and greyscale printing.
- **Contrast.** Body text against `{colors.ground}` and `{colors.surface}` meets WCAG AA. `{colors.ink-faint}` is restricted to metadata and never carries meaning available nowhere else. `{colors.accent}` is never placed on dark grounds — `{colors.accent-dark}` is used there.
- **Reader text sizing** is a first-class accessibility affordance, not a preference toy: three steps, persisted, affecting body text throughout.
- **Motion.** Minimal by default; `prefers-reduced-motion` disables what exists.
- **Structure.** Articles use real heading hierarchy — the table of contents is generated from it, so correct headings and correct navigation are the same problem.
- **Images** carry alt text; the authoring flow prompts for it on insert rather than allowing a silent skip.

## Key Flows

### UJ-1 — Sam finds out what Brakes actually does
*Sam, first-year, three weeks in, no automotive background, placed on Brakes.* Screen: [`mockups/key-main-page.html`](mockups/key-main-page.html).

1. Arrives at the Main Page from an onboarding link, authenticated, affiliation `Brakes`.
2. **From your subsystem** presents *Brakes (System Overview)* as the front door, with five real articles beneath it — a curated set, not one article's body inline.
3. Opens the overview and reads it; internal links carry him to Calipers.
4. **Explore the team** shows all six subsystems with article counts — the territory he could not have searched for, because he did not have the words.
5. Hits Random Article out of curiosity.

**Climax —** Sam can answer *"what does Brakes do"* without asking a senior member, and trusts it because team engineers wrote it.

**Edge:** no affiliation → the teamless Main Page, with its own primary article and copy.

### UJ-2 — Diego gets the spec without interrupting a lead
*Diego, four months in, mid-task.* Screens: [`mockups/key-search-results.html`](mockups/key-search-results.html) → [`mockups/key-article.html`](mockups/key-article.html).

1. Header search, types `brake fluid`.
2. Exact title match ranks first.
3. Jumps via the table of contents to the spec section.

**Climax —** the number, in under a minute, without opening three cloud drives or interrupting anyone. Search works here *because he already had the word* — retrieval, not discovery.

**Edge:** the value contradicts what he was told. He opens the Flag tab, clicks that passage, and leaves a comment — available at `View`, no Comment role needed.

### UJ-3 — Maya writes down what only she knew
*Maya, graduated 2024, former Brakes lead.* Screen: [`mockups/key-editor-conflict.html`](mockups/key-editor-conflict.html).

1. Logs in — alumni retain accounts — and searches to *Brake Fluid*.
2. Edit tab; adds a section on the 2023 failure.
3. Saves.

**Climax —** knowledge that existed in exactly one head is now in the Article, attributed, in revision history, reachable by someone who will never meet her.

**Edge:** if the alum ceiling lands on `Comment` *(open question in the PRD)*, this becomes a Suggested Change with a Reviewer and a three-day reminder.

### UJ-4 — Diego sanity-checks whether an article is current
*Added during UX discovery; closes the History surface.*

1. Reading an Article, Diego wants to know whether it still reflects the current car.
2. Opens **History** and sees the revision list — who changed it, when, how often.
3. Sees it was edited six weeks ago by the current Brakes lead, and proceeds.

**Climax —** he calibrates trust without needing anyone's permission or attention.

**Boundary —** the revision **list** is visible at `View`; **full diffs remain at `Edit`**. This split exists to preserve section redaction: article-level diffs contain redacted Section text, so exposing diffs to every reader would defeat the redaction entirely.

### UJ-5 — Two people collide on the same article
*Added during UX discovery; closes the Conflict resolve surface.*

1. Maya opens the Editor at 14:02 and is pulled away.
2. D. Alvarez edits and saves the same Article at 15:47.
3. Maya returns and saves. The save is refused.
4. Both versions render side by side; the alert names who saved, when, and when she opened hers.
5. She copies his 2026 fluid change across into her draft and saves the merged result.

**Climax —** two people's work ends up in the same Article and neither had to know the other was there.

## Responsive & Platform

v1 targets **desktop web only**, at a 1180px content maximum. Layouts must reflow rather than break — below roughly 900px the rails stack above the content — but no mobile-specific design is in scope and no mobile mocks exist.

`[NOTE FOR UX]` UJ-2 is plausibly the highest-frequency journey in the product and naturally happens on a phone standing at the car. Whenever mobile work begins, **UJ-2 is the flow to design first** — search, article read, jump-to-section, and flag — not a shrunken Main Page.

## Open Items

1. **Alum permission ceiling** — inherited from the PRD, unresolved. Determines whether UJ-3 is a direct edit or a Suggested Change. Must resolve before RBAC is built.
2. **Flag mode** — the annotation-mode interpretation above is an assumption; the alternative is an inline hover control with no Flag tab.
3. **Tag → primary Article** — Main Page assembly requires each top-level system Tag to designate its overview Article. This relationship does not exist in the PRD data model. **Flag to architecture.**
4. **Notification surface depth** — FR-35 is in-app only; the panel's contents and grouping are unspecified beyond "assignments, reminders, flags."
5. **Tag index, Tag detail, Notifications, History, and the review surfaces** — no mocks; built from the Component Pattern and State Pattern tables alone. History is the one with a genuinely unusual rule (list at `View`, diffs at `Edit`) and is the first candidate if a mock is wanted later.
6. **UJ-4 and UJ-5 are new here**, added during UX discovery to close the History and Conflict surfaces. They do not exist in the PRD. If the PRD's journey list is ever extended independently, the numbering will collide — the PRD update pass should adopt these two rather than reuse the numbers.
7. **PRD divergence** — this run changed two finalized PRD requirements: admin scope moved out to the auth service, and FR-19's role floor moved from `Edit` to `View` (list only). The PRD needs an update pass to remain the source of truth.
