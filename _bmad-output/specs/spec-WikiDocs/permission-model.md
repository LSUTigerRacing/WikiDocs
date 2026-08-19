# Permission Model

The differentiator, and the reason to build rather than buy. It separates **what content is** from **what a Member may do with it**. Vocabulary: [`glossary.md`](glossary.md). Enforcement mechanics: [`ARCHITECTURE-SPINE.md`](../../planning-artifacts/architecture/architecture-WikiDocs-2026-08-17/ARCHITECTURE-SPINE.md) AD-2, AD-3, AD-4, AD-7, AD-14, AD-16, AD-17.

## The two axes

**Permission Level** classifies content. Exactly three, totally ordered:

| Level | Rank | Meaning |
|---|---|---|
| `secret` | most sensitive | Restricted material. Its existence is hidden from Members granted `None`. |
| `trusted` | middle | Sensitive but not secret. |
| `everyone` | least sensitive | The default posture; the bulk of the wiki should live here. |

The order is hardcoded and unchangeable by any actor, including Super Admin. It is not a preference — the total order is what makes *"create at any level below your ceiling"* a well-defined operation.

**Role** classifies what a Member may do, and is always evaluated *relative to a level*:

| Role | Rank | Permits |
|---|---|---|
| `Edit` | highest | Everything `Comment` permits, plus creating and editing Articles, **comparing Revisions (diffs)**, rolling back Revisions, approving or rejecting Suggested Changes, and resolving Flags |
| `Comment` | | Everything `View` permits, plus submitting Suggested Changes, assigning a Reviewer, and reminding a Reviewer |
| `View` | | Reading Articles, **viewing the Revision list** (author, timestamp, count — not diffs), and raising Flags |
| `None` | lowest | Nothing. Existence is hidden. |

## Grants

A **Grant** binds one Permission Level to one Role for one Member. Every Member holds exactly three — one per level — and their effective Role on any Article is read directly from the Grant at that Article's level. **No inheritance is computed across levels.**

Worked example. A Member holding `{secret: None, trusted: View, everyone: Edit}`:

| Article level | Effective Role | What they experience |
|---|---|---|
| `everyone` | `Edit` | Full authoring, diffs, rollback, approvals |
| `trusted` | `View` | Reads it, sees the Revision list, can Flag — no Edit affordance is rendered at all |
| `secret` | `None` | **404.** No title, no metadata, no search hit, no link target, never selected by Random Article |

### The monotonicity rule

**Grants must be non-increasing as Permission Level rises.** A Member's Role at a more sensitive level may never exceed their Role at a less sensitive one.

`{secret: Edit, trusted: None, everyone: None}` — full rights over the most sensitive content, no access to the most open — is rejected on save rather than stored, and the assigning Admin is told why. This is enforced server-side, not only in the assigning interface, and the assigning interface is in the auth service.

### Ceilings

A Member's **ceiling** is the highest Permission Level at which they hold `Edit`. It bounds two operations:

- **Classification on creation.** A Member may create an Article at their ceiling or any level below it. Higher levels are not offered and are rejected server-side if submitted. There is no silent default — level is a required field.
- **Reclassification.** A Member with `Edit` at an Article's *current* level may change that level, up to their own ceiling. Raising an Article above the actor's ceiling is rejected. Every reclassification is audited with actor and timestamp.

## Denial semantics

Two codes, and the difference between them is the whole point:

| Actor's Grant at the resource's level | Response | Meaning |
|---|---|---|
| `None` | **404** | *You may not know this exists.* |
| At least `View`, but lacking the Role for the attempted action | **403** | *You may not do this.* |

The 404 must be **indistinguishable from a genuinely absent resource** in status, timing, and payload size — and the 403 and 404 shapes are asserted byte-identical by contract test. Search, Random Article, tag browse, link targets, media URLs, TOC entries, notifications, and result counts all obey the same rule; a `secret` Article never surfaces to a `None`-granted Member through *any* of them.

The 403 governs direct requests. In the interface, **actions a Member cannot perform are absent, not disabled** — a `View`-only Member sees no Edit tab at all rather than a greyed one.

## Section redaction

Redaction is not an extra permission system. A Section is a first-class row carrying its own level, so a Section the actor may not see is **simply a row the repository does not return**.

- A Section's level is always **at or above** its Article's level. Without this floor, a below-level Member could match a permissive Section inside a restricted Article and thereby learn the Article exists.
- Because the table of contents is derived from the Sections actually returned, a redacted heading is **structurally absent** rather than filtered out afterwards.
- Any rule that counts Sections — such as the table of contents rendering at three or more headings — counts **visible** Sections only.
- This holds regardless of Role on the containing Article: a Member with `Edit` at `everyone` never receives a `secret` Section to render, diff, or roll back.
- Media inside a redacted Section is unreachable by a Member below that Section's level; permission is verified on the containing **Section**, not merely the containing Article.
- A Flag anchors to a Section, so a Flag on a redacted Section is invisible along with it.

## What WikiDocs does not own

Grant *assignment* is not a WikiDocs surface. A single hardcoded Super Admin and all Grant management live in the organization's auth microservice. WikiDocs reads a Member's three Grants from the authenticated profile and enforces them; it exposes no way to change them, and grant-change audit belongs to the auth service.

A grant change therefore takes effect within one access-token lifetime — **bounded at one hour**, not instant. There is no kill switch. See [`accepted-risks.md`](accepted-risks.md).
