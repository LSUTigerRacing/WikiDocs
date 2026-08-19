# Input reconciliation — UX spines (`ux-WikiDocs-2026-08-16`)

**Input:** `DESIGN.md` + `EXPERIENCE.md` and their 42-entry memlog, produced downstream of this PRD and then feeding decisions back.

**Verdict:** fully reconciled. Every UX decision with PRD consequence is now reflected, and nothing in the spines contradicts the updated document.

## Carried into the PRD

| UX decision | Landing place |
|---|---|
| Role assignment → auth service | §4.3 retired, §6, §7, §13 |
| History list at `View`, diffs at `Edit` | FR-19, §9 |
| Side-by-side reconcile; stale-tab target | FR-14 |
| Unsaved-work interception | FR-14 |
| Landing = system surface, tag-assembled | FR-27 |
| Tag → overview Article | FR-17, §10.5 |
| Edit absent, not disabled | FR-3 |
| Flag as annotation mode | FR-25, §12 |
| Permission always visible, monochrome | closed OQ; §5 accessibility |
| Plain-language access line | **FR-36 (new)** |
| Tabs: Article/Edit/History/Flag/Suggest, role-variable | closed OQ (presentation stays in EXPERIENCE.md) |
| Tags under title | closed OQ |
| No references/footnotes v1 | closed OQ |
| UJ-4, UJ-5 | §2.3 |
| Measured AA contrast; no colour-only permission | §5 |

## Deliberately left in the spines

Presentation detail stays where it belongs and is **not** duplicated here: colour tokens and the measured contrast table, the permission-badge form scale, tab anatomy, the Deep Ink direction, the tagline and voice rules, component and state tables, and the Inspiration/Anti-patterns record. The PRD states *what must be true*; DESIGN.md and EXPERIENCE.md state *how it looks and behaves*, and §0 now names them as authoritative for that.

## Qualitative material at risk of being dropped — checked

- **"Everything TigerRacing knows, in one place."** Lives in EXPERIENCE.md Voice and Tone. Not restated here, but the constraint that produced it — no copy may imply public access or unrestricted editing — is already carried by §7 non-goals.
- **FR-12's founding worry.** The highest-risk thing to lose in this update, since the screen left WikiDocs entirely. Preserved twice: as a constraint on the auth service (§6) and as reader-facing FR-36.
- **Restriction-creep visibility.** The monochrome decision means SM-C2 is not observable at a glance. Recorded in EXPERIENCE.md's Permission Legibility section as a known limitation; SM-C2 itself is unchanged and still measurable by report.
