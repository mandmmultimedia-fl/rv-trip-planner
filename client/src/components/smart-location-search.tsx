import { useState, useRef, useEffect } from 'react';
import { Search, MapPin, TreePine, Mountain, Building, Star, Navigation } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

interface LocationSuggestion {
  id: string;
  name: string;
  description: string;
  type: 'city' | 'campground' | 'poi' | 'national_park' | 'state_park' | 'attraction';
  address: string;
  state: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  rating?: number;
  rvFriendly?: boolean;
  placeId?: string;
  distance?: number;
}

interface SmartLocationSearchProps {
  placeholder?: string;
  value?: string;
  onLocationSelect: (location: LocationSuggestion) => void;
  currentLocation?: { lat: number; lng: number };
  excludeTypes?: string[];
  className?: string;
  required?: boolean;
}

export default function SmartLocationSearch({
  placeholder = "Search for cities, campgrounds, and attractions...",
  value: controlledValue,
  onLocationSelect,
  currentLocation,
  excludeTypes = [],
  className,
  required = false
}: SmartLocationSearchProps) {
  const [query, setQuery] = useState(controlledValue || '');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const debouncedQuery = useDebounce(query, 300);

  // Calculate distance if current location is provided
  const calculateDistance = (dest: LocationSuggestion): number => {
    if (!currentLocation || !dest.coordinates) return 0;
    
    const R = 3959; // Earth's radius in miles
    const dLat = (dest.coordinates.lat - currentLocation.lat) * Math.PI / 180;
    const dLon = (dest.coordinates.lng - currentLocation.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(currentLocation.lat * Math.PI / 180) * Math.cos(dest.coordinates.lat * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  };

  // Search for locations
  useEffect(() => {
    const searchLocations = async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        setSuggestions([]);
        setIsOpen(false);
        return;
      }

      setIsLoading(true);
      
      try {
        // Search local database first
        const localResponse = await fetch(
          `/api/locations/search?query=${encodeURIComponent(debouncedQuery)}${
            currentLocation ? `&lat=${currentLocation.lat}&lng=${currentLocation.lng}` : ''
          }`
        );
        
        const localData = await localResponse.json();
        let allSuggestions = localData.suggestions || [];

        // Add Google Places results if needed (and API is available)
        try {
          const placesResponse = await fetch(
            `/api/places/autocomplete?query=${encodeURIComponent(debouncedQuery)}&types=(cities)`
          );
          
          if (placesResponse.ok) {
            const placesData = await placesResponse.json();
            
            if (placesData.predictions) {
              const googleSuggestions = placesData.predictions.slice(0, 3).map((prediction: any) => ({
                id: `google_${prediction.place_id}`,
                name: prediction.structured_formatting?.main_text || prediction.description,
                description: prediction.structured_formatting?.secondary_text || '',
                type: 'city' as const,
                address: prediction.description,
                state: prediction.terms?.[prediction.terms.length - 2]?.value || '',
                coordinates: { lat: 0, lng: 0 }, // Will need geocoding for exact coords
                placeId: prediction.place_id,
                rvFriendly: true
              }));
              
              allSuggestions = [...allSuggestions, ...googleSuggestions];
            }
          }
        } catch (error) {
          // Google Places not available, continue with local results
          console.log('Google Places API not available, using local results only');
        }

        // Filter by excluded types and add distances
        const filteredSuggestions = allSuggestions
          .filter((suggestion: LocationSuggestion) => !excludeTypes.includes(suggestion.type))
          .map((suggestion: LocationSuggestion) => ({
            ...suggestion,
            distance: calculateDistance(suggestion)
          }))
          .sort((a: LocationSuggestion, b: LocationSuggestion) => {
            // Prioritize exact matches, then by distance
            const aExact = a.name.toLowerCase().startsWith(debouncedQuery.toLowerCase());
            const bExact = b.name.toLowerCase().startsWith(debouncedQuery.toLowerCase());
            
            if (aExact && !bExact) return -1;
            if (!aExact && bExact) return 1;
            
            return (a.distance || 999) - (b.distance || 999);
          })
          .slice(0, 8);

        setSuggestions(filteredSuggestions);
        setIsOpen(true);
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Search error:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    searchLocations();
  }, [debouncedQuery, currentLocation?.lat, currentLocation?.lng, excludeTypes.join(',')]);

  // Handle location selection
  const handleLocationSelect = async (location: LocationSuggestion) => {
    // If it's a Google Places result, get coordinates
    if (location.placeId && location.coordinates.lat === 0) {
      try {
        const geocodeResponse = await fetch(
          `/api/geocode?address=${encodeURIComponent(location.address)}`
        );
        const geocodeData = await geocodeResponse.json();
        
        if (geocodeData.results && geocodeData.results[0]) {
          const result = geocodeData.results[0];
          location.coordinates = {
            lat: result.geometry.location.lat,
            lng: result.geometry.location.lng
          };
        }
      } catch (error) {
        console.error('Geocoding error:', error);
      }
    }

    setQuery(location.name);
    setIsOpen(false);
    onLocationSelect(location);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % suggestions.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev <= 0 ? suggestions.length - 1 : prev - 1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleLocationSelect(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get icon for location type
  const getLocationIcon = (type: string) => {
    switch (type) {
      case 'national_park':
      case 'state_park':
        return <TreePine className="h-4 w-4 text-green-600" />;
      case 'poi':
      case 'attraction':
        return <Mountain className="h-4 w-4 text-blue-600" />;
      case 'city':
        return <Building className="h-4 w-4 text-gray-600" />;
      case 'campground':
        return <Navigation className="h-4 w-4 text-orange-600" />;
      default:
        return <MapPin className="h-4 w-4 text-gray-500" />;
    }
  };

  // Get type badge color
  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'national_park':
        return 'bg-green-100 text-green-800';
      case 'state_park':
        return 'bg-green-50 text-green-700';
      case 'city':
        return 'bg-blue-100 text-blue-800';
      case 'poi':
      case 'attraction':
        return 'bg-purple-100 text-purple-800';
      case 'campground':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={cn("relative", className)} ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.length >= 2) {
              setIsOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (query.length >= 2 && suggestions.length > 0) {
              setIsOpen(true);
            }
          }}
          className="pl-10 pr-4"
          required={required}
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <Card className="absolute z-50 w-full mt-1 max-h-96 overflow-y-auto shadow-lg border">
          <CardContent className="p-0">
            {suggestions.map((suggestion, index) => (
              <Button
                key={suggestion.id}
                variant="ghost"
                className={cn(
                  "w-full justify-start p-3 h-auto text-left rounded-none border-b border-gray-100 last:border-b-0",
                  index === selectedIndex && "bg-blue-50",
                  "hover:bg-gray-50"
                )}
                onClick={() => handleLocationSelect(suggestion)}
              >
                <div className="flex items-center gap-3 w-full">
                  {getLocationIcon(suggestion.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">
                        {suggestion.name}
                      </span>
                      {suggestion.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs text-gray-600">{suggestion.rating}</span>
                        </div>
                      )}
                      {suggestion.rvFriendly && (
                        <Badge variant="secondary" className="text-xs px-1 py-0">
                          RV-Friendly
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Badge variant="outline" className={cn("text-xs px-1 py-0", getTypeBadgeColor(suggestion.type))}>
                        {suggestion.type.replace('_', ' ')}
                      </Badge>
                      <span className="truncate">{suggestion.address}</span>
                      {suggestion.distance && suggestion.distance > 0 && (
                        <span className="text-blue-600">
                          {suggestion.distance} mi
                        </span>
                      )}
                    </div>
                    {suggestion.description && (
                      <div className="text-xs text-gray-400 mt-1 truncate">
                        {suggestion.description}
                      </div>
                    )}
                  </div>
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}