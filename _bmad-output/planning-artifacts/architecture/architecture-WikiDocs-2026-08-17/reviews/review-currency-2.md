# Spine Review — Technology Currency (Pass 2)

**Reviewed:** `ARCHITECTURE-SPINE.md` (updated 2026-08-18), against `reviews/review-currency.md` (pass 1)
**Review date:** 2026-08-18
**Method:** independent live verification. npm registry dist-tags and publish timestamps pulled directly from `registry.npmjs.org`; AWS instance-class, runtime, and version-calendar facts pulled from `docs.aws.amazon.com`; AWS prices pulled from the **AWS Price List API** (`pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/us-east-1/index.json`, retrieved 2026-08-18, `Last-Modified: 2026-08-18T00:15:01Z`) and public pricing pages; NestJS release state pulled from the GitHub API. Nothing below was accepted on the spine's word or on pass 1's word.

## Overall verdict

**The rewritten stack is materially better than the one pass 1 reviewed, and most of it now verifies clean.** Next.js/Amplify is gone, Node is correctly at 24, and — a result pass 1 got backwards — **PostgreSQL 17 is not a conservative compromise, it is the ceiling: RDS does not offer PostgreSQL 18 on any burstable instance class, so `db.t4g.micro` cannot run 18 at all.** Three things are now wrong or stale: **Vite 7.x is a major behind (Vite 8 has been stable since 12 March 2026, current 8.2.1)**; the **NestJS 12 release PR is no longer "in draft" — it was merged to `master` on 14 August 2026**, four days before this review, which turns a distant migration into an imminent one; and the **$40/month cost envelope, while arithmetically plausible for the components the spine lists, omits the VPC egress path that AD-8 requires — a NAT Gateway is $32.85/month on its own and would consume 82% of the stated envelope.**

---

## Claim-by-claim

| # | Spine claim | Verdict | Finding |
| --- | --- | --- | --- |
| 1 | React `19.x` | **Verified correct** | npm `latest` = **19.2.8**, published **2026-07-21**. `next` = `19.3.0-canary-…`; no React 20 line exists. `react-dom` `latest` = 19.2.8, matched. "19.x" is the current stable line. |
| 2 | Vite `7.x` | **WRONG — a major behind** | npm `latest` = **8.2.1** (published 2026-08-06). Vite **7.3.6** sits on the `previous` dist-tag (last published 2026-06-25). Vite 8.0 shipped stable **12 March 2026**, replacing the esbuild+Rollup dual-bundler with **Rolldown** as a single Rust bundler. Node requirement is unchanged (`^20.19.0 \|\| >=22.12.0`), so Node 24 is fine. |
| 3 | NestJS `11.2.x` | **Verified correct** | `@nestjs/core` `latest` = **11.2.1**, published **2026-08-14T17:54Z**. `engines.node` = `">= 20"`, so Node 24 is in range. |
| 3b | NestJS 12 "still `12.0.0-alpha.5` with the release PR **in draft**" | **Half wrong — the draft claim is stale** | The version half is right: npm `next` = **12.0.0-alpha.5** (2026-05-25); no 12.x beyond alpha.5 has ever been published; no 12.0.0 GA. The draft half is **wrong**: `nestjs/nest#16391` (*"release: v12.0.0 major release (approx. Q3 2026)"*, 219 commits / 1,770 files, head branch `v12.0.0`) is **`state: closed`, `draft: false`, `merged_at: 2026-08-14T17:57:59Z`** — merged into `master` three minutes after 11.2.1 was cut. |
| 4 | Drizzle ORM `0.45.x`, "1.0 in release-candidate; do not adopt yet" | **Verified correct** | `latest` = **0.45.2** (published 2026-03-27). `rc` = **1.0.0-rc.4** (2026-06-27), with `rc.5` build tags published as recently as **2026-08-12**. `drizzle-kit` mirrors this exactly (`latest` 0.31.10, `rc` 1.0.0-rc.4). RC, not beta, not GA — the spine states this accurately. Pass 1's correction was absorbed. |
| 5 | PostgreSQL `17.x` on RDS `db.t4g.micro` | **Verified correct — and 17 is forced, not chosen** | RDS release calendar: PG 17 released **14 Nov 2024**, RDS end of standard support **28 Feb 2030**; current minors 17.10 (14 May 2026) / 17.9 / 17.7. Instance-class support table, `db.t4g` block: *"All PostgreSQL 17, 16, 15, 14, and 13 versions; and 12.7 and higher 12 versions."* **PostgreSQL 18 is absent from every burstable class.** See finding below. |
| 6a | Node.js `24.x` is **Active LTS** | **Verified correct — with a two-month shelf life** | `nodejs/Release/schedule.json`: v24 `lts: 2025-10-28`, `maintenance: 2026-10-20`, `end: 2028-04-30`. Active LTS **today**; enters Maintenance in **63 days**, when v26 takes over on 2026-10-28. |
| 6b | `nodejs24.x` is a supported Lambda runtime | **Verified correct** | Lambda supported-runtimes table: `Node.js 24 / nodejs24.x / Amazon Linux 2023 / Deprecation Apr 30 2028 / Block create Jun 1 2028 / Block update Jul 1 2028`. `nodejs26.x` is listed as **public preview** ("not covered by the Lambda SLA or Technical Support, and should not be used for production workloads"), with GA targeted **November 2026**. `nodejs20.x` is already in the *deprecated* table (Apr 30 2026). |
| 7 | esbuild `0.28.x` | **Verified correct** | npm `latest` = **0.28.2**, published **2026-08-08** — ten days old. Only dist-tag on the package. Still pre-1.0. |
| 8 | S3 + CloudFront static SPA | **Real and current, with three named gotchas** | See finding below. OAC is confirmed as the AWS recommendation; OAI is explicitly documented as *"legacy, not recommended."* |
| 9 | "under ~$40/month at 40 members" | **Plausible for the listed components; omits a $32.85/mo item** | Arithmetic below. |
| 10 | 12-month AWS Free Tier discontinued for accounts on/after 2025-07-15 | **Verified correct in substance; the date is 2025-07-09/15/16 depending on which AWS page you read** | See finding below. |

