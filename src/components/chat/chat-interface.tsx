'use client';

import { useEffect, useRef, useState, useActionState } from 'react';
import type { Message } from '@/lib/types';
import { handleUserQuery } from '@/app/actions';
import { ChatInput } from './chat-input';
import { ChatMessage } from './chat-message';
import { LocationDisplay } from './location-display';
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
  const [state, formAction] = useActionState(handleUserQuery, null);
  const formRef = useRef<HTMLFormElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [lastUserQuery, setLastUserQuery] = useState('');
  const [showLocationDisplay, setShowLocationDisplay] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Auto scroll to bottom when messages change or location display changes
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollArea = scrollAreaRef.current;
      // Use setTimeout to ensure DOM has updated
      setTimeout(() => {
        scrollArea.scrollTo({
          top: scrollArea.scrollHeight,
          behavior: 'smooth'
        });
      }, 100);
    }
  }, [messages, showLocationDisplay]);

  console.log('state', state);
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
        setShowLocationDisplay(true);
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setCurrentLocation({ lat: latitude, lng: longitude });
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
        const newMessages: Message[] = [];
        
        // Add chat message first if available
        if (state.chatMessage) {
          newMessages.push({
            id: String(Date.now()),
            role: 'assistant' as const,
            content: state.chatMessage,
            createdAt: new Date(),
          });
        }
        
        // Then add places
        newMessages.push({
          id: String(Date.now() + 1),
          role: 'assistant' as const,
          content: state.places,
          createdAt: new Date(),
        });

        setMessages(prev => [...prev, ...newMessages]);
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
  }, [state, toast, lastUserQuery, formAction]);

  const handleLocationUpdate = (lat: number, lng: number) => {
    setCurrentLocation({ lat, lng });
    // If there's a pending query that needs location, rerun it
    if (lastUserQuery) {
      const formData = new FormData();
      formData.append('query', lastUserQuery);
      formData.append('lat', String(lat));
      formData.append('lng', String(lng));
      
      // Add loading message
      setMessages(prev => [
        ...prev.filter(m => m.id !== 'loading'),
        {
          id: 'loading',
          role: 'assistant',
          content: 'searching with your location...',
          createdAt: new Date(),
        },
      ]);
      
      formAction(formData);
    }
  };

  const handleCloseLocation = () => {
    setShowLocationDisplay(false);
    setCurrentLocation(null);
  };

  const onFormSubmit = (formData: FormData) => {
    const query = formData.get('query') as string;
    if (!query.trim()) return;

    setLastUserQuery(query);

    // Add current location to form data if available
    if (currentLocation) {
      formData.append('lat', String(currentLocation.lat));
      formData.append('lng', String(currentLocation.lng));
    }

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
    <div className="flex h-full flex-col items-center overflow-auto">
      <div className="w-full max-w-4xl flex-1 flex flex-col p-4 md:p-6">
        {showLocationDisplay && (
          <LocationDisplay 
            onLocationUpdate={handleLocationUpdate}
            onClose={handleCloseLocation}
          />
        )}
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
