# Spine Review — Technology Currency

**Reviewed:** `ARCHITECTURE-SPINE.md` + `.memlog.md`
**Review date:** 2026-08-18
**Method:** independent live-web verification against primary sources (npm registry dist-tags, AWS service documentation, Node.js release schedule, nextjs.org, nestjs GitHub). Nothing below was accepted on the spine's or memlog's word.

## Overall verdict

The version *numbers* in the Stack table are real and, taken individually, current — the author did genuinely check npm — but the spine commits to two platform choices that live verification contradicts or supersedes: **AWS Amplify Hosting does not support Next.js 16 (documented ceiling is Next.js 15), and Node.js 22 has been in maintenance since October 2025 with Node.js 24 the active LTS that AWS Lambda has supported since November 2025** — so the stack as written cannot deploy as specified and bakes in a forced runtime migration inside its first year.

## Claim-by-claim

| Claim | Verified? | Finding |
| --- | --- | --- |
| Next.js `16.3.x` is current stable | Yes | Correct. `latest` dist-tag = **16.3.1**, published **2026-08-13** — five days old at review. No 16.4 line exists. The version claim is sound; the *pairing* with Amplify is not (see below). |
| NestJS `11.2.x` is current | Yes | Correct. `@nestjs/core` `latest` = **11.2.1**. Memlog's "published 2026-08-14" is consistent with the registry. |
| Drizzle ORM `0.45.x` is the stable line | Yes | Correct as to `latest` = **0.45.2**. But the *rationale* is stale — see below. |
| Memlog: "Drizzle 1.0.0-**beta.22** in beta" (verified 2026-08-17) | **No — wrong** | The `rc` dist-tag is **1.0.0-rc.4**, with `rc.5` build tags published. Drizzle 1.0 is at **release candidate**, not beta. A one-day-old "web-verified" entry cannot have been two release stages behind; this reads as recalled, not checked. |
| PostgreSQL `16.x` on RDS | Partly | Real and supported — RDS end of standard support for PG 16 is **28 Feb 2029**, current minor **16.14** (May 2026). But RDS now ships **PostgreSQL 17 and 18** (18.4, released 14 May 2026). PG 16 is two majors behind for a greenfield build. |
| RDS `db.t4g.micro` is real and available for PostgreSQL | Yes | Confirmed. 2 vCPU / 1 GiB. Memlog's **$0.016/hr ≈ $11.68/mo** (us-east-1, single-AZ, compute only) matches published pricing. |
| Node.js **22 LTS** is the right LTS choice | **No — superseded** | Node 22 ("Jod") entered **Maintenance on 2025-10-21**, EOL **2027-04-30**. Node 24 ("Krypton") has been **Active LTS since 2025-10-28**. For a project starting August 2026, 24 is the correct LTS. |
| AWS Lambda supports Node 22 | Yes | `nodejs22.x` is supported — but **deprecation date 30 Apr 2027**, block-create 1 Jun 2027. `nodejs24.x` is GA (since Nov 2025) with deprecation **30 Apr 2028**. `nodejs26.x` is in public preview, GA targeted **Nov 2026**. |
| AWS Amplify Hosting **Gen 2** exists and is current | Yes | Service and naming both current; `docs.amplify.aws` is still titled "AWS Amplify Gen 2 Documentation". Per-branch preview environments confirmed in AWS docs. |
| Amplify Hosting supports **Next.js 16** | **No — wrong** | AWS docs, live today: *"You can deploy apps built with Next.js versions up through Next.js 15"* and *"Amplify Hosting compute fully manages server-side rendering (SSR) for apps built with Next.js versions 12 through 15."* Next.js 16 is not supported. |
| Amplify supports Node 22 for the frontend build/runtime | Yes | AWS docs: supported runtimes are **Node.js 20, 22, and 24**. (Node 14/16/18 dropped.) |
| Lambda + API Gateway supports the described setup | Yes | Standard and current. Reserved concurrency (AD-11), esbuild-bundled Node handlers, HTTP/REST API front — all real and supported. No currency problem. |
| S3 private bucket + presigned URLs (AD-10) | Yes | Block Public Access + short-lived presigned URLs is current, supported, and unchanged. |
| esbuild "current" | Yes | `latest` = **0.28.2**, actively released. Still pre-1.0 — worth stating a pinned range rather than "current". |
| NestJS **v12 ships early Q3 2026** | **No — already slipped** | The tracking PR (nestjs/nest #16391) is titled *"v12.0.0 major release (approx. Q3 2026)"* and is still a **draft**. npm `next` dist-tag = **12.0.0-alpha.5**. It is 18 Aug 2026 — mid-Q3 — and v12 is in alpha. "Early Q3" is factually past. |
| NestJS 12 breaking changes = "CommonJS→ESM migration and toolchain swap" | Partly | ESM ✅, Vitest replaces Jest ✅, oxlint replaces ESLint ✅ — all confirmed. **Incomplete**: v12 also swaps **Webpack → Rspack** and introduces **Standard Schema validation in route decorators** (Zod/Valibot/ArkType) as the successor to class-validator. |
| Bind NestJS 11.x now, treat 12 as planned migration | Yes | Sound conclusion, arrived at via a wrong date. Still the right call. |
| Aurora Serverless v2 scale-to-zero resume ≈ **15 s** | Yes | Confirmed, and **worse than stated**: resume can exceed **30 s** after 24+ hours paused. Strengthens the rejection for UJ-2. |
| Aurora Serverless v2 `$0.12/ACU-hr`; 0.5 ACU ≈ `$43.80/mo` | Yes (arithmetic) | 0.5 × 0.12 × 730 = $43.80 ✅. Internally inconsistent with the same memlog's "min 0 ACU (scale-to-zero) since Nov 2024" — a 0.5 ACU floor and a 0 ACU floor cannot both be the premise. Moot: Aurora was rejected. |
| Aurora PostgreSQL added to Free Tier March 2026, "specifics not published" | Half wrong | Announcement date ✅ (**25 Mar 2026**). But the specifics **are** published: Free plan gives up to **4 ACU and 1 GiB storage per cluster**. The "cannot be relied on without confirming in-console" caveat is now obsolete. |
| AWS Free Tier: 750 hr/mo db.t4g.micro + 20 GB storage + 20 GB backups **for 12 months**, plus $100 + $100 credits | **No — wrong / conflated** | The 12-month free tier was **discontinued for accounts created on or after 15 July 2025**. New accounts get a **6-month Free plan** with **$100 credits (up to $200 with onboarding)**, after which the account auto-closes. The 750-hour/12-month RDS benefit applies only to legacy (pre-15-Jul-2025) accounts. The memlog stitches legacy terms onto the new credit model. |
| RDS Proxy would cost ~`$27/mo` | **No — overstated** | RDS Proxy is **$0.015/vCPU-hr, minimum 2 vCPU**. For db.t4g.micro: 2 × $0.015 × 730 ≈ **$21.90/mo**, not $27. |
| Lambda costs `$0–3/mo` at this workload | Could not verify | Plausible at 70–300 page views/day given the always-free 1M requests + 400k GB-s (retained under the new free tier), but no primary confirmation of the exact figure. Workload-dependent. |
| Any cost figure **in the spine** | N/A | **The spine states no cost figures at all.** Every dollar amount lives only in `.memlog.md`. |
| RDS automated snapshots, 7-day retention | Could not verify | 7 days is the RDS console default; not independently confirmed this session. Low risk. |

## Findings

### CRITICAL — Amplify Hosting does not support Next.js 16; the Stack table contradicts itself

Two adjacent rows of the Stack table are mutually incompatible. AWS's live documentation states the ceiling explicitly: *"You can deploy apps built with Next.js versions up through Next.js 15"* and *"…fully manages server-side rendering (SSR) for apps built with Next.js versions 12 through 15."* The Amplify tracker for Next.js 16 support (aws-amplify #14600, opened 23 Oct 2025) records that Next.js 16 is officially **not** supported.

The escape route exists but has not landed. Next.js **16.2** shipped a stable **Adapter API** (announced 25 Mar 2026), co-designed with OpenNext, Netlify, Cloudflare, **AWS Amplify**, and Google Cloud. As of that announcement, adapters for *"Netlify, Cloudflare, and AWS through OpenNext are in active development, with expected releases later this year."* No shipped AWS/Amplify adapter as of 18 Aug 2026.

The memlog's Amplify verification entry only checked that *"Amplify Gen 2 is the recommended starting point for a Next.js MVP on AWS"* — a generic claim. It never checked the specific pairing the spine commits to. This is precisely the failure mode this review exists to catch: a true general statement standing in for an unchecked specific one.

Compounding: Amplify Hosting compute's documented unsupported features include **Next.js streaming**, **on-demand ISR**, **Edge middleware**, and running middleware on static assets. A Next.js 16 App Router wiki with per-actor rendering (AD-5) will touch streaming.

Resolution options, in order of least disruption: (a) bind **Next.js 15.x** and keep Amplify; (b) keep Next.js 16 and move the frontend to **SST v3 + OpenNext**, already documented in the spine's *Deferred* section as the migration path; (c) hold Next.js 16 pending the AWS adapter, accepting an unbounded schedule dependency. Option (c) is not a plan.

### HIGH — Node.js 22 is the wrong LTS for a project starting August 2026

Node 22 has been in **Maintenance** since 2025-10-21 (EOL 2027-04-30). **Node 24 has been Active LTS since 2025-10-28**, AWS Lambda has offered `nodejs24.x` since November 2025, and Amplify Hosting supports Node 20/22/24. Lambda's `nodejs22.x` deprecates **30 Apr 2027** — roughly eight months after this project would plausibly go live — with function-create blocked 1 Jun 2027 and function-update blocked 1 Jul 2027.

Binding Node 22 therefore schedules a mandatory runtime migration into the first year of a system whose own memlog cites *annual team turnover* as a design constraint. **Bind `nodejs24.x`.** One caveat to carry into the build: the Lambda Node 24 runtime **drops callback-based handlers** — async/await only. That is a non-issue for a NestJS/serverless-express adapter, but must be stated.

### HIGH — The free-tier claim underpinning the cost argument is wrong

The memlog explicitly names cost as load-bearing: *"the PRD's first build-vs-buy rationale is cost… Infrastructure choice must keep monthly spend near-trivial or the product's own justification erodes."* The entry that answers that concern asserts a **12-month** free tier covering 750 hr/mo of db.t4g.micro plus 20 GB storage and 20 GB backups, *alongside* the $100/$100 credit model.

Those are two different, mutually exclusive free tiers. AWS replaced the 12-month free tier on **15 July 2025**; accounts created on or after that date get a **6-month Free plan** with $100 credits (up to $200 via onboarding), after which the account is closed unless upgraded to Paid. Greenfield project, presumably new account: the runway is **6 months of credits, not 12 months of free RDS**.

Corrected steady-state estimate: RDS db.t4g.micro ≈ **$11.68/mo** compute + gp3 storage + S3 + Lambda + Amplify build minutes and hosting. Still modest, but the cost tension the memlog raised was never actually resolved — it was resolved against a benefit that no longer exists. Re-run the build-vs-buy arithmetic before treating it as settled.

### MEDIUM — PostgreSQL 16 is two majors behind on a greenfield build

RDS supports **PostgreSQL 17 (17.10)** and **18 (18.4, 14 May 2026)**. PG 16 is supported through **28 Feb 2029**, so nothing breaks — but choosing a 2023 major for a system started in 2026 forgoes three years of improvements and shortens the runway before the next forced major upgrade. The consistency convention *"local Postgres major version pinned to match RDS"* (which is good) makes the choice cheap to change **now** and progressively more expensive later. Recommend **PostgreSQL 18.x**, or 17.x if a dependency demands conservatism.

### MEDIUM — The NestJS 12 timing claim is already false, and the breaking-change list is incomplete

*"Ships early Q3 2026"* was wrong when written and is demonstrably wrong today: it is mid-Q3, the release PR is still a **draft**, and npm carries **12.0.0-alpha.5** on the `next` tag. Restate as *"approx. Q3 2026, currently alpha, timing unconfirmed."*

The breaking-change list omits two items the spine will feel:
- **Webpack → Rspack** for bundling. Does not conflict with the spine's esbuild choice (AD/Stack: the API is bundled with esbuild directly, not via Nest CLI) but should be noted so the migration is not surprised by it.
- **Standard Schema validation in route decorators** (`@Body`, `@Query`, `@Param`) with Zod/Valibot/ArkType as alternatives to class-validator. The spine assigns *"DTO validation"* to the controller layer and `packages/contracts/` holds shared DTOs — so the v12 migration touches the spine's own layering table, not just the toolchain. Say so.

The *conclusion* (bind 11.x, plan for 12) remains correct.

### MEDIUM — Drizzle 1.0 is at release candidate, not beta

The memlog's 2026-08-17 "web-verified" entry records `1.0.0-beta.22`. The registry today carries `rc` = **1.0.0-rc.4**, with `rc.5` build tags published. A release cannot travel from beta.22 to rc.4+ in twenty-four hours, so this entry was not verified on the date claimed.

Binding 0.45.x is still the defensible call — `latest` is 0.45.2 and 1.0 is not GA — but the spine should record the accurate reason (*"1.0 is in RC; re-evaluate at GA, which is plausibly within this project's build window"*) rather than a reason implying 1.0 is distant. Add an explicit re-evaluation trigger.

### LOW — RDS Proxy cost overstated by ~25%

Stated ~$27/mo; actual **$0.015/vCPU-hr × 2 vCPU minimum × 730 ≈ $21.90/mo**. Does not change the decision (Proxy is correctly deferred at 1–3 concurrent environments), but the number is quoted as fact in the memlog and would propagate.

### LOW — Aurora entries are internally inconsistent and partly obsolete

Two issues, both moot for the decision (Aurora was rejected on the 15 s resume, which **is** confirmed — and is worse than stated, exceeding 30 s after 24+ hours idle):
- The memlog asserts min-0-ACU scale-to-zero *and* prices a 0.5 ACU floor at $43.80/mo. Only one can be the premise.
- *"the announcement does not publish ACU/duration/storage specifics"* is no longer true: the Aurora PostgreSQL Free Tier (announced 25 Mar 2026) publishes **up to 4 ACU and 1 GiB storage per cluster** on the Free plan.

### LOW — esbuild is pinned to "current"

esbuild `latest` is **0.28.2** and still pre-1.0, where minor bumps can carry behavioural change. AD-12 and the memlog make bundling load-bearing (*"roughly the difference between a 1s and 3s cold start"*). A load-bearing dependency should carry a pinned range, not the word "current".

### INFO — No cost figure survives into the spine

Every dollar amount lives in `.memlog.md`; `ARCHITECTURE-SPINE.md` states none. The memlog frames cost as constraining the product's own build-vs-buy justification, yet the spine — the artifact everything downstream is built from — carries no cost invariant, no budget ceiling, and no trigger for revisiting the platform if spend rises. If cost is genuinely load-bearing, it belongs in the spine as a stated bound.

## Verification ledger

**Verified correct (primary source):** Next.js 16.3.1 current and 5 days old · NestJS 11.2.1 current · Drizzle `latest` 0.45.2 · esbuild 0.28.2 · PostgreSQL 16 supported on RDS to Feb 2029 · db.t4g.micro real, available for Postgres, $0.016/hr · Lambda supports `nodejs22.x` · Amplify Hosting Gen 2 exists, current naming, supports Node 20/22/24 · Lambda + API Gateway + reserved concurrency · S3 Block Public Access + presigned URLs · Aurora Serverless v2 ~15 s resume · NestJS 12 ESM/Vitest/oxlint changes · Aurora PostgreSQL Free Tier March 2026.

**Verified wrong:** Amplify supports Next.js 16 · Node 22 is the current LTS choice · 12-month AWS free tier for new accounts · Drizzle 1.0 is in beta · NestJS 12 ships early Q3 2026 · RDS Proxy ≈ $27/mo · Aurora free-tier specifics unpublished.

**Could not verify:** Lambda $0–3/mo projection (workload-dependent, no primary source) · RDS 7-day snapshot retention (console default, not confirmed) · whether a Next.js 16 build *fails* on Amplify versus merely being undocumented and unsupported — AWS states non-support, not incompatibility, so an empirical spike would be worth an hour before choosing between the resolution options above.

## Sources

- [Next.js releases (GitHub API)](https://api.github.com/repos/vercel/next.js/releases)
- [npm registry dist-tags — next / @nestjs/core / drizzle-orm / esbuild](https://registry.npmjs.org/-/package/next/dist-tags)
- [AWS Lambda runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)
- [Node.js 24 runtime now available in AWS Lambda](https://aws.amazon.com/blogs/compute/node-js-24-runtime-now-available-in-aws-lambda)
- [Node.js release schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json)
- [Amplify support for Next.js](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html)
- [Deploying SSR applications with Amplify Hosting](https://docs.aws.amazon.com/amplify/latest/userguide/server-side-rendering-amplify.html)
- [Amplify SSR supported features](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html)
- [NextJS 16 Support · aws-amplify/amplify-js #14600](https://github.com/aws-amplify/amplify-js/issues/14600)
- [Next.js Across Platforms: Adapters, OpenNext, and Our Commitments](https://nextjs.org/blog/nextjs-across-platforms)
- [RDS for PostgreSQL release calendars](https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html)
- [release: v12.0.0 major release (approx. Q3 2026) · nestjs/nest #16391](https://github.com/nestjs/nest/pull/16391)
- [NestJS v12 Roadmap — InfoQ](https://www.infoq.com/news/2026/04/nestjs-12-roadmap-esm/)
- [AWS Free Tier now offers $200 in credits and 6-month free plan](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan/)
- [Amazon Aurora PostgreSQL now available with the AWS Free Tier](https://aws.amazon.com/about-aws/whats-new/2026/03/amazon-aurora-postgresql-aws-free-tier)
- [Scaling to zero ACUs with automatic pause and resume for Aurora Serverless](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2-auto-pause.html)
- [Amazon RDS for PostgreSQL pricing](https://aws.amazon.com/rds/postgresql/pricing/)
