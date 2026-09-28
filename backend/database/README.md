# Running the database locally

Your own private PostgreSQL database runs on your laptop inside Docker. It's free, and nobody else can see or change it.

Run every command below from the **repo root** (the `WikiDocs` folder).

## First time only

1. **Install Docker Desktop** from [docker.com](https://www.docker.com/products/docker-desktop/) and open it. Wait for it to say it's running.
2. **Install the project:**

   ```bash
   npm install
   ```

3. **Create your settings file:**

   ```bash
   cp backend/.env.example backend/.env
   ```

   You don't need to edit it. The defaults already match the local database.

## Every day

**Start the database:**

```bash
npm run db:up
```

Wait until you see `Healthy`. That's it — it's running.

**Apply any new database changes** (after pulling from git):

```bash
npm run db:migrate
```

**Stop the database** when you're done:

```bash
npm run db:stop
```

Stopping doesn't delete anything. Your data is kept by Docker (not in this folder) and is still there next time you start it.

## Is it working?

```bash
npm run dev:backend
```

Then open http://localhost:3000/v1/health in your browser. You should see:

```json
{"status":"ok","database":"reachable"}
```

## Looking inside the database

To type SQL directly into the database:

```bash
docker compose -f backend/database/docker-compose.yml exec db psql -U wikidocs
```

Type `\dt` to list tables, and `\q` to quit.

## Starting over with an empty database

This **deletes all your local data**. Nobody else is affected.

```bash
docker compose -f backend/database/docker-compose.yml down -v
npm run db:up
npm run db:migrate
```

## If something goes wrong

**"Cannot connect to the Docker daemon"** — Docker Desktop isn't open. Open it, wait until it's running, and try again.

**"port is already allocated"** or **"address already in use"** — something else is already using the database port, usually a Postgres you installed yourself. Stop it (`brew services stop postgresql` if you installed it with Homebrew), then run `npm run db:up` again.

**"DATABASE_URL is not set"** — you skipped step 3 of the first-time setup.

**The health check says `503`** — the database isn't running. Run `npm run db:up`.

## What's in this folder

| File | What it is |
|---|---|
| `docker-compose.yml` | Describes the local database: PostgreSQL 17, user and password `wikidocs` |
| `schema.ts` | The tables, written in TypeScript. Empty until Story 1.2 |
| `migrations/` | The step-by-step history of table changes. **Always committed**, so everyone's database ends up the same |
| `drizzle.config.ts` | Tells the migration tool where the schema and migrations live |
| `database.module.ts` | How the backend connects to the database |

**Changed `schema.ts`?** Run `npm run db:generate` to turn your change into a new migration file, then `npm run db:migrate` to apply it. Commit the new migration file with your change.
