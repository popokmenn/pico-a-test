'use server';

import { understandUserIntent } from '@/ai/flows/understand-user-intent';
import { generateChatMessage } from '@/ai/flows/generate-chat-message';
import { handleOutOfContext } from '@/ai/flows/handle-out-of-context';
import type { Place } from '@/lib/types';
import { z } from 'zod';

const FormSchema = z.object({
  query: z.string().min(1, 'Query cannot be empty.'),
  lat: z.string().nullable().optional(),
  lng: z.string().nullable().optional(),
});

export async function handleUserQuery(prevState: any, formData: FormData) {
  try {

    const rawData = {
      query: formData.get('query'),
      lat: formData.get('lat'),
      lng: formData.get('lng'),
    };

    const validatedFields = FormSchema.safeParse(rawData);

    if (!validatedFields.success) {
      console.error('Validation errors:', validatedFields.error.errors);
      return { places: null, error: `Invalid query: ${validatedFields.error.errors.map(e => e.message).join(', ')}` };
    }

    const { query, lat, lng } = validatedFields.data;

    // First, check if this is actually a place search query
    const contextAnalysis = await handleOutOfContext({ query });
    
    if (!contextAnalysis.isPlaceSearch) {
      // User is asking for something outside of place search
      let response = contextAnalysis.naturalResponse;
      
      // Only suggest places if the AI determined it would be helpful
      if (contextAnalysis.shouldSuggestPlaces && contextAnalysis.suggestedPlaceType && lat && lng && lat !== 'null' && lng !== 'null') {
        try {
          const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
          if (apiKey) {
            const searchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=5000&type=${encodeURIComponent(contextAnalysis.suggestedPlaceType)}&key=${apiKey}`;
            const searchResponse = await fetch(searchUrl);
            
            if (searchResponse.ok) {
              const searchData = await searchResponse.json();
              if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
                const suggestedPlaces: Place[] = searchData.results.slice(0, 3).map((p: any) => ({
                  id: p.place_id,
                  name: p.name,
                  address: p.vicinity || p.formatted_address,
                  rating: p.rating,
                  isOpen: p.opening_hours?.open_now,
                  location: p.geometry.location,
                  photoReference: p.photos?.[0]?.photo_reference,
                }));
                
                return {
                  text: response,
                  places: suggestedPlaces,
                  chatMessage: "Mungkin ini bisa membantu:",
                  isOutOfContext: true
                };
              }
            }
          }
        } catch (error) {
          console.error('Error fetching suggested places:', error);
        }
      }
      
      // Just return the response without places
      return { 
        text: response,
        isOutOfContext: true 
      };
    }

    const intent = await understandUserIntent({ query });

    if (intent.useCurrentUserLocation && (!lat || !lng || lat === 'null' || lng === 'null')) {
      return {
        requestLocation: true,
        placeType: intent.placeType
      };
    }

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    console.log('Google Maps API key check:', apiKey ? 'Present' : 'Missing');
    if (!apiKey) {
      console.error('Google Maps API key is missing from environment variables');
      throw new Error('Google Maps API key is not configured. Please set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in your environment variables.');
    }

    let url: string;
    if (intent.useCurrentUserLocation && lat && lng && lat !== 'null' && lng !== 'null') {
      console.log('Using nearby search with location:', { lat, lng, placeType: intent.placeType });
      
      // Extract keywords from original query to make search more specific
      const stopWords = ['near', 'me', 'terdekat', 'sekitar', 'di', 'dekat', 'around', 'close', 'nearby', 'saya', 'lokasi', 'tempat'];
      const queryWords = query.toLowerCase().split(' ').filter(word => 
        word.length > 2 && !stopWords.includes(word)
      );
      const keyword = queryWords.join(' ').trim();
      
      console.log('Extracted keyword from query:', { originalQuery: query, extractedKeyword: keyword });
      
      // Use text search with location bias for better variety
      // This gives more varied results than nearby search with rankby=distance
      const searchQuery = keyword || intent.placeType;
      url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(searchQuery)}&location=${lat},${lng}&radius=5000&key=${apiKey}`;
    } else {
      console.log('Using text search with location:', intent.location);
      const searchQuery = `${intent.placeType} in ${intent.location}`;
      url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
        searchQuery
      )}&key=${apiKey}`;
    }

    console.log('url', url);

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
      // If no results with specific search, try with just place type for nearby search
      if (intent.useCurrentUserLocation && lat && lng && lat !== 'null' && lng !== 'null') {
        console.log('No results with specific keyword, trying fallback with place type only');
        const fallbackUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=${encodeURIComponent(intent.placeType)}&key=${apiKey}`;
        console.log('Fallback URL:', fallbackUrl);
        
        const fallbackResponse = await fetch(fallbackUrl);
        if (fallbackResponse.ok) {
          const fallbackData = await fallbackResponse.json();
          if (fallbackData.status === 'OK' && fallbackData.results && fallbackData.results.length > 0) {
            console.log('Fallback search successful, found results:', fallbackData.results.length);
            const places: Place[] = fallbackData.results.map((p: any) => ({
              id: p.place_id,
              name: p.name,
              address: p.vicinity || p.formatted_address,
              rating: p.rating,
              isOpen: p.opening_hours?.open_now,
              location: p.geometry.location,
              photoReference: p.photos?.[0]?.photo_reference,
            })).slice(0, 5);

            // Generate natural chat message for fallback results
            const chatMessageResult = await generateChatMessage({
              query,
              placeType: intent.placeType,
              locationName: "sekitar lokasi Anda",
              resultCount: places.length,
              useCurrentUserLocation: true
            });
            
            const chatMessage = chatMessageResult.message;

            return { 
              places,
              chatMessage,
              locationName: "sekitar lokasi Anda"
            };
          }
        }
      }
      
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

    // Get location name for chat message
    let locationName = "your area";
    if (intent.useCurrentUserLocation && lat && lng && lat !== 'null' && lng !== 'null') {
      try {
        const geocodeResponse = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
        );
        if (geocodeResponse.ok) {
          const geocodeData = await geocodeResponse.json();
          if (geocodeData.status === 'OK' && geocodeData.results && geocodeData.results.length > 0) {
            // Find a good location name (city or area)
            const result = geocodeData.results.find((r: any) => 
              r.types.includes('locality') || 
              r.types.includes('administrative_area_level_2') ||
              r.types.includes('sublocality')
            ) || geocodeData.results[0];
            
            const addressComponents = result.address_components || [];
            const cityComponent = addressComponents.find((c: any) => 
              c.types.includes('locality') || 
              c.types.includes('administrative_area_level_2')
            );
            
            if (cityComponent) {
              locationName = cityComponent.long_name;
            } else {
              // Fallback to a shorter version of formatted address
              const address = result.formatted_address;
              const parts = address.split(',');
              locationName = parts.length > 1 ? parts[0] + ', ' + parts[1] : parts[0];
            }
          }
        }
      } catch (error) {
        console.error('Error getting location name:', error);
        locationName = "your area";
      }
    } else if (intent.location) {
      locationName = intent.location;
    }

    // Generate natural chat message using AI
    const chatMessageResult = await generateChatMessage({
      query,
      placeType: intent.placeType,
      locationName,
      resultCount: places.length,
      useCurrentUserLocation: intent.useCurrentUserLocation
    });
    
    const chatMessage = chatMessageResult.message;

    return { 
      places,
      chatMessage,
      locationName 
    };
  } catch (error) {
    console.error('Error handling user query:', error);
    
    // Check if this is a rate limit error and provide a helpful message
    if (error instanceof Error && (
      error.message.includes('429') || 
      error.message.includes('Too Many Requests') ||
      error.message.includes('quota') ||
      error.message.includes('rate limit')
    )) {
      return { 
        places: null, 
        error: 'Maaf, kami sedang mengalami trafik yang tinggi. Silakan coba lagi dalam beberapa saat. 🙏',
        isRateLimit: true
      };
    }
    
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { places: null, error: errorMessage };
  }
}
