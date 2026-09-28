# Sprint 1 tickets

Twelve tickets: eight build, four unblock. Paste-ready for GitHub Issues — each has a title, labels, dependencies, and acceptance criteria.

**Sprint goal:** a person can create an article, write it, and read it back as a real document.

The acceptance criteria below are the contract. They were distilled from the planning corpus and now live here — this file is their home, not a copy of one.

## Dependency order

```
#1 scaffold ──┬─→ #2 tokens/header ─────────────┐
              │                                  ├─→ #5 read ──┬─→ #6 TOC
              └─→ #3 article ─→ #4 sections ─────┘             └─→ #7 text size
                                    └────────────→ #8 search index

unblock work (#9–#12) runs in parallel, depends on nothing
```

**Critical path: #1 → #3 → #4 → #5 → #6.** Five deep. Everything else has slack.

## Labels to create first

`epic-1` · `seam` · `critical-path` · `frontend` · `backend` · `schema` · `unblock` · `blocked` · `size-s` `size-m` `size-l`

---

# BUILD

## #1 — Project scaffold, API, and database

**Labels:** `epic-1` `backend` `critical-path` `size-l`
**Blocks:** everything
**Full spec:** [`docs/spec-1-1-project-scaffold-and-design-tokens.md`](spec-1-1-project-scaffold-and-design-tokens.md) — already written, follow it directly

Stand up the workspace: NestJS API, bare Vite + React client, PostgreSQL 17 in Docker, Drizzle wired with an empty schema. Prove the whole path with one health endpoint that checks database connectivity.

**Acceptance criteria**

- The tree matches the prescribed layout exactly: `frontend`, `backend/src/{modules,auth,common/{guards,filters}}`, `backend/database`, `packages/contracts`, `tools/dev-auth` — including the empty directories, held by `.gitkeep`
- Pinned: React 19.x, Vite 8.x, NestJS 11.2.x, Drizzle ORM 0.45.x, PostgreSQL 17.x, Node 24.x. No `package.json` names NestJS 12 or Drizzle 1.0. esbuild is not added — it is v2's Lambda bundler, and as a build tool it breaks Nest's dependency injection
- API is path-prefixed `/v1`. `GET /v1/health` returns 200 with database reachability; `GET /health` returns 404
- Errors are shaped in **one** central exception filter with an explicit default branch. Database-down returns a generic shaped error with no driver text, connection string, or stack — in the response or the logs — and the process stays up
- Drizzle's migration folder contains **no migration defining a table**
- A second person can follow the README top to bottom from a clean checkout and get all three running
- `backend/test/health.e2e-spec.ts` covers all four cases: healthy, database down, unprefixed 404, unmapped exception

**Do not**

Create any table, entity, or DDL migration — that's #3. Add design tokens, a stylesheet, or the header — that's #2, and building it here re-merges a deliberate split. Add article routes, an editor, auth, or any cloud/CDK infrastructure.

**Ask first:** any dependency beyond the pinned stack · a monorepo tool (Turborepo, Nx) instead of plain npm workspaces · departing from Drizzle Kit's versioned committed migrations.

---

## #2 — Design token layer, base stylesheet, and persistent header

**Labels:** `epic-1` `frontend` `size-m`
**Blocked by:** #1
**Blocks:** #5

Split from #1 at planning: the combined spec was nearly twice the size limit, the token layer is the most-depended-on artifact in the project, and it verifies by eye rather than by CLI. See [`docs/deferred-work.md`](deferred-work.md).

