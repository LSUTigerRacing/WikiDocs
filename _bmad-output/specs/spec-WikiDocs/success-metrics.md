# Success Metrics

The headline signal is in [`SPEC.md`](SPEC.md). This is the full set, with instruments — and with the counter-metrics that stop each primary from being satisfied the wrong way.

## Primary

**SM-1 — Unassisted orientation.** A new Member can identify what their subteam does and find at least one relevant Article without asking a senior member.
- **Instrument:** one question asked of every new member at the end of their first month — *"did you find what your subteam does through WikiDocs, or by asking someone?"*
- **Target:** more than half answer WikiDocs in the first cohort after launch.
- **Validates:** CAP-16 (FR-27, FR-28, FR-29), CAP-10 (FR-15).

**SM-2 — Displacement of the file stores.** Members reach for WikiDocs before the incumbent Google/Microsoft/Kenesto stores.
- **Instrument:** search query volume — does it sustain past the novelty period? — paired with the same cohort question asked at end of term.
- **Target:** WikiDocs is the stated default first stop for a majority of active members within one competition cycle.
- **Validates:** CAP-17 (FR-31, FR-32).

## Secondary

**SM-3 — Authoring friction.** Members do not report that writing a new Article is complicated.
- **Instrument:** absence of recurring complaints, paired with an activity floor — silence from an unused editor looks identical to silence from a good one.
- **Validates:** CAP-8, CAP-10, CAP-11.

**SM-4 — Subdivision coverage.** Every subdivision has at least one well-documented Article about a core component.
- **Target:** full coverage within one year of launch.
- **Validates:** CAP-8, CAP-4.

**SM-5 — Cross-generational accumulation.** Articles receive substantive edits from Members who did not author them, including alumni. This is the accumulation mechanism working rather than each generation starting fresh.
- **Instrument:** observational in v1 — one cycle of data is needed before a meaningful threshold can be set.
- **Validates:** CAP-13, CAP-14.

## Counter-metrics — do not optimize

**SM-C1 — Article count.** A rising number of Articles is not success if they are stubs. Counterbalances SM-4: subdivision coverage must not be satisfied by one-paragraph placeholders.

**SM-C2 — Restriction creep.** The share of Articles classified above `everyone` should stay low. If the permission model gets used defensively — everything marked `trusted` because it feels safer — the product becomes a locked cabinet and defeats SM-1 and SM-2 directly. **This counterbalances the entire permission feature**, which is also the product's differentiator, so it is the metric most worth watching.

*Known limitation:* the UX deliberately renders permission level monochrome (border weight, style, lock glyph) rather than colour-coded, which means restriction creep is **not visible at a glance** in the interface. SM-C2 has to be measured, not noticed.

**SM-C3 — Edit volume.** Frequent edits are not inherently good; churn on the same passage may indicate a disagreement that Flags and Suggested Changes are failing to resolve. Counterbalances SM-5.
