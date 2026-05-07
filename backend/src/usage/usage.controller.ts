import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UsageService } from './usage.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('usage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('usage')
export class UsageController {
  constructor(private readonly usage: UsageService) {}

  @Get('me')
  getMyUsage(@CurrentUser() user: any) {
    return this.usage.getMonthlyUsage(user.organizationId);
  }

  @Get('me/limit')
  checkLimit(@CurrentUser() user: any) {
    return this.usage.checkLimit(user.organizationId, 'ai_tokens');
  }
}
