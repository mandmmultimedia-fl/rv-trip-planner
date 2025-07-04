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
import { Plus, Calendar, MapPin, DollarSign, Dog, Wifi, Car, Search, Clock, Users, ExternalLink, RefreshCw, Filter } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { apiRequest } from "@/lib/queryClient";
import CampgroundAmenitiesExplorer from "@/components/campground-amenities-explorer";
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
  const [activeView, setActiveView] = useState<'current' | 'search' | 'amenities'>('current');

  const { data: campgrounds, isLoading } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const handleSearchAvailability = useMutation({
    mutationFn: async () => {
      const searchParams = {
        location: searchLocation,
        checkInDate: checkInDate.toISOString().split('T')[0],
        checkOutDate: checkOutDate.toISOString().split('T')[0],
        rvLength: rvLength > 0 ? rvLength : undefined,
      };

      const response = await apiRequest('POST', '/api/campgrounds/search', searchParams);
      return await response.json();
    },
    onSuccess: (data) => {
      setSearchResults(data || []);
      setIsSearching(false);
    },
    onError: () => {
      setIsSearching(false);
    }
  });

  const addCampgroundMutation = useMutation({
    mutationFn: async (campgroundData: any) => {
      const response = await apiRequest('POST', '/api/campgrounds', {
        tripId,
        name: campgroundData.name,
        location: campgroundData.location,
        checkInDate: checkInDate.toISOString().split('T')[0],
        checkOutDate: checkOutDate.toISOString().split('T')[0],
        pricePerNight: campgroundData.pricePerNight,
        status: 'pending',
        amenities: campgroundData.amenities || [],
        hasHookups: campgroundData.hasHookups || false,
        hasWifi: campgroundData.hasWifi || false,
        hasLaundry: campgroundData.hasLaundry || false,
        petFriendly: campgroundData.petFriendly || false,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/campgrounds`] });
    }
  });

  const searchAvailability = () => {
    if (!searchLocation.trim()) return;
    setIsSearching(true);
    handleSearchAvailability.mutate();
  };

  const addFromAvailability = (result: AvailabilityResult) => {
    addCampgroundMutation.mutate(result);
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

  const getAvailabilityBadge = (status: string, available: number, total: number) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-green-100 text-green-800">Available ({available}/{total})</Badge>;
      case 'limited':
        return <Badge className="bg-yellow-100 text-yellow-800">Limited ({available}/{total})</Badge>;
      case 'unavailable':
        return <Badge className="bg-red-100 text-red-800">Fully Booked</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getLastCheckedTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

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
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="bg-gray-50 rounded-lg p-2">
        <nav className="flex space-x-2">
          <button
            onClick={() => setActiveView('current')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeView === 'current'
                ? 'bg-forest text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <MapPin className="w-4 h-4 mr-2" />
            Current Reservations
          </button>
          <button
            onClick={() => setActiveView('search')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeView === 'search'
                ? 'bg-forest text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <Search className="w-4 h-4 mr-2" />
            Search Availability
          </button>
          <button
            onClick={() => setActiveView('amenities')}
            className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center transition-colors ${
              activeView === 'amenities'
                ? 'bg-forest text-white shadow-sm'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
            }`}
          >
            <Filter className="w-4 h-4 mr-2" />
            Amenities Explorer
          </button>
        </nav>
      </div>

      {/* Amenities Explorer Tab */}
      {activeView === 'amenities' && (
        <CampgroundAmenitiesExplorer
          tripId={tripId}
          onCampgroundSelect={(campground) => {
            addCampgroundMutation.mutate(campground);
          }}
        />
      )}

      {/* Current Reservations Tab */}
      {activeView === 'current' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">Campground Reservations</h3>
              <Button 
                className="bg-forest hover:bg-forest/90 text-white"
                onClick={() => setActiveView('search')}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Campground
              </Button>
            </div>

            <div className="space-y-4">
              {campgrounds?.map((campground: Campground) => (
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
                        <DollarSign className="w-4 h-4 mr-1 text-green-600" />
                        ${campground.pricePerNight}/night
                      </div>
                      <div className="flex items-center">
                        {campground.petFriendly ? (
                          <>
                            <Dog className="w-4 h-4 mr-1 text-green-600" />
                            Pet Friendly
                          </>
                        ) : (
                          <>
                            <Dog className="w-4 h-4 mr-1 text-gray-400" />
                            No Pets
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 flex-wrap">
                      {campground.hasHookups && <Badge className="bg-blue-100 text-blue-800">Full Hookups</Badge>}
                      {campground.hasWifi && <Badge className="bg-green-100 text-green-800">Wi-Fi</Badge>}
                      {campground.hasLaundry && <Badge className="bg-purple-100 text-purple-800">Laundry</Badge>}
                    </div>
                  </CardContent>
                </Card>
              ))}

              {(!campgrounds || campgrounds.length === 0) && (
                <div className="text-center text-gray-500 py-8">
                  <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No campgrounds yet</h3>
                  <p className="mb-4">Start building your trip by adding campground reservations</p>
                  <Button 
                    className="bg-forest hover:bg-forest/90 text-white"
                    onClick={() => setActiveView('search')}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Search Campgrounds
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Summary Card */}
          <div>
            <Card className="bg-gradient-to-br from-forest to-forest/80 text-white">
              <CardHeader>
                <CardTitle className="text-white">Trip Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total Nights:</span>
                    <span>{campgrounds?.length || 0} reservations</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated Cost:</span>
                    <span>${(campgrounds?.reduce((sum: number, camp: Campground) => sum + (camp.pricePerNight || 0), 0) || 0).toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Search Tab */}
      {activeView === 'search' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Search Real-Time Availability</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="searchLocation">Location</Label>
                  <Input
                    id="searchLocation"
                    type="text"
                    placeholder="e.g., Yellowstone National Park, WY"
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
                          {checkInDate.toLocaleDateString()}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={checkInDate}
                          onSelect={(date) => {
                            if (date) {
                              setCheckInDate(date);
                              setShowCheckInPicker(false);
                            }
                          }}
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
                          {checkOutDate.toLocaleDateString()}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={checkOutDate}
                          onSelect={(date) => {
                            if (date) {
                              setCheckOutDate(date);
                              setShowCheckOutPicker(false);
                            }
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <div>
                  <Label htmlFor="rvLength">RV Length: {rvLength} ft</Label>
                  <input
                    id="rvLength"
                    type="range"
                    min="16"
                    max="45"
                    value={rvLength}
                    onChange={(e) => setRvLength(parseInt(e.target.value))}
                    className="w-full mt-2"
                  />
                </div>

                <Button
                  onClick={searchAvailability}
                  disabled={isSearching || !searchLocation.trim()}
                  className="w-full bg-forest hover:bg-forest/90 text-white"
                >
                  {isSearching ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4 mr-2" />
                      Search Campgrounds
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">
              Search Results ({searchResults.length})
            </h3>
            
            {searchResults.length === 0 && !isSearching && (
              <div className="text-center text-gray-500 py-8">
                Enter a location and search to find available campgrounds
              </div>
            )}

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {searchResults.map((result) => (
                <Card key={result.facilityId} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold">{result.name}</h4>
                        <p className="text-sm text-gray-600">{result.location}</p>
                      </div>
                      {getAvailabilityBadge(result.availabilityStatus, result.availableUnits, result.totalUnits)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                      <div className="flex items-center">
                        <DollarSign className="w-4 h-4 mr-1 text-green-600" />
                        ${result.pricePerNight}/night
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {getLastCheckedTime(result.lastChecked)}
                      </div>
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
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}