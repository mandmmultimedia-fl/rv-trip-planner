import { useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from "react-leaflet";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import L from "leaflet";
import { Plus, Minus, Save, MapPin, Navigation, Trash2 } from "lucide-react";

// Custom icons
const waypointIcon = (number: number) => L.divIcon({
  html: `<div style="
    background-color: #2563eb;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 12px;
    font-weight: bold;
  ">${number}</div>`,
  className: "custom-waypoint-icon",
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const tempIcon = L.divIcon({
  html: `<div style="
    background-color: #dc2626;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 10px;
    font-weight: bold;
  ">+</div>`,
  className: "temp-waypoint-icon",
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface RoutePoint {
  id: string;
  lat: number;
  lng: number;
  name: string;
  address?: string;
}

interface RouteBuilderProps {
  tripId: number;
  onRouteComplete?: (waypoints: RoutePoint[]) => void;
}

// Component to handle map clicks for adding waypoints
function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function RouteBuilder({ tripId, onRouteComplete }: RouteBuilderProps) {
  const [waypoints, setWaypoints] = useState<RoutePoint[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);
  const [tempPoint, setTempPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Reverse geocoding function (simplified)
  const getLocationName = async (lat: number, lng: number): Promise<string> => {
    try {
      // For demo purposes, return a formatted coordinate string
      // In production, you'd use a real geocoding service
      return `Location ${lat.toFixed(3)}, ${lng.toFixed(3)}`;
    } catch (error) {
      return `Point ${lat.toFixed(3)}, ${lng.toFixed(3)}`;
    }
  };

  // Handle map clicks to add waypoints
  const handleMapClick = useCallback(async (lat: number, lng: number) => {
    if (!isBuilding) return;

    setTempPoint({ lat, lng });
    
    const locationName = await getLocationName(lat, lng);
    const newWaypoint: RoutePoint = {
      id: Date.now().toString(),
      lat,
      lng,
      name: locationName,
    };

    setWaypoints(prev => [...prev, newWaypoint]);
    setTempPoint(null);
    
    toast({
      title: "Waypoint Added",
      description: `Added ${locationName} to your route`,
    });
  }, [isBuilding, toast]);

  // Remove waypoint
  const removeWaypoint = (index: number) => {
    setWaypoints(prev => prev.filter((_, i) => i !== index));
    toast({
      title: "Waypoint Removed",
      description: "Waypoint removed from route",
    });
  };

  // Update waypoint name
  const updateWaypointName = (index: number, newName: string) => {
    setWaypoints(prev => prev.map((wp, i) => 
      i === index ? { ...wp, name: newName } : wp
    ));
    setEditingIndex(null);
    setEditName("");
  };

  // Start editing waypoint name
  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditName(waypoints[index].name);
  };

  // Save route mutation
  const saveRouteMutation = useMutation({
    mutationFn: async () => {
      if (waypoints.length < 2) {
        throw new Error("Route must have at least 2 waypoints");
      }

      const routes = [];
      for (let i = 0; i < waypoints.length - 1; i++) {
        const from = waypoints[i];
        const to = waypoints[i + 1];
        
        // Calculate approximate distance (simplified)
        const distance = Math.round(
          Math.sqrt(Math.pow(to.lat - from.lat, 2) + Math.pow(to.lng - from.lng, 2)) * 111
        );
        
        const routeData = {
          fromLocation: from.name,
          toLocation: to.name,
          distance: distance,
          drivingTime: Math.round(distance / 55), // Assume 55 mph average
          fuelCost: Math.round(distance * 0.15), // Assume $0.15 per mile
          notes: `Route segment ${i + 1}`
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
      void queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });
      toast({
        title: "Route Saved",
        description: `Saved route with ${waypoints.length} waypoints`,
      });
      if (onRouteComplete) {
        onRouteComplete(waypoints);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save route",
        variant: "destructive",
      });
    },
  });

  // Clear all waypoints
  const clearRoute = () => {
    setWaypoints([]);
    setIsBuilding(false);
    setTempPoint(null);
    toast({
      title: "Route Cleared",
      description: "All waypoints removed",
    });
  };

  // Generate route polyline coordinates
  const routeCoordinates = waypoints.map(wp => [wp.lat, wp.lng] as [number, number]);
  if (tempPoint) {
    routeCoordinates.push([tempPoint.lat, tempPoint.lng]);
  }

  return (
    <div className="space-y-4">
      {/* Route Builder Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            Interactive Route Builder
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => setIsBuilding(!isBuilding)}
              variant={isBuilding ? "destructive" : "default"}
              className="flex items-center gap-2"
            >
              {isBuilding ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {isBuilding ? "Stop Building" : "Start Building Route"}
            </Button>
            
            {waypoints.length > 0 && (
              <>
                <Button
                  onClick={() => saveRouteMutation.mutate()}
                  disabled={waypoints.length < 2 || saveRouteMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Save Route
                </Button>
                
                <Button
                  onClick={clearRoute}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Clear Route
                </Button>
              </>
            )}
          </div>
          
          {isBuilding && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <MapPin className="inline h-4 w-4 mr-1" />
                Click on the map to add waypoints to your route. You need at least 2 points to create a route.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Waypoint List */}
      {waypoints.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Route Waypoints ({waypoints.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {waypoints.map((waypoint, index) => (
                <div key={waypoint.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Badge variant="outline">{index + 1}</Badge>
                  
                  {editingIndex === index ? (
                    <div className="flex-1 flex gap-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && updateWaypointName(index, editName)}
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        onClick={() => updateWaypointName(index, editName)}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <div 
                      className="flex-1 cursor-pointer"
                      onClick={() => startEditing(index)}
                    >
                      <div className="font-medium">{waypoint.name}</div>
                      <div className="text-sm text-gray-500">
                        {waypoint.lat.toFixed(4)}, {waypoint.lng.toFixed(4)}
                      </div>
                    </div>
                  )}
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => removeWaypoint(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Interactive Map */}
      <Card>
        <CardContent className="p-0">
          <div className="h-96 w-full rounded-lg overflow-hidden">
            <MapContainer
              center={[36.0, -112.0]}
              zoom={6}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              
              <MapClickHandler onMapClick={handleMapClick} />
              
              {/* Route polyline */}
              {routeCoordinates.length > 1 && (
                <Polyline
                  positions={routeCoordinates}
                  color="#2563eb"
                  weight={3}
                  opacity={0.8}
                />
              )}
              
              {/* Waypoint markers */}
              {waypoints.map((waypoint, index) => (
                <Marker
                  key={waypoint.id}
                  position={[waypoint.lat, waypoint.lng]}
                  icon={waypointIcon(index + 1)}
                >
                  <Popup>
                    <div className="p-2">
                      <h3 className="font-semibold text-sm mb-1">
                        Waypoint {index + 1}
                      </h3>
                      <p className="text-sm mb-1">{waypoint.name}</p>
                      <div className="text-xs text-gray-500">
                        📍 {waypoint.lat.toFixed(4)}, {waypoint.lng.toFixed(4)}
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
              
              {/* Temporary marker */}
              {tempPoint && (
                <Marker
                  position={[tempPoint.lat, tempPoint.lng]}
                  icon={tempIcon}
                >
                  <Popup>
                    <div className="p-2">
                      <p className="text-sm">Adding waypoint...</p>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}