import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import { User } from '../entities/user.entity';
import { Organization } from '../entities/organization.entity';
import { OrganizationMember } from '../entities/organization-member.entity';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Organization) private readonly orgRepo: Repository<Organization>,
    @InjectRepository(OrganizationMember) private readonly memberRepo: Repository<OrganizationMember>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.userRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.userRepo.save(this.userRepo.create({ name: dto.name, email: dto.email, passwordHash }));

    const slug = dto.organizationName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + nanoid(4);
    const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const org = await this.orgRepo.save(this.orgRepo.create({ name: dto.organizationName, slug, trialEndsAt }));

    await this.memberRepo.save(this.memberRepo.create({ organizationId: org.id, userId: user.id, role: 'owner' }));

    const tokens = this.generateTokens(user, org.id);
    return { user: { id: user.id, email: user.email, name: user.name }, organization: { id: org.id, name: org.name, slug, plan: org.plan }, ...tokens };
  }

  async login(dto: { email: string; password: string }) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) throw new UnauthorizedException('Invalid credentials');
    const member = await this.memberRepo.findOne({ where: { userId: user.id }, relations: ['organization'] });
    const tokens = this.generateTokens(user, member?.organizationId);
    return { user: { id: user.id, email: user.email, name: user.name }, organization: member?.organization ?? null, ...tokens };
  }

  generateTokens(user: User, organizationId?: string) {
    const payload = { sub: user.id, email: user.email, name: user.name, organizationId };
    return {
      accessToken: this.jwtService.sign(payload, { secret: this.config.get('JWT_SECRET'), expiresIn: this.config.get('JWT_EXPIRES_IN') }),
      refreshToken: this.jwtService.sign(payload, { secret: this.config.get('JWT_REFRESH_SECRET'), expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN') }),
    };
  }

  refreshTokens(token: string) {
    try {
      const payload = this.jwtService.verify(token, { secret: this.config.get('JWT_REFRESH_SECRET') });
      const user = { id: payload.sub, email: payload.email, name: payload.name } as User;
      return this.generateTokens(user, payload.organizationId);
    } catch { throw new UnauthorizedException('Invalid refresh token'); }
  }
}
