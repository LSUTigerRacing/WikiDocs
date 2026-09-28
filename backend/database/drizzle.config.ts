import { defineConfig } from 'drizzle-kit';
import { config } from '../src/config';

export default defineConfig({
  dialect: 'postgresql',
  // Paths resolve from backend/, where the db:* scripts run.
  schema: './database/schema.ts',
  out: './database/migrations',
  dbCredentials: { url: config.databaseUrl },
});
