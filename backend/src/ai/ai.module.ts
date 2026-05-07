import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiConversation } from '../entities/ai-conversation.entity';
import { AiMessage } from '../entities/ai-message.entity';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [TypeOrmModule.forFeature([AiConversation, AiMessage]), UsageModule],
  providers: [AiService],
  controllers: [AiController],
})
export class AiModule {}
