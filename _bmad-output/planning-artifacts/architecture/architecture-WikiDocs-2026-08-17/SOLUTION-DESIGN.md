---
title: WikiDocs — Solution Design
status: draft
updated: 2026-08-18
audience: New contributors, and anyone reviewing the design
companion: ./ARCHITECTURE-SPINE.md
---

# WikiDocs — Solution Design

*This document explains **why** WikiDocs is built the way it is. The [architecture spine](./ARCHITECTURE-SPINE.md) is the contract — terse, enforceable, and authoritative. This is the narrative around it: what the system is, which alternatives were weighed, and what we knowingly accepted. If the two disagree, the spine wins.*

---

## 1. What this is

TigerRacing has run for fourteen years and loses roughly a quarter of its people every year. Documentation from every one of those years exists — onboarding notes, maintenance procedures, hard-won details about cars that no longer exist — spread across three disconnected file stores with no naming convention and no way to judge whether the author knew what they were talking about.

WikiDocs replaces that pile with persistent, editable article pages. The same unit of knowledge stays at the same address across generations.

What makes it different from Confluence or Notion is the **permission model**: content carries an ordered sensitivity level, and each member holds a role at each level. That lets the team keep genuinely sensitive material restricted while leaving the bulk of its knowledge open — and lets a non-lead member with deep expertise hold editing rights without being promoted.

**That model is also the single hardest engineering requirement in the product**, and most of this document is about it.

---

## 2. The shape

```mermaid
graph TD
  B["Browser — React SPA"] --> CF["CloudFront"]
  CF --> S3S[("S3 — static bundle")]
  B -->|"bearer token"| G["API Gateway"]
  G --> L["NestJS on Lambda"]
  L --> R[("RDS PostgreSQL")]
  L -->|"presigned URL"| M[("S3 — media, private")]
  B -.->|"presigned URL only"| M
  L -->|"JWKS, cached"| A["Auth service — external"]
```

Four moving parts:

- **A static React app.** Plain files on S3, served through CloudFront. No server rendering.
- **A NestJS API on Lambda.** All domain logic, all data access, all permission enforcement.
- **PostgreSQL on RDS.** One small instance.
- **S3 for media**, private, reachable only through short-lived presigned URLs.

Authentication is **not here**. A separate auth service — which does not exist yet — owns accounts, login, and permission assignment. WikiDocs consumes an identity and enforces it.

---

## 3. Why the permission model shapes everything

The requirement sounds simple: *don't show people content they lack permission for.* It is not simple, because there are many ways to reveal something.

An article body is the obvious one. But a search result, a tag listing, a table of contents entry, a media URL, a revision timestamp, a notification, an error message, a result count, even the **gaps in a numbering sequence** all reveal information. A wiki that blocks the article page and leaks the title through search has not protected anything.

So the enforcement is layered, and each layer covers what the others structurally cannot:

| Layer | Answers | Catches |
|---|---|---|
| **Guard** (controller) | May you invoke this route? | Direct access to a forbidden article |
| **Repository signature** | Which rows may you see? | Leaks through search, tags, random, landing |
| **Exception filter** | What does a denial look like? | Inconsistent errors that reveal existence |

**Guards alone are not enough, and that is structural rather than a preference.** A guard runs *before* the query. Asked for `GET /articles?tag=brakes`, it correctly answers "yes, you may browse tags" — and then the query returns fourteen rows, one of which is `secret`. The guard was right; the leak happened after it.

The fix is a rule about function signatures. **Every repository method takes the actor as its first parameter**:

```ts
articlesRepo.findByTag(actor, 'brakes')   // the only signature that exists
```

There is no `findByTag(tag)` to call by accident. A developer who forgets permissions cannot get the code to compile — which is a much better guarantee than a developer who remembers.

---

## 4. The decision that reshaped the design

Early drafts stored an article as one blob of text, with redacted sections tracked separately. An adversarial review found that this fails in four places at once — the renderer, the table of contents, search snippets, and diffs each had to re-implement the same filter, and any one of them forgetting is a leak. Worse, renaming a heading silently detached its redaction, **failing open**.

The fix was to change the data model:

> **A Section is a row, with its own permission level.**

Once sections are rows, redaction stops being a special case and becomes **ordinary row filtering** — which the repository rule already enforces:

| Surface | How redaction works now |
|---|---|
| Rendering | The repository never returns the row |
| Table of contents | Derived from returned sections, so the heading is *structurally absent* |
| Search | Index per section, filtered at query time — the text is not matchable |
| Diffs | Per-section, so a below-level editor never receives it |

One modelling decision closed three separate security holes using machinery already in place. **It is the most important call in the architecture**, and everything else in the spine bends around it.

It also introduced a bug worth knowing about, because it shows how subtle this area is. If an editor only *receives* the sections they can see, then saving the article writes back only those sections — **silently destroying every `secret` section in it**. That is a data-loss path on the most common permission shape on the team.

The first fix was a rule: *carry withheld sections forward*. A later review round found that rule was itself broken — it carried forward from the revision the editor was *opened* against, which meant a concurrent edit to a hidden section got silently reverted instead. The same bug in a new costume.

