import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('ai_messages')
export class AiMessage {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() conversationId: string;
  @Column({ type: 'enum', enum: ['user', 'assistant'] }) role: 'user' | 'assistant';
  @Column({ type: 'text' }) content: string;
  @Column({ default: 0 }) tokenCount: number;
  @CreateDateColumn() createdAt: Date;
}
