import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { lat, lng } = await request.json();
    
    if (!lat || !lng) {
      return NextResponse.json({ error: 'Latitude and longitude are required' }, { status: 400 });
    }

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch from Google Geocoding API');
    }

    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      // Get the most appropriate address (prioritize locality and administrative areas)
      let bestAddress = data.results[0].formatted_address;
      
      // Try to find a more user-friendly address
      for (const result of data.results) {
        const types = result.types || [];
        if (types.includes('locality') || types.includes('administrative_area_level_2')) {
          bestAddress = result.formatted_address;
          break;
        }
      }

      return NextResponse.json({ 
        address: bestAddress,
        raw: data.results[0] // Include raw data for debugging if needed
      });
    } else {
      return NextResponse.json({ 
        address: `${parseFloat(lat).toFixed(4)}, ${parseFloat(lng).toFixed(4)}`,
        error: `Geocoding failed: ${data.status}`
      });
    }
  } catch (error) {
    console.error('Geocoding API error:', error);
    return NextResponse.json({ 
      error: 'Failed to reverse geocode location',
      address: null 
    }, { status: 500 });
  }
}
