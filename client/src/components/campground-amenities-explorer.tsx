import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  MapPin, 
  Star, 
  Wifi, 
  Zap, 
  Droplets, 
  Car, 
  Trash2, 
  ShowerHead, 
  Waves, 
  TreePine, 
  Shield, 
  Coffee, 
  UtensilsCrossed, 
  DollarSign,
  Calendar,
  Users,
  Filter,
  RefreshCw,
  Heart,
  ExternalLink,
  Phone,
  Clock,
  AlertCircle,
  CheckCircle,
  Loader2,
  Search
} from "lucide-react";

interface CampgroundAmenity {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  category: 'essential' | 'comfort' | 'recreation' | 'services';
  description: string;
  premium?: boolean;
}

interface CampgroundWithAmenities {
  id: string;
  name: string;
  location: string;
  state: string;
  latitude: number;
  longitude: number;
  rating: number;
  reviewCount: number;
  pricePerNight: number;
  totalSites: number;
  availableSites: number;
  availabilityStatus: 'available' | 'limited' | 'unavailable';
  lastUpdated: string;
  amenities: string[];
  siteTypes: {
    tentOnly: number;
    rvHookups: number;
    cabins: number;
  };
  restrictions: {
    maxRvLength: number;
    petsAllowed: boolean;
    quietHours: string;
    checkIn: string;
    checkOut: string;
  };
  reservationInfo: {
    url?: string;
    phone?: string;
    advanceBookingDays: number;
    cancellationPolicy: string;
  };
  nearbyAttractions: string[];
  weatherAlert?: {
    type: 'warning' | 'watch' | 'advisory';
    message: string;
  };
}

interface AmenitiesExplorerProps {
  tripId?: number;
  defaultLocation?: string;
  onCampgroundSelect?: (campground: CampgroundWithAmenities) => void;
}

const availableAmenities: CampgroundAmenity[] = [
  // Essential
  { id: 'hookups_electric', name: 'Electric Hookups', icon: Zap, category: 'essential', description: '30/50 amp electrical connections' },
  { id: 'hookups_water', name: 'Water Hookups', icon: Droplets, category: 'essential', description: 'Fresh water connections' },
  { id: 'hookups_sewer', name: 'Sewer Hookups', icon: Waves, category: 'essential', description: 'Sewer/septic connections' },
  { id: 'hookups_full', name: 'Full Hookups', icon: Car, category: 'essential', description: 'Electric, water, and sewer', premium: true },
  
  // Comfort
  { id: 'wifi', name: 'Wi-Fi', icon: Wifi, category: 'comfort', description: 'Internet access available' },
  { id: 'restrooms', name: 'Restrooms', icon: ShowerHead, category: 'comfort', description: 'Clean restroom facilities' },
  { id: 'showers', name: 'Hot Showers', icon: ShowerHead, category: 'comfort', description: 'Hot shower facilities' },
  { id: 'laundry', name: 'Laundry', icon: Waves, category: 'comfort', description: 'Coin-operated laundry' },
  
  // Recreation
  { id: 'pool', name: 'Swimming Pool', icon: Waves, category: 'recreation', description: 'Swimming pool access', premium: true },
  { id: 'playground', name: 'Playground', icon: TreePine, category: 'recreation', description: 'Children\'s playground' },
  { id: 'hiking', name: 'Hiking Trails', icon: TreePine, category: 'recreation', description: 'On-site hiking trails' },
  { id: 'fishing', name: 'Fishing', icon: Waves, category: 'recreation', description: 'Fishing opportunities' },
  
  // Services
  { id: 'store', name: 'Camp Store', icon: Coffee, category: 'services', description: 'On-site convenience store' },
  { id: 'restaurant', name: 'Restaurant', icon: UtensilsCrossed, category: 'services', description: 'Dining facilities' },
  { id: 'security', name: '24/7 Security', icon: Shield, category: 'services', description: 'Round-the-clock security', premium: true },
  { id: 'dump_station', name: 'Dump Station', icon: Trash2, category: 'services', description: 'RV waste dump station' }
];

