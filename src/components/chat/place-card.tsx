'use client';

import { Map, AdvancedMarker } from '@vis.gl/react-google-maps';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Place } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Star, Clock, MapPin, ExternalLink } from 'lucide-react';

interface PlaceCardProps {
  place: Place;
}

export function PlaceCard({ place }: PlaceCardProps) {
  const position = { lat: place.location.lat, lng: place.location.lng };
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place.address)}`;
  const openInMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    place.name
  )}&query_place_id=${place.id}`;

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!;
  const photoUrl = place.photoReference 
    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${place.photoReference}&key=${apiKey}`
    : `https://placehold.co/400x200.png`;

  return (
    <Card className="w-full max-w-sm overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col">
      <CardHeader className="p-0">
        <div className="h-40 w-full" data-ai-hint="map location">
          <Map
            mapId={'bf51a910020fa25a'}
            style={{ width: '100%', height: '100%' }}
            defaultCenter={position}
            defaultZoom={15}
            gestureHandling={'none'}
            disableDefaultUI={true}
          >
            <AdvancedMarker position={position}>
              <MapPin className="h-8 w-8 text-accent drop-shadow-lg" />
            </AdvancedMarker>
          </Map>
        </div>
        <div className="p-4 pb-2">
          <CardTitle className="font-headline text-lg line-clamp-1">{place.name}</CardTitle>
          <p className="text-sm text-muted-foreground line-clamp-1">{place.address}</p>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0 flex-1">
        <div className="flex items-center justify-between text-sm">
          {typeof place.rating === 'number' && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Star className="h-4 w-4 text-yellow-500" />
              <span>{place.rating.toFixed(1)}</span>
            </Badge>
          )}
          {typeof place.isOpen === 'boolean' && (
            <Badge variant={place.isOpen ? 'default' : 'destructive'} className="flex items-center gap-1 bg-opacity-80">
              <Clock className="h-4 w-4" />
              <span>{place.isOpen ? 'Open Now' : 'Closed'}</span>
            </Badge>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button asChild size="sm" className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground">
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink />
            Directions
          </a>
        </Button>
        <Button asChild size="sm" variant="outline" className="flex-1">
          <a href={openInMapsUrl} target="_blank" rel="noopener noreferrer">
            <MapPin />
            Open in Maps
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}
