import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { User } from '../entities/user.entity';
import { Organization } from '../entities/organization.entity';
import { OrganizationMember } from '../entities/organization-member.entity';

jest.mock('nanoid', () => ({ nanoid: () => 'abcd' }));

const mockUserRepo = () => ({ findOne: jest.fn(), save: jest.fn(), create: jest.fn((x) => x) });
const mockOrgRepo = () => ({ save: jest.fn(), create: jest.fn((x) => x) });
const mockMemberRepo = () => ({ save: jest.fn(), create: jest.fn((x) => x), findOne: jest.fn() });

describe('AuthService', () => {
  let service: AuthService;
  let userRepo: ReturnType<typeof mockUserRepo>;
  let orgRepo: ReturnType<typeof mockOrgRepo>;
  let memberRepo: ReturnType<typeof mockMemberRepo>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useFactory: mockUserRepo },
        { provide: getRepositoryToken(Organization), useFactory: mockOrgRepo },
        { provide: getRepositoryToken(OrganizationMember), useFactory: mockMemberRepo },
        { provide: JwtService, useValue: { sign: jest.fn().mockReturnValue('token'), verify: jest.fn() } },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue('secret') } },
      ],
    }).compile();

    service = module.get(AuthService);
    userRepo = module.get(getRepositoryToken(User));
    orgRepo = module.get(getRepositoryToken(Organization));
    memberRepo = module.get(getRepositoryToken(OrganizationMember));
  });

  it('throws ConflictException if email already registered', async () => {
    userRepo.findOne.mockResolvedValue({ id: '1', email: 'a@b.com' });
    await expect(service.register({ email: 'a@b.com', password: '123', name: 'A', organizationName: 'Acme' })).rejects.toThrow(ConflictException);
  });

  it('register creates user, org, and member', async () => {
    userRepo.findOne.mockResolvedValue(null);
    userRepo.save.mockResolvedValue({ id: 'u1', email: 'a@b.com', name: 'A', passwordHash: 'h' });
    orgRepo.save.mockResolvedValue({ id: 'o1', name: 'Acme', slug: 'acme-abcd', plan: 'free' });
    memberRepo.save.mockResolvedValue({});

    const result = await service.register({ email: 'a@b.com', password: '123', name: 'A', organizationName: 'Acme' });
    expect(orgRepo.save).toHaveBeenCalled();
    expect(memberRepo.save).toHaveBeenCalled();
    expect(result.user.email).toBe('a@b.com');
  });

  it('login throws UnauthorizedException for wrong password', async () => {
    userRepo.findOne.mockResolvedValue({ id: 'u1', email: 'a@b.com', passwordHash: await bcrypt.hash('correct', 10) });
    await expect(service.login({ email: 'a@b.com', password: 'wrong' })).rejects.toThrow(UnauthorizedException);
  });

  it('refreshTokens throws for invalid token', () => {
    const jwtService = { sign: jest.fn(), verify: jest.fn().mockImplementation(() => { throw new Error(); }) };
    (service as any).jwtService = jwtService;
    expect(() => service.refreshTokens('bad')).toThrow(UnauthorizedException);
  });
});
