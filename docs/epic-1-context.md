# Epic 1 Context: Read an Article

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Stand up a wiki a person can actually use to read documentation: create a bare Article, write its body, and read it back as a document — real typography, a three-column shell, a contents rail that works, and a text size that persists between visits. This epic also writes the database schema once, and that schema carries five structural commitments the next release depends on. Getting those wrong here is expensive later; getting the rest wrong is cheap.

## Stories

- Story 1.1: Project scaffold and design tokens
- Story 1.2: Create an Article with a title
- Story 1.3: Write Section content, with every save appending a Revision
- Story 1.4: Read an Article in the three-column shell
- Story 1.5: Navigate a long Article by its table of contents
- Story 1.6: Set my reading text size
- Story 1.7: Index Section content for search

## Requirements & Constraints

**This release is single-user.** No accounts, no login, no permission levels, no roles. The permissioned product is the next release and its full contract is recorded separately. Anything in the planning corpus describing grants, redaction, denial semantics, reviewers, flags, or notifications is out of scope here — but the schema must not foreclose it.

**The five seams.** These are cheap now and expensive-to-impossible later. A story that drops one is a defect, not a simplification.

1. An Article's body is an ordered set of **Section rows**, never a markdown blob on the article record. Each Section carries a stable opaque id, a server-owned position, its content, and its own permission-level column — written always as the least-restrictive value in this release, and never read.
2. Every repository method takes the **actor as its first parameter**, from the first commit. The actor is the single user here and the parameter changes no behaviour; retrofitting it later would mean touching every method and every call site at once.
3. Search index rows are **per Section**, not per Article. Level tagging comes later; the row grain does not.
4. Writes are **per-Section operations applied to current head** — update, insert-after, delete, reorder — never a whole document. Each save appends a Revision snapshotting the full ordered Section set.
5. Every Revision records an **author**, and a members table holds the single user. This one is not reversible: revisions written without an author cannot be backfilled, and the product's trust story depends on that attribution.

**Other binding constraints.** Titles are unique, and a collision is reported before anything is written. Article URLs carry the ID alone — nothing resolves by title, and no readability slug is implemented. Permission level is stored as an ordinal so comparison is a simple inequality. Timestamps are stored with timezone in UTC and shown as absolute dates, never relative — a wiki meant to span fourteen years cannot say "2 years ago." Revisions are never modified or deleted once written. Article rendering should not feel slower than opening a file in a cloud drive.

**Accessibility is a floor, not a goal.** All text meets WCAG AA contrast, verified by measurement rather than assumption. Metadata carries meaning in this product — a reader judges whether an article is current by reading a timestamp — so it may not be styled as decorative grey. Every interactive element is keyboard reachable with a visible focus state that is never suppressed. Reader text sizing is an accessibility affordance, not a preference toy.

## Technical Decisions

**Shape.** A layered modular monolith behind an API, with a static SPA client. One service, internally split into modules that own their entities, each layered controller → service → repository. The client holds no data access of its own and never reaches the database directly.

**Stack, pinned.** React 19.x, Vite 8.x, NestJS 11.2.x (not 12 — 12 has since gone stable — whether to move before real code piles up is an open decision), Drizzle ORM 0.45.x (not the 1.0 release candidate), PostgreSQL 17.x, Node.js 24.x, esbuild 0.28.x for v2's Lambda bundle only (never the build tool), and TipTap or equivalent for the editor that arrives in Epic 2.

**Development is entirely local this release.** PostgreSQL runs in Docker with its major version pinned to match the eventual managed target. There is no cloud deployment, no infrastructure-as-code, and no preview environment in scope — all of that arrives with the auth service in the next release.

**Data conventions.** UUID v7 primary keys generated application-side, not by the database — the native function is a PostgreSQL 18 feature and the target instance class runs 17. Migrations are versioned, committed, and applied by command, never hand-applied. A repository is the only place a raw query may appear.

**Content format.** Section content is stored as markdown and sanitized server-side on write against an allow-list. The client renders sanitized output and never injects raw HTML. Markdown is the single source for rendering, diffing, full-text extraction, heading structure, and link parsing — six consumers, one format.

**Endpoint shape.** An endpoint returns what a surface needs in one request — the article with its sections and everything the page renders — rather than fine-grained resources the client must assemble.

**Errors.** Domain errors are thrown by services; HTTP shaping happens centrally, never per handler. Logs carry request, actor, and resource identifiers plus the outcome — never content.

## UX & Interaction Patterns

**Reading-first.** The core act is one person reading two thousand words and coming away able to act. Warm off-white grounds, high-contrast text, and almost no filled colour anywhere. The brand purple behaves like an ink, not a brand wash: it appears in the wordmark, links, tag chips, and the active-tab underline, and essentially nowhere else. When the eye finds colour, that colour is almost always something to click.

**Layout.** The article is a three-column shell — a fixed contents rail, a fluid centre column capped at a comfortable reading measure, and a fixed appearance rail. Rails are separated by hairline rules, never by background changes: the page reads as one sheet of paper with divisions, not three panels. Surfaces without headings drop the left rail and keep the right one, so the appearance control holds a constant screen position everywhere.

**Depth.** Essentially no elevation. No shadows on cards, panels, tiles, or the header. Depth comes from a two-step tonal relationship between page and surface, plus hairline rules. The only licensed shadow is on genuinely floating layers.

**Typography.** A single family throughout at weights 400–800, with one exception: anything mechanical — timestamps, revision counts, article counts, labels — is monospace. The rule reads plainly in use: if it is a machine fact, it is monospace; if it is a human sentence, it is not.

**Contents rail.** Generated from heading structure, two levels deep, rendering only at three or more visible headings — below that it is absent, not an empty rail. Headings drive both the outline and the navigation, so correct heading hierarchy and correct navigation are the same problem.

**Text sizing.** Three steps, persisted per person across sessions and surfaces, scaling body text and its descendants only. Chrome, labels, and metadata never scale — someone who picks Large wants the article bigger, not the navigation.

**Header.** Persistent and identical on every surface — the one fixed thing. Wordmark, a lockup beneath it, and a search field. The notifications bell and account cluster belong to the next release and are absent here.

**Voice.** Speaks like a competent teammate explaining something, never a system reporting status, and never assumes vocabulary it has not given the reader. No copy may imply public access or unrestricted editing.

**Loading.** Structure renders before content — rails, tab area, and title hold their space so the page does not reflow under the reader. No spinner on the article body.

**Desktop only.** A 1180px content maximum; layouts reflow rather than break, with rails stacking above content on narrow viewports. No mobile-specific design is in scope and no mobile mockups exist.

## Cross-Story Dependencies

Stories run in order and each builds only on earlier ones. Story 1.1 creates no tables. Story 1.2 adds the article and member records. Story 1.3 adds sections and revisions, and completes the initial-Revision requirement that 1.2 begins. Story 1.4 needs content from 1.3 to render. Story 1.5 needs the reading surface from 1.4. Story 1.6 needs the appearance rail from 1.4. Story 1.7 needs sections from 1.3.

Downstream: Epic 2 replaces Story 1.3's plain textarea with a rich editor without touching the write path or schema. Epic 3 reads the revisions written from 1.3 onward. Epic 4 queries the index rows written from 1.7 onward and replaces Story 1.2's bare article index with a real home surface.
