'use client';

import { useEffect, useRef, useState } from 'react';
import { useFormState } from 'react-dom';
import type { Message } from '@/lib/types';
import { handleUserQuery } from '@/app/actions';
import { ChatInput } from './chat-input';
import { ChatMessage } from './chat-message';
import { useToast } from '@/hooks/use-toast';

const initialMessages: Message[] = [
  {
    id: '0',
    role: 'assistant',
    content: "Hello! I am UniversalFinder. What are you looking for today? For example, 'cafes in Paris' or 'museums near me'. I can use your location for nearby searches.",
    createdAt: new Date(),
  },
];

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [state, formAction] = useFormState(handleUserQuery, null);
  const formRef = useRef<HTMLFormElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [lastUserQuery, setLastUserQuery] = useState('');

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (state) {
      setMessages(prev => prev.filter(m => m.id !== 'loading'));
      
      if (state.error) {
        toast({
          variant: "destructive",
          title: "An error occurred",
          description: state.error,
        });
      } else if (state.requestLocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            const formData = new FormData();
            formData.append('query', lastUserQuery);
            formData.append('lat', String(latitude));
            formData.append('lng', String(longitude));
            formAction(formData);
          },
          (error) => {
             setMessages(prev => [
              ...prev,
              {
                id: String(Date.now()),
                role: 'assistant',
                content: "I need your location to find places nearby. Please enable location services in your browser.",
                createdAt: new Date(),
              },
            ]);
            toast({
              variant: "destructive",
              title: "Location Error",
              description: "Could not access your location. Please enable location services.",
            });
          }
        );

      } else if (state.places) {
        setMessages(prev => [
          ...prev,
          {
            id: String(Date.now()),
            role: 'assistant',
            content: state.places,
            createdAt: new Date(),
          },
        ]);
      } else if (state.text) {
         setMessages(prev => [
          ...prev,
          {
            id: String(Date.now()),
            role: 'assistant',
            content: state.text,
            createdAt: new Date(),
          },
        ]);
      }
    }
  }, [state, toast, lastUserQuery]);

  const onFormSubmit = (formData: FormData) => {
    const query = formData.get('query') as string;
    if (!query.trim()) return;

    setLastUserQuery(query);

    setMessages(prev => [
      ...prev,
      {
        id: String(Date.now()),
        role: 'user',
        content: query,
        createdAt: new Date(),
      },
      {
        id: 'loading',
        role: 'assistant',
        content: 'thinking',
        createdAt: new Date(),
      },
    ]);
    formAction(formData);
    formRef.current?.reset();
  };

  return (
    <div className="flex h-full flex-col items-center">
      <div className="w-full max-w-4xl flex-1 flex flex-col p-4 md:p-6">
        <div ref={scrollAreaRef} className="flex-1 overflow-y-auto space-y-6 pr-4">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
        </div>
        <div className="mt-4">
          <ChatInput formRef={formRef} action={onFormSubmit} />
        </div>
      </div>
    </div>
  );
}
