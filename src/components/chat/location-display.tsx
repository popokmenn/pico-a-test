'use client';

import { useState, useEffect } from 'react';
import { MapPin, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface LocationDisplayProps {
  onLocationUpdate: (lat: number, lng: number) => void;
  onClose: () => void;
}

interface LocationInfo {
  lat: number;
  lng: number;
  address: string;
  loading: boolean;
}

export function LocationDisplay({ onLocationUpdate, onClose }: LocationDisplayProps) {
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      // Use the browser's built-in reverse geocoding if available
      if ('geolocation' in navigator && 'getCurrentPosition' in navigator.geolocation) {
        // For client-side, we'll make a request to our own API to avoid CORS issues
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
      }

      // Fallback to coordinates
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  };

  const getCurrentLocation = async () => {
    setIsRefreshing(true);
    setLocationInfo(prev => prev ? { ...prev, loading: true } : null);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000 // Cache for 1 minute
        });
      });

      const { latitude, longitude } = position.coords;
      const address = await reverseGeocode(latitude, longitude);

      const newLocationInfo: LocationInfo = {
        lat: latitude,
        lng: longitude,
        address,
        loading: false
      };

      setLocationInfo(newLocationInfo);
      onLocationUpdate(latitude, longitude);
    } catch (error) {
      console.error('Error getting location:', error);
      setLocationInfo({
        lat: 0,
        lng: 0,
        address: 'Unable to get location',
        loading: false
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  if (!locationInfo) {
    return (
      <Card className="mb-4 border-blue-200 bg-blue-50">
        <CardContent className="p-3">
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent"></div>
            <span className="text-sm text-blue-700">Getting your location...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-4 border-green-200 bg-green-50">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <MapPin className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                  Current Location
                </Badge>
                {locationInfo.loading && (
                  <div className="h-3 w-3 animate-spin rounded-full border border-green-600 border-t-transparent"></div>
                )}
              </div>
              <p className="text-sm text-green-700 break-words">
                {locationInfo.address}
              </p>
              <p className="text-xs text-green-600 mt-1">
                {locationInfo.lat.toFixed(6)}, {locationInfo.lng.toFixed(6)}
              </p>
            </div>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-100"
              onClick={getCurrentLocation}
              disabled={isRefreshing}
              title="Refresh location"
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-100"
              onClick={onClose}
              title="Close location display"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
