import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OrganizationsService } from './organizations.service';
import { Organization } from '../entities/organization.entity';
import { OrganizationMember } from '../entities/organization-member.entity';

const mockRepo = () => ({ findOne: jest.fn(), findOneOrFail: jest.fn(), remove: jest.fn(), save: jest.fn(), find: jest.fn() });

describe('OrganizationsService', () => {
  let service: OrganizationsService;
  let memberRepo: ReturnType<typeof mockRepo>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        OrganizationsService,
        { provide: getRepositoryToken(Organization), useFactory: mockRepo },
        { provide: getRepositoryToken(OrganizationMember), useFactory: mockRepo },
      ],
    }).compile();

    service = module.get(OrganizationsService);
    memberRepo = module.get(getRepositoryToken(OrganizationMember));
  });

  it('removeMember throws ForbiddenException if requester is not admin/owner', async () => {
    memberRepo.findOne.mockResolvedValueOnce({ role: 'member', organizationId: 'o1', userId: 'u1' });
    await expect(service.removeMember('o1', 'u1', 'u2')).rejects.toThrow(ForbiddenException);
  });

  it('removeMember throws NotFoundException if target not found', async () => {
    memberRepo.findOne
      .mockResolvedValueOnce({ role: 'admin', organizationId: 'o1', userId: 'u1' })
      .mockResolvedValueOnce(null);
    await expect(service.removeMember('o1', 'u1', 'u2')).rejects.toThrow(NotFoundException);
  });

  it('removeMember succeeds and calls repo.remove', async () => {
    const target = { role: 'member', organizationId: 'o1', userId: 'u2' };
    memberRepo.findOne
      .mockResolvedValueOnce({ role: 'admin', organizationId: 'o1', userId: 'u1' })
      .mockResolvedValueOnce(target);
    memberRepo.remove.mockResolvedValue({});
    const result = await service.removeMember('o1', 'u1', 'u2');
    expect(memberRepo.remove).toHaveBeenCalledWith(target);
    expect(result.removed).toBe(true);
  });
});
