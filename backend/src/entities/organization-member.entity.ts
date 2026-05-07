import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Organization } from './organization.entity';
import { User } from './user.entity';

@Entity('organization_members')
@Unique(['organizationId', 'userId'])
export class OrganizationMember {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() organizationId: string;
  @ManyToOne(() => Organization) @JoinColumn({ name: 'organizationId' }) organization: Organization;
  @Column() userId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'userId' }) user: User;
  @Column({ type: 'enum', enum: ['owner', 'admin', 'member'], default: 'member' }) role: 'owner' | 'admin' | 'member';
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }) joinedAt: Date;
}