---

## Findings

### HIGH — Vite 7.x is a major behind; Vite 8 has been stable since March 2026

The registry is unambiguous: `vite@latest` is **8.2.1**, and **7.3.6 occupies the `previous` tag**. Vite 8.0 shipped **12 March 2026** and is the largest architectural change since Vite 2 — **Rolldown** (Rust) replaces the split esbuild-for-dev / Rollup-for-build design as a single unified bundler.

Why this matters for *this* spine rather than being a version-bump nit:

- **The frontend is now the whole client story.** Pass 1's rewrite removed Next.js and made the Vite build the only thing standing between source and the S3 bundle. Pinning the bundler a major behind is a larger commitment than it was when Next.js owned the build.
- **Starting on 7 means a Rolldown migration lands inside year one anyway.** Vite 8's own migration guidance recommends the gradual path *`rolldown-vite` on Vite 7 first, then Vite 8*. Starting greenfield on 8 skips that entirely.
- The compatibility layer auto-converts existing `esbuild` and `rollupOptions` config, so a greenfield project has close to zero migration cost. Install size grows ~15 MB (10 MB lightningcss, 5 MB Rolldown binary) — irrelevant for a build-time dependency.
- `@vitejs/plugin-react` `latest` = **6.0.5**, compatible with Vite 8.

**Recommendation:** change the Stack row to **Vite 8.x**. Node requirement is identical (`^20.19.0 || >=22.12.0`), so nothing else in the spine moves.

One consequence worth writing down explicitly: on Vite 8 the *client* no longer bundles with esbuild. The spine's `esbuild 0.28.x` row is about the **API** bundle for Lambda cold-start size (AD-12), and that is unaffected — but the Stack table currently reads as if one bundler serves both, and after Vite 8 it does not. Label the row *"esbuild 0.28.x — API bundling for Lambda"* so nobody wires the two together.

### HIGH — The NestJS 12 release PR merged four days ago; the "Deferred" entry is already stale

The spine's *Deferred* section reads: *"Still `12.0.0-alpha.5` with the release PR in draft."* The GitHub API says otherwise:

```
title:  release: v12.0.0 major release (approx. Q3 2026)
state:  closed        draft: false
head:   v12.0.0  ->  base: master
commits: 219        changed_files: 1770
merged_at: 2026-08-14T17:57:59Z
```

The 219-commit v12 branch is now **in `master`**. `11.2.1` was published at 17:54Z the same afternoon — the maintainers cut the 11.x line immediately before merging v12. No `12.0.0` (or `-rc`/`-beta`) has been published to npm; `next` is still `12.0.0-alpha.5` from 25 May 2026, and the root `master/package.json` still reads `11.1.10`. So **v12 is unreleased — but it is no longer a distant, unscheduled thing**. Merge-to-master is typically weeks from a first RC, not quarters.

The **conclusion** ("bind 11.x, treat 12 as a planned migration") remains correct and I would not change it. What must change is the **framing and the trigger**. Rewrite the Deferred entry as:

