import { useState, useCallback } from 'react';

interface RouteRequest {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  waypoints?: { lat: number; lng: number }[];
  vehicleInfo?: {
    type: 'motorhome' | 'travel_trailer' | 'fifth_wheel';
    length?: number;
    width?: number;
    height?: number;
    weight?: number;
  };
  preferences?: {
    avoidTolls?: boolean;
    avoidHighways?: boolean;
    avoidFerries?: boolean;
    optimizeRoute?: boolean;
  };
}

interface PlaceSearchRequest {
  query: string;
  location?: { lat: number; lng: number };
  radius?: number;
  type?: 'rv_park' | 'campground' | 'gas_station' | 'grocery_store' | 'restaurant';
  amenities?: string[];
}

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: { lat: number; lng: number };
  };
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  photos?: Array<{
    photo_reference: string;
    height: number;
    width: number;
  }>;
  opening_hours?: {
    open_now: boolean;
    weekday_text: string[];
  };
  types: string[];
  amenities?: {
    full_hookups?: boolean;
    electric_hookups?: boolean;
    water_hookups?: boolean;
    sewer_hookups?: boolean;
    wifi?: boolean;
    laundry?: boolean;
    showers?: boolean;
    dump_station?: boolean;
    propane?: boolean;
    max_rv_length?: number;
  };
}

interface AutocompleteResult {
  description: string;
  place_id: string;
  types: string[];
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export function useGoogleMaps() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);

  const checkAvailability = useCallback(async () => {
    try {
      const response = await fetch('/api/maps/status');
      const data = await response.json();
      setIsAvailable(data.available);
      return data.available;
    } catch (error) {
      console.error('Failed to check Google Maps availability:', error);
      setIsAvailable(false);
      return false;
    }
  }, []);

  const calculateRoute = useCallback(async (request: RouteRequest) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/maps/routes/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (response.ok) {
        const data = await response.json();
        return data;
      } else {
        throw new Error('Failed to calculate route');
      }
    } catch (error) {
      console.error('Route calculation error:', error);
      setError(error instanceof Error ? error.message : 'Route calculation failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const searchPlaces = useCallback(async (request: PlaceSearchRequest): Promise<PlaceResult[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/maps/places/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (response.ok) {
        const data = await response.json();
        return data.places || [];
      } else {
        throw new Error('Failed to search places');
      }
    } catch (error) {
      console.error('Place search error:', error);
      setError(error instanceof Error ? error.message : 'Place search failed');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const geocodeAddress = useCallback(async (address: string, bounds?: any) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/maps/geocode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ address, bounds }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.results || [];
      } else {
        throw new Error('Failed to geocode address');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      setError(error instanceof Error ? error.message : 'Geocoding failed');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const autocomplete = useCallback(async (input: string, location?: { lat: number; lng: number }): Promise<AutocompleteResult[]> => {
    if (!input.trim()) return [];
    
    setIsLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({ input });
      if (location) {
        params.set('lat', location.lat.toString());
        params.set('lng', location.lng.toString());
      }

      const response = await fetch(`/api/maps/autocomplete?${params}`);

      if (response.ok) {
        const data = await response.json();
        return data.predictions || [];
      } else {
        throw new Error('Failed to get autocomplete suggestions');
      }
    } catch (error) {
      console.error('Autocomplete error:', error);
      setError(error instanceof Error ? error.message : 'Autocomplete failed');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getPlaceDetails = useCallback(async (placeId: string): Promise<PlaceResult | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/maps/places/${placeId}/details`);

      if (response.ok) {
        const data = await response.json();
        return data;
      } else {
        throw new Error('Failed to get place details');
      }
    } catch (error) {
      console.error('Place details error:', error);
      setError(error instanceof Error ? error.message : 'Failed to get place details');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    isAvailable,
    checkAvailability,
    calculateRoute,
    searchPlaces,
    geocodeAddress,
    autocomplete,
    getPlaceDetails,
  };
}