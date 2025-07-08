import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Search, 
  Calendar, 
  MapPin, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  Plus,
  Trash2
} from "lucide-react";

interface BookingPreferences {
  id: number;
  userId: string;
  isDefault: boolean;
  name: string;
  rvType: string;
  rvLength: number;
  rvWidth: number;
  rvHeight: number;
  requireElectrical: boolean;
  requireWater: boolean;
  requireSewer: boolean;
  require50amp: boolean;
  requireWifi: boolean;
  requireLaundry: boolean;
  requirePetFriendly: boolean;
  preferStateParks: boolean;
  preferNationalParks: boolean;
  preferPrivateRVParks: boolean;
  preferCOE: boolean;
  preferBoondocking: boolean;
  autoBookEnabled: boolean;
  maxPricePerNight: number;
  advanceBookingDays: number;
  minStayLength: number;
  maxStayLength: number;
  notifyAvailabilityFound: boolean;
  notifyBookingSuccess: boolean;
  notifyPriceDrops: boolean;
  notifyCancellations: boolean;
  createdAt: string;
  updatedAt: string;
}

interface BookingQueue {
  id: number;
  tripId: number;
  userId: string;
  preferencesId: number;
  targetLocation: string;
  targetCheckIn: string;
  targetCheckOut: string;
  priority: number;
  status: 'searching' | 'found' | 'booking' | 'booked' | 'failed' | 'cancelled';
  lastSearched: string | null;
  searchAttempts: number;
  maxSearchAttempts: number;
  foundCampgrounds: string[];
  selectedCampgroundId: string | null;
  reservationNumber: string | null;
  bookingUrl: string | null;
  lastError: string | null;
  errorCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CampgroundOption {
  externalId: string;
  name: string;
  location: string;
  pricePerNight: number;
  availableDates: string[];
  amenities: string[];
  siteTypes: string[];
  reservationUrl: string;
  score: number;
}

export default function AutoBooking() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = "demo-user"; // In a real app, this would come from auth context

