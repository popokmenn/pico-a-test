import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { User } from 'lucide-react';

export function UserAvatar({ className }: { className?: string }) {
  return (
    <Avatar className={cn('bg-secondary', className)}>
      <AvatarFallback className="text-secondary-foreground">
        <User className="h-5 w-5" />
      </AvatarFallback>
    </Avatar>
  );
}
