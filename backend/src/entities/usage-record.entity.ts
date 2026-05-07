import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('usage_records')
@Index(['organizationId', 'recordedAt'])
export class UsageRecord {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() organizationId: string;
  @Column() userId: string;
  @Column({ type: 'enum', enum: ['ai_tokens', 'api_call'] }) type: 'ai_tokens' | 'api_call';
  @Column() amount: number;
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }) recordedAt: Date;
}
