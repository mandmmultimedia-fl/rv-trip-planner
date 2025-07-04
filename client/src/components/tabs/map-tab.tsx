import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import TripMap from "@/components/trip-map";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, Route, Fuel, Clock, AlertTriangle } from "lucide-react";

interface MapTabProps {
  tripId: number;
}

export default function MapTab({ tripId }: MapTabProps) {
  const [mapType, setMapType] = useState<"overview" | "route" | "campgrounds">("overview");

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

  return (
    <div className="space-y-6">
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