export default function CampgroundAmenitiesExplorer({ 
  tripId, 
  defaultLocation = "", 
  onCampgroundSelect 
}: AmenitiesExplorerProps) {
  const [searchLocation, setSearchLocation] = useState(defaultLocation);
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState([0, 200]);
  const [rvLength, setRvLength] = useState([0]);
  const [showAvailableOnly, setShowAvailableOnly] = useState(true);
  const [sortBy, setSortBy] = useState<'price' | 'rating' | 'availability' | 'distance'>('rating');
  const [campgrounds, setCampgrounds] = useState<CampgroundWithAmenities[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const { toast } = useToast();

  const searchCampgroundsMutation = useMutation({
    mutationFn: async (searchParams: any) => {
      const response = await apiRequest('POST', '/api/campgrounds/search-amenities', searchParams);
      return await response.json();
    },
    onSuccess: (data) => {
      setCampgrounds(data.campgrounds || []);
      toast({
        title: "Search Complete",
        description: `Found ${data.campgrounds?.length || 0} campgrounds matching your criteria`
      });
    },
    onError: (error) => {
      toast({
        title: "Search Failed",
        description: "Failed to search campgrounds. Please try again.",
        variant: "destructive"
      });
    }
  });

  const refreshAvailabilityMutation = useMutation({
    mutationFn: async (campgroundId: string) => {
      const response = await apiRequest('POST', `/api/campgrounds/${campgroundId}/refresh-availability`, {
        checkInDate,
        checkOutDate
      });
      return await response.json();
    },
    onSuccess: (data, campgroundId) => {
      setCampgrounds(prev => prev.map(camp => 
        camp.id === campgroundId 
          ? { ...camp, ...data, lastUpdated: new Date().toISOString() }
          : camp
      ));
      toast({
        title: "Availability Updated",
        description: "Real-time availability has been refreshed"
      });
    }
  });

  const handleSearch = () => {
    if (!searchLocation.trim()) {
      toast({
        title: "Location Required",
        description: "Please enter a location to search",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    
    const searchParams = {
      location: searchLocation,
      checkInDate,
      checkOutDate,
      amenities: selectedAmenities,
      priceRange,
      maxRvLength: rvLength[0] || undefined,
      availableOnly: showAvailableOnly,
      sortBy
    };

    searchCampgroundsMutation.mutate(searchParams);
  };

  const handleAmenityToggle = (amenityId: string) => {
    setSelectedAmenities(prev =>
      prev.includes(amenityId)
        ? prev.filter(id => id !== amenityId)
        : [...prev, amenityId]
    );
  };

  const toggleFavorite = (campgroundId: string) => {
    setFavoriteIds(prev =>
      prev.includes(campgroundId)
        ? prev.filter(id => id !== campgroundId)
        : [...prev, campgroundId]
    );
  };

  const getAmenityIcon = (amenityId: string) => {
    const amenity = availableAmenities.find(a => a.id === amenityId);
    return amenity?.icon || MapPin;
  };

  const getAvailabilityBadge = (status: string, availableSites: number, totalSites: number) => {
    switch (status) {
      case 'available':
        return (
          <Badge className="bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Available ({availableSites}/{totalSites})
          </Badge>
        );
      case 'limited':
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            <AlertCircle className="h-3 w-3 mr-1" />
            Limited ({availableSites}/{totalSites})
          </Badge>
        );
      case 'unavailable':
        return (
          <Badge className="bg-red-100 text-red-800">
            <AlertCircle className="h-3 w-3 mr-1" />
            Fully Booked
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Checking...
          </Badge>
        );
    }
  };

  const filteredCampgrounds = campgrounds.filter(camp => {
    if (showAvailableOnly && camp.availabilityStatus === 'unavailable') return false;
    if (camp.pricePerNight < priceRange[0] || camp.pricePerNight > priceRange[1]) return false;
    if (rvLength[0] > 0 && camp.restrictions.maxRvLength < rvLength[0]) return false;
    return true;
  });

  const groupedAmenities = availableAmenities.reduce((acc, amenity) => {
    if (!acc[amenity.category]) acc[amenity.category] = [];
    acc[amenity.category].push(amenity);
    return acc;
  }, {} as Record<string, CampgroundAmenity[]>);

  useEffect(() => {
    if (searchCampgroundsMutation.isSuccess || searchCampgroundsMutation.isError) {
      setIsSearching(false);
    }
  }, [searchCampgroundsMutation.isSuccess, searchCampgroundsMutation.isError]);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold mb-2">Campground Amenities Explorer</h2>
        <p className="text-gray-600">Find RV-friendly campgrounds with your preferred amenities and real-time availability</p>
      </div>

      {/* Search Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Criteria
          </CardTitle>
          <CardDescription>
            Filter campgrounds by location, dates, amenities, and preferences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Location and Dates */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="Yellowstone National Park, WY"
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="check-in">Check-in Date</Label>
              <Input
                id="check-in"
                type="date"
                value={checkInDate}
                onChange={(e) => setCheckInDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="check-out">Check-out Date</Label>
              <Input
                id="check-out"
                type="date"
                value={checkOutDate}
                onChange={(e) => setCheckOutDate(e.target.value)}
              />
            </div>
          </div>

          {/* Price and RV Length */}
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <Label>Price Range: ${priceRange[0]} - ${priceRange[1]} per night</Label>
              <Slider
                value={priceRange}
                onValueChange={setPriceRange}
                max={200}
                min={0}
                step={10}
                className="mt-2"
              />
            </div>
            <div>
              <Label>Max RV Length: {rvLength[0] > 0 ? `${rvLength[0]} ft` : 'Any size'}</Label>
              <Slider
                value={rvLength}
                onValueChange={setRvLength}
                max={45}
                min={0}
                step={5}
                className="mt-2"
              />
            </div>
          </div>

          {/* Amenities Selection */}
          <div>
            <Label className="text-base font-semibold mb-4 block">Required Amenities</Label>
            <div className="space-y-4">
              {Object.entries(groupedAmenities).map(([category, amenities]) => (
                <div key={category}>
                  <h4 className="font-medium text-sm text-gray-700 mb-2 capitalize">{category}</h4>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {amenities.map((amenity) => {
                      const IconComponent = amenity.icon;
                      return (
                        <div
                          key={amenity.id}
                          className={`flex items-center space-x-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                            selectedAmenities.includes(amenity.id)
                              ? 'bg-blue-50 border-blue-200'
                              : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                          } ${amenity.premium ? 'ring-1 ring-yellow-300' : ''}`}
                          onClick={() => handleAmenityToggle(amenity.id)}
                        >
                          <Checkbox
                            checked={selectedAmenities.includes(amenity.id)}
                            onChange={() => handleAmenityToggle(amenity.id)}
                          />
                          <IconComponent className="h-4 w-4 text-gray-600" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-medium">{amenity.name}</span>
                              {amenity.premium && (
                                <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">
                                  Premium
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">{amenity.description}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Search Options */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={showAvailableOnly}
                  onCheckedChange={setShowAvailableOnly}
                />
                <Label>Available only</Label>
              </div>
              <div className="flex items-center gap-2">
                <Label>Sort by:</Label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-1 border rounded-md text-sm"
                >
                  <option value="rating">Rating</option>
                  <option value="price">Price</option>
                  <option value="availability">Availability</option>
                  <option value="distance">Distance</option>
                </select>
              </div>
            </div>
            
            <Button
              onClick={handleSearch}
              disabled={searchCampgroundsMutation.isPending}
              size="lg"
            >
              {searchCampgroundsMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Search className="h-4 w-4 mr-2" />
              )}
              Search Campgrounds
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {filteredCampgrounds.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">
              Search Results ({filteredCampgrounds.length} campgrounds)
            </h3>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => filteredCampgrounds.forEach(camp => 
                  refreshAvailabilityMutation.mutate(camp.id)
                )}
                disabled={refreshAvailabilityMutation.isPending}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh All
              </Button>
            </div>
          </div>

          <div className="grid gap-4">
            {filteredCampgrounds.map((campground) => (
              <Card key={campground.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CardTitle className="text-lg">{campground.name}</CardTitle>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleFavorite(campground.id)}
                          className="p-1 h-auto"
                        >
                          <Heart 
                            className={`h-4 w-4 ${
                              favoriteIds.includes(campground.id) 
                                ? 'fill-red-500 text-red-500' 
                                : 'text-gray-400'
                            }`} 
                          />
                        </Button>
                      </div>
                      <CardDescription className="flex items-center gap-1 mb-2">
                        <MapPin className="h-4 w-4" />
                        {campground.location}, {campground.state}
                      </CardDescription>
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-medium">{campground.rating}</span>
                          <span className="text-gray-500">({campground.reviewCount} reviews)</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4 text-green-600" />
                          <span className="font-medium">${campground.pricePerNight}/night</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {getAvailabilityBadge(
                        campground.availabilityStatus, 
                        campground.availableSites, 
                        campground.totalSites
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refreshAvailabilityMutation.mutate(campground.id)}
                        disabled={refreshAvailabilityMutation.isPending}
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Refresh
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Weather Alert */}
                  {campground.weatherAlert && (
                    <div className={`p-3 rounded-lg border-l-4 ${
                      campground.weatherAlert.type === 'warning' 
                        ? 'bg-red-50 border-red-500' 
                        : campground.weatherAlert.type === 'watch'
                        ? 'bg-yellow-50 border-yellow-500'
                        : 'bg-blue-50 border-blue-500'
                    }`}>
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                        <span className="font-medium text-sm">Weather {campground.weatherAlert.type}</span>
                      </div>
                      <p className="text-sm mt-1">{campground.weatherAlert.message}</p>
                    </div>
                  )}

                  {/* Amenities Display */}
                  <div>
                    <h4 className="font-medium mb-2">Available Amenities</h4>
                    <div className="flex flex-wrap gap-2">
                      {campground.amenities.map((amenityId) => {
                        const amenity = availableAmenities.find(a => a.id === amenityId);
                        if (!amenity) return null;
                        const IconComponent = amenity.icon;
                        return (
                          <Badge 
                            key={amenityId} 
                            variant="secondary" 
                            className={`flex items-center gap-1 ${
                              amenity.premium ? 'bg-yellow-100 text-yellow-800' : ''
                            }`}
                          >
                            <IconComponent className="h-3 w-3" />
                            {amenity.name}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>

                  {/* Site Information */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">RV Sites:</span>
                      <br />
                      {campground.siteTypes.rvHookups} available
                    </div>
                    <div>
                      <span className="font-medium">Max RV:</span>
                      <br />
                      {campground.restrictions.maxRvLength} ft
                    </div>
                    <div>
                      <span className="font-medium">Pets:</span>
                      <br />
                      {campground.restrictions.petsAllowed ? 'Allowed' : 'Not Allowed'}
                    </div>
                    <div>
                      <span className="font-medium">Check-in:</span>
                      <br />
                      {campground.restrictions.checkIn}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-2">
                    {campground.reservationInfo.url && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={campground.reservationInfo.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-1" />
                          Reserve Now
                        </a>
                      </Button>
                    )}
                    {campground.reservationInfo.phone && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={`tel:${campground.reservationInfo.phone}`}>
                          <Phone className="h-4 w-4 mr-1" />
                          Call
                        </a>
                      </Button>
                    )}
                    {onCampgroundSelect && (
                      <Button 
                        size="sm"
                        onClick={() => onCampgroundSelect(campground)}
                      >
                        Add to Trip
                      </Button>
                    )}
                  </div>

                  {/* Last Updated */}
                  <div className="text-xs text-gray-500 pt-2 border-t">
                    Availability last updated: {new Date(campground.lastUpdated).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {searchCampgroundsMutation.isSuccess && filteredCampgrounds.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No campgrounds found</h3>
            <p className="text-gray-600">Try adjusting your search criteria or expanding your search area.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}