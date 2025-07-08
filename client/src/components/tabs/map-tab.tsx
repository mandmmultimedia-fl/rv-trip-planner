import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import TripMap from "@/components/trip-map";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { MapPin, Navigation, Route, Fuel, Clock, AlertTriangle, Plus, X, Save } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface MapTabProps {
  tripId: number;
}

interface RouteData {
  from: string;
  to: string;
  miles: number;
  driveTime: string;
  description?: string;
  dayNumber: number;
  date: string;
}

interface RoutePayload {
  type?: 'single' | 'full-trip';
  routes?: RouteData[];
  from?: string;
  to?: string;
  miles?: number;
  driveTime?: string;
  description?: string;
  dayNumber?: number;
  date?: string;
}

export default function MapTab({ tripId }: MapTabProps) {
  const [mapType, setMapType] = useState<"overview" | "route" | "campgrounds">("overview");
  const [highlightedRoute, setHighlightedRoute] = useState<RoutePayload | null>(null);
  const [isCreatingRoute, setIsCreatingRoute] = useState(false);
  const [newRoute, setNewRoute] = useState({
    fromLocation: "",
    toLocation: "",
    description: "",
    dayNumber: 1
  });
  const [routeWaypoints, setRouteWaypoints] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Check for route data in URL hash
  useEffect(() => {
    const checkForRouteData = () => {
      const hash = window.location.hash;
      const routeMatch = hash.match(/route=([^&]+)/);
      
      if (routeMatch) {
        try {
          const routeData = JSON.parse(decodeURIComponent(routeMatch[1]));
          setHighlightedRoute(routeData);
          setMapType("route");
          
          // Show route information
          if (routeData.type === 'full-trip') {
            toast({
              title: "Trip Routes Loaded",
              description: `Displaying ${routeData.routes?.length || 0} route segments on the map.`,
            });
          } else {
            toast({
              title: "Route Loaded",
              description: `Day ${routeData.dayNumber}: ${routeData.from} to ${routeData.to}`,
            });
          }
        } catch (error) {
          console.error("Failed to parse route data:", error);
        }
      }
    };

    checkForRouteData();
    
    // Listen for hash changes
    window.addEventListener('hashchange', checkForRouteData);
    return () => window.removeEventListener('hashchange', checkForRouteData);
  }, [toast]);

  // Fetch data for map statistics
  const { data: routes = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  const { data: campgrounds = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const { data: activities = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const { data: vehicles = [] } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: !!tripId,
  });

  // Calculate trip statistics
  const totalMiles = routes.reduce((sum: number, route: any) => sum + (route.distance || 0), 0);
  const totalDrivingTime = routes.reduce((sum: number, route: any) => sum + (route.drivingTime || 0), 0);
  const estimatedFuelCost = routes.reduce((sum: number, route: any) => sum + (route.fuelCost || 0), 0);
  
  // Get vehicle info for RV-specific alerts
  const primaryVehicle = vehicles.find((v: any) => v.type !== "tow-vehicle") || vehicles[0];
  const rvType = primaryVehicle?.type || "unknown";

  // RV-specific route warnings
  const getRouteWarnings = () => {
    const warnings = [];
    
    // Daily mileage warning
    const avgDailyMiles = totalMiles / (routes.length || 1);
    if (avgDailyMiles > 350) {
      warnings.push("High daily mileage - consider splitting longer driving days");
    }
    
    // Mountain routes warning for large RVs
    const hasLargeRV = primaryVehicle && primaryVehicle.length > 35;
    const mountainRoutes = routes.filter((r: any) => 
      r.toLocation.toLowerCase().includes("flagstaff") ||
      r.toLocation.toLowerCase().includes("bryce") ||
      r.toLocation.toLowerCase().includes("zion")
    );
    
    if (hasLargeRV && mountainRoutes.length > 0) {
      warnings.push("Large RV on mountain routes - check grade restrictions");
    }
    
    return warnings;
  };

  const routeWarnings = getRouteWarnings();

  // Route creation mutation
  const createRouteMutation = useMutation({
    mutationFn: async (routeData: any) => {
      return await apiRequest(`/api/routes`, "POST", routeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });
      toast({
        title: "Route Created",
        description: "Your new route has been added to the trip.",
      });
      setIsCreatingRoute(false);
      setNewRoute({ fromLocation: "", toLocation: "", description: "", dayNumber: 1 });
      setRouteWaypoints([]);
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Route",
        description: error.message || "Failed to create route. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle route creation
  const handleCreateRoute = async () => {
    if (!newRoute.fromLocation || !newRoute.toLocation) {
      toast({
        title: "Missing Information",
        description: "Please provide both starting and ending locations.",
        variant: "destructive",
      });
      return;
    }

    const routeData = {
      tripId: tripId,
      fromLocation: newRoute.fromLocation,
      toLocation: newRoute.toLocation,
      routeDescription: newRoute.description || `Route from ${newRoute.fromLocation} to ${newRoute.toLocation}`,
      dayNumber: newRoute.dayNumber,
      miles: 0, // Will be calculated by backend
      driveTime: "0 hours", // Will be calculated by backend
    };

    createRouteMutation.mutate(routeData);
  };

  // Add waypoint to route
  const addWaypoint = () => {
    setRouteWaypoints([...routeWaypoints, ""]);
  };

  // Remove waypoint from route
  const removeWaypoint = (index: number) => {
    setRouteWaypoints(routeWaypoints.filter((_, i) => i !== index));
  };

  // Update waypoint
  const updateWaypoint = (index: number, value: string) => {
    const updated = [...routeWaypoints];
    updated[index] = value;
    setRouteWaypoints(updated);
  };

  return (
    <div className="space-y-6">
      {/* Route Information Card - Shows when a route is highlighted */}
      {highlightedRoute && (
        <Card className="bg-forest/5 border-forest/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-forest">
              <Route className="h-5 w-5" />
              {highlightedRoute.type === 'full-trip' ? 'Full Trip Route' : 'Route Details'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {highlightedRoute.type === 'full-trip' ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Complete trip visualization with {highlightedRoute.routes?.length || 0} route segments
                </p>
                <div className="flex flex-wrap gap-2">
                  {highlightedRoute.routes?.slice(0, 3).map((route, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      Day {route.dayNumber}: {route.from} → {route.to}
                    </Badge>
                  ))}
                  {highlightedRoute.routes && highlightedRoute.routes.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{highlightedRoute.routes.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Day {highlightedRoute.dayNumber} - {highlightedRoute.date}
                </p>
                <p className="text-sm text-muted-foreground">
                  {highlightedRoute.from} → {highlightedRoute.to}
                </p>
                <div className="flex gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <Navigation className="h-3 w-3" />
                    {highlightedRoute.miles} miles
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {highlightedRoute.driveTime}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Route Creation Form */}
      {isCreatingRoute && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-blue-800">
                <Plus className="h-5 w-5" />
                Create New Route
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCreatingRoute(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardTitle>
            <CardDescription>
              Build a multi-leg route with waypoints for your RV journey
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="from">Starting Location</Label>
                <Input
                  id="from"
                  placeholder="e.g., Fort Myers, FL"
                  value={newRoute.fromLocation}
                  onChange={(e) => setNewRoute({ ...newRoute, fromLocation: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to">Ending Location</Label>
                <Input
                  id="to"
                  placeholder="e.g., Yellowstone National Park, WY"
                  value={newRoute.toLocation}
                  onChange={(e) => setNewRoute({ ...newRoute, toLocation: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Route Description (Optional)</Label>
              <Input
                id="description"
                placeholder="e.g., Cross-country adventure through national parks"
                value={newRoute.description}
                onChange={(e) => setNewRoute({ ...newRoute, description: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dayNumber">Day Number</Label>
              <Input
                id="dayNumber"
                type="number"
                min="1"
                value={newRoute.dayNumber}
                onChange={(e) => setNewRoute({ ...newRoute, dayNumber: parseInt(e.target.value) || 1 })}
              />
            </div>

            {/* Waypoints Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Waypoints (Optional)</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addWaypoint}
                  className="flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" />
                  Add Stop
                </Button>
              </div>
              
              {routeWaypoints.length > 0 && (
                <div className="space-y-2">
                  {routeWaypoints.map((waypoint, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        placeholder={`Stop ${index + 1} (e.g., Grand Canyon, AZ)`}
                        value={waypoint}
                        onChange={(e) => updateWaypoint(index, e.target.value)}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeWaypoint(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsCreatingRoute(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateRoute}
                disabled={createRouteMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {createRouteMutation.isPending ? "Creating..." : "Create Route"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Map Header with Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Trip Map</h2>
          <p className="text-muted-foreground">Visual overview of your RV adventure route</p>
        </div>
        
        {/* Map Type Controls */}
        <div className="flex gap-2">
          <Button
            variant={mapType === "overview" ? "default" : "outline"}
            size="sm"
            onClick={() => setMapType("overview")}
            className="flex items-center gap-2"
          >
            <MapPin className="h-4 w-4" />
            Overview
          </Button>
          <Button
            variant={mapType === "route" ? "default" : "outline"}
            size="sm"
            onClick={() => setMapType("route")}
            className="flex items-center gap-2"
          >
            <Route className="h-4 w-4" />
            Route
          </Button>
          <Button
            variant={mapType === "campgrounds" ? "default" : "outline"}
            size="sm"
            onClick={() => setMapType("campgrounds")}
            className="flex items-center gap-2"
          >
            <Navigation className="h-4 w-4" />
            Campgrounds
          </Button>
          <Button
            variant={isCreatingRoute ? "default" : "outline"}
            size="sm"
            onClick={() => setIsCreatingRoute(!isCreatingRoute)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Create Route
          </Button>
        </div>
      </div>

      {/* Trip Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Route className="h-4 w-4" />
              Total Distance
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-blue-600">{totalMiles.toLocaleString()}</div>
            <p className="text-sm text-gray-500">miles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Drive Time
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-green-600">{Math.round(totalDrivingTime)}</div>
            <p className="text-sm text-gray-500">hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <Fuel className="h-4 w-4" />
              Fuel Cost
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-orange-600">${estimatedFuelCost.toFixed(0)}</div>
            <p className="text-sm text-gray-500">estimated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Stops
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-bold text-purple-600">{(campgrounds?.length || 0) + (activities?.length || 0)}</div>
            <p className="text-sm text-gray-500">locations</p>
          </CardContent>
        </Card>
      </div>

      {/* Route Warnings */}
      {routeWarnings.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-orange-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              RV Route Considerations
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {routeWarnings.map((warning, index) => (
                <div key={index} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-orange-800">{warning}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Interactive Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Interactive Trip Map
          </CardTitle>
          <CardDescription>
            View your route, campgrounds, and activities. Click markers for details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TripMap tripId={tripId} />
        </CardContent>
      </Card>

      {/* Map Legend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Map Legend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs">⛺</div>
              <span className="text-sm">Campgrounds</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs">🎯</div>
              <span className="text-sm">Activities</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs">🚀</div>
              <span className="text-sm">Trip Start</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs">🏁</div>
              <span className="text-sm">Trip End</span>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <div className="w-12 h-1 bg-blue-500" style={{ background: "repeating-linear-gradient(to right, #2563eb 0, #2563eb 5px, transparent 5px, transparent 10px)" }}></div>
            <span className="text-sm">Planned Route</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}