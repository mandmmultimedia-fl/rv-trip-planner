import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Search, Navigation, Star } from "lucide-react";

interface Destination {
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
  distance?: number;
  rating?: number;
  rvFriendly?: boolean;
}

interface DestinationSearchProps {
  placeholder?: string;
  onDestinationSelect: (destination: Destination) => void;
  currentLocation?: { lat: number; lng: number };
}

export default function DestinationSearch({ 
  placeholder = "Search for campgrounds, national parks, cities...",
  onDestinationSelect,
  currentLocation
}: DestinationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Destination[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Sample destination database (in production, this would be an API call)
  const destinationDatabase: Destination[] = [
    // National Parks
    {
      id: "grand-canyon-np",
      name: "Grand Canyon National Park",
      address: "Grand Canyon Village",
      city: "Grand Canyon",
      state: "AZ",
      type: "National Park",
      coordinates: { lat: 36.1069, lng: -112.1129 },
      rating: 4.9,
      rvFriendly: true
    },
    {
      id: "zion-np",
      name: "Zion National Park",
      address: "Zion Park Blvd",
      city: "Springdale",
      state: "UT",
      type: "National Park",
      coordinates: { lat: 37.2982, lng: -113.0263 },
      rating: 4.8,
      rvFriendly: true
    },
    {
      id: "bryce-canyon-np",
      name: "Bryce Canyon National Park",
      address: "Bryce Canyon",
      city: "Bryce",
      state: "UT",
      type: "National Park",
      coordinates: { lat: 37.5930, lng: -112.1871 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "arches-np",
      name: "Arches National Park",
      address: "Arches Entrance Rd",
      city: "Moab",
      state: "UT",
      type: "National Park",
      coordinates: { lat: 38.7331, lng: -109.5925 },
      rating: 4.8,
      rvFriendly: false // Limited RV access
    },

    // Cities
    {
      id: "sedona-az",
      name: "Sedona",
      address: "Sedona, AZ",
      city: "Sedona",
      state: "AZ",
      type: "City",
      coordinates: { lat: 34.8697, lng: -111.7610 },
      rating: 4.6,
      rvFriendly: true
    },
    {
      id: "flagstaff-az",
      name: "Flagstaff",
      address: "Flagstaff, AZ",
      city: "Flagstaff",
      state: "AZ",
      type: "City",
      coordinates: { lat: 35.1983, lng: -111.6513 },
      rating: 4.4,
      rvFriendly: true
    },
    {
      id: "moab-ut",
      name: "Moab",
      address: "Moab, UT",
      city: "Moab",
      state: "UT",
      type: "City",
      coordinates: { lat: 38.5733, lng: -109.5498 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "page-az",
      name: "Page",
      address: "Page, AZ",
      city: "Page",
      state: "AZ",
      type: "City",
      coordinates: { lat: 36.9147, lng: -111.4558 },
      rating: 4.3,
      rvFriendly: true
    },

    // Campgrounds
    {
      id: "mather-campground",
      name: "Mather Campground",
      address: "Grand Canyon Village",
      city: "Grand Canyon",
      state: "AZ",
      type: "Campground",
      coordinates: { lat: 36.0544, lng: -112.1401 },
      rating: 4.2,
      rvFriendly: true
    },
    {
      id: "watchman-campground",
      name: "Watchman Campground",
      address: "Zion National Park",
      city: "Springdale",
      state: "UT",
      type: "Campground",
      coordinates: { lat: 37.2049, lng: -113.0263 },
      rating: 4.4,
      rvFriendly: true
    },
    {
      id: "red-rock-state-park",
      name: "Red Rock State Park",
      address: "Red Rock Loop Rd",
      city: "Sedona",
      state: "AZ",
      type: "State Park",
      coordinates: { lat: 34.8158, lng: -111.7891 },
      rating: 4.5,
      rvFriendly: true
    },

    // Popular RV Destinations
    {
      id: "lake-powell",
      name: "Lake Powell",
      address: "Glen Canyon National Recreation Area",
      city: "Page",
      state: "AZ",
      type: "Recreation Area",
      coordinates: { lat: 36.9395, lng: -111.4905 },
      rating: 4.6,
      rvFriendly: true
    },
    {
      id: "monument-valley",
      name: "Monument Valley",
      address: "Monument Valley Tribal Park",
      city: "Monument Valley",
      state: "UT",
      type: "Tribal Park",
      coordinates: { lat: 36.9980, lng: -110.0985 },
      rating: 4.8,
      rvFriendly: true
    }
  ];

  // Calculate distance from current location
  const calculateDistance = (dest: Destination): number => {
    if (!currentLocation) return 0;
    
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

  // Search function
  const searchDestinations = (searchQuery: string): Destination[] => {
    if (!searchQuery.trim()) return [];
    
    const query = searchQuery.toLowerCase();
    const filtered = destinationDatabase.filter(dest => 
      dest.name.toLowerCase().includes(query) ||
      dest.city.toLowerCase().includes(query) ||
      dest.state.toLowerCase().includes(query) ||
      dest.type.toLowerCase().includes(query) ||
      dest.address.toLowerCase().includes(query)
    );

    // Add distance if current location is available
    const withDistance = filtered.map(dest => ({
      ...dest,
      distance: calculateDistance(dest)
    }));

    // Sort by relevance: exact matches first, then by distance
    return withDistance.sort((a, b) => {
      const aExact = a.name.toLowerCase().startsWith(query) ? 1 : 0;
      const bExact = b.name.toLowerCase().startsWith(query) ? 1 : 0;
      
      if (aExact !== bExact) return bExact - aExact;
      if (currentLocation && a.distance !== b.distance) return a.distance - b.distance;
      return a.name.localeCompare(b.name);
    });
  };

  // Handle search with debouncing
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setShowResults(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      const searchResults = searchDestinations(query);
      setResults(searchResults.slice(0, 8)); // Limit to 8 results
      setShowResults(true);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, currentLocation]);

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

  const handleDestinationClick = (destination: Destination) => {
    setQuery(destination.name);
    setShowResults(false);
    onDestinationSelect(destination);
  };

  const getTypeColor = (type: string): string => {
    switch (type.toLowerCase()) {
      case "national park": return "bg-green-100 text-green-800";
      case "state park": return "bg-blue-100 text-blue-800";
      case "city": return "bg-purple-100 text-purple-800";
      case "campground": return "bg-orange-100 text-orange-800";
      case "recreation area": return "bg-teal-100 text-teal-800";
      case "tribal park": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="relative" ref={searchRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="pl-10 pr-4"
          onFocus={() => query && setShowResults(true)}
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
            {results.map((destination) => (
              <div
                key={destination.id}
                className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                onClick={() => handleDestinationClick(destination)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      <h4 className="font-medium text-sm truncate">{destination.name}</h4>
                      {destination.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 text-yellow-500 fill-current" />
                          <span className="text-xs text-gray-600">{destination.rating}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mb-2">
                      {destination.address}, {destination.city}, {destination.state}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-xs ${getTypeColor(destination.type)}`}>
                        {destination.type}
                      </Badge>
                      {destination.rvFriendly && (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700">
                          RV Friendly
                        </Badge>
                      )}
                      {destination.distance && destination.distance > 0 && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Navigation className="h-3 w-3" />
                          {destination.distance} mi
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

      {showResults && results.length === 0 && query.trim() && !isSearching && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50">
          <CardContent className="p-4 text-center text-gray-500">
            <MapPin className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No destinations found for "{query}"</p>
            <p className="text-xs text-gray-400 mt-1">
              Try searching for national parks, cities, or campgrounds
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}