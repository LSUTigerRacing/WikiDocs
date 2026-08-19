# Input reconciliation — architecture spine

Checked each load-bearing input against `ARCHITECTURE-SPINE.md` for requirements the AD structure silently dropped.

## PRD (rev 2, 36 FRs) — landed

Capability map covers FR-1…FR-36. Spot-checked the ones most likely to fall through:

| Requirement | Where it lands | OK? |
|---|---|---|
| FR-3 uniform 404/403 incl. timing and payload size | AD-4 | ✓ |
| FR-9 redaction excluded from TOC, snippets, anchors | AD-2/AD-3 (query-level) | ⚠ see gaps |
| FR-16 media inherits article permission | AD-10 | ✓ |
| FR-18 immutable revisions | AD-6 | ✓ |
| FR-19 list at View, diffs at Edit | AD-3 (repository filtering) | ⚠ not named explicitly |
| FR-30 random article respects grants, no timing tell | AD-3, AD-4 | ✓ |
| FR-32 result counts must not reveal filtering | AD-4 | ✓ |
| FR-35 in-app notifications | module + AD-7 | ✓ |
| §5 authorization server-side | AD-1, AD-2 | ✓ |

## Gaps found

1. **No statement that v1 needs no background job infrastructure.** *(medium)*
   FR-24's three-day reminder reads like a scheduled job but is not — the *submitter* triggers it, and the interval is a UI gate on elapsed time. Same for FR-35 notifications, which are produced synchronously by the actions that cause them. The spine never says this, so a builder could reasonably introduce EventBridge plus a worker Lambda and a whole async dimension that nothing requires. **A dimension left silent is exactly the failure mode the gate warns about.**
   *Fix:* state it under Deferred — no scheduler, no queue, no worker in v1, and the condition under which that changes.

2. **FR-19's list/diff split is not called out as an AD.** *(medium)*
   It is *covered* by AD-3 in the sense that both go through actor-first repositories. But it is an unusual rule — two different Role floors on one surface — and it exists specifically to protect redaction. A builder implementing the History module could easily gate the whole surface at `Edit` and quietly drop UJ-4.
   *Fix:* either a dedicated AD or an explicit row in the conventions table.

3. **No cost envelope stated.** *(low)*
   Cost is the PRD's first build-vs-buy justification, and several architecture decisions were made specifically to protect it. The spine records none of it, so a future contributor could add RDS Proxy, provisioned concurrency, or a second environment without knowing a budget was ever a constraint.
   *Fix:* one line under Deferred or Conventions naming the target envelope.

4. **Rate limiting / abuse is unmentioned.** *(low)*
   Forty authenticated members behind an auth service is a low-risk surface, so this is legitimately deferrable — but it is currently *silent* rather than deferred.

## UX spines — correctly excluded

`DESIGN.md` tokens, the Deep Ink palette, Manrope, the permission-badge form scale, and the role-variable tab row are all presentation and are owned by the UX spines. The architecture spine should not restate them, and does not. Verified no conflict: nothing in the spine contradicts EXPERIENCE.md's behavioural rules.

One genuine boundary note: EXPERIENCE.md's accessibility floor ("permission never communicated by colour alone") is a UI rule with no architectural consequence. Correctly absent.

## Addendum — reconciled

The addendum's original stack (Supabase, Supabase Auth) is **superseded** by this spine. The addendum already carries the note that the auth boundary widened; it does not yet record that Supabase was dropped in favour of AWS.
*Fix:* update the addendum so upstream and spine do not silently diverge.
