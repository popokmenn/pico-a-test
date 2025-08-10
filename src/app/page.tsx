'use client';

import { APIProvider } from '@vis.gl/react-google-maps';
import { ChatInterface } from '@/components/chat/chat-interface';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-center font-headline text-2xl text-destructive">
              Configuration Missing
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground">
              Please provide your Google Maps API key in the environment variables.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Create a file named <code>.env.local</code> in the root of your project and add the following line:
            </p>
            <code className="mt-2 block rounded-md bg-muted p-3 text-sm text-foreground">
              NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=YOUR_API_KEY_HERE
            </code>
            <p className="mt-4 text-xs text-muted-foreground">
              You will need to restart your development server after creating the file.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <main className="h-screen w-screen overflow-hidden bg-background">
        <ChatInterface />
      </main>
    </APIProvider>
  );
}
