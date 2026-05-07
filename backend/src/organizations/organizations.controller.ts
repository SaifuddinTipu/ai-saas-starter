import { Controller, Get, Delete, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgs: OrganizationsService) {}

  @Get('me')
  getMyOrg(@CurrentUser() user: any) {
    return this.orgs.getMyOrg(user.organizationId);
  }

  @Get('me/members')
  getMembers(@CurrentUser() user: any) {
    return this.orgs.getMembers(user.organizationId);
  }

  @Delete('me/members/:userId')
  removeMember(@Param('userId') userId: string, @CurrentUser() user: any) {
    return this.orgs.removeMember(user.organizationId, user.sub, userId);
  }

  @Patch('me/members/:userId/role')
  updateRole(@Param('userId') userId: string, @Body() body: { role: 'admin' | 'member' }, @CurrentUser() user: any) {
    return this.orgs.updateMemberRole(user.organizationId, user.sub, userId, body.role);
  }
}
