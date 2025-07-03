import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Search, Navigation, Star, Building, TreePine, Mountain } from "lucide-react";

interface PlaceResult {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  type: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  rating?: number;
  rvFriendly?: boolean;
  placeId: string;
  distance?: number;
}

interface GooglePlacesSearchProps {
  placeholder?: string;
  onPlaceSelect: (place: PlaceResult) => void;
  currentLocation?: { lat: number; lng: number };
}

export default function GooglePlacesSearch({ 
  placeholder = "Search for any city, campground, or landmark...",
  onPlaceSelect,
  currentLocation
}: GooglePlacesSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Load Google Maps API
  useEffect(() => {
    const loadGoogleMaps = async () => {
      if (window.google && window.google.maps) {
        setIsLoaded(true);
        return;
      }

      try {
        // Fetch API key from server
        const response = await fetch('/api/config/google-maps-key');
        const { apiKey } = await response.json();
        
        if (!apiKey) {
          console.error('Google Maps API key not available');
          return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
        script.async = true;
        script.defer = true;
        script.onload = () => setIsLoaded(true);
        script.onerror = () => console.error('Failed to load Google Maps API');
        document.head.appendChild(script);
      } catch (error) {
        console.error('Error loading Google Maps API:', error);
      }
    };

    loadGoogleMaps();
  }, []);

  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  };

  // Determine place type and RV-friendliness
  const analyzePlaceType = (place: any): { type: string; rvFriendly: boolean; icon: string } => {
    const types = place.types || [];
    
    if (types.includes('campground') || types.includes('rv_park')) {
      return { type: 'Campground', rvFriendly: true, icon: 'tent' };
    }
    if (types.includes('national_park') || types.includes('park')) {
      return { type: 'National Park', rvFriendly: true, icon: 'tree' };
    }
    if (types.includes('tourist_attraction') || types.includes('point_of_interest')) {
      return { type: 'Attraction', rvFriendly: true, icon: 'star' };
    }
    if (types.includes('locality') || types.includes('administrative_area_level_3')) {
      return { type: 'City', rvFriendly: true, icon: 'building' };
    }
    if (types.includes('natural_feature')) {
      return { type: 'Natural Feature', rvFriendly: true, icon: 'mountain' };
    }
    
    return { type: 'Location', rvFriendly: true, icon: 'map-pin' };
  };

  // Extract state from address components
  const extractStateFromPlace = (place: any): string => {
    const addressComponents = place.address_components || [];
    const stateComponent = addressComponents.find((component: any) => 
      component.types.includes('administrative_area_level_1')
    );
    return stateComponent?.short_name || 'Unknown';
  };

  // Extract city from address components
  const extractCityFromPlace = (place: any): string => {
    const addressComponents = place.address_components || [];
    const cityComponent = addressComponents.find((component: any) => 
      component.types.includes('locality') || 
      component.types.includes('administrative_area_level_3')
    );
    return cityComponent?.long_name || 'Unknown';
  };

  // Search using Google Places API
  const searchPlaces = async (searchQuery: string) => {
    if (!isLoaded || !window.google || !searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    
    try {
      const service = new (window as any).google.maps.places.PlacesService(document.createElement('div'));
      
      const request = {
        query: searchQuery,
        fields: ['place_id', 'name', 'formatted_address', 'geometry', 'rating', 'types', 'address_components'],
        locationBias: currentLocation ? {
          center: new (window as any).google.maps.LatLng(currentLocation.lat, currentLocation.lng),
          radius: 100000 // 100km radius
        } : undefined
      };

      service.textSearch(request, (places: any, status: any) => {
        if (status === (window as any).google.maps.places.PlacesServiceStatus.OK && places) {
          const formattedResults: PlaceResult[] = places.slice(0, 8).map((place: any) => {
            const { type, rvFriendly } = analyzePlaceType(place);
            const state = extractStateFromPlace(place);
            const city = extractCityFromPlace(place);
            const lat = place.geometry?.location?.lat() || 0;
            const lng = place.geometry?.location?.lng() || 0;
            
            return {
              id: place.place_id || Math.random().toString(),
              name: place.name || 'Unknown',
              address: place.formatted_address || 'Unknown',
              city: city,
              state: state,
              type: type,
              coordinates: { lat, lng },
              rating: place.rating,
              rvFriendly: rvFriendly,
              placeId: place.place_id || '',
              distance: 0
            };
          });

          // Add distance if current location is available
          if (currentLocation) {
            formattedResults.forEach(result => {
              result.distance = calculateDistance(
                currentLocation.lat, currentLocation.lng,
                result.coordinates.lat, result.coordinates.lng
              );
            });
            
            // Sort by distance
            formattedResults.sort((a, b) => (a.distance || 0) - (b.distance || 0));
          }

          setResults(formattedResults);
          setShowResults(true);
        } else {
          setResults([]);
          setShowResults(false);
        }
        setIsSearching(false);
      });
    } catch (error) {
      console.error('Error searching places:', error);
      setResults([]);
      setIsSearching(false);
    }
  };

  // Handle search with debouncing
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setShowResults(false);
      return;
    }

    const timer = setTimeout(() => {
      searchPlaces(query);
    }, 500);

    return () => clearTimeout(timer);
  }, [query, isLoaded, currentLocation]);

  // Handle clicking outside to close results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePlaceClick = (place: PlaceResult) => {
    setQuery(place.name);
    setShowResults(false);
    onPlaceSelect(place);
  };

  const getTypeColor = (type: string): string => {
    switch (type.toLowerCase()) {
      case "national park": return "bg-green-100 text-green-800";
      case "state park": return "bg-blue-100 text-blue-800";
      case "city": return "bg-purple-100 text-purple-800";
      case "campground": return "bg-orange-100 text-orange-800";
      case "attraction": return "bg-red-100 text-red-800";
      case "natural feature": return "bg-teal-100 text-teal-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "national park": return <TreePine className="h-4 w-4" />;
      case "city": return <Building className="h-4 w-4" />;
      case "attraction": return <Star className="h-4 w-4" />;
      case "natural feature": return <Mountain className="h-4 w-4" />;
      default: return <MapPin className="h-4 w-4" />;
    }
  };

  return (
    <div className="relative" ref={searchRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isLoaded ? placeholder : "Loading Google Maps..."}
          className="pl-10 pr-4"
          onFocus={() => query && setShowResults(true)}
          disabled={!isLoaded}
        />
        {isSearching && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>

      {showResults && results.length > 0 && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50 max-h-96 overflow-y-auto">
          <CardContent className="p-0">
            {results.map((place) => (
              <div
                key={place.id}
                className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                onClick={() => handlePlaceClick(place)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {getTypeIcon(place.type)}
                      <h4 className="font-medium text-sm truncate">{place.name}</h4>
                      {place.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-current" />
                          <span className="text-xs text-gray-600">{place.rating}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mb-2 truncate">
                      {place.address}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={`text-xs ${getTypeColor(place.type)}`}>
                        {place.type}
                      </Badge>
                      {place.rvFriendly && (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                          RV Friendly
                        </Badge>
                      )}
                      {place.distance && place.distance > 0 && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Navigation className="h-3 w-3" />
                          {place.distance} mi
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {showResults && results.length === 0 && query.trim() && !isSearching && isLoaded && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50">
          <CardContent className="p-4 text-center text-gray-500">
            <MapPin className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No places found for "{query}"</p>
            <p className="text-xs text-gray-400 mt-1">
              Try searching for cities, landmarks, or addresses
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Add type definitions for Google Maps
declare global {
  interface Window {
    google: any;
  }
}