  const [selectedPreferences, setSelectedPreferences] = useState<BookingPreferences | null>(null);
  const [searchLocation, setSearchLocation] = useState("");
  const [searchCheckIn, setSearchCheckIn] = useState("");
  const [searchCheckOut, setSearchCheckOut] = useState("");
  const [searchResults, setSearchResults] = useState<CampgroundOption[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Fetch booking preferences
  const { data: preferences = [], isLoading: preferencesLoading } = useQuery({
    queryKey: ['/api/booking-preferences', userId],
    queryFn: () => apiRequest(`/api/booking-preferences/${userId}`)
  });

  // Fetch booking queue
  const { data: bookingQueue = [], isLoading: queueLoading } = useQuery({
    queryKey: ['/api/booking-queue', userId],
    queryFn: () => apiRequest(`/api/booking-queue/${userId}`)
  });

  // Create preferences mutation
  const createPreferencesMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/booking-preferences', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/booking-preferences'] });
      toast({
        title: "Preferences Created",
        description: "Your booking preferences have been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create booking preferences.",
        variant: "destructive",
      });
    }
  });

  // Search campgrounds mutation
  const searchCampgroundsMutation = useMutation({
    mutationFn: (searchData: any) => apiRequest('/api/booking/search-campgrounds', {
      method: 'POST',
      body: JSON.stringify(searchData)
    }),
    onSuccess: (data) => {
      setSearchResults(data.campgrounds || []);
      toast({
        title: "Search Complete",
        description: `Found ${data.campgrounds?.length || 0} campgrounds matching your criteria.`,
      });
    },
    onError: () => {
      toast({
        title: "Search Failed",
        description: "Unable to search campgrounds. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Add to booking queue mutation
  const addToQueueMutation = useMutation({
    mutationFn: (queueData: any) => apiRequest('/api/booking-queue', {
      method: 'POST',
      body: JSON.stringify(queueData)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/booking-queue'] });
      toast({
        title: "Added to Queue",
        description: "Booking request has been added to the automated queue.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add booking to queue.",
        variant: "destructive",
      });
    }
  });

  const handleSearchCampgrounds = () => {
    if (!selectedPreferences || !searchLocation || !searchCheckIn || !searchCheckOut) {
      toast({
        title: "Missing Information",
        description: "Please select preferences and fill in all search fields.",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    searchCampgroundsMutation.mutate({
      location: searchLocation,
      checkIn: searchCheckIn,
      checkOut: searchCheckOut,
      preferencesId: selectedPreferences.id
    });
  };

  const handleAddToQueue = (campground: CampgroundOption) => {
    if (!selectedPreferences) return;

    addToQueueMutation.mutate({
      tripId: 2, // Using the real trip ID
      userId: userId,
      preferencesId: selectedPreferences.id,
      targetLocation: searchLocation,
      targetCheckIn: searchCheckIn,
      targetCheckOut: searchCheckOut,
      priority: 5
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      searching: { color: "bg-blue-500", icon: Search },
      found: { color: "bg-green-500", icon: CheckCircle },
      booking: { color: "bg-yellow-500", icon: Clock },
      booked: { color: "bg-green-600", icon: CheckCircle },
      failed: { color: "bg-red-500", icon: XCircle },
      cancelled: { color: "bg-gray-500", icon: XCircle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.searching;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} text-white`}>
        <Icon className="w-3 h-3 mr-1" />
        {status.toUpperCase()}
      </Badge>
    );
  };

  useEffect(() => {
    setIsSearching(false);
  }, [searchResults]);

  if (preferencesLoading || queueLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading booking system...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Automatic Booking System</h1>
        <p className="text-muted-foreground">
          Set your preferences and let our system automatically find and book campgrounds for your RV adventures
        </p>
      </div>

      <Tabs defaultValue="search" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="search">Search & Book</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="queue">Booking Queue</TabsTrigger>
        </TabsList>

        <TabsContent value="search" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Smart Campground Search
              </CardTitle>
              <CardDescription>
                Search for available campgrounds using your preferences and add them to the automatic booking queue
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="preferences">Booking Preferences</Label>
                  <Select onValueChange={(value) => {
                    const pref = preferences.find((p: BookingPreferences) => p.id.toString() === value);
                    setSelectedPreferences(pref || null);
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your preferences" />
                    </SelectTrigger>
                    <SelectContent>
                      {preferences.map((pref: BookingPreferences) => (
                        <SelectItem key={pref.id} value={pref.id.toString()}>
                          {pref.name} {pref.isDefault && "(Default)"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Destination</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Yellowstone National Park"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="checkin">Check-in Date</Label>
                  <Input
                    id="checkin"
                    type="date"
                    value={searchCheckIn}
                    onChange={(e) => setSearchCheckIn(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="checkout">Check-out Date</Label>
                  <Input
                    id="checkout"
                    type="date"
                    value={searchCheckOut}
                    onChange={(e) => setSearchCheckOut(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                onClick={handleSearchCampgrounds}
                disabled={isSearching || searchCampgroundsMutation.isPending}
                className="w-full"
              >
                {isSearching || searchCampgroundsMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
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

          {searchResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Search Results</CardTitle>
                <CardDescription>
                  Found {searchResults.length} campgrounds matching your criteria
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {searchResults.map((campground, index) => (
                    <div
                      key={campground.externalId}
                      className="border rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold">{campground.name}</h3>
                          <p className="text-sm text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {campground.location}
                          </p>
                          <p className="text-lg font-bold text-green-600">
                            ${campground.pricePerNight}/night
                          </p>
                        </div>
                        <div className="text-right space-y-2">
                          <Badge variant="outline">
                            Score: {Math.round(campground.score * 100)}%
                          </Badge>
                          <div>
                            <Button
                              size="sm"
                              onClick={() => handleAddToQueue(campground)}
                              disabled={addToQueueMutation.isPending}
                            >
                              <Plus className="w-3 h-3 mr-1" />
                              Add to Queue
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {campground.amenities.slice(0, 5).map((amenity) => (
                          <Badge key={amenity} variant="secondary" className="text-xs">
                            {amenity}
                          </Badge>
                        ))}
                        {campground.amenities.length > 5 && (
                          <Badge variant="secondary" className="text-xs">
                            +{campground.amenities.length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="preferences" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Booking Preferences
              </CardTitle>
              <CardDescription>
                Configure your RV specifications and booking preferences for automatic campground search
              </CardDescription>
            </CardHeader>
            <CardContent>
              {preferences.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No booking preferences configured yet. Create your first preference set to start using automatic booking.
                  </p>
                  <Button
                    onClick={() => {
                      // Create a default preference set
                      createPreferencesMutation.mutate({
                        userId: userId,
                        isDefault: true,
                        name: "My RV Preferences",
                        rvType: "travel-trailer",
                        rvLength: 30,
                        rvWidth: 8,
                        rvHeight: 12,
                        requireElectrical: true,
                        requireWater: true,
                        requireSewer: false,
                        require50amp: false,
                        requireWifi: false,
                        requireLaundry: false,
                        requirePetFriendly: false,
                        preferStateParks: true,
                        preferNationalParks: true,
                        preferPrivateRVParks: true,
                        preferCOE: true,
                        preferBoondocking: false,
                        autoBookEnabled: false,
                        maxPricePerNight: 100,
                        advanceBookingDays: 14,
                        minStayLength: 1,
                        maxStayLength: 14,
                        notifyAvailabilityFound: true,
                        notifyBookingSuccess: true,
                        notifyPriceDrops: false,
                        notifyCancellations: true
                      });
                    }}
                    disabled={createPreferencesMutation.isPending}
                  >
                    {createPreferencesMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4 mr-2" />
                    )}
                    Create Default Preferences
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {preferences.map((pref: BookingPreferences) => (
                    <div key={pref.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">{pref.name}</h3>
                        <div className="flex items-center gap-2">
                          {pref.isDefault && (
                            <Badge variant="default">Default</Badge>
                          )}
                          {pref.autoBookEnabled && (
                            <Badge variant="secondary">Auto-Book ON</Badge>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-muted-foreground">
                        <div>RV: {pref.rvType} ({pref.rvLength}ft)</div>
                        <div>Max Price: ${pref.maxPricePerNight}/night</div>
                        <div>Stay: {pref.minStayLength}-{pref.maxStayLength} days</div>
                        <div>Advance: {pref.advanceBookingDays} days</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="queue" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Booking Queue
              </CardTitle>
              <CardDescription>
                Monitor your automatic booking requests and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {bookingQueue.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    No booking requests in queue. Use the search tab to find campgrounds and add them to the queue.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookingQueue.map((item: BookingQueue) => (
                    <div key={item.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="space-y-1">
                          <h3 className="font-semibold">{item.targetLocation}</h3>
                          <p className="text-sm text-muted-foreground">
                            {item.targetCheckIn} to {item.targetCheckOut}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Priority: {item.priority}/10 • Attempts: {item.searchAttempts}/{item.maxSearchAttempts}
                          </p>
                        </div>
                        <div className="text-right space-y-2">
                          {getStatusBadge(item.status)}
                          {item.reservationNumber && (
                            <div className="text-xs font-mono">
                              #{item.reservationNumber}
                            </div>
                          )}
                        </div>
                      </div>

                      {item.lastError && (
                        <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                          Error: {item.lastError}
                        </div>
                      )}

                      {item.bookingUrl && (
                        <div className="mt-2">
                          <Button size="sm" variant="outline" asChild>
                            <a href={item.bookingUrl} target="_blank" rel="noopener noreferrer">
                              View Reservation
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}