import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { HealthResponse } from '@wikidocs/contracts';
import { DatabaseHealth } from '../../../database/database.module';

@Injectable()
export class HealthService {
  private readonly logger = new Logger('Health');

  constructor(private readonly database: DatabaseHealth) {}

  async check(): Promise<HealthResponse> {
    try {
      await this.database.ping();
    } catch (err) {
      // The code (ECONNREFUSED, 28P01, …) says why without saying where.
      this.logger.warn({ outcome: 'database_unreachable', code: (err as { code?: string }).code });
      throw new ServiceUnavailableException();
    }
    return { status: 'ok', database: 'reachable' };
  }
}
