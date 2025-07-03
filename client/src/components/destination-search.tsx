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

  // Comprehensive destination database covering major US RV destinations
  const destinationDatabase: Destination[] = [
    // National Parks - Southwest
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
      rvFriendly: false
    },

    // National Parks - Other Regions
    {
      id: "yellowstone-np",
      name: "Yellowstone National Park",
      address: "Yellowstone National Park",
      city: "Yellowstone",
      state: "WY",
      type: "National Park",
      coordinates: { lat: 44.4280, lng: -110.5885 },
      rating: 4.8,
      rvFriendly: true
    },
    {
      id: "great-smoky-mountains-np",
      name: "Great Smoky Mountains National Park",
      address: "Gatlinburg",
      city: "Gatlinburg",
      state: "TN",
      type: "National Park",
      coordinates: { lat: 35.6532, lng: -83.5070 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "everglades-np",
      name: "Everglades National Park",
      address: "Homestead",
      city: "Homestead",
      state: "FL",
      type: "National Park",
      coordinates: { lat: 25.4663, lng: -80.9036 },
      rating: 4.5,
      rvFriendly: true
    },
    {
      id: "yosemite-np",
      name: "Yosemite National Park",
      address: "Yosemite Valley",
      city: "Yosemite Valley",
      state: "CA",
      type: "National Park",
      coordinates: { lat: 37.8651, lng: -119.5383 },
      rating: 4.8,
      rvFriendly: true
    },

    // Major Cities - Florida
    {
      id: "naples-fl",
      name: "Naples",
      address: "Naples, FL",
      city: "Naples",
      state: "FL",
      type: "City",
      coordinates: { lat: 26.1420, lng: -81.7948 },
      rating: 4.6,
      rvFriendly: true
    },
    {
      id: "fort-myers-fl",
      name: "Fort Myers",
      address: "Fort Myers, FL",
      city: "Fort Myers",
      state: "FL",
      type: "City",
      coordinates: { lat: 26.6406, lng: -81.8723 },
      rating: 4.4,
      rvFriendly: true
    },
    {
      id: "key-largo-fl",
      name: "Key Largo",
      address: "Key Largo, FL",
      city: "Key Largo",
      state: "FL",
      type: "City",
      coordinates: { lat: 25.0865, lng: -80.4473 },
      rating: 4.5,
      rvFriendly: true
    },
    {
      id: "st-augustine-fl",
      name: "St. Augustine",
      address: "St. Augustine, FL",
      city: "St. Augustine",
      state: "FL",
      type: "City",
      coordinates: { lat: 29.9012, lng: -81.3124 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "orlando-fl",
      name: "Orlando",
      address: "Orlando, FL",
      city: "Orlando",
      state: "FL",
      type: "City",
      coordinates: { lat: 28.5383, lng: -81.3792 },
      rating: 4.3,
      rvFriendly: true
    },

    // Major Cities - Texas
    {
      id: "austin-tx",
      name: "Austin",
      address: "Austin, TX",
      city: "Austin",
      state: "TX",
      type: "City",
      coordinates: { lat: 30.2672, lng: -97.7431 },
      rating: 4.5,
      rvFriendly: true
    },
    {
      id: "san-antonio-tx",
      name: "San Antonio",
      address: "San Antonio, TX",
      city: "San Antonio",
      state: "TX",
      type: "City",
      coordinates: { lat: 29.4241, lng: -98.4936 },
      rating: 4.4,
      rvFriendly: true
    },
    {
      id: "galveston-tx",
      name: "Galveston",
      address: "Galveston, TX",
      city: "Galveston",
      state: "TX",
      type: "City",
      coordinates: { lat: 29.3013, lng: -94.7977 },
      rating: 4.3,
      rvFriendly: true
    },

    // Major Cities - California
    {
      id: "san-diego-ca",
      name: "San Diego",
      address: "San Diego, CA",
      city: "San Diego",
      state: "CA",
      type: "City",
      coordinates: { lat: 32.7157, lng: -117.1611 },
      rating: 4.6,
      rvFriendly: true
    },
    {
      id: "monterey-ca",
      name: "Monterey",
      address: "Monterey, CA",
      city: "Monterey",
      state: "CA",
      type: "City",
      coordinates: { lat: 36.6002, lng: -121.8947 },
      rating: 4.5,
      rvFriendly: true
    },
    {
      id: "big-sur-ca",
      name: "Big Sur",
      address: "Big Sur, CA",
      city: "Big Sur",
      state: "CA",
      type: "City",
      coordinates: { lat: 36.2704, lng: -121.8081 },
      rating: 4.7,
      rvFriendly: false
    },

    // Major Cities - Southwest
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
    {
      id: "santa-fe-nm",
      name: "Santa Fe",
      address: "Santa Fe, NM",
      city: "Santa Fe",
      state: "NM",
      type: "City",
      coordinates: { lat: 35.6870, lng: -105.9378 },
      rating: 4.5,
      rvFriendly: true
    },

    // Major Cities - Other Regions
    {
      id: "charleston-sc",
      name: "Charleston",
      address: "Charleston, SC",
      city: "Charleston",
      state: "SC",
      type: "City",
      coordinates: { lat: 32.7765, lng: -79.9311 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "asheville-nc",
      name: "Asheville",
      address: "Asheville, NC",
      city: "Asheville",
      state: "NC",
      type: "City",
      coordinates: { lat: 35.5951, lng: -82.5515 },
      rating: 4.6,
      rvFriendly: true
    },
    {
      id: "branson-mo",
      name: "Branson",
      address: "Branson, MO",
      city: "Branson",
      state: "MO",
      type: "City",
      coordinates: { lat: 36.6437, lng: -93.2185 },
      rating: 4.4,
      rvFriendly: true
    },
    {
      id: "jackson-wy",
      name: "Jackson",
      address: "Jackson, WY",
      city: "Jackson",
      state: "WY",
      type: "City",
      coordinates: { lat: 43.4799, lng: -110.7624 },
      rating: 4.5,
      rvFriendly: true
    },

    // Popular RV Campgrounds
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
      id: "flamingo-campground",
      name: "Flamingo Campground",
      address: "Everglades National Park",
      city: "Homestead",
      state: "FL",
      type: "Campground",
      coordinates: { lat: 25.1420, lng: -80.9270 },
      rating: 4.1,
      rvFriendly: true
    },
    {
      id: "fort-de-soto-park",
      name: "Fort De Soto Park",
      address: "St. Petersburg",
      city: "St. Petersburg",
      state: "FL",
      type: "State Park",
      coordinates: { lat: 27.6224, lng: -82.7326 },
      rating: 4.6,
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
    },
    {
      id: "blue-ridge-parkway",
      name: "Blue Ridge Parkway",
      address: "Blue Ridge Parkway",
      city: "Asheville",
      state: "NC",
      type: "Scenic Route",
      coordinates: { lat: 35.5951, lng: -82.5515 },
      rating: 4.7,
      rvFriendly: true
    },
    {
      id: "outer-banks",
      name: "Outer Banks",
      address: "Outer Banks",
      city: "Nags Head",
      state: "NC",
      type: "Coastal Area",
      coordinates: { lat: 35.9576, lng: -75.6240 },
      rating: 4.5,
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