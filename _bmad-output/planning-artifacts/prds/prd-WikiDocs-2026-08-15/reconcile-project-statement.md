# Input reconciliation — original project statement

**Input:** the project statement supplied at invocation (problem, solution, non-goals, wiki-failure-modes, user stories, features, tech stack, dev plan, success metrics, open questions).

**Verdict:** high fidelity. Every user story, feature, non-goal, success metric, and open question has a home in `prd.md` or `addendum.md`. Four gaps, none structural.

## Fully carried through

| Source item | Landing place |
|---|---|
| 14 years / turnover / lost knowledge framing | §1 Vision |
| `coolassshit_105.pdf` naming-convention pain | §1 Vision (generalized) |
| Three file stores (Google, Microsoft, Kenesto) | §1, §6 Integration |
| "Perpetual soup" accumulation metaphor | §1, UJ-3 resolution, SM-5 |
| Build-vs-buy (cost, permissioning, integration) | §1 closing paragraph; rationale in addendum |
| Both stated non-goals | §7 |
| All 6 organization-level user stories | FR-1, FR-4…FR-9, FR-16, FR-21 |
| Super Admin / Admin stories | FR-10, FR-11 |
| Editor / Commenter / Viewer stories | FR-5, FR-19…FR-24 |
| IAM-style level × role model | §4.2 in full |
| 3-day reviewer reminder | FR-24 |
| Reviewer assignment for specialized knowledge | FR-22 |
| Tagging (create or pick existing) | FR-17 |
| "Smart Lookup — figure ts out" | Resolved → FR-31 keyword full-text |
| Simple-UI-for-non-technical-admin worry | Promoted to FR-12 with testable consequences |
| All 4 success metrics | SM-1…SM-4 |
| Open Q: alum maintenance | Resolved (yes) + ceiling deferred §10.1 |
| Open Q: custom vs hardcoded levels | Resolved → FR-4, custom explicitly out of scope |
| Article-linking-verifier assistant | §8.2 v2 with `[NOTE FOR PM]` |
| Writing-quality guide / workshops | addendum (process, not product) + §7 non-goal |
| Tech stack, dev plan phasing | addendum |

## Gaps

1. **"Glimpse of niche articles" on the front page — partially dropped.** *(medium)*
   The statement wanted the landing page to carry redirects to generalist articles **and** to niche ones, specifically "to give a glimpse of what other articles exist." FR-27 encodes generalist-first but drops the deliberate niche-sampling intent. Random Article (FR-30) covers serendipity but is opt-in, whereas the original idea was passive exposure on the page itself.
   *Fix:* add a consequence to FR-27.

2. **Author-expertise verification is named as a problem but never solved.** *(medium)*
   §1 Vision cites "no way to judge whether the author knew what they were talking about" as part of the incumbent pain. v1's answer is trust-by-default plus revision attribution (FR-18), which tells a reader *who* wrote something but nothing about their standing. This is a legitimate scope decision, but the PRD currently states the problem in the Vision and never acknowledges leaving it unsolved.
   *Fix:* name it in §9 Accepted Risks alongside the staleness risk.

3. **Article rename / link breakage unaddressed.** *(medium)*
   FR-13 makes titles unique; FR-15 links point at Articles. Nothing covers renaming an Article or what happens to inbound links when a title changes — a live concern for a wiki expected to run for years.
   *Fix:* open question or an FR.

4. **Notification delivery is assumed but never specified.** *(high)*
   FR-22 (assign a Reviewer), FR-24 (remind after three days), and FR-26 (Editors see open Flags) all presuppose that a message reaches a human. The PRD names no channel — no email, no in-app inbox, no digest — and §6 lists no notification dependency. Three requirements currently terminate in a mechanism that does not exist.
   *Fix:* add an FR and, if email, an entry in §6.

## Qualitative material at risk of being flattened

The statement's voice around **onboarding weight** — that reading a decade of miscellaneous documents is something nobody wants to do — survives in §1 but not in the metrics. SM-1 measures whether a new member can orient unassisted; it does not measure whether doing so was *light*. Acceptable for v1, worth noting.