All token values are in [`DESIGN.md` §8](../DESIGN.md#8-design-system).

**Acceptance criteria**

- All 22 colour tokens, the eight-step type ramp (display, title, heading, subheading, body, ui, meta, label), the 4px spacing scale plus `gutter`/`rail-left`/`rail-right`/`measure`, and the four radii exist as the single source of truth
- **No component hardcodes a value that exists as a token**
- Dark mode swaps **at the token layer**, not per component. Raw `accent` (`#510087`) is never applied to a dark ground — it measures 1.5:1 and is forbidden
- Measured contrast for `ink`, `ink-soft`, and `ink-faint` against `ground` and `surface` meets WCAG AA, **verified by measurement** and recorded. Use `ink-faint: #786F66`, not the `#8B8278` in the mockups — that value fails at 3.6:1
- The persistent header renders the wordmark in `accent` with the "TigerRacing Encyclopedia" lockup beneath at `label` scale, and a search field on `fill` that is **present but inert** until Epic 4
- The notifications bell and account cluster are **absent** — both are v2 surfaces
- No shadows on cards, panels, tiles, or the header. Depth comes from the ground/surface two-step and hairline rules
- `:focus-visible` renders a 2px `accent` outline with offset, never suppressed
- `prefers-reduced-motion` disables whatever motion exists
- Content caps at 1180px; below ~900px rails stack above content rather than breaking. No mobile-specific design

**Watch out:** the mockups in `docs/mockups/` use shorthand variable names (`--soft`, `--faint`, `--strong`) and one stale colour. Build from `DESIGN.md`, not from them.

---

## #3 — Create an Article with a title

**Labels:** `epic-1` `backend` `schema` `seam` `critical-path` `size-m`
**Blocked by:** #1
**Blocks:** #4

> As a writer, I want to create a new Article by giving it a title, so that a place exists to put knowledge before I have written any of it.

**Acceptance criteria**

- An `articles` table exists with a **UUID v7 primary key generated application-side** (native `uuidv7()` is PG 18; the target runs 17), a title, `timestamptz` created/updated stamps, and a `permission_level` column stored as an **ordinal**, always written as `everyone`
- A `members` table exists holding **exactly one row** — the single v1 user *(seam S5)*
- **No other tables are created by this story**
- Creating an Article with an unused title creates it and lists it in the index
- Its URL carries the **Article ID alone** — no readability slug, and nothing resolves by title
- A duplicate title is **reported before the Article is created**, and no row is written
- The bare article index lists every Article with its title and an **absolute** timestamp, never relative
- Every repository method takes the actor as its **first parameter** *(seam S2)* — `find*(actor, …)` — even though the actor is the single user and it changes no behaviour here
- A repository is the only place a raw Drizzle query appears

The article index is explicitly temporary scaffolding that Epic 4's home surface replaces.

---

## #4 — Write Section content, with every save appending a Revision

**Labels:** `epic-1` `backend` `schema` `seam` `critical-path` `size-l`
**Blocked by:** #3
**Blocks:** #5, #8

> As a writer, I want to write an Article's body and have each save preserved as an immutable Revision, so that my work is recorded, attributed, and recoverable from the first thing I ever write.

⚠️ **The riskiest story in the sprint.** Three of the five seams land here, and one of them is not reversible.

**Acceptance criteria — schema**

- A `sections` table exists where each Section is a **first-class row** carrying `article_id`, a stable opaque UUID v7 `id`, a **server-owned position**, markdown `content`, and its own `permission_level` column that v1 always writes as `everyone` and never reads *(seam S1)*
- A `revisions` table exists recording `article_id`, **`author_id`**, a `timestamptz`, and the full ordered Section set at that save *(seam S5)*
- An Article's body is **never** stored as a single markdown blob on the `articles` row

**Acceptance criteria — the write path** *(seam S4)*

- A save submits **explicit per-Section operations against stable Section ids** — `update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])` — **never a whole document**
- The server applies them to **current `head`**, not to the revision the editor was opened against
- A Section absent from the payload is **not rewritten**
- The Revision is written from the **resulting state of `head`** after applying the operations, never from a client-supplied document
- **No in-place update path to Section content exists anywhere in the codebase**
- No ordinal is ever sent to the client — ordering reaches it only as the **sequence of Section ids**

**Acceptance criteria — behaviour**

- The first save on an Article created in #3 writes an initial Revision **attributed to the creator**
- An Article with an empty Section set is a legitimate Revision, **not an error**
- Once written, a Revision is **never modified and never deleted** by any later operation
- The editor in this story is a **plain markdown textarea per Section** — Epic 2 replaces it with WYSIWYG without changing the write path or the schema
- Content is sanitized server-side on write against an allow-list

**Review gate — do not merge without checking:** every Revision has an `author_id`. Revisions written without one **cannot be backfilled**; that attribution is gone permanently, and the product's entire trust story depends on it.

---

## #5 — Read an Article in the three-column shell

**Labels:** `epic-1` `frontend` `size-m`
**Blocked by:** #2, #4
**Blocks:** #6, #7

> As a reader, I want an Article rendered as a document rather than a form, so that I can read two thousand words about brake fluid without fighting the page.

**Acceptance criteria**

- Renders in the three-column shell — 216px `rail-left`, a fluid centre column capped at `measure` (66ch), 200px `rail-right`
- Rails are separated by `rule-soft` **hairlines, never by background changes** — the page reads as one sheet of paper with divisions, not three panels
- The client renders **sanitized output and never `dangerouslySetInnerHTML`s raw content**
- The Article uses **real heading hierarchy**, not styled text
- **One request** returns the Article with its Sections and everything the surface needs, rather than fine-grained resources the client combines
- On first paint, rails, tab area, and title **hold their space** so the page does not reflow under the reader. **No spinner on the article body**
- Keyboard tab order follows reading order: header, left rail, content, right rail
- The permission badge and role-variable tab bar are **absent** — both v2 surfaces

**Reference:** `docs/mockups/key-article.html`.

---

## #6 — Navigate a long Article by its table of contents

**Labels:** `epic-1` `frontend` `size-s`
**Blocked by:** #5

> As a reader, I want a contents rail generated from the Article's headings, so that I can jump straight to the section I need instead of scrolling for it.

**Acceptance criteria**

- At three or more headings, a table of contents renders in the left rail, **derived automatically from heading structure** rather than hand-maintained
- It nests **two levels deep**, top-level entries in `accent`, nested entries in `ink-soft` and indented
- **Below three headings it is absent, not an empty rail**
- The count that decides whether it renders counts **visible Sections only** — so v2's redaction changes nothing about this rule
- Activating an entry by mouse **or keyboard** moves the view to that Section
- **Anchors derive from the Section's stable id**, not from mutable heading text

---

## #7 — Set my reading text size

**Labels:** `epic-1` `frontend` `size-s`
**Blocked by:** #5

> As a reader, I want to choose a text size that stays chosen, so that a long Article is legible without me zooming the whole browser every visit.

**Acceptance criteria**

- The right rail offers three text-size options, the selected one marked with a 4px `accent` ring
- The panel holds the **same screen position across surfaces**
- The choice **persists across sessions**, and is stored **against the Member row rather than only in the browser** — so v2's multi-user case needs no migration
- It scales `body` and its descendants **only**. Chrome, labels, and metadata **never scale** — someone who picks Large wants the article bigger, not the navigation

This is an accessibility affordance, not a preference toy.

---

## #8 — Index Section content for search

**Labels:** `epic-1` `backend` `seam` `size-m`
**Blocked by:** #4

> As a reader who will search later, I want every Section indexed as it is written, so that Epic 4's search covers everything in the wiki rather than only what was written after search shipped.

**Acceptance criteria**

- The PostgreSQL full-text index has **one row per Section**, not per Article *(seam S3)*
- Article titles and Tags are indexed at the **Article** level
- The index row carries a **level column, unused in v1**, that v2 populates with the maximum of the Section's level and its Article's level
- When a Section is created, updated, or deleted, its index row changes **in the same request**
- **No scheduler, queue, or worker** performs the update
- **No user-facing behaviour changes.** This is a seam story; Epic 4 is where it becomes visible

---

# UNBLOCK

These depend on nothing and can start on day one. #9 and #10 are the ones that bite later if skipped.

## #9 — Lint rule: repository methods must take the actor first

**Labels:** `unblock` `seam` `backend` `size-m`

Seam S2 is currently "enforced by lint rule and review," and the lint rule doesn't exist. Write it now, while there are almost no call sites — retrofitting it once there are two hundred is a different job entirely.

**Acceptance criteria**

- A lint rule fails any exported repository method whose first parameter is not the actor
- A raw Drizzle query outside a repository file fails lint
- Both run in CI on every push, and fail the build
- The rule ships with a test fixture: a violating file that must fail, a compliant one that must pass

**Stretch:** the same gate for "no whole-document writes" (seam S4). Harder to express statically; skip if it fights you.

---

## #10 — Decide the diff visual language

**Labels:** `unblock` `blocked` `size-s`
**Blocks:** Epic 3 entirely

Diffs must make additions, removals and moves distinguishable — and **the palette forbids the obvious answer.** Amber is reserved exclusively for save conflicts, and the accent is never used to indicate state or severity, so red/green is out.

**Acceptance criteria**

- A neutral treatment is decided — background weight, gutter mark, glyph, the same approach permission level uses — **or** an explicit exception to the colour rule is licensed and written down
- The decision is recorded in `DESIGN.md` §8 alongside the other component specs
- It works in both light and dark, and survives greyscale
- It does not rely on colour alone

**Owner: needs a human design call, not an implementation.** Resolve before Epic 3 starts.

---

## #11 — Decide the v1 deployment posture

**Labels:** `unblock` `size-s`

"Not a public wiki — no unauthenticated access to any surface, in any form" is a hard non-goal, and single-user v1 has no authentication. **It must not go on a public URL as-is.**

**Acceptance criteria**

- One of: confirm **local-only** (the working assumption — removes the infrastructure epic from v1 entirely), or **one shared password / HTTP basic auth** in front of the whole app
- The decision is recorded in `DESIGN.md` §4
- If a shared gate is chosen, its interaction with Epic 2's media uploads is resolved — uploads sit outside the application and would bypass an app-level gate

Blocks no story, but decide before anything ships.

---

## #12 — Mock the History surface

**Labels:** `unblock` `frontend` `size-s`

History, Tag index, Tag detail, Notifications and the review surfaces have no mockups — they're composable from the component and state rules, but on thinner guidance than the four screens that do.

**History first.** It has the one genuinely unusual rule in the system: the revision **list** is visible at `View`, but **diffs require `Edit`**. That split is load-bearing for section redaction, not cosmetic — and it is the kind of thing that gets built wrong from prose.

**Acceptance criteria**

- A static HTML mockup in `docs/mockups/`, self-contained like the existing four, built against the `DESIGN.md` tokens
- Shows the revision list with author, absolute timestamp, and revision count
- Shows the v1 state (no role split — list and diffs both open) and notes where the v2 gate lands
- Depends on #10 if it shows a diff; the list alone does not

---

## Not in this sprint

Epic 2 (rich editor, links, media, tags) · Epic 3 (revision list, diffs, rollback — blocked on #10) · Epic 4 (search, tag browse, random, home surface). Anything permission-shaped is v2.
