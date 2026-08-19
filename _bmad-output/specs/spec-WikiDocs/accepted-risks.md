# Accepted Risks

Deliberate costs, each with the reasoning that made it acceptable and the condition that should reopen it. These are not open questions — they were decided.

## Product

**Mobile deferred.** The highest-frequency journey is plausibly a spec lookup mid-task, which naturally happens on a phone at the car. v1 forces a walk to a laptop — friction sitting directly on top of SM-2. *Reopen if adoption stalls; this is the first thing to re-examine.*

**Trust-by-default may age badly.** The product ships no staleness signal at all. The accepted failure mode is a Member reading a spec written for a car that no longer exists and treating it as current — with *more* confidence than before, because it now comes from the official system. Routing this to the v2 GPT wrapper covers imported legacy content but **not** content that goes stale inside WikiDocs after launch. Relatedly, **author-expertise verification — named as part of the incumbent pain — is not solved in v1** beyond Revision attribution, which shows *who* wrote something but says nothing about their standing.

**Articles accumulate with no way to retire them.** With no delete, archive, supersede, or merge, obsolete Articles and duplicate coverage of the same component build up with no remedy. This is structurally the same failure that produced the current file mess, relocated inside a better system. Bounded for now by small corpus size and by editing in place usually being the right answer — but it becomes real as the wiki ages, and it is the most likely v2 addition.

**In-app-only notification is weakest where it is needed most.** It reaches a Member who visits WikiDocs and nobody else — which is exactly wrong for an alum with no daily reason to open it. Email is the obvious escalation; see [`SPEC.md`](SPEC.md) Open Question 15.

## Security and permissions

**Article title uniqueness is an enumeration oracle.** Titles are globally unique with collisions reported before creation, so any Member with create rights can probe titles and learn which `secret` Articles exist. This **contradicts FR-3's invisibility rule** and was accepted deliberately: every actor is a vetted team member, and the leak is a title rather than content. The alternative — scoping uniqueness to the actor's visible set — was considered and rejected as producing a wiki where two Members disagree about what exists. *Reopen if WikiDocs ever admits a less-trusted tier.*

**Grant revocation lags up to one hour.** Access tokens live one hour; a departed Member retains prior access, including `trusted` and `secret` reads, until theirs expires. There is no kill switch. The tolerance is stated rather than assumed, which is the point — the alternative was an unbounded and unexamined staleness window. *A targeted freshness check scoped to `secret` is the obvious mitigation and is undecided.*

## Operational

**Cold starts of roughly 1–3 seconds** land on the first request after each idle period, several times a day — disproportionately on the quick-lookup journey that can least afford it. Accepted in exchange for near-zero idle cost, which is the build-vs-buy justification. The exit, if it proves intolerable, is a container platform and it changes no module structure.

**The 12-month AWS Free Tier no longer applies** to accounts created after 2025-07-15; new accounts get a six-month plan plus credits. The steady-state bill, not a free year, is the real number the ~$40/month envelope is measured against.

## Closed since the PRD

**Redaction bypass via history — no longer a risk.** The PRD accepted that Section redaction was read-only while Revision history was article-level, so an `Edit`-level Member reading diffs would see redacted content. Under AD-14 a Section is a first-class row and diffs are filtered by Section level like any other read, so a Member with `Edit` at `everyone` never receives a `secret` Section to render, diff, or roll back. The FR-19 list-at-`View` / diffs-at-`Edit` split is retained on its own merits, not as this mitigation.
