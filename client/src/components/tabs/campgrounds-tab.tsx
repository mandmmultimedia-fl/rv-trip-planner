import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Calendar, MapPin, DollarSign, Dog, Wifi, Car, Search, Clock, Users, ExternalLink, RefreshCw } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { apiRequest } from "@/lib/queryClient";
import type { Campground } from "@shared/schema";

interface CampgroundsTabProps {
  tripId: number;
}

interface AvailabilityResult {
  facilityId: string;
  name: string;
  location: string;
  availabilityStatus: 'available' | 'unavailable' | 'limited' | 'unknown';
  availableUnits: number;
  totalUnits: number;
  pricePerNight: number;
  amenities: string[];
  petFriendly: boolean;
  hasHookups: boolean;
  hasWifi: boolean;
  hasLaundry: boolean;
  minStayLength: number;
  maxStayLength: number;
  reservationUrl: string;
  lastChecked: string;
}

export default function CampgroundsTab({ tripId }: CampgroundsTabProps) {
  const queryClient = useQueryClient();
  const [searchLocation, setSearchLocation] = useState("");
  const [checkInDate, setCheckInDate] = useState<Date>(new Date('2024-06-15'));
  const [checkOutDate, setCheckOutDate] = useState<Date>(new Date('2024-06-17'));
  const [rvLength, setRvLength] = useState<number>(32);
  const [searchResults, setSearchResults] = useState<AvailabilityResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showCheckInPicker, setShowCheckInPicker] = useState(false);
  const [showCheckOutPicker, setShowCheckOutPicker] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    hookups: false,
    pets: false,
    wifi: false,
    laundry: false
  });

  const { data: campgrounds = [], isLoading } = useQuery<Campground[]>({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const addCampgroundMutation = useMutation({
    mutationFn: async (campgroundData: Partial<Campground>) => {
      const response = await apiRequest("POST", "/api/campgrounds", campgroundData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/campgrounds`] });
    },
  });

  const searchAvailabilityMutation = useMutation({
    mutationFn: async (searchParams: {
      location: string;
      checkInDate: string;
      checkOutDate: string;
      rvLength?: number;
      amenities?: string[];
    }) => {
      const response = await apiRequest("POST", "/api/campgrounds/search-availability", searchParams);
      return response.json();
    },
    onSuccess: (data: AvailabilityResult[]) => {
      setSearchResults(data);
      setIsSearching(false);
    },
    onError: (error) => {
      console.error('Search failed:', error);
      setIsSearching(false);
    },
  });

  const handleSearchAvailability = () => {
    const checkInDateStr = checkInDate.toISOString().split('T')[0];
    const checkOutDateStr = checkOutDate.toISOString().split('T')[0];
    
    if (!searchLocation || !checkInDate || !checkOutDate) {
      return;
    }

    setIsSearching(true);
    const amenities = [];
    if (searchFilters.hookups) amenities.push('hookups');
    if (searchFilters.pets) amenities.push('pets');
    if (searchFilters.wifi) amenities.push('wifi');
    if (searchFilters.laundry) amenities.push('laundry');

    searchAvailabilityMutation.mutate({
      location: searchLocation,
      checkInDate: checkInDateStr,
      checkOutDate: checkOutDateStr,
      rvLength,
      amenities
    });
  };

  const addFromAvailability = (result: AvailabilityResult) => {
    const checkInDateStr = checkInDate.toISOString().split('T')[0];
    const checkOutDateStr = checkOutDate.toISOString().split('T')[0];
    
    const campgroundData = {
      tripId,
      name: result.name,
      location: result.location,
      checkInDate: checkInDateStr,
      checkOutDate: checkOutDateStr,
      status: 'pending',
      pricePerNight: result.pricePerNight,
      petFriendly: result.petFriendly,
      hasHookups: result.hasHookups,
      hasWifi: result.hasWifi,
      hasLaundry: result.hasLaundry,
      amenities: result.amenities,
      externalId: result.facilityId,
      availabilityStatus: result.availabilityStatus,
      lastChecked: result.lastChecked,
      availableUnits: result.availableUnits,
      totalUnits: result.totalUnits,
      minStayLength: result.minStayLength,
      maxStayLength: result.maxStayLength,
      reservationUrl: result.reservationUrl
    };

    addCampgroundMutation.mutate(campgroundData);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800">Confirmed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getAvailabilityBadge = (status: string, availableUnits: number, totalUnits: number) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-green-100 text-green-800">Available ({availableUnits}/{totalUnits})</Badge>;
      case 'limited':
        return <Badge className="bg-orange-100 text-orange-800">Limited ({availableUnits}/{totalUnits})</Badge>;
      case 'unavailable':
        return <Badge className="bg-red-100 text-red-800">Fully Booked</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const formatLastChecked = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const getSourceBadge = (facilityId: string) => {
    if (facilityId.startsWith('koa-')) {
      return <Badge className="bg-orange-100 text-orange-800">KOA</Badge>;
    } else if (facilityId.startsWith('recgov-')) {
      return <Badge className="bg-blue-100 text-blue-800">Recreation.gov</Badge>;
    } else {
      return <Badge className="bg-green-100 text-green-800">State Park</Badge>;
    }
  };

  const getAmenityBadges = (campground: Campground) => {
    const badges = [];
    
    if (campground.hasHookups) {
      badges.push(<Badge key="hookups" className="bg-blue-100 text-blue-800">Full Hookups</Badge>);
    } else {
      badges.push(<Badge key="no-hookups" className="bg-orange-100 text-orange-800">No Hookups</Badge>);
    }
    
    if (campground.hasWifi) {
      badges.push(<Badge key="wifi" className="bg-green-100 text-green-800">Wi-Fi</Badge>);
    }
    
    if (campground.hasLaundry) {
      badges.push(<Badge key="laundry" className="bg-purple-100 text-purple-800">Laundry</Badge>);
    }
    
    return badges;
  };

  const totalCost = campgrounds.reduce((sum, campground) => {
    const nights = Math.ceil(
      (new Date(campground.checkOutDate).getTime() - new Date(campground.checkInDate).getTime()) 
      / (1000 * 60 * 60 * 24)
    );
    return sum + (campground.pricePerNight || 0) * nights;
  }, 0);

  const totalNights = campgrounds.reduce((sum, campground) => {
    return sum + Math.ceil(
      (new Date(campground.checkOutDate).getTime() - new Date(campground.checkInDate).getTime()) 
      / (1000 * 60 * 60 * 24)
    );
  }, 0);

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border rounded-lg p-4 animate-pulse">
              <div className="h-6 bg-gray-300 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Campground List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Campground Reservations</h3>
          <Button className="bg-forest hover:bg-forest/90 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Add Campground
          </Button>
        </div>

        <div className="space-y-4">
          {campgrounds.map((campground) => (
            <Card key={campground.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{campground.name}</h4>
                    <p className="text-gray-600">{campground.location}</p>
                  </div>
                  {getStatusBadge(campground.status)}
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {new Date(campground.checkInDate + 'T00:00:00').toLocaleDateString()} - {new Date(campground.checkOutDate + 'T00:00:00').toLocaleDateString()}
                  </div>
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-1" />
                    Site #{campground.siteNumber || 'TBD'}
                  </div>
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    ${campground.pricePerNight || 0}/night
                  </div>
                  <div className="flex items-center">
                    {campground.petFriendly ? (
                      <>
                        <Dog className="w-4 h-4 mr-1" />
                        Pet Friendly
                      </>
                    ) : (
                      <>
                        <Dog className="w-4 h-4 mr-1 opacity-30" />
                        No Pets
                      </>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 flex-wrap">
                  {getAmenityBadges(campground)}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {campgrounds.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <MapPin className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No campgrounds added yet</p>
                <p className="text-sm text-gray-500">Start by adding your first campground reservation</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Find Campgrounds</h3>
        
        {/* Search Form */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="City, State or Park Name"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Check-in Date</Label>
                  <Popover open={showCheckInPicker} onOpenChange={setShowCheckInPicker}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {checkInDate ? checkInDate.toLocaleDateString() : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={checkInDate}
                        onSelect={(date) => {
                          if (date) {
                            setCheckInDate(date);
                            // Auto-adjust checkout if it's before checkin
                            if (date >= checkOutDate) {
                              const newCheckOut = new Date(date);
                              newCheckOut.setDate(newCheckOut.getDate() + 1);
                              setCheckOutDate(newCheckOut);
                            }
                          }
                          setShowCheckInPicker(false);
                        }}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label>Check-out Date</Label>
                  <Popover open={showCheckOutPicker} onOpenChange={setShowCheckOutPicker}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {checkOutDate ? checkOutDate.toLocaleDateString() : "Pick date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={checkOutDate}
                        onSelect={(date) => {
                          if (date) {
                            setCheckOutDate(date);
                          }
                          setShowCheckOutPicker(false);
                        }}
                        disabled={(date) => date <= checkInDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div>
                <Label htmlFor="rvLength">RV Length (feet)</Label>
                <Input
                  id="rvLength"
                  type="number"
                  placeholder="32"
                  value={rvLength}
                  onChange={(e) => setRvLength(parseInt(e.target.value) || 32)}
                />
              </div>

              <div>
                <Label className="text-sm font-medium">Required Amenities</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="hookups" 
                      checked={searchFilters.hookups}
                      onCheckedChange={(checked) => 
                        setSearchFilters(prev => ({ ...prev, hookups: !!checked }))
                      }
                    />
                    <Label htmlFor="hookups" className="text-sm">Full Hookups</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="pets" 
                      checked={searchFilters.pets}
                      onCheckedChange={(checked) => 
                        setSearchFilters(prev => ({ ...prev, pets: !!checked }))
                      }
                    />
                    <Label htmlFor="pets" className="text-sm">Pet Friendly</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="wifi" 
                      checked={searchFilters.wifi}
                      onCheckedChange={(checked) => 
                        setSearchFilters(prev => ({ ...prev, wifi: !!checked }))
                      }
                    />
                    <Label htmlFor="wifi" className="text-sm">Wi-Fi</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="laundry" 
                      checked={searchFilters.laundry}
                      onCheckedChange={(checked) => 
                        setSearchFilters(prev => ({ ...prev, laundry: !!checked }))
                      }
                    />
                    <Label htmlFor="laundry" className="text-sm">Laundry</Label>
                  </div>
                </div>
              </div>

              <Button 
                className="w-full bg-forest hover:bg-forest/90 text-white"
                onClick={handleSearchAvailability}
                disabled={isSearching || !searchLocation || !checkInDate || !checkOutDate}
              >
                {isSearching ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Searching Live Availability...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search Live Availability
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Real-time Search Results */}
        {searchResults.length > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Live Availability Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {searchResults.map((result) => (
                  <div key={result.facilityId} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className="font-semibold text-gray-900">{result.name}</h4>
                          {getSourceBadge(result.facilityId)}
                        </div>
                        <p className="text-gray-600 flex items-center">
                          <MapPin className="w-4 h-4 mr-1" />
                          {result.location}
                        </p>
                      </div>
                      {getAvailabilityBadge(result.availabilityStatus, result.availableUnits, result.totalUnits)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center">
                        <DollarSign className="w-4 h-4 mr-1" />
                        ${result.pricePerNight}/night
                      </div>
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-1" />
                        {result.availableUnits} of {result.totalUnits} sites
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        Updated {formatLastChecked(result.lastChecked)}
                      </div>
                      <div className="flex items-center">
                        {result.petFriendly ? (
                          <>
                            <Dog className="w-4 h-4 mr-1" />
                            Pet Friendly
                          </>
                        ) : (
                          <>
                            <Dog className="w-4 h-4 mr-1 opacity-30" />
                            No Pets
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 flex-wrap mb-3">
                      {result.hasHookups && <Badge className="bg-blue-100 text-blue-800">Full Hookups</Badge>}
                      {result.hasWifi && <Badge className="bg-green-100 text-green-800">Wi-Fi</Badge>}
                      {result.hasLaundry && <Badge className="bg-purple-100 text-purple-800">Laundry</Badge>}
                      {result.amenities.slice(0, 3).map((amenity, index) => (
                        <Badge key={index} variant="outline">{amenity}</Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          className="bg-forest hover:bg-forest/90 text-white"
                          onClick={() => addFromAvailability(result)}
                          disabled={result.availabilityStatus === 'unavailable'}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add to Trip
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(result.reservationUrl, '_blank')}
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          Reserve Now
                        </Button>
                      </div>
                      
                      {result.availabilityStatus === 'unavailable' && (
                        <div className="flex-1 ml-4">
                          <Alert>
                            <AlertDescription className="text-sm">
                              Fully booked for selected dates. Try different dates or check for cancellations.
                            </AlertDescription>
                          </Alert>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Reservation Summary */}
        <Card className="bg-gradient-to-r from-sky to-forest text-white">
          <CardHeader>
            <CardTitle>Reservation Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Total Nights:</span>
                <span>{totalNights}</span>
              </div>
              <div className="flex justify-between">
                <span>Campground Fees:</span>
                <span>${totalCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Reservation Fees:</span>
                <span>${(totalNights * 2).toFixed(2)}</span>
              </div>
              <hr className="border-white/30" />
              <div className="flex justify-between font-semibold">
                <span>Total:</span>
                <span>${(totalCost + totalNights * 2).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