> **NestJS 12.** The v12 branch (#16391) merged to `master` on 2026-08-14; no 12.x has been published to npm beyond `12.0.0-alpha.5`. Bind `11.2.x` and pin it. Re-evaluate on the first 12.0.0 RC, which is plausibly inside this project's build window. Migration carries CommonJS→ESM, Jest→Vitest, ESLint→oxlint, Webpack→Rspack, and Standard Schema validation in route decorators.

That last item is the one with spine consequences, and it is still missing from the spine (pass 1 flagged it; the rewrite did not absorb it). Standard Schema validation (Zod/Valibot/ArkType) in `@Body`/`@Query`/`@Param` is the successor to class-validator. The spine's layering table assigns **"DTO validation"** to the `controller` layer and `packages/contracts/` holds the shared DTOs — so a v12 migration touches the spine's own structural seed, not just the toolchain. Say so where the decision is recorded, or the migration will surprise whoever runs it.

### HIGH — The $40/month envelope omits the VPC egress path, which is the single largest line item

The spine states a cost envelope as a **Consistency Convention** (*"Target under ~$40/month at 40 members"*) — good, that's the right place for it, and it answers pass 1's "no cost figure survives into the spine" complaint. The arithmetic for the components the spine *names* holds. The problem is a component it does not name.

**Prices, all us-east-1, all primary-source (AWS Price List API or the service pricing page):**

| Item | Unit price | Source |
| --- | --- | --- |
| RDS `db.t4g.micro` Single-AZ PostgreSQL | **$0.016 / hr** | Price List API, SKU `9HPEGXQTDDGH53C9`: *"$ 0.016 per RDS db.t4g.micro Single-AZ instance hour (or partial hour) running PostgreSQL"* |
| RDS gp3 storage | **$0.115 / GB-mo** | Price List API: *"$0.115 per GB-month of provisioned GP3 storage running PostgreSQL"* |
| RDS backup storage beyond free allocation | **$0.095 / GB-mo** | Price List API: *"$0.095 per additional GB-month of backup storage exceeding free allocation running PostgreSQL"* |
| S3 Standard (first 50 TB) | **$0.023 / GB-mo** | S3 pricing page |
| CloudFront DTO — always-free allowance | **1 TB/mo + 10M HTTP(S) req/mo** | CloudFront pay-as-you-go page |
| CloudFront DTO beyond free (NA) | **$0.085 / GB**, **$0.0100 / 10k HTTPS req** | CloudFront pay-as-you-go page |
| Lambda | **$0.20 / 1M req**, **$0.0000166667 / GB-s** (x86); always-free **1M req + 400k GB-s / mo** | Lambda pricing page |
| API Gateway HTTP API | **$1.00 / 1M req** (first 300M) | API Gateway pricing page |
| Secrets Manager | **$0.40 / secret / mo** + $0.05 / 10k API calls | Secrets Manager pricing page |
| **NAT Gateway** | **$0.045 / hr** + **$0.045 / GB processed** | VPC pricing page |

**Scenario: 40 members, ~100k API requests/month, 20 GB media, 20 GB DB storage, 1 s average Lambda at 1024 MB.**

```
RDS instance      0.016 × 730 h                      = $11.68
RDS gp3 storage   20 GB × $0.115                     = $ 2.30
RDS backups       7-day retention ≤ 20 GB provisioned
                  (free allocation = 100% of provisioned) = $ 0.00
S3 static bundle  ~0.1 GB × $0.023                   = $ 0.00
S3 media          20 GB × $0.023                     = $ 0.46
CloudFront        « 1 TB DTO, « 10M requests          = $ 0.00  (always-free)
Lambda            100k req × 1 s × 1 GB = 100,000 GB-s
                  → inside always-free 1M req + 400k GB-s = $ 0.00
                  (without any free tier: 100,000 × 0.0000166667
                   + 0.1M × 0.20/M                   = $ 1.69)
API Gateway HTTP  0.1M × $1.00/M                     = $ 0.10
Secrets Manager   2 secrets × $0.40                  = $ 0.80
CloudWatch Logs   ~2 GB ingest × $0.50 + storage     ≈ $ 1.06
Route 53          1 hosted zone                      = $ 0.50
                                                       -------
                                            SUBTOTAL ≈ $16.90   (≈ $18.59 without Lambda free tier)
```

**That clears $40 comfortably. Then:**

```
NAT Gateway       0.045 × 730 h                      = $32.85
                  + $0.045/GB processed
                                                       -------
                                               TOTAL ≈ $49.75 – $51.44
```

**Why a NAT Gateway is in play, and why the spine can't quietly ignore it.** RDS lives in a VPC. A Lambda that reaches RDS must be VPC-attached. A VPC-attached Lambda in a private subnet has **no route to the internet** without a NAT Gateway. And **AD-8 requires exactly that**: *"WikiDocs caches the public keys and verifies locally"* — cached keys have to be fetched, and AD-18 pins production to *"a single configured JWKS URL"* belonging to an external auth service. The same applies to S3 presigning (AD-10) and Secrets Manager (Config convention) unless VPC endpoints are added, and to any outbound call at all.

So the envelope is **plausible but not yet true**: it holds only if the egress path is solved without a NAT Gateway. Options, cheapest first:

- **Gateway VPC endpoint for S3** — free. Covers AD-10's presigning traffic. Do this regardless.
- **Interface VPC endpoints** for Secrets Manager / CloudWatch Logs — hourly per endpoint per AZ, cheaper than NAT for two or three services but it adds up.
- **JWKS without egress**: fetch keys at deploy time and ship them in the bundle or a Secrets Manager entry, refreshed by deployment rather than at runtime. This is compatible with AD-8's *"no auth call on the request path"* and AD-18's single-issuer rule — but it changes AD-9's rotation story and needs to be stated.
- **PrivateLink to the auth service**, if auth ends up in the same account/network. Open Question 1 says auth doesn't exist yet, so this is decidable later — but it should be *decided*, not defaulted into.
- **Lambda outside the VPC with a publicly-accessible RDS instance** — do not. It contradicts the whole guarded-API posture even with IAM auth and SGs.

**Recommendation:** add a line to the cost convention naming NAT Gateway as the item that breaks the envelope, and add an Open Question for the Lambda↔RDS↔internet topology. Right now the spine's deployment diagram shows `L → R` and `L → A` with no VPC boundary drawn at all, which is exactly how this cost gets missed.

**Credits runway, for the build-vs-buy conversation:** at ~$17–19/month the $100–$200 of Free-plan credits last roughly the full 6 months. At ~$50/month with a NAT Gateway they are gone in 2–4 months. That is the difference between "the free plan carries us to launch" and "it doesn't."

### MEDIUM — PostgreSQL 17 is correct, and pass 1's "recommend 18" was infeasible

Pass 1 recommended **PostgreSQL 18.x** for the greenfield build. The spine moved 16 → 17. Verifying the actual constraint reverses pass 1's advice:

From the RDS **Supported DB engines for DB instance classes** table, the `db.t4g` block, verbatim for every size including `db.t4g.micro`:

> *All PostgreSQL 17, 16, 15, 14, and 13 versions; and 12.7 and higher 12 versions*

I enumerated every row of that table. **Exactly three instance families list PostgreSQL 18** (`18.1 and higher`): **`db.m8gd`, `db.m9g`, `db.r8gd`**. No burstable class — not `t4g`, not `t3`, not `t2` — offers PostgreSQL 18. The smallest class that does is `db.m9g.large`, an entirely different cost tier.

So **`PostgreSQL 17.x` on `db.t4g.micro` is not a conservative compromise — it is the highest major available at this instance class.** The spine is right and pass 1 was wrong. Worth recording the *reason* in the spine so a future reader doesn't "helpfully" bump it to 18 and discover the instance won't launch.

Version-currency context (RDS release calendar, verified):

| | Community release | RDS release | RDS end of standard support |
| --- | --- | --- | --- |
| PostgreSQL 18 | 13 Nov 2025 | 14 Nov 2025 | 28 Feb 2031 |
| **PostgreSQL 17** | 14 Nov 2024 | 14 Nov 2024 | **28 Feb 2030** |
| PostgreSQL 16 | 9 Nov 2023 | 20 Nov 2023 | 28 Feb 2029 |

Current 17 minors: **17.10** (14 May 2026), 17.9, 17.7. Note 17.8 is flagged `NO_CREATE` — you cannot create a new instance on it. Pin **17.10** in the local Docker image per the *"major version pinned to match RDS"* convention.

**One concrete consequence to carry forward.** The spine's data convention specifies **UUID v7 primary keys**. Native `uuidv7()` (plus `uuid_extract_timestamp()` / `uuid_extract_version()`) landed in **PostgreSQL 18** — which, per the above, this deployment cannot have. On 17 the IDs must be generated **application-side** (Drizzle `$defaultFn` with a JS uuidv7 implementation) or via an extension. The convention is still achievable; it just isn't free from the database. State the mechanism, or someone will reach for `gen_random_uuid()` (v4) and silently lose the time-ordering the convention exists for.

*Caveat on this finding:* AWS's instance-class support table is documentation, and documentation can lag console reality. The finding is strong enough to act on but cheap enough to confirm: `aws rds describe-orderable-db-instance-options --engine postgres --engine-version 18.1 --db-instance-class db.t4g.micro` settles it in one command. I could not run it here (no credentials).

### MEDIUM — S3 + CloudFront static SPA: three current gotchas, all real, none blocking

The pattern itself is current, supported, and the right shape for this spine. Three things bite in practice:

**(a) OAC, not OAI — and OAC forecloses the S3 website-endpoint trick.** AWS docs are explicit: *"We recommend that you use OAC instead,"* and the OAI section is titled *"Use an origin access identity (legacy, not recommended)."* OAI does not support SSE-KMS, dynamic requests, or **any Region launched after January 2023**. Use OAC.

But note the coupling that catches people: *"If your origin is an Amazon S3 bucket configured as a website endpoint, you must set it up with CloudFront as a custom origin. That means you can't use OAC (or OAI)."* The S3 **static website endpoint** is what gives you the classic index-document-in-every-subdirectory behaviour — and choosing OAC means giving that up and using the **REST endpoint**. Consequence: a request for a path with no matching key returns **403 AccessDenied**, not 404, because the bucket policy grants only `s3:GetObject` and not `s3:ListBucket`. Any SPA fallback must therefore handle **403 as well as 404**.

Also required with OAC: S3 **Object Ownership** must be **Bucket owner enforced** (the default for new buckets), and the OAC signing behaviour must be **`always`** — AWS notes that CloudFront↔S3 is over HTTPS *"only when you choose to always sign requests."*

**(b) Default root object does not recurse.** Straight from the docs:

> *"If you define a default root object, an end-user request for a subdirectory of your distribution does not return the default root object… CloudFront does not return the default root object even if a copy of `index.html` appears in the `install` directory."*

And the contrast the docs draw themselves: *"The behavior of CloudFront default root objects is different from the behavior of Amazon S3 index documents."* So `DefaultRootObject: index.html` handles `/` and **nothing else**. Every deep link — `/articles/{id}`, `/tags/{tag}`, `/search` — is a separate problem.

Do set it anyway: without a default root object, a request to `/` passes through to the origin and, per the docs, can return a **bucket listing** or a 403. For a wiki whose AD-3/AD-4 are built around not leaking the existence of content, an origin listing is not a failure mode to leave open.

**(c) SPA deep-link fallback — the blunt fix collides with AD-5 and with the API behaviour.** The traditional approach is a CloudFront **custom error response** mapping 403 **and** 404 to `/index.html` with response code **200**. It works, but custom error responses are **distribution-wide**. The spine's own deployment diagram fronts *both* the S3 bundle and API Gateway with the same CloudFront distribution (`P0 --> P1`, `P0 --> P2 --> P3`). Under a distribution-wide error mapping, **AD-4's carefully uniform 403/404 denials would be rewritten into 200 + HTML** on their way to the browser — silently destroying the invariant that AD-4 has a contract test guarding.

That is the gotcha worth flagging loudest: the standard SPA fix is *directly incompatible* with AD-4 under the topology the spine draws. Two ways out:

- **CloudFront Function on viewer-request** that rewrites extension-less, non-`/api/*` paths to `/index.html`. Per-behaviour, no error-code rewriting, leaves the API path untouched. This is the current recommended approach and the one that preserves AD-4.
- **Custom error responses scoped away from the API** — only workable if the API is on a separate distribution or the error mapping is not applied to the API behaviour. Verify before relying on it.

Related, and also AD-5's business: the API behaviour must forward `Authorization` and must **not** cache. AD-5 already says *"never fronted by a CloudFront behaviour with a key that omits actor identity"* — the concrete implementation is `CachingDisabled` + an origin request policy forwarding `Authorization` on the `/api/*` behaviour. Worth naming, because the default managed cache policy strips `Authorization` and would serve one member's response to another. That is AD-5's exact failure mode, reachable by accepting a console default.

### MEDIUM — Node 24 is Active LTS today and stops being Active LTS in 63 days

`schedule.json` for v24: `lts: 2025-10-28`, **`maintenance: 2026-10-20`**, `end: 2028-04-30`. So the spine's *"24.x (Active LTS)"* is **true on 2026-08-18 and false on 2026-10-20**, when Node 26 becomes Active LTS on 2026-10-28.

This is **not** an argument to wait for 26, and I want to be clear about that:

- Lambda's own policy: *"Lambda provides managed runtimes for new language versions only when the release reaches the long-term support (LTS) phase."* `nodejs26.x` is currently **public preview** — *"should not be used for production workloads"* — with GA targeted **November 2026**.
- `nodejs24.x` deprecates **30 Apr 2028**, with block-create Jun 2028 and block-update Jul 2028. That is a ~20-month runway, entirely unlike the Node 22 situation pass 1 correctly rejected (deprecation Apr 2027).

**24 is the right bind.** The only edit worth making is to the *parenthetical*, which will quietly become false in two months: write **"24.x (LTS; Active LTS until 2026-10-20, Maintenance thereafter, Lambda `nodejs24.x` supported to 2028-04-30)"**. A stack table that asserts a status with a two-month expiry is how the Node 22 error happened the first time.

Carry-forward from pass 1 that is still worth stating and still isn't in the spine: the Lambda Node 24 runtime **drops callback-style handlers** — async/await only. A non-issue for a NestJS serverless adapter, but it belongs in the build notes rather than being rediscovered.

### LOW — The AWS Free Tier claim is correct; the date has three published variants

The spine's *Accepted Risks* entry — *"The 12-month AWS Free Tier no longer applies to accounts created after 2025-07-15; new accounts get a 6-month plan plus credits"* — is **substantively correct** and confirmed against AWS's own documentation:

- **AWS Billing docs:** *"The **Free account plan** is ideal for customers experimenting with AWS services and building proof of concepts at no cost for up to six months… Your free account plan ends after six months or when your credits are fully used - whichever occurs first."* And: *"If you are new to AWS, you receive USD $100 in credits after you create an account, regardless of your account plan. You can also earn up to an additional USD $100 in credits by completing activities."*
- **AWS Free Tier Terms (updated 9 July 2025):** *"Free Plan accounts will expire (1) six months from the date you opened your account, or (2) once you have exhausted your Free Tier Credits, whichever comes first"*; *"Free Tier Credits expire twelve months from the date you opened your account."* The 12-month tier survives only in the **legacy** terms section (dated 2018-08-14): *"The 12 Month Free Tier is only available to new AWS customers."*
- **Free Tier FAQ:** *"All the benefits of the existing Free Tier program for existing customers will remain unchanged. Existing customers are ineligible for Free Tier credits or the free account plan."*

**What new accounts actually get:**

1. A choice at signup between **Free account plan** and **Paid account plan**.
2. **$100 in credits** on account creation regardless of plan, plus **up to $100 more** for completing onboarding activities (launch/terminate EC2, configure RDS, deploy Lambda, test a Bedrock prompt, set a Budget) — **$200 max**. Credits expire **12 months** from account opening.
3. On the **Free plan**: no charges for up to **six months**, ending early if credits run out; certain high-burn services are unavailable; the account is closed at expiry unless upgraded to Paid.
4. **Over 30 always-free services** with recurring monthly allowances. **This is the part that matters for the steady-state bill** — and the part the arithmetic above leans on.

**One correction to the date, and one subtlety the spine should absorb:**

*The date.* Three AWS pages give three answers: the Terms page is stamped **updated 9 July 2025**; the What's New post is *"Posted on: Jul 16, 2025"*; the widely-cited effective date is **15 July 2025**. The FAQ gives no date at all and defines eligibility only as "new" vs "existing" customers. The spine's `2025-07-15` is inside that window and fine, but *"after 2025-07-15"* should read *"on or after ~2025-07-15"* — off-by-one on a boundary date is the kind of thing that gets treated as precise later.

*The subtlety, which is the more useful correction.* Per the billing docs: *"**Paid plan** accounts might have `Short-term trial` and `Always Free` offerings active. **Free account plan** only have `Always Free` offerings active."* So the 12-month-style allowances that still exist are **short-term trials**, and a **Free-plan account cannot use them at all**. Concretely for this stack: **API Gateway's free tier is a 12-month trial** (its pricing page: *"one million API calls received for HTTP APIs… per month for up to 12 months"*), so it does **not** apply to a Free-plan account and expires for a Paid one — whereas **Lambda's 1M requests + 400k GB-s is Always Free** (the billing docs use Lambda as their worked example of an Always Free offer) and **CloudFront's 1 TB + 10M requests is always-free** per its own pricing page. The dollar difference here is cents. The reasoning difference is not: "we're on the free tier" is not a single fact, and the cost convention should lean only on the **Always Free** allowances, which are the ones that survive.

### LOW — Two spine statements I could not confirm, both low-risk

Carried forward from pass 1 and still unverified: **RDS automated snapshots, 7-day retention** is the RDS console default and entirely plausible, but I found no primary source stating it as the default this session. The backup arithmetic above is unaffected — RDS includes free backup storage equal to 100% of provisioned storage, so 20 GB of provisioned gp3 covers a 7-day retention window of a small wiki with room to spare, at $0.095/GB-mo beyond that.

Second: **"cold starts of roughly 1–3 seconds"** (Accepted Risks). Workload- and bundle-dependent; no primary source establishes it for a NestJS-on-Lambda bundle. Directionally right, not verifiable as stated.

---

## Verification ledger

### Verified correct

- **React `19.x`** — npm `latest` **19.2.8**, published 2026-07-21. No React 20. `react-dom` matched.
- **NestJS `11.2.x`** — `@nestjs/core` `latest` **11.2.1**, published 2026-08-14. `engines.node: ">= 20"`.
- **NestJS 12 is unreleased** — no 12.x on npm past `12.0.0-alpha.5` (2026-05-25); `next` still points there; no GA, no RC, no beta.
- **Drizzle ORM `0.45.x` with 1.0 in RC** — `latest` **0.45.2**; `rc` **1.0.0-rc.4** (2026-06-27) with `rc.5` builds to 2026-08-12. Accurately stated; "do not adopt yet" is the right call.
- **esbuild `0.28.x`** — `latest` **0.28.2**, published 2026-08-08.
- **PostgreSQL `17.x` on RDS** — released 14 Nov 2024, standard support to **28 Feb 2030**, current minor **17.10**.
- **`db.t4g.micro` runs PostgreSQL 17** — *"All PostgreSQL 17, 16, 15, 14, and 13 versions…"* And **PostgreSQL 18 is unavailable on every burstable class** (only `db.m8gd`/`db.m9g`/`db.r8gd` list 18.1+), making 17 the ceiling rather than a compromise — reversing pass 1's recommendation.
- **`db.t4g.micro` price** — **$0.016/hr** → **$11.68/mo**, from the AWS Price List API, not a third-party aggregator.
- **Node.js 24 is Active LTS today** — `lts: 2025-10-28`, `maintenance: 2026-10-20`, `end: 2028-04-30`.
- **`nodejs24.x` is a supported Lambda runtime** — AL2023, deprecation 2028-04-30. `nodejs26.x` is public preview only, GA targeted Nov 2026.
- **S3 + CloudFront static SPA with OAC** — current and recommended; OAI documented as *"legacy, not recommended."*
- **12-month Free Tier discontinued for new accounts** — confirmed across Billing docs, Free Tier Terms, and the FAQ; replaced by a 6-month Free plan + $100–$200 credits + always-free allowances.
- **CloudFront always-free allowance** — 1 TB DTO + 10M HTTP(S) requests per month, from the CloudFront pay-as-you-go page.

### Wrong

| Severity | Claim | Reality |
| --- | --- | --- |
| **HIGH** | Stack: **Vite `7.x`** | `latest` is **8.2.1**; 7.3.6 sits on the `previous` tag. Vite 8 stable since **12 Mar 2026** (Rolldown). Same Node requirement — a nearly free change today, a migration later. |
| **HIGH** | Deferred: NestJS 12 *"release PR in **draft**"* | PR #16391 **merged to `master` 2026-08-14** (219 commits, 1,770 files), four days before this review. Version claim (`alpha.5`) is right; status claim is stale. Turns a distant migration into an imminent one. |
| **HIGH** | Cost convention: *"under ~$40/month at 40 members"* | Holds for the listed components (**≈ $17–19/mo**). Omits **NAT Gateway at $32.85/mo**, which AD-8's JWKS fetch from a VPC-attached Lambda implies. With it: **≈ $50/mo**, over the envelope. The spine's deployment diagram draws no VPC boundary, which is how it got missed. |
| **MEDIUM** | Stack: Node *"24.x (Active LTS)"* | True today; **false from 2026-10-20**, when v24 enters Maintenance. The bind is right; the unqualified label has a 63-day shelf life and is the same failure shape as pass 1's Node 22 finding. |
| **LOW** | Accepted Risks: free tier gone for accounts *"created after 2025-07-15"* | Substantively correct. AWS publishes three dates (Terms updated 9 Jul, What's New posted 16 Jul, effective ~15 Jul). Say *"on or after ~2025-07-15."* Separately: Free-plan accounts get **Always Free only** — no short-term trials — so API Gateway's 12-month allowance does not apply to them. |

### Could not verify

- **RDS 7-day snapshot retention as the stated default** — console default, plausible, no primary source located this session. Low risk; free backup allocation covers it either way.
- **"Cold starts of roughly 1–3 seconds"** — workload- and bundle-dependent; no primary source. Directionally right.
- **PostgreSQL 18 unavailability on `db.t4g.micro` at the API level** — established from AWS's instance-class support table, which can lag the console. Confirm with `aws rds describe-orderable-db-instance-options --engine postgres --engine-version 18.1 --db-instance-class db.t4g.micro`. No credentials available here.
- **Exact Lambda/API Gateway monthly spend** — depends on request volume, memory, and duration, none of which the spine specifies. The scenario above is arithmetic on verified unit prices, not a measurement.
- **Whether the auth service will be reachable via PrivateLink** — undecidable; Open Question 1 says the service does not exist. This is precisely why the egress topology needs to be an explicit open question rather than a default.

---

## Recommended spine edits

1. **Stack:** `Vite 7.x` → **`Vite 8.x`**.
2. **Stack:** `Node.js 24.x (Active LTS; nodejs24.x on Lambda)` → **`24.x (LTS — Active LTS to 2026-10-20, Maintenance to 2028-04-30; Lambda nodejs24.x supported to 2028-04-30)`**.
3. **Stack:** label the esbuild row **"API bundling for Lambda"** — on Vite 8 the client no longer bundles with esbuild.
4. **Stack:** annotate the PostgreSQL row — **`17.x` is the highest major RDS offers on burstable instance classes; 18 requires db.m8gd/m9g/r8gd.** Prevents a future "upgrade" that cannot launch.
5. **Conventions (Data — identifiers):** state that UUID v7 is generated **application-side**; native `uuidv7()` is PostgreSQL 18 and unavailable here.
6. **Deferred → NestJS 12:** replace *"release PR in draft"* with *"v12 branch merged to master 2026-08-14; nothing past `12.0.0-alpha.5` on npm."* Add **Webpack→Rspack** and **Standard Schema validation in route decorators** to the breaking-change list, and note that the latter touches the controller layer and `packages/contracts/`.
7. **Conventions (Cost envelope):** name **NAT Gateway ($32.85/mo)** as the item that breaks the envelope, and record that the estimate relies on **Always Free** allowances (Lambda, CloudFront) rather than the expiring trials.
8. **Structural Seed → deployment diagram:** draw the **VPC boundary** around Lambda and RDS, and show the egress path for the JWKS fetch. It is currently invisible, which is why its cost is.
9. **New Open Question:** *how does a VPC-attached Lambda reach the external auth service's JWKS endpoint without a NAT Gateway?* — deploy-time key injection, PrivateLink, or accept the cost.
10. **New rule or note under AD-5:** the `/api/*` CloudFront behaviour must use **CachingDisabled** and forward **`Authorization`**; the SPA deep-link fallback must be a **CloudFront Function**, not a distribution-wide custom error response, or it will rewrite AD-4's 403/404 denials into `200 + index.html`.
11. **Accepted Risks:** *"created after 2025-07-15"* → *"created on or after ~2025-07-15"*, and note that Free-plan accounts receive **Always Free offerings only**.

## Sources

- [npm registry dist-tags and publish times — react, react-dom, vite, @vitejs/plugin-react, @nestjs/core, drizzle-orm, drizzle-kit, esbuild](https://registry.npmjs.org/)
- [Node.js release schedule (schedule.json)](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json)
- [AWS Lambda runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)
- [Vite 8.0 is out!](https://vite.dev/blog/announcing-vite8)
- [release: v12.0.0 major release (approx. Q3 2026) · nestjs/nest #16391 (GitHub API)](https://api.github.com/repos/nestjs/nest/pulls/16391)
- [Release calendars for Amazon RDS for PostgreSQL](https://docs.aws.amazon.com/AmazonRDS/latest/PostgreSQLReleaseNotes/postgresql-release-calendar.html)
- [Supported DB engines for DB instance classes](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.DBInstanceClass.Support.html)
- [AWS Price List API — AmazonRDS, us-east-1](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/us-east-1/index.json)
- [Restrict access to an Amazon S3 origin (OAC vs OAI)](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
- [Specify a default root object](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DefaultRootObject.html)
- [Optimize CloudFront to serve single-page applications](https://repost.aws/knowledge-center/cloudfront-single-page-application)
- [Amazon CloudFront pay-as-you-go pricing](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)
- [AWS Lambda pricing](https://aws.amazon.com/lambda/pricing/)
- [Amazon API Gateway pricing](https://aws.amazon.com/api-gateway/pricing/)
- [Amazon S3 pricing](https://aws.amazon.com/s3/pricing/)
- [Amazon VPC pricing (NAT Gateway)](https://aws.amazon.com/vpc/pricing/)
- [AWS Secrets Manager pricing](https://aws.amazon.com/secrets-manager/pricing/)
- [Explore AWS services with AWS Free Tier (AWS Billing docs)](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier.html)
- [AWS Free Tier Terms](https://aws.amazon.com/free/terms/)
- [AWS Free Tier FAQs](https://aws.amazon.com/free/free-tier-faqs/)
- [AWS Free Tier now offers $200 in credits and 6-month free plan](https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan/)
- [PostgreSQL 18 release notes (uuidv7)](https://www.postgresql.org/docs/release/18.0/)
