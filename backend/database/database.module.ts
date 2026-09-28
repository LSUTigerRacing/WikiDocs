import { Global, Inject, Injectable, Logger, Module, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { config } from '../src/config';

/** The raw pool. Private to this folder — data access goes through Drizzle, in repositories. */
export const PG_POOL = Symbol('PG_POOL');
/** The Drizzle client. Inject into repositories only. */
export const DB = Symbol('DB');
export type Database = NodePgDatabase<typeof schema>;

const logger = new Logger('Database');

/** Connectivity only. Not a data query, so it lives with the connection rather than in a repository. */
@Injectable()
export class DatabaseHealth {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async ping(): Promise<void> {
    await this.pool.query('select 1');
  }
}

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: () => {
        const pool = new Pool({
          connectionString: config.databaseUrl,
          max: config.dbPoolMax,
          connectionTimeoutMillis: 2000,
          // A query can hold one of only a handful of pool slots, so none may wait forever.
          // statement_timeout: the server cancels a slow query cleanly. query_timeout: the
          // client gives up on a connection that accepted the query and then went silent.
          statement_timeout: 5000,
          query_timeout: 6000,
        });
        // An idle client losing its connection emits here. Unhandled, it would crash the process.
        pool.on('error', (err: Error & { code?: string }) =>
          logger.warn({ outcome: 'idle_client_error', code: err.code }),
        );
        return pool;
      },
    },
    { provide: DB, inject: [PG_POOL], useFactory: (pool: Pool) => drizzle({ client: pool, schema }) },
    DatabaseHealth,
  ],
  exports: [DB, DatabaseHealth],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
