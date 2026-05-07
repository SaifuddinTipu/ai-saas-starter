import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';
import { OrganizationMember } from '../entities/organization-member.entity';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization) private orgRepo: Repository<Organization>,
    @InjectRepository(OrganizationMember) private memberRepo: Repository<OrganizationMember>,
  ) {}

  async getMyOrg(orgId: string) {
    return this.orgRepo.findOneOrFail({ where: { id: orgId } });
  }

  async getMembers(orgId: string) {
    return this.memberRepo.find({ where: { organizationId: orgId }, relations: ['user'] });
  }

  async removeMember(orgId: string, requesterId: string, targetUserId: string) {
    const requester = await this.memberRepo.findOne({ where: { organizationId: orgId, userId: requesterId } });
    if (!requester || !['owner', 'admin'].includes(requester.role)) throw new ForbiddenException();
    const target = await this.memberRepo.findOne({ where: { organizationId: orgId, userId: targetUserId } });
    if (!target) throw new NotFoundException();
    if (target.role === 'owner') throw new ForbiddenException('Cannot remove owner');
    await this.memberRepo.remove(target);
    return { removed: true };
  }

  async updateMemberRole(orgId: string, requesterId: string, targetUserId: string, role: 'admin' | 'member') {
    const requester = await this.memberRepo.findOne({ where: { organizationId: orgId, userId: requesterId } });
    if (!requester || requester.role !== 'owner') throw new ForbiddenException();
    const target = await this.memberRepo.findOne({ where: { organizationId: orgId, userId: targetUserId } });
    if (!target) throw new NotFoundException();
    target.role = role;
    await this.memberRepo.save(target);
    return target;
  }
}
