'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ScrollToBottomButtonProps {
  scrollAreaRef: React.RefObject<HTMLDivElement>;
  onScrollToBottom?: () => void;
  className?: string;
}

export function ScrollToBottomButton({ scrollAreaRef, onScrollToBottom, className }: ScrollToBottomButtonProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    if (!scrollArea) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scrollArea;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100; // threshold 100px
      setIsVisible(!isAtBottom);
    };

    scrollArea.addEventListener('scroll', handleScroll);
    handleScroll(); // Check initial state

    return () => scrollArea.removeEventListener('scroll', handleScroll);
  }, [scrollAreaRef]);

  const scrollToBottom = () => {
    if (onScrollToBottom) {
      onScrollToBottom();
    } else if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
    setUnreadCount(0);
  };

  if (!isVisible) return null;

  return (
    <div className={cn("fixed bottom-32 right-6 z-50", className)}>
      <Button
        onClick={scrollToBottom}
        size="sm"
        className="h-10 w-10 rounded-full shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground relative"
      >
        <ChevronDown className="h-4 w-4" />
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs font-medium flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </div>
        )}
      </Button>
    </div>
  );
}