**What actually fixed it was changing what a save is.** A write no longer submits a document; it submits **operations** — *update this section, insert after that one, delete this one* — against stable section IDs, applied to the current state:

```
update(id-A, "…")            not:   PUT /articles/42 { sections: [...] }
insert(after: id-A, "…")
reorder([id-C, id-A])
```

A section nobody touched is simply absent from the request, so the server never writes it. The `secret` section survives **because nothing referred to it** — not because a rule said to protect it. That is the difference between a guarantee and a reminder, and it is worth internalizing: the rules in this system that hold up are the ones where the wrong thing is impossible to express, not the ones where it is forbidden.

The same move fixed reordering. The client never receives a position number at all — only a sequence of IDs — so there is no gap to reveal where hidden sections sit, and nothing to renumber.

---

## 5. Alternatives weighed

### Frontend: why not Next.js?

The original plan was Next.js, and it was dropped. Every benefit it offers turned out not to apply:

- **SEO** — irrelevant; every page requires authentication.
- **Server components fetching data** — forbidden; the client is not allowed to touch the database.
- **Server rendering** — weakened, because identity is a browser-held token, so the server cannot personalize without extra machinery.

What remained was **browser → Next server → API → database**, where a static app gives **browser → API → database**. It also capped us at Next.js 15, because AWS Amplify Hosting does not yet support 16.

A static React bundle is cheaper, simpler, has no framework version ceiling, and loses only a little first-paint speed on a cold cache.

### Hosting: why AWS, and why Lambda?

AWS was a standing preference. Within it:

- **Aurora Serverless v2** scales to zero, which sounds ideal for a team that uses this in bursts — but resuming takes ~15 seconds, landing squarely on the journey where someone wants one number quickly. Rejected.
- **Supabase**, the original plan, costs *more* than the AWS path at $25/mo once past its free tier, and its free tier pauses when idle.
- **Lambda vs. always-warm container.** Lambda is close to free at this traffic; the cost is 1–3 seconds for the first request after each quiet period, several times a day. Chosen deliberately with that trade understood. App Runner (~$15/mo, always warm) remains the exit if it grates.

### Database: PostgreSQL 17, not 18

RDS offers PostgreSQL 18 only on large instance classes — none of them the small burstable instance this runs on. A useful consequence: native `uuidv7()` is an 18 feature, so IDs are generated in application code instead.

---

## 6. What we knowingly accepted

Every one of these is a real cost, chosen with the alternative in view.

**Article titles are globally unique, which leaks their existence.** Anyone able to create an article can probe titles and be told which are taken — including `secret` ones. This contradicts the invisibility rule elsewhere in the design. It was accepted because every user is a vetted team member and the leak is a *title*, not content. It would not survive a less-trusted audience.

**Permission revocation takes up to an hour.** Access tokens live an hour and are not revocable mid-life. A departed member keeps their access until expiry. There is no kill switch.

**Cold starts of 1–3 seconds**, several times a day, landing disproportionately on someone doing a quick lookup.

**The auth service does not exist.** This is the largest risk in the project. Mitigated by fixing the token contract now and building a local issuer that mints correctly-shaped tokens, so WikiDocs is fully buildable and testable before auth exists — going live is a configuration change. But nothing ships until auth does.

---

## 7. Where to add things

The API is split into modules that each own an entity:

```text
apps/api/src/modules/
  articles/       # owns Article + Section, exports the security predicates
  revisions/      # history, diffs, rollback
  tags/           # tagging and landing-page assembly
  flags/          # reader-raised corrections
  review/         # suggested changes and approvals
  notifications/  # in-app messages
  media/          # S3 presigning
```

Each is `controller → service → repository`. Adding a feature usually means adding to one of these, and:

1. **The repository method takes the actor first.** No exceptions.
2. **If you need to see articles from another module**, compose the exported predicate — do not write your own. There is exactly one expression of "which articles may this actor see," and one for sections.
3. **Filter in SQL, before pagination.** Filtering a fetched page leaks the hidden count through short pages.
4. **Do not cache anything shaped by permissions** across actors.
5. **Do not log content.** Logs are an unmonitored bypass.

If a change makes you want to break one of these, that is a signal to revisit the spine deliberately — not to make an exception locally.

---

## 8. Open questions

These are unresolved, and listed so nobody assumes they were decided:

1. **The auth service's design**, and when it gets built.
2. **Whether `secret` content deserves a faster revocation path** than the one-hour default.
3. **Draft loss on token expiry** — the refresh must be silent and must not discard an in-progress edit.
4. **Revision-list metadata on redacted edits** — an edit touching only a hidden section still produces a visible list entry, telling a reader that *something* changed.
5. **Notification recipients** — deciding who should be notified requires knowing other members' permissions, which the token model supplies only for the current user.

---

*Full detail, including all 24 architecture decisions with their enforcement rules, lives in the [architecture spine](./ARCHITECTURE-SPINE.md). The reasoning behind each is in `.memlog.md`; the reviews that found the holes are in `reviews/`.*
