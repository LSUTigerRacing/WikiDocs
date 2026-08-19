# PRD Quality Review — WikiDocs

## Overall verdict

This PRD holds up. It has a real thesis (knowledge dies at turnover; persistent addresses plus a permission model that keeps the wiki open rather than locked), the features serve that thesis rather than listing capabilities, and the trade-offs are stated as decisions with what was given up. The permission model in §4.2 is the strongest part — genuinely specified, with the ordering constraint that makes the "create below your ceiling" rule well-defined actually explained rather than assumed.

What is at risk is **operational completeness rather than strategy**. Three requirements (FR-22, FR-24, FR-26) depend on a notification mechanism the PRD never specifies, and the product has no way to remove, archive, or supersede an Article — a striking omission for a system whose entire premise is accumulating documentation across fourteen years. Both are fixable before build; neither undermines the thesis.

## Decision-readiness — strong

Trade-offs are named with their costs, not smoothed. §9 Accepted Risks says plainly that deferring mobile puts friction on the highest-frequency journey, and that redaction is bypassable through article-level history. FR-4's Out of Scope explains *why* custom levels were rejected (the total-order requirement) rather than merely recording the rejection. The eleven Open Questions are genuinely open — none is a rhetorical setup with an answer in the following sentence.

The `[NOTE FOR PM]` on the article-linking verifier (§8.2) sits at a real tension: it was emotionally load-bearing in the source material and got cut for scope.

### Findings
- **medium** Success metric targets are soft (§11) — "a majority of new members," "within one competition cycle," and SM-2's measurement method ("cohort self-report plus search usage") will not settle an argument about whether the product worked. *Fix:* name the instrument for SM-1 and SM-2 (a specific onboarding question asked of each cohort), or mark them explicitly as directional.
- **low** SM-5 has no target at all, unlike SM-1 through SM-4. *Fix:* give it one or state that it is observational.

## Substance over theater — strong

Three personas, each of which changes a decision: Sam forces the browse/search split that produces FR-27 through FR-30, Diego forces flagging down to View level, Maya forces the alum-ceiling question. None is decorative. The Vision is specific enough that it could not be pasted into another PRD — fourteen years, three named file stores, advisory-board findings.

NFRs are mostly product-specific rather than boilerplate: "denial is uniform in code, timing, and payload size" is a real constraint derived from this product's own invisibility rule, not a copied line about being secure.

### Findings
- **medium** The Performance NFR (§5) is the one piece of furniture — "fast enough not to interrupt a member mid-task" is an adjective, and the PRD admits as much in §12. Honest, but it means the dimension carries no information. *Fix:* either give search a crude bound (a second or two on a wiki of a few thousand articles) or drop the bullet and let architecture own it entirely.

## Strategic coherence — strong

There is a thesis and the document bets on it. MVP scope follows from it: the cut lands at "permissioning works," because without permissioning the product is a worse Notion — that reasoning is visible in §8 rather than implied. Counter-metrics are present and unusually well-chosen; **SM-C2 (restriction creep) counterbalances the product's own differentiator**, which is the hard direction to think in.

### Findings
- **low** SM-3 (authoring friction) is measured by "absence of recurring complaints," which cannot distinguish a frictionless editor from an unused one. *Fix:* pair it with an activity floor, or fold it into SM-4.

## Done-ness clarity — adequate

Most FRs carry testable consequences an engineer could write a test against — FR-3, FR-9, FR-16, FR-30, and FR-32 are all specific about what must *not* be observable, which is the hard half. But several consequences use exactly the language this dimension exists to catch.

