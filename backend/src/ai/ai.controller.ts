import { Controller, Post, Get, Delete, Body, Param, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';
import { AiService } from './ai.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('chat')
  chat(
    @Body() body: { message: string; conversationId?: string },
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    return this.ai.streamChat(user.organizationId, user.sub, body.conversationId ?? null, body.message, res);
  }

  @Get('conversations')
  getConversations(@CurrentUser() user: any) {
    return this.ai.getConversations(user.organizationId);
  }

  @Get('conversations/:id/messages')
  getMessages(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ai.getMessages(user.organizationId, id);
  }

  @Delete('conversations/:id')
  deleteConversation(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ai.deleteConversation(user.organizationId, id);
  }
}
