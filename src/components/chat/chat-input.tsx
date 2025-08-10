'use client';

import { useRef, type RefObject } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SendHorizonal } from 'lucide-react';

interface ChatInputProps {
  formRef: RefObject<HTMLFormElement>;
  action: (formData: FormData) => void;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="icon" disabled={pending} aria-label="Send message">
      <SendHorizonal className="h-5 w-5" />
    </Button>
  );
}

export function ChatInput({ formRef, action }: ChatInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form ref={formRef} action={action} className="flex gap-2 items-center">
      <Input
        ref={inputRef}
        name="query"
        placeholder="Ask for a place..."
        className="flex-1 bg-card border-border shadow-sm text-base"
        autoComplete="off"
      />
      <SubmitButton />
    </form>
  );
}
