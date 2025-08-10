'use server';

import { understandUserIntent } from '@/ai/flows/understand-user-intent';
import type { Place } from '@/lib/types';
import { z } from 'zod';

const FormSchema = z.object({
  query: z.string().min(1, 'Query cannot be empty.'),
  lat: z.string().optional(),
  lng: z.string().optional(),
});

export async function handleUserQuery(prevState: any, formData: FormData) {
  try {
    const validatedFields = FormSchema.safeParse({
      query: formData.get('query'),
      lat: formData.get('lat'),
      lng: formData.get('lng'),
    });

    console.log(validatedFields)

    if (!validatedFields.success) {
      return { places: null, error: 'Invalid query.' };
    }

    const { query, lat, lng } = validatedFields.data;

    const intent = await understandUserIntent({ query });

    if (intent.useCurrentUserLocation && (!lat || !lng)) {
      return {
        requestLocation: true,
        placeType: intent.placeType
      };
    }
    
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      throw new Error('Google Maps API key is not configured.');
    }
    
    let url: string;

    if (intent.useCurrentUserLocation && lat && lng) {
        url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat}%2C${lng}&rankby=distance&type=${encodeURIComponent(intent.placeType)}&key=${apiKey}`;
    } else {
        const searchQuery = `${intent.placeType} in ${intent.location}`;
        url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
          searchQuery
        )}&key=${apiKey}`;
    }


    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Google Maps API Error:', errorData);
      throw new Error(errorData.error_message || 'Failed to fetch places from Google Maps API.');
    }

    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.error('Google Maps API Status Error:', data);
      throw new Error(data.error_message || `API returned status: ${data.status}`);
    }
    
    if (data.status === 'ZERO_RESULTS' || !data.results || data.results.length === 0) {
      const locationForMessage = intent.useCurrentUserLocation ? "your area" : intent.location;
      return { text: `Sorry, I couldn't find any ${intent.placeType} in ${locationForMessage}. Try another search?` };
    }

    const places: Place[] = data.results.map((p: any) => ({
      id: p.place_id,
      name: p.name,
      address: p.vicinity || p.formatted_address,
      rating: p.rating,
      isOpen: p.opening_hours?.open_now,
      location: p.geometry.location,
      photoReference: p.photos?.[0]?.photo_reference,
    })).slice(0, 5); // Limit to 5 results to keep the UI clean

    return { places };
  } catch (error) {
    console.error('Error handling user query:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { places: null, error: errorMessage };
  }
}
