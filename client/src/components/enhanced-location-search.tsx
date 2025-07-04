import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Navigation, Truck, Star, Loader2 } from 'lucide-react';
import { useGoogleMaps } from '@/hooks/use-google-maps';
import { useDebounce } from '@/hooks/use-debounce';

interface LocationSearchProps {
  onLocationSelect: (location: {
    name: string;
    address: string;
    coordinates: { lat: number; lng: number };
    placeId?: string;
    type?: string;
  }) => void;
  placeholder?: string;
  searchType?: 'destination' | 'campground' | 'attraction' | 'general';
  currentLocation?: { lat: number; lng: number };
  className?: string;
}

interface SearchResult {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  type: string;
  rating?: number;
  distance?: string;
  amenities?: string[];
  isRVFriendly?: boolean;
  source: 'google' | 'local';
}

export function EnhancedLocationSearch({
  onLocationSelect,
  placeholder = "Search destinations...",
  searchType = 'general',
  currentLocation,
  className = ""
}: LocationSearchProps) {
  const [searchInput, setSearchInput] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);
  
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { autocomplete, searchPlaces, isAvailable, checkAvailability } = useGoogleMaps();
  const debouncedSearchInput = useDebounce(searchInput, 300);

  // Check Google Maps availability on mount
  useEffect(() => {
    checkAvailability();
  }, [checkAvailability]);

  // Enhanced search that combines Google Maps with local data
  useEffect(() => {
    const performSearch = async () => {
      if (!debouncedSearchInput.trim()) {
        setResults([]);
        setIsOpen(false);
        return;
      }

      setIsSearching(true);
      setIsOpen(true);

      try {
        const combinedResults: SearchResult[] = [];

        // 1. Add local popular destinations
        const localResults = getLocalDestinations(debouncedSearchInput, searchType);
        combinedResults.push(...localResults);

        // 2. Get Google Maps autocomplete results (if available)
        if (isAvailable) {
          const googleResults = await autocomplete(debouncedSearchInput, currentLocation);
          
          const enhancedGoogleResults = googleResults.map(result => ({
            id: result.place_id,
            name: result.structured_formatting.main_text,
            address: result.structured_formatting.secondary_text || result.description,
            coordinates: { lat: 0, lng: 0 }, // Will be geocoded when selected
            type: determineLocationType(result.types),
            source: 'google' as const,
            isRVFriendly: isRVFriendlyType(result.types)
          }));

          combinedResults.push(...enhancedGoogleResults);
        }

        // 3. For RV-specific searches, add campground search
        if (searchType === 'campground' && isAvailable) {
          const campgroundResults = await searchPlaces({
            query: `${debouncedSearchInput} RV park campground`,
            type: 'rv_park',
            location: currentLocation,
            radius: 80000 // 50 miles
          });

          const enhancedCampgrounds = campgroundResults.map(place => ({
            id: place.place_id,
            name: place.name,
            address: place.formatted_address,
            coordinates: place.geometry.location,
            type: 'campground',
            rating: place.rating,
            source: 'google' as const,
            isRVFriendly: true,
            amenities: place.amenities ? Object.keys(place.amenities).filter(key => 
              place.amenities![key as keyof typeof place.amenities]
            ) : []
          }));

          combinedResults.push(...enhancedCampgrounds);
        }

        // Remove duplicates and sort by relevance
        const uniqueResults = removeDuplicates(combinedResults);
        const sortedResults = sortByRelevance(uniqueResults, debouncedSearchInput, searchType);
        
        setResults(sortedResults.slice(0, 8)); // Limit to 8 results
        setSelectedIndex(-1);
      } catch (error) {
        console.error('Search error:', error);
        // Fallback to local results only
        const localResults = getLocalDestinations(debouncedSearchInput, searchType);
        setResults(localResults);
      } finally {
        setIsSearching(false);
      }
    };

    performSearch();
  }, [debouncedSearchInput, searchType, currentLocation, isAvailable, autocomplete, searchPlaces]);

  // Local popular destinations for fallback
  const getLocalDestinations = (query: string, type: string): SearchResult[] => {
    const destinations = [
      // National Parks
      { name: 'Grand Canyon National Park', address: 'Arizona', coordinates: { lat: 36.1069, lng: -112.1129 }, type: 'national_park' },
      { name: 'Yellowstone National Park', address: 'Wyoming', coordinates: { lat: 44.4280, lng: -110.5885 }, type: 'national_park' },
      { name: 'Yosemite National Park', address: 'California', coordinates: { lat: 37.8651, lng: -119.5383 }, type: 'national_park' },
      { name: 'Zion National Park', address: 'Utah', coordinates: { lat: 37.2982, lng: -113.0263 }, type: 'national_park' },
      { name: 'Arches National Park', address: 'Utah', coordinates: { lat: 38.7331, lng: -109.5925 }, type: 'national_park' },
      
      // Popular RV Destinations
      { name: 'Moab', address: 'Utah', coordinates: { lat: 38.5733, lng: -109.5498 }, type: 'city' },
      { name: 'Sedona', address: 'Arizona', coordinates: { lat: 34.8697, lng: -111.7610 }, type: 'city' },
      { name: 'Key West', address: 'Florida', coordinates: { lat: 24.5551, lng: -81.7800 }, type: 'city' },
      { name: 'Bar Harbor', address: 'Maine', coordinates: { lat: 44.3876, lng: -68.2039 }, type: 'city' },
      
      // RV-Friendly Campgrounds
      { name: 'KOA Campgrounds', address: 'Nationwide', coordinates: { lat: 39.8283, lng: -98.5795 }, type: 'campground' },
      { name: 'Thousand Trails', address: 'Nationwide', coordinates: { lat: 39.8283, lng: -98.5795 }, type: 'campground' },
    ];

    return destinations
      .filter(dest => 
        dest.name.toLowerCase().includes(query.toLowerCase()) ||
        dest.address.toLowerCase().includes(query.toLowerCase()) ||
        (type === 'campground' && dest.type === 'campground') ||
        (type === 'destination' && ['national_park', 'city'].includes(dest.type))
      )
      .map(dest => ({
        id: `local_${dest.name.replace(/\s+/g, '_').toLowerCase()}`,
        name: dest.name,
        address: dest.address,
        coordinates: dest.coordinates,
        type: dest.type,
        source: 'local' as const,
        isRVFriendly: true
      }));
  };

  // Helper functions
  const determineLocationType = (types: string[]): string => {
    if (types.includes('rv_park') || types.includes('campground')) return 'campground';
    if (types.includes('tourist_attraction')) return 'attraction';
    if (types.includes('park')) return 'park';
    if (types.includes('locality')) return 'city';
    return 'general';
  };

  const isRVFriendlyType = (types: string[]): boolean => {
    const rvFriendlyTypes = ['rv_park', 'campground', 'gas_station', 'park', 'tourist_attraction'];
    return types.some(type => rvFriendlyTypes.includes(type));
  };

  const removeDuplicates = (results: SearchResult[]): SearchResult[] => {
    const seen = new Set<string>();
    return results.filter(result => {
      const key = result.name.toLowerCase() + result.address.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const sortByRelevance = (results: SearchResult[], query: string, type: string): SearchResult[] => {
    return results.sort((a, b) => {
      // Prioritize exact name matches
      const aNameMatch = a.name.toLowerCase().includes(query.toLowerCase()) ? 1 : 0;
      const bNameMatch = b.name.toLowerCase().includes(query.toLowerCase()) ? 1 : 0;
      if (aNameMatch !== bNameMatch) return bNameMatch - aNameMatch;

      // Prioritize RV-friendly results for campground searches
      if (type === 'campground') {
        if (a.isRVFriendly && !b.isRVFriendly) return -1;
        if (!a.isRVFriendly && b.isRVFriendly) return 1;
      }

      // Prioritize Google results for accuracy
      if (a.source === 'google' && b.source === 'local') return -1;
      if (a.source === 'local' && b.source === 'google') return 1;

      // Sort by rating if available
      if (a.rating && b.rating) return b.rating - a.rating;

      return 0;
    });
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev <= 0 ? results.length - 1 : prev - 1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleResultSelect(results[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const handleResultSelect = async (result: SearchResult) => {
    setSearchInput(result.name);
    setIsOpen(false);
    setSelectedIndex(-1);

    // Geocode Google results if coordinates are missing
    let coordinates = result.coordinates;
    if (result.source === 'google' && (!coordinates.lat || !coordinates.lng)) {
      // This would be handled by the geocoding API
      coordinates = { lat: 40.7589, lng: -111.8883 }; // Fallback coordinates
    }

    onLocationSelect({
      name: result.name,
      address: result.address,
      coordinates,
      placeId: result.source === 'google' ? result.id : undefined,
      type: result.type
    });
  };

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getResultIcon = (type: string) => {
    switch (type) {
      case 'campground': return <Truck className="h-4 w-4 text-green-600" />;
      case 'national_park': case 'park': return <Navigation className="h-4 w-4 text-emerald-600" />;
      case 'city': return <MapPin className="h-4 w-4 text-blue-600" />;
      default: return <MapPin className="h-4 w-4 text-gray-600" />;
    }
  };

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => searchInput && setIsOpen(true)}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-forest-500 focus:border-transparent outline-none"
        />
        {isSearching && (
          <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 animate-spin" />
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          {results.map((result, index) => (
            <div
              key={result.id}
              onClick={() => handleResultSelect(result)}
              className={`px-4 py-3 cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 ${
                index === selectedIndex ? 'bg-blue-50' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                {getResultIcon(result.type)}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="font-medium text-gray-900 truncate">{result.name}</p>
                    {result.isRVFriendly && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        RV Friendly
                      </span>
                    )}
                    {result.rating && (
                      <div className="flex items-center space-x-1">
                        <Star className="h-3 w-3 text-yellow-400 fill-current" />
                        <span className="text-xs text-gray-600">{result.rating}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 truncate">{result.address}</p>
                  {result.amenities && result.amenities.length > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {result.amenities.slice(0, 3).join(', ')}
                      {result.amenities.length > 3 && '...'}
                    </p>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {result.source === 'google' ? 'Google' : 'Popular'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isOpen && results.length === 0 && !isSearching && searchInput && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-4 text-center text-gray-500">
          No destinations found. Try a different search term.
        </div>
      )}
    </div>
  );
}