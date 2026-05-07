import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { Response } from 'express';
import { AiConversation } from '../entities/ai-conversation.entity';
import { AiMessage } from '../entities/ai-message.entity';
import { UsageService } from '../usage/usage.service';

@Injectable()
export class AiService {
  private anthropic: Anthropic;

  constructor(
    @InjectRepository(AiConversation) private convRepo: Repository<AiConversation>,
    @InjectRepository(AiMessage) private msgRepo: Repository<AiMessage>,
    private readonly usage: UsageService,
    private readonly config: ConfigService,
  ) {
    this.anthropic = new Anthropic({ apiKey: config.get('ANTHROPIC_API_KEY') });
  }

  async streamChat(orgId: string, userId: string, convId: string | null, userMessage: string, res: Response) {
    await this.usage.checkLimit(orgId, 'ai_tokens');

    let conversation: AiConversation;
    if (convId) {
      conversation = await this.convRepo.findOneOrFail({ where: { id: convId } });
      if (conversation.organizationId !== orgId) throw new ForbiddenException();
    } else {
      conversation = await this.convRepo.save(
        this.convRepo.create({ organizationId: orgId, userId, title: userMessage.slice(0, 60) }),
      );
    }

    const history = await this.msgRepo.find({ where: { conversationId: conversation.id }, order: { createdAt: 'ASC' } });
    const userMsg = await this.msgRepo.save(
      this.msgRepo.create({ conversationId: conversation.id, role: 'user', content: userMessage }),
    );

    const messages = [...history, userMsg].map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.write(`data: ${JSON.stringify({ conversationId: conversation.id })}\n\n`);

    let assistantText = '';
    let inputTokens = 0;
    let outputTokens = 0;

    const stream = await this.anthropic.messages.stream({
      model: conversation.model,
      max_tokens: 2048,
      messages,
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        assistantText += chunk.delta.text;
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`);
      }
      if (chunk.type === 'message_start') {
        inputTokens = chunk.message.usage.input_tokens;
      }
      if (chunk.type === 'message_delta') {
        outputTokens = chunk.usage.output_tokens;
      }
    }

    const totalTokens = inputTokens + outputTokens;
    await this.msgRepo.save(
      this.msgRepo.create({ conversationId: conversation.id, role: 'assistant', content: assistantText, tokenCount: totalTokens }),
    );
    await this.usage.recordUsage(orgId, userId, 'ai_tokens', totalTokens);

    res.write(`data: ${JSON.stringify({ done: true, tokens: totalTokens })}\n\n`);
    res.end();
  }

  async getConversations(orgId: string) {
    return this.convRepo.find({ where: { organizationId: orgId }, order: { updatedAt: 'DESC' } });
  }

  async getMessages(orgId: string, convId: string) {
    const conv = await this.convRepo.findOne({ where: { id: convId } });
    if (!conv) throw new NotFoundException();
    if (conv.organizationId !== orgId) throw new ForbiddenException();
    return this.msgRepo.find({ where: { conversationId: convId }, order: { createdAt: 'ASC' } });
  }

  async deleteConversation(orgId: string, convId: string) {
    const conv = await this.convRepo.findOneOrFail({ where: { id: convId } });
    if (conv.organizationId !== orgId) throw new ForbiddenException();
    await this.msgRepo.delete({ conversationId: convId });
    await this.convRepo.remove(conv);
    return { deleted: true };
  }
}
