'use client';

import { Card, CardContent } from '../ui/card';

interface TypingIndicatorProps {
  message?: string;
}

export function TypingIndicator({ message = "AI sedang mengetik..." }: TypingIndicatorProps) {
  return (
    <Card className="bg-card/80 border-none shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 text-muted-foreground">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2 h-2 bg-current rounded-full animate-bounce"></div>
          </div>
          <span className="text-sm font-medium">{message}</span>
        </div>
      </CardContent>
    </Card>
  );
}
