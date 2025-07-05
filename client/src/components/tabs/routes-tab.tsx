import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import RouteBuilderSearch from "@/components/route-builder-search";
import RouteDiscovery from "@/components/route-discovery";
import AtlasObscuraDiscovery from "@/components/atlas-obscura-discovery";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, MapPin, Navigation, DollarSign, Clock, Fuel, Route as RouteIcon, AlertTriangle, Search, Camera } from "lucide-react";
import { insertRouteSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import SmartLocationSearch from "@/components/smart-location-search";
import type { Route, Vehicle } from "@shared/schema";

interface RoutesTabProps {
  tripId: number;
}

export default function RoutesTab({ tripId }: RoutesTabProps) {
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);

  const { data: routes = [], isLoading } = useQuery<Route[]>({
    queryKey: [`/api/trips/${tripId}/routes`]
  });

  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: [`/api/trips/${tripId}/vehicles`]
  });

  const addRouteMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest('POST', '/api/routes', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });
      setShowAddDialog(false);
    },
  });

  const form = useForm({
    resolver: zodResolver(insertRouteSchema.extend({
      miles: insertRouteSchema.shape.miles.optional(),
      estimatedFuelCost: insertRouteSchema.shape.miles.optional()
    })),
    defaultValues: {
      tripId,
      fromLocation: "",
      toLocation: "",
      miles: undefined,
      driveTime: "",
      routeDescription: "",
      dayNumber: undefined,
    }
  });

  const calculateFuelCost = (miles: number, mpg: number, fuelPrice: number = 3.85) => {
    return (miles / mpg * fuelPrice).toFixed(2);
  };

  const calculateDriveTime = (miles: number, vehicleType?: string) => {
    // RV-specific safe cruising speeds
    let avgSpeed = 55; // Default for tow vehicles
    
    if (vehicleType) {
      switch (vehicleType) {
        case 'motorhome':
          avgSpeed = 60; // Class A/B/C motorhomes
          break;
        case 'travel-trailer':
          avgSpeed = 55; // Travel trailers with tow vehicle
          break;
        case 'fifth-wheel':
          avgSpeed = 58; // Fifth wheels (more stable than travel trailers)
          break;
        case 'tow-vehicle':
          avgSpeed = 65; // Tow vehicle alone
          break;
        default:
          avgSpeed = 55;
      }
    }
    
    const hours = miles / avgSpeed;
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);
    return `${wholeHours}h ${minutes}m`;
  };

  const onSubmit = (data: any) => {
    // Auto-calculate drive time if miles provided
    if (data.miles && !data.driveTime) {
      const primaryVehicle = vehicles.find(v => v.type === "motorhome" || v.type === "travel-trailer" || v.type === "fifth-wheel") || vehicles[0];
      data.driveTime = calculateDriveTime(data.miles, primaryVehicle?.type);
    }
    addRouteMutation.mutate(data);
  };

  const getTotalMiles = () => {
    return routes.reduce((total, route) => total + (route.miles || 0), 0);
  };

  const getTotalFuelCost = () => {
    const primaryVehicle = vehicles.find(v => v.type === "motorhome" || v.type === "travel-trailer") || vehicles[0];
    if (!primaryVehicle?.mpg) return 0;
    
    return routes.reduce((total, route) => {
      if (route.miles) {
        return total + parseFloat(calculateFuelCost(route.miles, primaryVehicle.mpg!));
      }
      return total;
    }, 0);
  };

  const getDrivingDays = () => {
    return new Set(routes.map(r => r.dayNumber).filter(Boolean)).size;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Route Builder */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Route Planning</h2>
          <p className="text-gray-600">Plan your RV travel routes and driving schedule</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Build New Route
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Route Builder</DialogTitle>
              <DialogDescription>
                Search for destinations and build your RV travel route with ease
              </DialogDescription>
            </DialogHeader>
            <RouteBuilderSearch tripId={tripId} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Route Management Tabs */}
      <Tabs defaultValue="search" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="search" className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Plan Routes
          </TabsTrigger>
          <TabsTrigger value="routes" className="flex items-center gap-2">
            <RouteIcon className="h-4 w-4" />
            My Routes
          </TabsTrigger>
          <TabsTrigger value="discover" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Discover
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="search" className="space-y-6">
          {/* Quick Destination Search */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Smart Destination Search
              </CardTitle>
              <CardDescription>
                Search for RV-friendly destinations, campgrounds, and points of interest with intelligent autocomplete
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <SmartLocationSearch
                value=""
                onLocationSelect={(location) => {
                  // Pre-fill the "to" location in the add route form
                  form.setValue('toLocation', location.name);
                  setShowAddDialog(true);
                }}
                placeholder="Search for destinations, campgrounds, national parks..."
              />
              
              {/* Popular RV Destinations Quick Add */}
              <div>
                <p className="text-sm text-gray-600 mb-2">Popular RV Destinations:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Grand Canyon National Park, AZ",
                    "Yellowstone National Park, WY", 
                    "Zion National Park, UT",
                    "Bryce Canyon National Park, UT",
                    "Arches National Park, UT",
                    "Great Smoky Mountains National Park, TN"
                  ].map((destination) => (
                    <Button
                      key={destination}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        form.setValue('toLocation', destination);
                        setShowAddDialog(true);
                      }}
                      className="text-xs"
                    >
                      {destination.split(',')[0]}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="routes" className="space-y-6">
          {/* Route Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Miles</CardTitle>
            <Navigation className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getTotalMiles().toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Across all routes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estimated Fuel Cost</CardTitle>
            <Fuel className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${getTotalFuelCost().toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Based on current prices</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Driving Days</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{getDrivingDays()}</div>
            <p className="text-xs text-muted-foreground">Travel days planned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Daily Miles</CardTitle>
            <RouteIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {getDrivingDays() > 0 ? Math.round(getTotalMiles() / getDrivingDays()) : 0}
            </div>
            <p className="text-xs text-muted-foreground">Miles per driving day</p>
          </CardContent>
        </Card>
      </div>

      {/* RV Driving Tips Alert */}
      {getTotalMiles() > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>RV Driving Tips:</strong> Travel trailers/5th wheels: 55-58 mph max. Motorhomes: 60-65 mph max. 
            Plan for 6-8 hours max driving per day with breaks every 2 hours. 
            Check bridge heights, weight limits, and weather conditions.
            {getTotalMiles() / getDrivingDays() > 350 && (
              <span className="text-amber-600 font-medium"> Your daily average exceeds safe RV limits (350 miles).</span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Routes List */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Route Plan</h3>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Route
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Route</DialogTitle>
              <DialogDescription>
                Plan a driving segment for your trip
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="fromLocation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From Location</FormLabel>
                      <FormControl>
                        <SmartLocationSearch
                          value={field.value}
                          onLocationSelect={(location) => {
                            field.onChange(location.name);
                          }}
                          placeholder="Search for starting location..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="toLocation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>To Location</FormLabel>
                      <FormControl>
                        <SmartLocationSearch
                          value={field.value}
                          onLocationSelect={(location) => {
                            field.onChange(location.name);
                          }}
                          placeholder="Search for destination..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="miles"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Miles</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="150"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dayNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Day Number</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="1"
                            value={field.value || ""}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="driveTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Drive Time (optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="2h 30m" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="routeDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Route Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Take I-17 North. Avoid downtown Phoenix. Check for construction."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={addRouteMutation.isPending}>
                    {addRouteMutation.isPending ? 'Adding...' : 'Add Route'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {routes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <RouteIcon className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Routes Planned</h3>
            <p className="text-gray-500 text-center mb-4">
              Start planning your route by adding driving segments
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Route
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {routes
            .sort((a, b) => (a.dayNumber || 0) - (b.dayNumber || 0))
            .map((route) => {
              const primaryVehicle = vehicles.find(v => v.type === "motorhome" || v.type === "travel-trailer" || v.type === "fifth-wheel") || vehicles[0];
              const estimatedFuelCost = route.miles && primaryVehicle?.mpg ? 
                calculateFuelCost(route.miles, primaryVehicle.mpg) : null;

              return (
                <Card key={route.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center space-x-2">
                          <MapPin className="h-5 w-5 text-forest" />
                          <span>{route.fromLocation} → {route.toLocation}</span>
                        </CardTitle>
                        <CardDescription>
                          {route.dayNumber && <Badge variant="outline" className="mr-2">Day {route.dayNumber}</Badge>}
                          {route.miles && (
                            <span className="text-sm text-gray-600">
                              {route.miles} miles • {route.driveTime || calculateDriveTime(route.miles, primaryVehicle?.type)}
                            </span>
                          )}
                        </CardDescription>
                      </div>
                      {estimatedFuelCost && (
                        <div className="text-right">
                          <div className="text-lg font-semibold text-green-600">
                            ${estimatedFuelCost}
                          </div>
                          <div className="text-xs text-gray-500">fuel cost</div>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  {route.routeDescription && (
                    <CardContent>
                      <p className="text-sm text-gray-600">{route.routeDescription}</p>
                    </CardContent>
                  )}
                </Card>
              );
            })}
        </div>
      )}

          {/* Routes List Section */}
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Route Plan</h3>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Route
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Route</DialogTitle>
                  <DialogDescription>
                    Plan a driving segment for your trip
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="fromLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>From Location</FormLabel>
                          <FormControl>
                            <SmartLocationSearch
                              value={field.value}
                              onLocationSelect={(location) => {
                                field.onChange(location.name);
                              }}
                              placeholder="Search for starting location..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="toLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>To Location</FormLabel>
                          <FormControl>
                            <SmartLocationSearch
                              value={field.value}
                              onLocationSelect={(location) => {
                                field.onChange(location.name);
                              }}
                              placeholder="Search for destination..."
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="miles"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Miles</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="150"
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dayNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Day Number</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                placeholder="1"
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="routeDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Route Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Take I-17 North. Avoid downtown Phoenix. Check for construction."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2">
                      <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={addRouteMutation.isPending}>
                        {addRouteMutation.isPending ? 'Adding...' : 'Add Route'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {routes.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <RouteIcon className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Routes Planned</h3>
                <p className="text-gray-500 text-center mb-4">
                  Start planning your route by adding driving segments
                </p>
                <Button onClick={() => setShowAddDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Route
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {routes
                .sort((a, b) => (a.dayNumber || 0) - (b.dayNumber || 0))
                .map((route) => {
                  const primaryVehicle = vehicles.find(v => v.type === "motorhome" || v.type === "travel-trailer" || v.type === "fifth-wheel") || vehicles[0];
                  const estimatedFuelCost = route.miles && primaryVehicle?.mpg ? 
                    calculateFuelCost(route.miles, primaryVehicle.mpg) : null;

                  return (
                    <Card key={route.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="flex items-center space-x-2">
                              <MapPin className="h-5 w-5 text-forest" />
                              <span>{route.fromLocation} → {route.toLocation}</span>
                            </CardTitle>
                            <CardDescription>
                              {route.dayNumber && <Badge variant="outline" className="mr-2">Day {route.dayNumber}</Badge>}
                              {route.miles && (
                                <span className="text-sm text-gray-600">
                                  {route.miles} miles • {route.driveTime || calculateDriveTime(route.miles, primaryVehicle?.type)}
                                </span>
                              )}
                            </CardDescription>
                          </div>
                          {estimatedFuelCost && (
                            <div className="text-right">
                              <div className="text-lg font-semibold text-green-600">
                                ${estimatedFuelCost}
                              </div>
                              <div className="text-xs text-gray-500">fuel cost</div>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      {route.routeDescription && (
                        <CardContent>
                          <p className="text-sm text-gray-600">{route.routeDescription}</p>
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="discover" className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-forest-600" />
              <h3 className="text-lg font-semibold">Discover Attractions Along Your Route</h3>
            </div>
            <p className="text-muted-foreground">
              Find amazing attractions, hidden gems, and roadside oddities along your planned routes.
            </p>
            
            {/* Discovery Sub-tabs */}
            <Tabs defaultValue="attractions" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="attractions" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  AI Discovery
                </TabsTrigger>
                <TabsTrigger value="hidden-gems" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Hidden Gems
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="attractions" className="space-y-4">
                <RouteDiscovery tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="hidden-gems" className="space-y-4">
                <AtlasObscuraDiscovery 
                  tripId={tripId} 
                  currentLocation={routes.length > 0 ? {
                    lat: 26.6406, // Fort Myers coordinates from your real trip data
                    lng: -81.8723,
                    name: "Fort Myers, FL"
                  } : undefined}
                  routes={routes.map(route => ({
                    fromLocation: route.fromLocation,
                    toLocation: route.toLocation,
                    fromCoords: { lat: 26.6406, lng: -81.8723 }, // Example coords - would be enhanced with geocoding
                    toCoords: { lat: 44.4280, lng: -110.5885 } // Example coords
                  }))}
                />
              </TabsContent>
            </Tabs>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}