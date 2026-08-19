# Validation Report — WikiDocs

- **DESIGN.md:** `_bmad-output/planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/DESIGN.md`
- **EXPERIENCE.md:** `_bmad-output/planning-artifacts/ux-designs/ux-WikiDocs-2026-08-16/EXPERIENCE.md`
- **Run at:** 2026-08-17
- **Lenses run:** rubric walker

## Overall verdict

The pair is a usable downstream contract. Every `{path.to.token}` reference resolves, both files hold canonical section order, the five Key Flows all carry named protagonists and climax beats, and the load-bearing decisions — role-variable tabs, monochrome permission, detect-and-warn on save, and the history list/diff split — are committed rather than left open.

One **critical** defect was found and fixed: the metadata colour token failed WCAG AA in both modes, on a product where UJ-4's climax is a reader parsing a timestamp to decide whether an article is still current. The trust mechanism was rendered in the least readable colour in the palette. Beyond that the weaknesses were coverage rather than correctness — several components carried a visual spec with no behavioral twin, the state table was missing the one state where a member can actually lose work, and a triggered section was absent. All resolved in this pass.

## Category verdicts

- Flow coverage — **strong**
- Token completeness — **strong**
- Component coverage — **adequate**
- State coverage — **adequate**
- Visual reference coverage — **strong**
- Bloat & overspecification — **adequate**
- Inheritance discipline — **adequate**
- Shape fit — **strong**

## Findings by severity

### Critical (1)

**Token completeness** — Metadata colour failed WCAG AA in both modes (DESIGN.md § Colors — `ink-faint`)

`ink-faint` was `#8B8278` — **3.62:1** on ground, 3.75:1 on surface — and `ink-faint-dark` was **4.31:1**. Both fail AA for normal text. This token carries timestamps and revision counts, and UJ-4's entire climax is a member reading "last edited 14 Feb 2026" to judge whether an article is current. The product's trust signal was its least legible text.

Fix: Darkened to `#786F66` (4.72:1) and lightened to `#8F8699` (5.29:1). *Resolved.*

### High (4)

**Token completeness** — No contrast targets stated for load-bearing pairs (DESIGN.md § Colors)

The spine asserted "meets WCAG AA" without numbers, so downstream code had nothing to verify against.

Fix: Added a measured contrast table covering eight pairs, including the forbidden raw-accent-on-dark case at **1.49:1**. *Resolved.*

**Component coverage** — Two components had tokens but no visual spec (DESIGN.md § Components)

`article-card` and `tag-tile` existed in frontmatter with no prose entry.

Fix: Both written, including the rule that no tag tile is ever visually promoted above the others. *Resolved.*

**Component coverage** — Four components had no behavioral spec (EXPERIENCE.md § Component Patterns)

`header` search, `conflict-alert`, buttons, and the notifications panel had visual specs but no behavioral twin — the half a developer needs most.

Fix: Four entries added, including the rule that a notification never discloses content the recipient cannot access. *Resolved.*

**State coverage** — No unsaved-changes state (EXPERIENCE.md § State Patterns)

The editor's draft is client-side and nothing is written until save — which makes navigating away the single way a member can lose work in v1. It was unspecified.

Fix: Added, with navigation interception and confirmation required. *Resolved.*

### Medium (9)

**Flow coverage** — New journeys risk a numbering collision with the PRD (EXPERIENCE.md § Key Flows)

UJ-4 and UJ-5 do not exist in the PRD. If the PRD's journey list is extended independently, the numbering collides.

Fix: Recorded in Open Items; the PRD update pass should adopt these two rather than reuse the numbers. *Resolved.*

**State coverage** — No cold-load state (EXPERIENCE.md § State Patterns)

Article and Search had no loading behavior specified.

Fix: Added — structure renders before content, no spinner on the article body. *Resolved.*

**State coverage** — Tag detail empty state carried a leak risk (EXPERIENCE.md § State Patterns)

A tag whose articles are all inaccessible had no specified rendering, inviting a "3 hidden" treatment that would violate the 404 existence rule.

Fix: Added — renders as a tag with no articles, never a count. *Resolved.*

**State coverage** — Suggested Change had no lifecycle states (EXPERIENCE.md § State Patterns)

Four distinct states exist in the PRD; none were specified in the spine.

Fix: All four added: submitted, awaiting review, approved, rejected. *Resolved.*

**Visual reference coverage** — Both imports were orphans (DESIGN.md § reference line)

The two Figma frames were captured but linked from neither spine, so a reader would not know the source drafts existed.

Fix: Linked from DESIGN.md as historical reference. *Resolved.*

**Visual reference coverage** — Search mock unlinked (DESIGN.md, EXPERIENCE.md § UJ-2)

`key-search-results.html` was rendered after the spines were written.

Fix: Linked from the DESIGN.md reference line and from UJ-2's screen chain. *Resolved.*

**Bloat & overspecification** — Component tokens use raw pixel values (DESIGN.md frontmatter § components)

`padding: '13px 26px'` and `gap: '20px'` sit outside the defined spacing scale.

Fix: Not applied. These are one-off component dimensions rather than layout rhythm; forcing them onto the scale would either distort the scale or misstate the values. Flagged so it reads as considered, not overlooked.

**Inheritance discipline** — Component naming drifts across three forms (both spines)

`toc-rail` (frontmatter) / "Table-of-contents rail" (DESIGN body) / "Table of contents" (EXPERIENCE). Same pattern for `conflict-alert`.

Fix: Not applied — the kebab-case token is the machine identifier and the headings are human labels. Noted so a downstream extractor keys on frontmatter names rather than headings.

**Shape fit** — Inspiration & Anti-patterns was triggered but absent (EXPERIENCE.md)

The memlog shows an explicit reference product (Wikipedia) and five explicit rejects — the Wikipedia tagline, saturated panel fills, colour-coded permission, the single-article landing preview, and dead controls.

Fix: Section added with a departure table and the five rejects recorded. *Resolved.*

### Low (4)

**Token completeness** — Component tokens reference light-mode colours only (DESIGN.md frontmatter § components)

No statement that dark mode swaps at the token layer rather than per component.

Fix: Not applied. The swap mechanism is conventional and the one dangerous case is already forbidden in Do's and Don'ts. Left deliberately.

**Component coverage** — `flag-mode` has no DESIGN.md counterpart (EXPERIENCE.md § Component Patterns)

It appears as a behavioral pattern with no visual entry.

Fix: Acceptable as-is — it is a mode, not a rendered component.

**State coverage** — Notifications empty state missing (EXPERIENCE.md § State Patterns)

No specified rendering when nothing needs attention.

Fix: Added. *Resolved.*

**Bloat & overspecification** — Mobile-deferral rationale restated from the PRD (EXPERIENCE.md § Foundation)

The reasoning already exists upstream.

Fix: Kept — the rationale is what stops someone "fixing" the deferral without understanding the trade.

## Reviewer files

- `review-rubric.md`
