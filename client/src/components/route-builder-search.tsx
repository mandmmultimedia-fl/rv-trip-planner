import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import SmartLocationSearch from "@/components/smart-location-search";
import { Plus, Trash2, Save, Navigation, MapPin, ArrowDown, GripVertical, Route, Clock, DollarSign } from "lucide-react";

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
  placeId?: string;
}

interface RouteBuilderSearchProps {
  tripId: number;
  onRouteComplete?: () => void;
}

export default function RouteBuilderSearch({ tripId, onRouteComplete }: RouteBuilderSearchProps) {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | undefined>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Add destination to route
  const addDestination = (destination: Destination) => {
    setDestinations(prev => [...prev, destination]);
    setCurrentLocation(destination.coordinates);
    
    toast({
      title: "Destination Added",
      description: `Added ${destination.name} to your route`,
    });
  };

  // Remove destination from route
  const removeDestination = (index: number) => {
    const removed = destinations[index];
    setDestinations(prev => prev.filter((_, i) => i !== index));
    
    // Update current location to previous destination or undefined
    if (index === destinations.length - 1 && destinations.length > 1) {
      setCurrentLocation(destinations[index - 1].coordinates);
    } else if (destinations.length === 1) {
      setCurrentLocation(undefined);
    }
    
    toast({
      title: "Destination Removed",
      description: `Removed ${removed.name} from your route`,
    });
  };

  // Move destination up/down in route
  const moveDestination = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= destinations.length) return;

    const newDestinations = [...destinations];
    [newDestinations[index], newDestinations[newIndex]] = [newDestinations[newIndex], newDestinations[index]];
    setDestinations(newDestinations);
  };

  // Calculate route statistics
  const calculateRouteStats = () => {
    if (destinations.length < 2) return { totalMiles: 0, estimatedTime: 0, fuelCost: 0 };

    let totalMiles = 0;
    for (let i = 0; i < destinations.length - 1; i++) {
      const from = destinations[i].coordinates;
      const to = destinations[i + 1].coordinates;
      
      // Haversine formula for distance
      const R = 3959; // Earth's radius in miles
      const dLat = (to.lat - from.lat) * Math.PI / 180;
      const dLon = (to.lng - from.lng) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      totalMiles += R * c;
    }

    const estimatedTime = totalMiles / 55; // Assume 55 mph average for RVs
    const fuelCost = totalMiles * 0.15; // Assume $0.15 per mile

    return {
      totalMiles: Math.round(totalMiles),
      estimatedTime: Math.round(estimatedTime * 10) / 10,
      fuelCost: Math.round(fuelCost)
    };
  };

  // Save route mutation
  const saveRouteMutation = useMutation({
    mutationFn: async () => {
      if (destinations.length < 2) {
        throw new Error("Route must have at least 2 destinations");
      }

      const routes = [];
      for (let i = 0; i < destinations.length - 1; i++) {
        const from = destinations[i];
        const to = destinations[i + 1];
        
        // Calculate distance between destinations
        const R = 3959; // Earth's radius in miles
        const dLat = (to.coordinates.lat - from.coordinates.lat) * Math.PI / 180;
        const dLon = (to.coordinates.lng - from.coordinates.lng) * Math.PI / 180;
        const a = 
          Math.sin(dLat/2) * Math.sin(dLat/2) +
          Math.cos(from.coordinates.lat * Math.PI / 180) * Math.cos(to.coordinates.lat * Math.PI / 180) * 
          Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = Math.round(R * c);
        
        const routeData = {
          fromLocation: `${from.name}, ${from.state}`,
          toLocation: `${to.name}, ${to.state}`,
          distance: distance,
          drivingTime: Math.round(distance / 55), // Hours at 55 mph
          fuelCost: Math.round(distance * 0.15), // $0.15 per mile
          notes: `${from.type} to ${to.type}`
        };

        const response = await apiRequest({
          url: `/api/trips/${tripId}/routes`,
          method: "POST",
          body: routeData,
        });
        routes.push(response);
      }

      return routes;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });
      toast({
        title: "Route Saved Successfully",
        description: `Saved route with ${destinations.length} destinations`,
      });
      if (onRouteComplete) {
        onRouteComplete();
      }
      // Clear the route builder
      setDestinations([]);
      setCurrentLocation(undefined);
    },
    onError: (error: any) => {
      toast({
        title: "Error Saving Route",
        description: error.message || "Failed to save route",
        variant: "destructive",
      });
    },
  });

  const stats = calculateRouteStats();

  return (
    <div className="space-y-6">
      {/* Route Builder Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            Build Your Route
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Add Destination</h4>
              <SmartLocationSearch
                placeholder="Search destinations: cities, campgrounds, national parks..."
                onLocationSelect={(location) => {
                  const destination: Destination = {
                    id: location.id,
                    name: location.name,
                    address: location.address,
                    city: location.name,
                    state: location.state,
                    type: location.type,
                    coordinates: location.coordinates,
                    rating: location.rating,
                    rvFriendly: location.rvFriendly,
                    placeId: location.placeId
                  };
                  addDestination(destination);
                }}
                currentLocation={currentLocation}
                className="w-full"
              />
              
              {/* Quick Add Popular Destinations */}
              <div className="mt-3 pt-3 border-t">
                <p className="text-sm font-medium text-gray-700 mb-2">Quick Add Popular RV Destinations:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { name: "Grand Canyon", id: "np_grand_canyon", state: "AZ", type: "national_park", coordinates: { lat: 36.0544, lng: -112.1401 } },
                    { name: "Yellowstone", id: "np_yellowstone", state: "MT", type: "national_park", coordinates: { lat: 44.7275, lng: -110.5888 } },
                    { name: "Sedona", id: "city_sedona", state: "AZ", type: "city", coordinates: { lat: 34.8697, lng: -111.7610 } },
                    { name: "Moab", id: "city_moab", state: "UT", type: "city", coordinates: { lat: 38.5733, lng: -109.5498 } },
                    { name: "Orlando", id: "city_orlando", state: "FL", type: "city", coordinates: { lat: 28.5383, lng: -81.3792 } },
                    { name: "Nashville", id: "city_nashville", state: "TN", type: "city", coordinates: { lat: 36.1627, lng: -86.7816 } },
                    { name: "Naples", id: "city_naples", state: "FL", type: "city", coordinates: { lat: 26.1420, lng: -81.7948 } },
                    { name: "Asheville", id: "city_asheville", state: "NC", type: "city", coordinates: { lat: 35.5951, lng: -82.5515 } }
                  ].map((dest) => (
                    <Button
                      key={dest.id}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const destination: Destination = {
                          id: dest.id,
                          name: dest.name,
                          address: `${dest.name}, ${dest.state}`,
                          city: dest.name,
                          state: dest.state,
                          type: dest.type,
                          coordinates: dest.coordinates,
                          rvFriendly: true
                        };
                        addDestination(destination);
                      }}
                      className="text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      {dest.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            
            {destinations.length > 0 && (
              <Alert>
                <MapPin className="h-4 w-4" />
                <AlertDescription>
                  Add at least 2 destinations to create a route. You can reorder them by using the arrow buttons.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Route Statistics */}
      {destinations.length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Route Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.totalMiles}</div>
                <div className="text-sm text-gray-500">Total Miles</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.estimatedTime}h</div>
                <div className="text-sm text-gray-500">Drive Time</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">${stats.fuelCost}</div>
                <div className="text-sm text-gray-500">Est. Fuel Cost</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Destination List */}
      {destinations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Route Destinations ({destinations.length})</span>
              {destinations.length >= 2 && (
                <Button
                  onClick={() => saveRouteMutation.mutate()}
                  disabled={saveRouteMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Route
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {destinations.map((destination, index) => (
                <div key={`${destination.id}-${index}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveDestination(index, 'up')}
                      disabled={index === 0}
                      className="h-6 w-6 p-0"
                    >
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => moveDestination(index, 'down')}
                      disabled={index === destinations.length - 1}
                      className="h-6 w-6 p-0"
                    >
                      ↓
                    </Button>
                  </div>
                  
                  <Badge variant="outline" className="flex-shrink-0">
                    {index + 1}
                  </Badge>
                  
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{destination.name}</div>
                    <div className="text-xs text-gray-600">
                      {destination.city}, {destination.state} • {destination.type}
                    </div>
                    {destination.rvFriendly && (
                      <Badge variant="outline" className="text-xs bg-green-50 text-green-700 mt-1">
                        RV Friendly
                      </Badge>
                    )}
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeDestination(index)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            
            {destinations.length === 1 && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  Add one more destination to complete your route
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card className="bg-gray-50">
        <CardHeader>
          <CardTitle className="text-lg">How to Build Your Route</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 text-sm">
            <div className="flex items-start gap-2">
              <span className="font-bold text-blue-600">1.</span>
              <span>Search for your first destination using the search box above</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold text-blue-600">2.</span>
              <span>Continue adding destinations in the order you want to visit them</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold text-blue-600">3.</span>
              <span>Use the ↑↓ arrows to reorder destinations if needed</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-bold text-blue-600">4.</span>
              <span>Review your route summary and click "Save Route" when ready</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}