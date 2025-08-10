'use client';

import { MapPin, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface LocationBubbleProps {
  locationInfo: {
    lat: number;
    lng: number;
    address: string;
    loading: boolean;
  };
  onRefresh: () => void;
  onClose: () => void;
  isRefreshing: boolean;
}

export function LocationBubble({ locationInfo, onRefresh, onClose, isRefreshing }: LocationBubbleProps) {
  return (
    <div className="bg-card text-card-foreground rounded-xl p-4 shadow-md rounded-bl-none border-l-4 border-blue-500 max-w-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 border border-blue-200">
                Lokasi Saat Ini
              </Badge>
              {locationInfo.loading && (
                <div className="h-3 w-3 animate-spin rounded-full border border-blue-600 border-t-transparent"></div>
              )}
            </div>
            <p className="text-sm font-medium text-foreground break-words mb-1">
              {locationInfo.address}
            </p>
            <p className="text-xs text-muted-foreground">
              {locationInfo.lat.toFixed(6)}, {locationInfo.lng.toFixed(6)}
            </p>
          </div>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh lokasi"
          >
            <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={onClose}
            title="Sembunyikan lokasi"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
