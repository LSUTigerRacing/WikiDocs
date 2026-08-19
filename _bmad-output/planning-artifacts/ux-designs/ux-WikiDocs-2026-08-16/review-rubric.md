# Spine Pair Review — WikiDocs

Run at 2026-08-17 against `DESIGN.md` + `EXPERIENCE.md`, with `mockups/`, `wireframes/`, `imports/`, `.memlog.md`, and the source PRD.

## Overall verdict

The pair is a usable downstream contract. Every `{path.to.token}` reference resolves, both files hold canonical section order, the five Key Flows all carry named protagonists and climax beats, and the load-bearing decisions — role-variable tabs, monochrome permission, detect-and-warn, the history list/diff split — are committed rather than left open.

One **critical** defect was found and fixed: the metadata colour token failed WCAG AA in both modes, on a product where UJ-4's climax is a reader parsing a timestamp. Beyond that the weaknesses were coverage rather than correctness — several components had a visual spec with no behavioral twin, the state table was missing the one state where a Member can actually lose work, and a triggered section was absent. All resolved in this pass.

## 1. Flow coverage — strong

Extracted UJ-1…UJ-3 from the PRD sources; all three appear with names verbatim (Sam, Diego, Maya), numbered steps, explicit climax beats, and edge paths. UJ-4 and UJ-5 were added here to close the History and Conflict surfaces, which had requirements and no journey.

### Findings
- **medium** UJ-4 and UJ-5 do not exist in the PRD, so a future independent extension of the PRD's journey list would collide on numbering (EXPERIENCE.md § Key Flows). *Fix:* recorded in Open Items 6; the PRD update pass should adopt these two. **Resolved.**

## 2. Token completeness — adequate → strong after fixes

All frontmatter tokens carry values; all prose and component references resolve. Light/dark pairs exist for every colour that needs one.

### Findings
- **critical** `ink-faint` was `#8B8278` — **3.62:1** on `ground` and 3.75:1 on `surface`, failing WCAG AA for normal text; `ink-faint-dark` at `#807789` was **4.31:1**, also failing. This token carries timestamps and revision counts, and **UJ-4's entire climax is a Member reading "last edited 14 Feb 2026" to decide whether an article is current** — meaning the product's trust mechanism was rendered in its least readable colour. *Fix:* darkened to `#786F66` (4.72:1) and lightened to `#8F8699` (5.29:1). **Resolved.**
- **high** No contrast targets were stated for load-bearing combinations. *Fix:* added a measured contrast table to DESIGN.md § Colors, with computed values for eight pairs. **Resolved.**
- **low** Component tokens reference light-mode colours only, with no statement that dark mode swaps at the token layer rather than per component. *Fix:* not applied — the token-swap mechanism is conventional and the Do's and Don'ts already forbids the one dangerous case (raw `accent` on dark, measured at **1.49:1**). Left as-is deliberately.

## 3. Component coverage — thin → adequate after fixes

Extracted eleven component names from DESIGN.md frontmatter and cross-checked both spines.

### Findings
- **high** `article-card` and `tag-tile` had frontmatter tokens but no entry in DESIGN.md § Components. *Fix:* both written. **Resolved.**
- **high** `header`, `conflict-alert`, `button-primary`/`button-ghost`, and the notifications panel had visual specs but **no behavioral twin** in EXPERIENCE.md § Component Patterns — the half a developer needs most. *Fix:* four entries added, including the rule that a notification never discloses inaccessible content. **Resolved.**
- **low** `flag-mode` exists in EXPERIENCE.md with no DESIGN.md counterpart. Acceptable — it is a mode, not a rendered component.

## 4. State coverage — thin → adequate after fixes

Walked all IA surfaces against the state table.

### Findings
- **high** **No unsaved-changes state.** The Editor's draft is client-side and nothing is written until save — which makes navigating away the single way a Member can lose work in v1, and it was unspecified. *Fix:* added, with interception and confirmation required. **Resolved.**
- **medium** No cold-load state for Article or Search. *Fix:* added — structure renders before content, no spinner on the article body. **Resolved.**
- **medium** No empty state for Tag detail, and it carries a leak risk: a Tag whose Articles are all inaccessible must render as an empty Tag, never as "3 hidden." *Fix:* added. **Resolved.**
- **medium** Suggested Change had no lifecycle states despite four distinct ones existing in the PRD. *Fix:* added all four. **Resolved.**
- **low** Notifications empty state. *Fix:* added. **Resolved.**

## 5. Visual reference coverage — adequate → strong after fixes

`mockups/` holds four screens across nine states; `wireframes/` holds the IA diagram; `imports/` holds the two original Figma frames.

### Findings
- **medium** Both `imports/` files were orphans — captured but linked from neither spine, so a reader would not know the source drafts existed. *Fix:* linked from DESIGN.md's reference line as historical. **Resolved.**
- **medium** `key-search-results.html` was rendered after the spines were written and was unlinked. *Fix:* linked from DESIGN.md and from UJ-2. **Resolved.**
- Spines-win-on-conflict is stated once in each file. ✓

## 6. Bloat & overspecification — adequate

DESIGN.md prose carries editorial voice, which the spec permits; EXPERIENCE.md prose stays rule-shaped.

### Findings
- **medium** Component tokens use raw pixel values (`padding: '13px 26px'`, `gap: '20px'`) despite a defined `spacing` scale. *Fix:* not applied. These are one-off component dimensions rather than layout rhythm, and forcing them onto the scale would mean either distorting the scale or misrepresenting the values. Flagged so a future reader knows it was considered, not overlooked.
- **low** EXPERIENCE.md § Foundation restates the mobile-deferral rationale already in the PRD. Kept — the reasoning is what stops someone "fixing" it without understanding the trade.

## 7. Inheritance discipline — adequate

`sources` frontmatter resolves from both files. Glossary terms are used verbatim. UJ-1…UJ-3 names match the PRD exactly.

### Findings
- **medium** Component naming drifts across three forms: `toc-rail` (frontmatter) / "Table-of-contents rail" (DESIGN body) / "Table of contents" (EXPERIENCE). Same for `conflict-alert`. *Fix:* not applied — the kebab-case token name is the machine identifier and the prose headings are human labels; renaming prose to match tokens would read worse. Noted so a downstream extractor keys on frontmatter names, not headings.
- **low** `permission-badge` is consistent across all three. ✓

## 8. Shape fit — strong

DESIGN.md holds canonical order: Brand & Style → Colors → Typography → Layout & Spacing → Elevation & Depth → Shapes → Components → Do's and Don'ts. EXPERIENCE.md carries all eight required defaults.

### Findings
- **medium** **Inspiration & Anti-patterns was triggered but absent.** The memlog shows an explicit reference product (Wikipedia) and five explicit rejects — the Wikipedia tagline, saturated panel fills, colour-coded permission, the single-article landing preview, and dead controls. *Fix:* section added, including a departure table. **Resolved.**
- Responsive & Platform correctly present (desktop-first with mobile deferred). ✓
- The invented **Permission Legibility** section earns its place: it carries the product's differentiating concern and states its own known limitation. ✓

## Mechanical notes

- Frontmatter complete in both files: `name`, `description`, `status`, `updated`, `sources`, and the reciprocal `design` / `experience` cross-links.
- All relative paths verified against the workspace tree.
- No broken `{path.to.token}` references.
- Excalidraw file validated: 120 elements, all indices two characters, no duplicate ids or indices.
- `status: final` on both; `updated: 2026-08-17`.
