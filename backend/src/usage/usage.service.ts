import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UsageRecord } from '../entities/usage-record.entity';
import { Organization } from '../entities/organization.entity';
import { PLAN_LIMITS } from '../billing/plan-limits';

@Injectable()
export class UsageService {
  constructor(
    @InjectRepository(UsageRecord) private readonly repo: Repository<UsageRecord>,
    @InjectRepository(Organization) private readonly orgRepo: Repository<Organization>,
  ) {}

  async recordUsage(organizationId: string, userId: string, type: 'ai_tokens' | 'api_call', amount: number) {
    await this.repo.save(this.repo.create({ organizationId, userId, type, amount }));
  }

  async getMonthlyUsage(organizationId: string) {
    const rows = await this.repo.query(
      `SELECT type, COALESCE(SUM(amount), 0)::int as total FROM usage_records
       WHERE organization_id = $1 AND recorded_at >= date_trunc('month', now())
       GROUP BY type`,
      [organizationId],
    );
    const result: Record<string, number> = {};
    for (const row of rows) result[row.type] = parseInt(row.total);
    return result;
  }

  async checkLimit(organizationId: string, type: 'ai_tokens') {
    const org = await this.orgRepo.findOne({ where: { id: organizationId } });
    const plan = org?.plan ?? 'free';
    const limit = PLAN_LIMITS[plan].aiTokensPerMonth;
    const usage = await this.getMonthlyUsage(organizationId);
    const used = usage[type] ?? 0;
    return { allowed: limit === Infinity || used < limit, used, limit, percentUsed: limit === Infinity ? 0 : Math.round((used / limit) * 100) };
  }
}
