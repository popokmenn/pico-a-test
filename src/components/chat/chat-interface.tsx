'use client';

import { useEffect, useRef, useState, useActionState, useLayoutEffect } from 'react';
import type { Message } from '@/lib/types';
import { handleUserQuery } from '@/app/actions';
import { ChatInput } from './chat-input';
import { ChatMessage } from './chat-message';
import { ScrollToBottomButton } from './scroll-to-bottom-button';
import { useToast } from '@/hooks/use-toast';
import { LocationDisplay } from './location-display';
import { generateInitialMessage } from '@/ai/flows/generate-initial-message';

// We'll generate this dynamically now
const initialMessages: Message[] = [];

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [state, formAction] = useActionState(handleUserQuery, null);
  const formRef = useRef<HTMLFormElement>(null);
  const { toast } = useToast();
  const [lastUserQuery, setLastUserQuery] = useState('');
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationInfo, setLocationInfo] = useState<{
    lat: number;
    lng: number;
    address: string;
    loading: boolean;
  } | null>(null);
  const [isLocationRefreshing, setIsLocationRefreshing] = useState(false);
  const [isInitialMessageLoaded, setIsInitialMessageLoaded] = useState(false);

  // Generate initial message on component mount
  useEffect(() => {
    if (!isInitialMessageLoaded) {
      generateInitialMessage()
        .then((result) => {
          const initialMessage: Message = {
            id: '0',
            role: 'assistant',
            content: result.message,
            createdAt: new Date(),
          };
          setMessages([initialMessage]);
          setIsInitialMessageLoaded(true);
        })
        .catch((error) => {
          console.error('Error generating initial message:', error);
          
          // Check if this is a rate limit error
          if (error instanceof Error && (
            error.message.includes('429') || 
            error.message.includes('Too Many Requests') ||
            error.message.includes('quota') ||
            error.message.includes('rate limit')
          )) {
            const rateLimitMessage: Message = {
              id: '0',
              role: 'assistant',
              content: "Maaf, kami sedang mengalami trafik yang tinggi. Meskipun begitu, saya tetap siap membantu Anda mencari tempat-tempat menarik! 🔍",
              createdAt: new Date(),
              isError: true,
              isRateLimit: true,
            };
            setMessages([rateLimitMessage]);
          } else {
            // Fallback to a simple message if AI generation fails
            const fallbackMessage: Message = {
              id: '0',
              role: 'assistant',
              content: "Halo! Saya siap membantu Anda mencari tempat-tempat menarik. Mau cari restoran, kafe, atau tempat lainnya? Ceritakan saja apa yang Anda butuhkan! 🔍",
              createdAt: new Date(),
            };
            setMessages([fallbackMessage]);
          }
          setIsInitialMessageLoaded(true);
        });
    }
  }, [isInitialMessageLoaded]);

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // Enhanced scroll to bottom function with multiple fallbacks
  const scrollToBottom = () => {
    // Use double requestAnimationFrame to ensure DOM has been painted
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Try scrollIntoView first (more reliable for complex content)
        if (bottomRef.current) {
          bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
        // Fallback: scroll the container directly
        else if (scrollAreaRef.current) {
          scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }
      });
    });
  };
  

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const response = await fetch('/api/geocode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ lat, lng }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.address) {
          return data.address;
        }
      }
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  };

  const getCurrentLocation = async () => {
    setIsLocationRefreshing(true);
    setLocationInfo(prev => prev ? { ...prev, loading: true } : null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
      });

      const { latitude, longitude } = position.coords;
      const address = await reverseGeocode(latitude, longitude);

      const newLocationInfo = {
        lat: latitude,
        lng: longitude,
        address,
        loading: false
      };

      setLocationInfo(newLocationInfo);
      setCurrentLocation({ lat: latitude, lng: longitude });
      return { lat: latitude, lng: longitude };
    } catch (error) {
      console.error('Error getting location:', error);
      setLocationInfo({
        lat: 0,
        lng: 0,
        address: 'Unable to get location',
        loading: false
      });
      throw error;
    } finally {
      setIsLocationRefreshing(false);
    }
  };

  useEffect(() => {
    if (state) {
      setMessages(prev => prev.filter(m => m.id !== 'loading'));

      if (state.error) {
        // For rate limit errors, show both a chat message and a toast
        if (state.isRateLimit) {
          setMessages(prev => [
            ...prev,
            {
              id: String(Date.now()),
              role: 'assistant',
              content: state.error,
              createdAt: new Date(),
              isError: true,
              isRateLimit: true,
            },
          ]);
          scrollToBottom();
          
          toast({
            variant: "destructive",
            title: "Trafik tinggi",
            description: "Silakan coba lagi dalam beberapa saat",
          });
        } else {
          // For other errors, just show toast as before
          toast({
            variant: "destructive",
            title: "An error occurred",
            description: state.error,
          });
        }
      } else if (state.requestLocation) {
        // Add location bubble message
        setMessages(prev => [
          ...prev,
          {
            id: String(Date.now()),
            role: 'assistant',
            content: 'Finding your location...',
            createdAt: new Date(),
            location: true,
          },
        ]);
        scrollToBottom();

        getCurrentLocation()
          .then((location) => {
            const formData = new FormData();
            formData.append('query', lastUserQuery);
            formData.append('lat', String(location.lat));
            formData.append('lng', String(location.lng));

            // Add loading message
            setMessages(prev => [
              ...prev.filter(m => m.id !== 'loading'),
              {
                id: 'loading',
                role: 'assistant',
                content: 'Searching with your location...',
                loading: true,
                createdAt: new Date(),
              },
            ]);
            scrollToBottom();

            formAction(formData);
          })
          .catch((error) => {
            setMessages(prev => [
              ...prev,
              {
                id: String(Date.now()),
                role: 'assistant',
                content: "I need your location to find places nearby. Please enable location services in your browser.",
                createdAt: new Date(),
              },
            ]);
            scrollToBottom();
            setTimeout(() => scrollToBottom(), 200);
            toast({
              variant: "destructive",
              title: "Location Error",
              description: "Could not access your location. Please enable location services.",
            });
          });

      } else if (state.places) {
        const newMessages: Message[] = [];

        // For out-of-context responses, add the text message first
        if (state.isOutOfContext && state.text) {
          newMessages.push({
            id: String(Date.now()),
            role: 'assistant' as const,
            content: state.text,
            createdAt: new Date(),
          });
        }

        // Add chat message if available
        if (state.chatMessage) {
          newMessages.push({
            id: String(Date.now() + (state.isOutOfContext && state.text ? 1 : 0)),
            role: 'assistant' as const,
            content: state.chatMessage,
            createdAt: new Date(),
          });
        }

        // Then add places
        newMessages.push({
          id: String(Date.now() + newMessages.length),
          role: 'assistant' as const,
          content: state.places,
          createdAt: new Date(),
        });

        setMessages(prev => [...prev, ...newMessages]);
        // Scroll immediately and then again after a delay to handle complex content rendering
        scrollToBottom();
        setTimeout(() => scrollToBottom(), 300);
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
        scrollToBottom();
        setTimeout(() => scrollToBottom(), 200);
      }
    }
  }, [state, toast, lastUserQuery, formAction]);

  const handleLocationRefresh = () => {
    getCurrentLocation().catch(console.error);
  };

  const handleLocationClose = () => {
    setLocationInfo(null);
    setCurrentLocation(null);
  };

  // Force scroll to bottom (used by floating button)
  const forceScrollToBottom = () => {
    scrollToBottom();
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
    scrollToBottom();
    formAction(formData);
    formRef.current?.reset();
  };

  useLayoutEffect(() => {
    if (messages.length) {
      // Use a small delay to ensure DOM has been updated, especially for complex content
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    }
  }, [messages]);

  return (
    <div className="flex h-full flex-col items-center relative">
      {/* Main content area with messages */}
      <div className="w-full max-w-4xl flex-1 flex flex-col overflow-y-auto h-[90%] mb-[100px]">
        <div ref={scrollAreaRef} className="flex-1 p-4 md:p-6 pr-4">
          {messages.map((message, index) => {
            // Tentukan apakah harus menampilkan avatar
            // Avatar ditampilkan jika:
            // 1. Ini adalah pesan pertama (index 0)
            // 2. Pesan sebelumnya dari pengirim yang berbeda
            const previousMessage = index > 0 ? messages[index - 1] : null;
            const showAvatar = !previousMessage || previousMessage.role !== message.role;

            // Tentukan apakah ini pesan terakhir dari pengirim (untuk menambah margin bottom)
            const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
            const isLastInGroup = !nextMessage || nextMessage.role !== message.role;

            // Tentukan spacing
            const marginTop = index === 0 ? '' : showAvatar ? 'mt-6' : 'mt-2';
            const marginBottom = isLastInGroup ? 'mb-4' : '';

            return (
              <div key={message.id} className={`${marginTop} ${marginBottom}`}>
                <ChatMessage
                  message={message}
                  showAvatar={showAvatar}
                  locationInfo={message.location ? locationInfo || undefined : undefined}
                  onLocationRefresh={handleLocationRefresh}
                  onLocationClose={handleLocationClose}
                  isLocationRefreshing={isLocationRefreshing}
                />
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>
      
      {/* Fixed input at bottom */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border p-4 md:p-6">
        <div className="w-full max-w-4xl mx-auto">
          <ChatInput formRef={formRef} action={onFormSubmit} />
        </div>
      </div>
      
      <ScrollToBottomButton
        scrollAreaRef={scrollAreaRef}
        onScrollToBottom={scrollToBottom}
      />
    </div>
  );
}