### Findings
- **high** FR-14: *"Concurrent edits to the same Article do not silently discard either author's work"* states an outcome with no mechanism and no user-visible behavior. Given real-time collaboration is an explicit non-goal, conflict handling is the substitute — and it is unspecified. What does the second saver see? *Fix:* specify the conflict behavior (detect and warn, force-refresh, side-by-side merge) as a consequence.
- **high** **No Article lifecycle.** Nothing in the PRD covers deleting, archiving, superseding, or merging duplicate Articles. For a wiki explicitly designed to accumulate across generations, this is a real hole: obsolete Articles cannot be retired, and duplicate coverage of the same component has no resolution path. It also interacts with FR-13's uniqueness constraint. *Fix:* add an FR, or declare it a Non-Goal knowingly.
- **medium** FR-33: *"degrade gracefully rather than rendering an empty shell"* — unbounded. *Fix:* state the threshold (render the table of contents only at N or more headings).
- **medium** FR-31: "return relevant Articles" leaves relevance undefined, and it is the only quality bar on the feature carrying UJ-2. *Fix:* state a minimum behavior — exact title matches rank first, tag matches are included.
- **medium** **Audit records are written but never read.** FR-8, FR-10, FR-11, FR-20, and FR-26 all require recording actor and timestamp, but no FR lets anyone view that history. *Fix:* an FR for viewing the audit trail, or state that direct database access is the v1 answer.

## Scope honesty — strong

Non-Goals do real work — seven entries, several of which (not a general-purpose ACL system, not a documentation quality enforcer) prevent specific and likely scope creep. Assumptions are tagged inline and round-trip to §12. Deferrals name their revisit conditions.

Open-items density is high — eleven Open Questions plus five assumptions — but for a pre-build internal tool that reads as thoroughness rather than avoidance. Two of the eleven are genuine phase-blockers and should not be allowed to drift (see triage).

### Findings
- **low** §9's third risk (trust-by-default aging badly) is well-stated but does not mention that author-expertise verification — named as a problem in §1 — is also left unsolved. *Fix:* one clause.

## Downstream usability — adequate

The Glossary is present, substantive, and mostly used verbatim. UJs have named protagonists carrying context inline; no floating journeys. Cross-references resolve — spot-checked FR-9→FR-33, FR-28←FR-2, §10.8→FR-19/20/21/25.

### Findings
- **medium** **Glossary drift on the actor noun.** The PRD alternates between "Member" (the defined term) and bare "users" — §4.2's description says "users carry a Role at each Permission Level," and §4.1's says "a user." *Fix:* normalize to Member.
- **medium** **"Editor" is used as a noun but never defined.** §4.7 and FR-26 refer to "Editors," while the Glossary defines only the `Edit` Role. Downstream story writers will treat these as two things. *Fix:* define Editor in the Glossary as shorthand for a Member holding `Edit` at the relevant level, or replace every use.
- **low** FR IDs are unique and all cross-references resolve, but document order is non-monotonic: §4.4 runs FR-13…FR-17 then FR-33, FR-34, after which §4.5 resumes at FR-18. Deliberate — the two Figma-derived FRs were appended rather than renumbered, to keep IDs stable. Harmless for extraction, mildly confusing to a human reader. *Fix:* leave as is, or renumber once, before any epics are generated.

## Shape fit — strong

Correctly shaped. This is an internal tool, but it is multi-role with meaningful UX and it feeds UX, architecture, and story creation downstream — so UJs are load-bearing rather than overhead, and the capability-spec skeleton with FRs nested under grouped features is the right frame. Not over-formalized: no ROI section, no stakeholder matrix, no rollout plan bolted on for appearance. Length (~6,000 words) sits correctly in the internal-tool band.

## Mechanical notes

- **Glossary drift:** Member/user alternation; undefined "Editor" noun. Both above.
- **ID continuity:** FR-1…FR-34 all unique, no duplicates, no gaps. Document order non-monotonic (above). UJ-1…UJ-3 and SM-1…SM-5 + SM-C1…SM-C3 are clean.
- **Assumptions Index roundtrip:** five entries in §12; the FR-6 and FR-8 inline tags both resolve. The §2.3, §4.1, and §5 entries are index-only with no inline `[ASSUMPTION]` marker in the body — minor asymmetry, worth one pass.
- **Cross-references:** spot-checked and resolving.
- **Required sections:** all present for the agreed stakes.
