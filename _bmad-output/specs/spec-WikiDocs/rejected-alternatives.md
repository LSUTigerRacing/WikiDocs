# Rejected Alternatives

Options that were considered and turned down, recorded so they are not re-proposed as though new. Each carries the reason, because the reason is what tells a future reader whether the rejection still holds.

## Build vs. buy

**Confluence and Notion** were considered and rejected on three grounds: **cost**, **inability to shape the permissioning model** to the organization's needs, and **integration with future in-house apps** in the planned service network. The permission model is the load-bearing one — an ordered sensitivity scale crossed with a per-level role, letting a non-lead with deep expertise hold editing rights without promotion, is not something either product expresses.

## Content-trust mechanisms

The staleness problem — a 2019 spec read as current by a newcomer — was worked through explicitly and every mechanism was rejected for v1:

| Option | Disposition |
|---|---|
| Attribution + last-edited date only | Weak signal; a typo fix falsely refreshes a spec page |
| Explicit verification stamps + staleness banners | **Rejected** — ongoing human cost collides with engineer time being spent on the car |
| Applicability / car-year tagging | **Rejected** — deferred, may revisit |
| Author-expertise display (role + era) | **Rejected** — deferred, may revisit |

**Adopted instead:** trust-by-default with correction *by exception* via Flagging. Legacy-document staleness routes to the v2 GPT wrapper rather than being solved in the core product. Note the tension the wrapper inherits: imported content is machine-processed and was *not* authored by a fellow engineer in-product, which is the premise trust-by-default rests on.

## Orientation

**Guided onboarding reading lists** ("new to Brakes? read these five, in order") were the most direct attack on onboarding weight, and were rejected on **editorial cost** — they require per-subteam curation every year. Adopted instead: a curated Landing Page personalized by team plus browsable Tag hierarchy, since the latter falls nearly free out of the already-planned tagging feature.

## Interface

- **Colour-coded permission levels.** Rejected in favour of monochrome form differentiation — border weight, style, lock glyph — so the scale survives colour-vision differences and greyscale. Accepted cost: restriction creep is not visible at a glance and must be measured instead (see [`success-metrics.md`](success-metrics.md), SM-C2).
- **Editable Main Page.** The first landing draft carried a `Main Page | Edit` tab pair. Editable *and* per-team personalized do not compose, so the Landing Page became a system surface.
- **Destructive conflict resolution** ("keep mine" / "keep theirs"). Rejected — it discards another Member's work with nothing but a confirmation attached.
- **Dead controls.** A greyed-out Edit tab for `View`-only Members, rejected in favour of absence.
- **Wikipedia's tagline.** *"the free encyclopedia that anyone can edit"* was carried into the first draft and contradicts two non-goals. Replaced with **"Everything TigerRacing knows, in one place."**
- **References and footnotes.** Out for v1.

## Architecture

Full reasoning lives in the architecture spine's memlog; these are the ones most likely to be re-proposed.

- **AWS Amplify Gen 2.** Rejected — its hosting supports Next.js only up to 15, imposing a framework version ceiling for benefits a private, SSR-free app cannot use.
- **Next.js.** Dropped entirely in favour of a Vite + React SPA: the app is private so there is no SEO case, the client is forbidden from server-side data access, and identity is a browser-held token — so SSR added a network hop and a version ceiling for nothing.
- **Supabase.** Dropped in favour of AWS on the user's direction; the Pro tier is $25/month and the free tier pauses when idle.
- **Aurora Serverless v2.** Rejected — roughly 15 seconds to resume from idle, which defeats the quick-lookup journey outright.
- **Postgres row-level security.** Deferred rather than rejected: additive under the repository rule, but policy debugging in SQL suits this team poorly.
- **NAT Gateway.** Rejected as a default — $32.85/month alone breaks the cost envelope that justifies building rather than buying. Provisioned only by a deliberate decision that also revises the envelope.

## Adoption interventions — out of product scope

Concerns about wiki-style documentation failing in practice were raised and routed to **process** rather than product: a house guide on writing documentation (prompts like *"list the top 5 things that matter at tech inspection for ___"*) and documentation-writing workshops if quality proves poor. Badly written docs are the main failure mode, and a newcomer cannot tell *"I'm not ready for this"* from *"this is badly written"* — but rewriting them costs engineer time better spent on the car. The writing-prompt idea may eventually warrant a product hook (template scaffolding on Article creation); it is not one in v1.
