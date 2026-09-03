# v1 Scope — Single-User Release

> **This document narrows what v1 builds. It does not narrow the contract.** [`SPEC.md`](SPEC.md) and its companions remain the destination and stay unedited. Everything deferred here is deferred, not cancelled.

## The release map

| Release | What it is | Contract |
|---|---|---|
| **v1** | Single-user wiki. One person, one corpus, no accounts, no permissions. Usable notetaker-grade product. | This document |
| **v2** | The permissioned product — Grants, Roles, Levels, redaction, review workflow, the auth service. | [`SPEC.md`](SPEC.md) in full |
| **v2.5** | Reader typeface selection | SPEC Non-goals |
| **v3** | GPT legacy importer, mobile, editor dashboard, article-linking verifier, lookup refinement, semantic search | SPEC Non-goals |

**Reading the legacy corpus.** `SPEC.md`, `requirements.md`, `prd.md`, both UX spines, and `ARCHITECTURE-SPINE.md` were written before this split. Where they say **"v1"** they mean **the permissioned release, now v2** — except where the statement is a permanent posture that holds for both (desktop-only, Manrope, no video/CAD, no Article lifecycle, no real-time co-editing). Release numbers `v2`→`v3` and `v1.5`→`v2.5` were renumbered across those documents on 2026-08-22; `v1` was deliberately **not** renumbered, because most occurrences remain true of the new v1 and a blind pass would have corrupted them.

## Why

Two blockers stalled epic breakdown, both rooted in a service that does not exist:

- The auth service is unbuilt, and nothing ships to production before it does.
- Reviewer assignment and Flag notification need other Members' Grants, which the token supplies only for the current actor (SPEC Open Question 4).

A single-user v1 removes both by removing the dependency. It also removes the draft-loss-on-token-expiry blocker (Open Question 3), the NAT Gateway pressure on the cost envelope (AD-23), and the alum-ceiling decision (Open Question 2) from the critical path.

**What v1 does not do:** validate the differentiator. SM-1 and SM-2 both measure a 40-person team. v1 is a technical de-risking release, not a product-market one — flat adoption numbers from it say nothing about the permission model.

## In scope for v1

Drawn from [`requirements.md`](requirements.md), with the permission clauses removed:

| FR | v1 form |
|---|---|
| FR-13 | Create Article with a unique title. **No Permission Level field** — the column exists and is always `everyone`. |
| FR-14 | Rich-text authoring: headings, paragraphs, bold/italic, lists, tables. Conflict detect-and-warn on save is **retained** — it protects the stale tab across two browser tabs, not two people. |
| FR-15 | Internal links, targets picked from existing Articles |
| FR-16 | Images inline, PDFs attached |
| FR-17 | Tagging, existing Tags suggested. **No top-level system Tag or overview-Article designation** — that exists to assemble the personalized Landing Page. |
| FR-18 | Immutable Revisions, author + timestamp + full ordered Section set |
| FR-19 | History. **No Role split** — list and diffs both available. |
| FR-20 | Rollback, appends a new Revision |
| FR-29 | Tag browsing |
| FR-30 | Random Article |
| FR-31 | Keyword full-text search over titles, body, Tags |
| FR-33 | Table of contents, three or more headings |
| FR-34 | Reader text size, persisted |

**Plus one v1-only surface:** a plain home page — recent Articles and the Tag list. Not FR-27 and not FR-28; those are personalization requirements and need affiliation. The v1 home page is scaffolding that FR-27 replaces.

## Deferred to v2

FR-1, FR-2, FR-3 (identity, affiliation, denial semantics) · FR-4, FR-5, FR-6 (Levels, Roles, Grants) · FR-7, FR-8 (classification, reclassification) · FR-9 (redaction) · FR-36 (plain-language access statement) · FR-21–FR-24 (Suggested Changes, Reviewer, reminder) · FR-25, FR-26 (Flags, triage) · FR-27, FR-28 (personalized and generic Landing Page) · FR-32 (permission-filtered results) · FR-35 (notifications).

Architecture decisions deferred with them: AD-2, AD-4, AD-5, AD-8, AD-9, AD-10's permission check, AD-16's security predicate, AD-17's level tag, AD-18, AD-22, and AD-23's JWKS path. The `audit_event` table and the `audit` module defer too — v1 has no auditable authorization events.

## The five seams — v1 MUST build these

These are cheap now and expensive-to-impossible later. **A v1 story that drops one of these is a defect, not a simplification.**

**S1 — Sections are first-class rows.** `sections` table: `article_id`, stable opaque `id`, server-owned position, `content`, and a `permission_level` column that v1 always writes as `everyone` and never reads. Not a markdown blob on the article.
*Why:* the blob model was tried and rejected — see `SOLUTION-DESIGN.md` §4. Converting later means rebuilding the editor, revisions, diff, rollback, and the search index at once. Binds AD-14.

**S2 — Repository methods take the actor first.** `findByTag(actor, tag)` from the first commit. In v1 the actor is the single user and the parameter changes no behaviour.
*Why:* retrofitting this touches every repository method and every call site simultaneously — the change most likely to miss one and leak. Binds AD-3.

**S3 — Search index rows are per Section, not per Article.** Level tagging defers; row grain does not.
*Why:* changing what an index row *means* forces query, snippet, and ranking logic to change together. Binds AD-17.

**S4 — Writes are per-Section operations applied to `head`; Revisions snapshot the full ordered Section set.** `update(id, content)`, `insert(content, after: id | start)`, `delete(id)`, `reorder([id, …])`. Never a whole document.
*Why:* also simply the right design for single-user undo and history. Binds AD-6, AD-15, AD-25.

**S5 — `author_id` on every Revision, and a `members` table with one row.**
*Why:* **not reversible.** Revisions written without an author cannot be backfilled — that attribution is gone permanently, and FR-18 plus UJ-4's entire climax depend on it. One column, one row.

## Open — decide before v1 deploys

**Deployment posture.** "Not a public wiki. No unauthenticated access to any surface, in any form" is a hard non-goal, and a single-user v1 has no authentication. It therefore **must not be deployed to a public URL as-is.**

*Working assumption until overridden:* v1 runs **local-only** — no AWS deployment, no CDK stack, no RDS. This matches the spine's existing posture (*"development runs entirely local. There is no dev RDS instance"*), removes the v1 infrastructure epic entirely, and defers AD-11, AD-20, AD-23, and AD-24 to v2 alongside auth.

The alternative — deploy behind a single shared password or HTTP basic auth — is a small addition if v1 needs to be reachable by others. Reversible either way; the seams above are unaffected.
