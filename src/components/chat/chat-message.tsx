'use client';

import { cn } from '@/lib/utils';
import type { Message } from '@/lib/types';
import { UserAvatar } from './user-avatar';
import { AiAvatar } from './ai-avatar';
import { PlaceCard } from './place-card';
import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex items-start gap-4', isUser && 'justify-end')}>
      {!isUser && <AiAvatar />}
      <div className={cn('flex flex-col gap-2 max-w-[85%]', isUser ? 'items-end' : 'items-start')}>
        {Array.isArray(message.content) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {message.content.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>
        ) : message.content === 'thinking' ? (
          <Card className="bg-card/80">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Thinking...</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div
            className={cn(
              'rounded-xl p-3 px-4 shadow-md',
              isUser
                ? 'bg-primary text-primary-foreground rounded-br-none'
                : 'bg-card text-card-foreground rounded-bl-none'
            )}
          >
            <p className="text-base">{message.content as string}</p>
          </div>
        )}
      </div>
      {isUser && <UserAvatar />}
    </div>
  );
}
