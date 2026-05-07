import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() name: string;
  @Index({ unique: true }) @Column({ unique: true }) slug: string;
  @Column({ type: 'enum', enum: ['free', 'pro', 'enterprise'], default: 'free' }) plan: 'free' | 'pro' | 'enterprise';
  @Column({ nullable: true }) stripeCustomerId: string;
  @Column({ nullable: true }) stripeSubscriptionId: string;
  @Column({ type: 'enum', enum: ['active', 'past_due', 'cancelled', 'trialing'], default: 'trialing' })
  subscriptionStatus: 'active' | 'past_due' | 'cancelled' | 'trialing';
  @Column({ nullable: true }) trialEndsAt: Date;
  @CreateDateColumn() createdAt: Date;
}
