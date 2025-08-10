'use client';

import { cn } from '@/lib/utils';
import type { Message } from '@/lib/types';
import { UserAvatar } from './user-avatar';
import { AiAvatar } from './ai-avatar';
import { PlaceCard } from './place-card';
import { TypingIndicator } from './typing-indicator';
import { LocationBubble } from './location-bubble';

interface ChatMessageProps {
  message: Message;
  showAvatar?: boolean;
  locationInfo?: {
    lat: number;
    lng: number;
    address: string;
    loading: boolean;
  };
  onLocationRefresh?: () => void;
  onLocationClose?: () => void;
  isLocationRefreshing?: boolean;
}

export function ChatMessage({ 
  message, 
  showAvatar = true, 
  locationInfo,
  onLocationRefresh,
  onLocationClose,
  isLocationRefreshing = false
}: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex items-start gap-4', isUser && 'justify-end')}>
      {!isUser && showAvatar && <AiAvatar />}
      {!isUser && !showAvatar && <div className="w-10" />} {/* Spacer untuk menjaga alignment */}
      <div className={cn('flex flex-col gap-2 max-w-[85%]', isUser ? 'items-end' : 'items-start')}>
        {Array.isArray(message.content) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {message.content.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>
        ) : message.content === 'thinking' ? (
          <TypingIndicator />
        ) : message.content === 'searching with your location...' ? (
          <TypingIndicator message="Mencari tempat di sekitar Anda..." />
        ) : message.location && locationInfo ? (
          <LocationBubble
            locationInfo={locationInfo}
            onRefresh={onLocationRefresh!}
            onClose={onLocationClose!}
            isRefreshing={isLocationRefreshing}
          />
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
      {isUser && showAvatar && <UserAvatar />}
      {isUser && !showAvatar && <div className="w-10" />} {/* Spacer untuk menjaga alignment */}
    </div>
  );
}
