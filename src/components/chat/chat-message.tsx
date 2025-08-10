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
                : message.isError && message.isRateLimit
                ? 'bg-orange-50 border border-orange-200 text-orange-800 rounded-bl-none dark:bg-orange-950 dark:border-orange-800 dark:text-orange-200'
                : message.isError
                ? 'bg-red-50 border border-red-200 text-red-800 rounded-bl-none dark:bg-red-950 dark:border-red-800 dark:text-red-200'
                : 'bg-card text-card-foreground rounded-bl-none'
            )}
          >
            {message.isRateLimit && (
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center justify-center w-5 h-5 rounded-full bg-orange-200 dark:bg-orange-800">
                  <span className="text-xs">⏱️</span>
                </div>
                <span className="text-sm font-medium">Trafik Tinggi</span>
              </div>
            )}
            <p className="text-base">{message.content as string}</p>
            {message.isRateLimit && (
              <div className="mt-2 pt-2 border-t border-orange-200 dark:border-orange-800">
                <p className="text-sm opacity-80">
                  💡 Tips: Coba lagi setelah beberapa detik, atau gunakan pencarian sederhana terlebih dahulu.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      {isUser && showAvatar && <UserAvatar />}
      {isUser && !showAvatar && <div className="w-10" />} {/* Spacer untuk menjaga alignment */}
    </div>
  );
}
