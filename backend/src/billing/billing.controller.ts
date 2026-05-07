import { Controller, Post, Body, Headers, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('checkout')
  checkout(@Body() body: { priceId: string }, @CurrentUser() user: any) {
    return this.billing.createCheckoutSession(user.organizationId, user.email, body.priceId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('portal')
  portal(@CurrentUser() user: any) {
    return this.billing.createPortalSession(user.organizationId);
  }

  @Post('webhook')
  webhook(@Req() req: Request, @Headers('stripe-signature') sig: string) {
    return this.billing.handleWebhook((req as any).rawBody, sig);
  }
}
