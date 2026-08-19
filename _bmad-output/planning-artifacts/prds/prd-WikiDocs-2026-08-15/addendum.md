# WikiDocs PRD — Addendum

Material contributed during PRD discovery that belongs to a **downstream** document (architecture, solution design, UX spec) rather than to the PRD itself. Preserved verbatim in intent so nothing is lost between planning stages.

## Intended tech stack (→ `bmad-architecture`)

User-supplied in the original project statement. These are implementation choices, not requirements — the PRD states capabilities, this states the chosen means.

- **Frontend:** Next.js — **superseded**
- **Backend:** *(unspecified at PRD time)* — **now NestJS**
- **Database:** PostgreSQL + Supabase, Drizzle ORM — **Supabase superseded**
- **Auth:** Supabase Auth — **superseded**, see below

> **Superseded 2026-08-18 by the architecture spine** (`planning-artifacts/architecture/architecture-WikiDocs-2026-08-17/ARCHITECTURE-SPINE.md`). The stack is now a Vite + React SPA on S3/CloudFront, a NestJS API on Lambda + API Gateway, RDS PostgreSQL 17, S3 for media, Drizzle ORM, and AWS CDK for infrastructure. Supabase was dropped in favour of AWS on the user's direction; Next.js was dropped because the app is private (no SEO), the client is forbidden from server-side data access, and identity is a browser-held token — so SSR added a network hop and a framework version ceiling for benefits the product cannot use. This section is retained as the record of what was originally intended.

### Auth boundary (load-bearing)

Authentication is explicitly **out of scope** for WikiDocs. WikiDocs is planned as one service in a microservice net; a dedicated auth microservice owns account creation and login workflows.

WikiDocs therefore owns **authorization** (permission levels + roles), never authentication. The auth service must expose, at minimum:

- stable user identity
- **team / subteam affiliation** — a hard dependency, since landing-page personalization (UJ-1) keys off it

**Updated 2026-08-17.** The boundary widened during the UX run: the auth service now owns **role and permission assignment** as well, including a single hardcoded Super Admin. WikiDocs consumes a Member's three Grants and enforces them; it has no administration surface at all. The architect owns the contract shape for fetching identity, affiliation, and Grants.

The original "Supabase Auth" note predates the microservice decision and should be reconciled by the architect.

## Brand and visual direction (→ `bmad-ux`)

Supplied by the user during PRD finalization. These are design-system facts, not requirements — `bmad-ux` owns the specification built on them.

- **Primary color:** true purple `#510087`. Paired with an orange accent in the existing logo mark ("WikiDocs — TigerRacing Encyclopedia").
- **Typeface:** Manrope. Sans-serif throughout — an explicit personal preference, not an accessibility finding.
- **Typeface switching:** wanted, scoped to **v1.5**. v1 ships Manrope as the single reading face; FR-34's text-size preference is the mechanism this will extend.
- **Reference layout:** Figma frame `1:18` — Wikipedia-style article page with a left Contents rail, header search, account menu, and an Appearance panel.

## Development sequencing (→ `bmad-architecture` / `bmad-create-epics-and-stories`)

User's original phasing. Retained as intent; epic ordering should be derived from PRD priority rather than inherited wholesale.

**Start**
- Foundational pages: general landing page, article page template
- Custom CMS: create new page; edit without touching code (H1/H2/paragraph); add redirect links

**Midgame**
- CMS: media embedding, formatting (tables)
- Accounts + auth integration
- Permission levels
- RBAC

**Late game**
- Editor dashboard
- Lookup refinement
- Article linking verifier

## Rejected alternatives and options considered

### Build vs. buy

Commercial options (Confluence, Notion) were considered and rejected on three grounds: **cost**, **inability to shape the permissioning model** to the org's needs, and **integration with future in-house apps** in the planned microservice net.

### Content-trust mechanisms (considered, not adopted for v1)

The staleness/credibility problem — a 2019 spec read as current by a newcomer — was worked through explicitly. Options considered:

| Option | Disposition |
|---|---|
| Attribution + last-edited date only | Weak signal; a typo fix falsely refreshes a spec page |
| Explicit verification stamps + staleness banners | **Rejected v1** — ongoing human cost collides with engineer time being spent on the car |
| Applicability / car-year tagging | **Rejected v1** — deferred, may revisit |
| Author-expertise display (role + era) | **Rejected v1** — deferred, may revisit |

**Adopted instead:** trust-by-default (content is authored by fellow engineers, so readers may assume correctness) with correction *by exception* via detail-level flagging. Legacy-document staleness is routed to the v2 GPT wrapper rather than solved in the core product.

### Orientation approaches

Guided onboarding reading lists ("new to Brakes? read these five, in order") were considered as the most direct attack on onboarding weight, but **rejected for v1 on editorial cost** — they require per-subteam curation every year. Adopted instead: curated landing page personalized by team + browsable tag hierarchy, since the latter falls nearly free out of the already-planned tagging feature.

## Adoption / rollout thinking (→ change management)

Concerns raised in the original statement about wiki-style documentation failing in practice:

- **Article writing quality.** Badly written docs are the main failure mode; rewriting them costs engineer time better spent on the car, and a newcomer cannot tell "I'm not ready for this" from "this is badly written." Proposed mitigations: a house guide on writing documentation (e.g. prompts like *"list the top 5 things that matter at tech inspection for ___"*), and documentation-writing workshops if quality proves genuinely poor.
- These are **process** interventions, not product requirements — they belong to rollout, though the writing-guide prompt idea may warrant a product hook (template scaffolding on article creation).

## Deferred to v2

- **GPT wrapper for legacy ingestion.** Reads existing documentation out of the three incumbent stores (Google, Microsoft, Kenesto) and inserts it into WikiDocs. Explicitly a v1 non-goal. Note the tension for whoever builds it: imported content is machine-processed and was *not* authored by a fellow engineer in-product, which is the premise v1's trust-by-default posture rests on. The wrapper is where historical-accuracy triage happens.

## Rejected during UX (→ `bmad-ux` owns the detail)

Recorded here so they are not re-proposed. Full reasoning lives in the UX spines.

- **Colour-coded permission levels.** Rejected in favour of monochrome form differentiation (border weight, style, lock glyph). Accepted cost: restriction creep (SM-C2) is not visible at a glance.
- **Editable Main Page.** The first landing draft carried a `Main Page | Edit` tab pair. Editable *and* per-team personalized do not compose; the Landing Page became a system surface.
- **Guided onboarding reading lists.** Rejected on annual editorial cost; tag-based assembly gives most of the value for free.
- **Destructive conflict resolution** ("keep mine" / "keep theirs"). Rejected — it discards another Member's work with a confirmation attached.
- **Wikipedia's tagline.** `"the free encyclopedia that anyone can edit"` was carried into the first draft and contradicts two non-goals. Replaced with *"Everything TigerRacing knows, in one place."*
- **Dead controls.** A greyed-out Edit tab for `View`-only Members, rejected in favour of absence.
