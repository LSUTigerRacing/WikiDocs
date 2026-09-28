---
title: 'Story 1.1a: Project scaffold, API, and database'
type: 'chore'
created: '09-03-2026'
status: 'draft'
review_loop_iteration: 0
context:
  - '{project-root}/docs/epic-1-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** WikiDocs has planning artifacts and no code. Every later story needs the monorepo laid out exactly as the architecture prescribes, a local PostgreSQL with migrations wired, and an API that boots with its error shaping and route prefix already correct. If those arrive piecemeal, later stories rename directories and retrofit conventions — the churn the prescribed layout exists to prevent.

**Approach:** Stand up the workspace with a NestJS API and a bare Vite + React client, PostgreSQL 17 in Docker, and Drizzle wired with an empty schema. Prove the whole path with one health endpoint that checks database connectivity. The design token layer and header are deliberately excluded — they are the split-off second half, tracked in `deferred-work.md`.

## Boundaries & Constraints

**Always:** Match the architecture's source tree exactly — `frontend`, `backend/src/{modules,auth,common/{guards,filters}}`, `backend/database`, `packages/contracts`, `tools/dev-auth`. Pin React 19.x, Vite 8.x, NestJS 11.2.x, Drizzle ORM 0.45.x, PostgreSQL 17.x, Node 24.x. (esbuild 0.28.x is pinned for v2's Lambda bundle, not added here.) The API is path-prefixed `/v1`. Errors are shaped centrally in one exception filter with an explicit default branch, never per handler. Logs carry request, actor, and resource identifiers plus outcome — never content. Configuration comes from environment variables; no secret is committed.

**Ask First:** Adding any dependency beyond what the pinned stack requires. Introducing a monorepo tool (Turborepo, Nx) rather than plain npm workspaces. Choosing an ORM query style or migration workflow that departs from Drizzle Kit's versioned, committed migrations.

**Never:** No database tables, no entities, no migration containing DDL — Drizzle is wired and its migration folder stays empty until Story 1.2. No design tokens, no stylesheet beyond what Vite scaffolds, no header component — that is the deferred half, and building it here re-merges the split. No article routes, no editor, no data fetching beyond the health check. No authentication. No cloud deployment, no infrastructure-as-code, no CDK stack.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| API health, database up | `GET /v1/health` | `200` with a small JSON body reporting database reachability | N/A |
| API health, database down | Postgres container stopped, then `GET /v1/health` | Non-200 with a generic shaped error; the process stays up | Caught and reshaped by the central filter; no driver text, connection string, or stack in response or logs |
| Unprefixed route | `GET /health` | `404` | N/A |
| Unmapped exception | A handler throws an unrecognized error type | Generic shaped error, no internals | The filter's explicit default branch catches it |
| Client boots | `npm run dev` in `frontend` | Bare page renders, no console errors | N/A |

</frozen-after-approval>

## Code Map

Greenfield — no source files exist. Nothing to reuse; one binding constraint already on disk.

- `.gitignore` -- **read-only, and it constrains this story.** Written for the prescribed layout: ignores `backend/dist/`, Vite caches, `pgdata/`, `.env`, and keeps Drizzle schema and migrations tracked. Scaffold paths must match these, not invent new ones.
- `README.md` -- one line. Extend with prerequisites and run instructions.
- `docs/epic-1-context.md` -- compiled planning context. See also `DESIGN.md`, the consolidated design record.

## Tasks & Acceptance

**Execution:**
- [ ] `package.json` (root) -- npm workspaces over `backend`, `frontend` and `packages/*`, plus scripts to run client and API -- plain workspaces, no monorepo tool
- [ ] `backend/database/docker-compose.yml` -- PostgreSQL 17, its data in a Docker-managed volume, and its port bound to this machine only -- major version pinned to the eventual managed target
- [ ] `.env.example` -- document `DATABASE_URL` and the API port -- the real `.env` stays untracked
- [ ] `backend/{package.json,tsconfig.json,nest-cli.json}` -- NestJS 11.2.x -- pinned stack. esbuild is **not** added here: it has no job until v2's Lambda bundle, and as a build tool it would break Nest's dependency injection (no decorator metadata)
- [ ] `backend/src/main.ts` -- bootstrap with the global `/v1` prefix and the exception filter registered -- both conventions bind from the first request
- [ ] `backend/src/app.module.ts` -- root module importing config, database, and health -- module boundaries from the start
- [ ] `backend/src/common/filters/all-exceptions.filter.ts` -- central error shaping with an explicit default branch -- covers the two error rows in the matrix
- [ ] `backend/database/database.module.ts` -- database module exposing a Drizzle client, pool size from config -- one place owns the connection
- [ ] `backend/database/schema.ts` + `backend/database/drizzle.config.ts` -- Drizzle 0.45.x against `DATABASE_URL`, schema empty of tables -- tooling ready; Story 1.2 adds the first table
- [ ] `backend/src/modules/health/` -- controller and service for `GET /v1/health`, checking database connectivity -- proves client → API → database
- [ ] `backend/src/{modules,auth,common/guards}/.gitkeep` -- create the prescribed empty directories -- the tree exists before anything fills it
- [ ] `packages/contracts/` -- workspace package exporting the health response type -- shared DTOs live here from the first shared type
- [ ] `tools/dev-auth/README.md` -- placeholder noting this is a next-release artifact -- completes the tree without implying it works
- [ ] `frontend/{package.json,vite.config.ts,tsconfig.json,index.html}` + `src/{main.tsx,App.tsx}` -- bare Vite 8.x + React 19.x rendering a plain page -- proves the client builds; styling is the deferred half
- [ ] `backend/test/health.e2e-spec.ts` -- cover every I/O matrix row: healthy, database down, unprefixed 404, unmapped exception -- the matrix needs a test
- [ ] `README.md` -- prerequisites, install, database up, migrate, run both apps -- a second person can start the project

**Acceptance Criteria:**
- Given a clean checkout, when a developer follows the README top to bottom, then the database starts, the API serves `/v1/health`, and the client renders — with no step the README omits
- Given the architecture's source tree, when the repository is listed, then every prescribed directory exists, including the empty ones
- Given the pinned versions, when the `package.json` files are read, then none names NestJS 12 or Drizzle 1.0
- Given Drizzle is wired, when the migration folder is inspected, then it contains no migration defining a table
- Given any error path, when a response is returned, then its shape comes from the single exception filter and carries no driver text, stack, or connection detail

## Design Notes

**The exception filter lands before any real handler.** Every later story then inherits correct error shaping by default; retrofitting it means auditing each handler for leaked internals. The next release's denial semantics depend on this filter being the only place responses are shaped.

**Empty directories are load-bearing.** `modules/`, `auth/`, and `common/guards/` hold nothing yet, but the prescribed tree is what stops later stories inventing their own layout. `.gitkeep` makes them survive version control.

## Verification

**Commands:**
- `npm run db:up` -- expected: PostgreSQL 17 healthy
- `npm install` (root) -- expected: workspaces resolve, no peer-dependency errors
- `npm run build --workspace backend && npm run build --workspace frontend` -- expected: both compile clean
- `npm test --workspace backend` -- expected: all health tests pass, including database-down and unmapped-exception cases
- `curl -s -o /dev/null -w '%{http_code}' localhost:3000/v1/health` -- expected: `200`; the same against `/health` -- expected: `404`
- `npm run db:stop && curl -s localhost:3000/v1/health` -- expected: non-200, generic body, API process still running
