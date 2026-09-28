import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseEnv } from 'node:util';

// The backend root is the nearest folder above this file with a package.json: backend/ from
// src/ under ts-jest, and from dist/src/ when built. Resolving from here, not from the working
// directory, finds .env however the process was started. It stops at that root rather than
// walking further, so it never picks up an unrelated .env higher up the disk.
function backendRoot(dir = __dirname): string {
  while (!existsSync(join(dir, 'package.json')) && dir !== dirname(dir)) dir = dirname(dir);
  return dir;
}

// Local development reads backend/.env. Anywhere else the environment is already set,
// and values already in the environment win over the file. Not process.loadEnvFile():
// it writes to the real process, which Jest's sandboxed process.env never sees.
const envFile = join(backendRoot(), '.env');
if (existsSync(envFile)) {
  for (const [key, value] of Object.entries(parseEnv(readFileSync(envFile, 'utf8')))) {
    process.env[key] ??= value;
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Copy backend/.env.example to backend/.env.`);
  return value;
}

// Fails loudly on a typo. Number('five') is NaN, and pg-pool reads a NaN pool size as
// "use the default of 10", which would silently break the connection cap below.
function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive whole number, got "${raw}".`);
  }
  return value;
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  port: positiveInt('PORT', 3000),
  // Bounded so that, on Lambda, max concurrency × pool size stays under the database's
  // connection ceiling. Exhaustion must fail closed, never serve unfiltered.
  dbPoolMax: positiveInt('DB_POOL_MAX', 5),
};
