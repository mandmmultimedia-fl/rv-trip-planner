import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Plus, MapPin, Clock, Construction, FileText, Printer, Map, CloudSun, Fuel, Edit, AlertTriangle, Navigation, Sun, Cloud, CloudRain, CloudSnow, Wind, Calendar, Route } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ItineraryDay } from "@shared/schema";

interface ItineraryTabProps {
  tripId: number;
}

interface WeatherData {
  condition: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'stormy';
  temperature: number;
  description: string;
  precipitation: number;
  windSpeed: number;
  uvIndex: number;
}

interface FuelStop {
  name: string;
  distance: number;
  amenities: string[];
  rvFriendly: boolean;
  pricePerGallon: number;
}

export default function ItineraryTab({ tripId }: ItineraryTabProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingDay, setEditingDay] = useState<ItineraryDay | null>(null);
  const [showWeatherDetails, setShowWeatherDetails] = useState<number | null>(null);
  const [showFuelStops, setShowFuelStops] = useState<number | null>(null);

  const { data: itineraryDays = [], isLoading } = useQuery<any[]>({
    queryKey: [`/api/trips/${tripId}/itinerary`],
    enabled: !!tripId,
  });

  const { data: weatherData = {} } = useQuery({
    queryKey: [`/api/trips/${tripId}/weather`],
    enabled: !!tripId,
  });

  const { data: fuelStops = {} } = useQuery({
    queryKey: [`/api/trips/${tripId}/fuel-stops`],
    enabled: !!tripId,
  });

  const form = useForm<Partial<ItineraryDay>>({
    defaultValues: {
      location: '',
      description: '',
      miles: 0,
      driveTime: '',
    },
  });

  const addDayMutation = useMutation({
    mutationFn: async (dayData: Partial<ItineraryDay>) => {
      const response = await apiRequest("POST", "/api/itinerary", dayData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/itinerary`] });
      toast({
        title: "Day Added",
        description: "New day added to your itinerary successfully.",
      });
    },
  });

  const updateDayMutation = useMutation({
    mutationFn: async ({ id, ...dayData }: { id: number } & Partial<ItineraryDay>) => {
      const response = await apiRequest("PATCH", `/api/itinerary/${id}`, dayData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/itinerary`] });
      setEditingDay(null);
      toast({
        title: "Day Updated",
        description: "Day details updated successfully.",
      });
    },
  });

  const addNewDay = () => {
    const nextDayNumber = itineraryDays.length + 1;
    const startDate = new Date("2024-06-15"); // Would normally calculate from trip start
    const newDate = new Date(startDate);
    newDate.setDate(startDate.getDate() + nextDayNumber - 1);

    addDayMutation.mutate({
      tripId,
      dayNumber: nextDayNumber,
      date: newDate.toISOString().split('T')[0],
      location: "New Location",
      description: "Add description",
      miles: 0,
      driveTime: "0h 0m",
    });
  };

  const handleEditDay = (day: ItineraryDay) => {
    setEditingDay(day);
    form.reset({
      location: day.location,
      description: day.description || '',
      miles: day.miles || 0,
      driveTime: day.driveTime || '',
    });
  };

  const handleSaveDay = (formData: Partial<ItineraryDay>) => {
    if (editingDay) {
      updateDayMutation.mutate({
        id: editingDay.id,
        ...formData,
      });
    }
  };

  const getBorderColor = (index: number) => {
    const colors = ['border-forest', 'border-sky', 'border-sunset', 'border-earth'];
    return colors[index % colors.length];
  };

  const getWeatherIcon = (condition: string) => {
    switch (condition) {
      case 'sunny': return <Sun className="w-5 h-5 text-yellow-500" />;
      case 'cloudy': return <Cloud className="w-5 h-5 text-gray-500" />;
      case 'rainy': return <CloudRain className="w-5 h-5 text-blue-500" />;
      case 'snowy': return <CloudSnow className="w-5 h-5 text-blue-300" />;
      case 'stormy': return <Wind className="w-5 h-5 text-purple-500" />;
      default: return <Sun className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getMockWeatherData = (dayId: number): WeatherData => {
    const conditions = ['sunny', 'cloudy', 'rainy', 'snowy', 'stormy'] as const;
    const randomCondition = conditions[dayId % conditions.length];
    
    return {
      condition: randomCondition,
      temperature: 65 + (dayId * 3) % 20,
      description: `${randomCondition.charAt(0).toUpperCase() + randomCondition.slice(1)} with gentle breeze`,
      precipitation: randomCondition === 'rainy' ? 40 : randomCondition === 'snowy' ? 60 : 0,
      windSpeed: 5 + (dayId * 2) % 10,
      uvIndex: randomCondition === 'sunny' ? 8 : randomCondition === 'cloudy' ? 4 : 2,
    };
  };

  const getMockFuelStops = (dayId: number): FuelStop[] => {
    const stops: FuelStop[] = [
      {
        name: "Pilot Flying J",
        distance: 45,
        amenities: ["Restrooms", "Food Court", "Showers", "Laundry", "RV Parking"],
        rvFriendly: true,
        pricePerGallon: 3.89,
      },
      {
        name: "Love's Travel Stop",
        distance: 78,
        amenities: ["Restrooms", "Restaurant", "RV Parking", "Dump Station"],
        rvFriendly: true,
        pricePerGallon: 3.92,
      },
      {
        name: "TA Travel Center",
        distance: 120,
        amenities: ["Restrooms", "Food Court", "Showers", "RV Services", "Propane"],
        rvFriendly: true,
        pricePerGallon: 3.85,
      },
    ];
    
    return stops.map(stop => ({
      ...stop,
      distance: stop.distance + (dayId * 10) % 30,
      pricePerGallon: stop.pricePerGallon + (dayId * 0.05) % 0.20,
    }));
  };

  const calculateOptimalDriveTime = (miles: number, rvType: string = 'motorhome') => {
    const speeds = {
      'motorhome': 60,
      'travel-trailer': 55,
      'fifth-wheel': 58,
    };
    
    const baseSpeed = speeds[rvType as keyof typeof speeds] || 60;
    const adjustedSpeed = baseSpeed * 0.85; // Account for stops and traffic
    const hours = miles / adjustedSpeed;
    const hoursInt = Math.floor(hours);
    const minutes = Math.round((hours - hoursInt) * 60);
    
    return `${hoursInt}h ${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-50 rounded-lg p-4 animate-pulse">
              <div className="h-6 bg-gray-300 rounded w-1/3 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Enhanced Timeline */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-foreground">Enhanced Trip Timeline</h3>
          <Badge variant="outline" className="text-forest border-forest bg-background">
            {itineraryDays.length} Days Planned
          </Badge>
        </div>
        
        <div className="space-y-4">
          {itineraryDays.map((day, index) => (
            <Card key={`${day.date}-${index}`} className={`border-l-4 ${getBorderColor(index)} hover:shadow-lg transition-shadow`}>
                <CardContent className="p-4">
                  {/* Day Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <h4 className="font-semibold text-gray-900">
                        Day {day.dayNumber} - {day.formattedDate}
                      </h4>
                      <Badge variant="outline" className="text-xs">
                        {day.dayOfWeek}
                      </Badge>
                      <Badge variant={day.type === 'travel' ? 'default' : day.type === 'campground' ? 'secondary' : 'outline'} className="text-xs">
                        {day.type === 'travel' ? 'Travel Day' : day.type === 'campground' ? 'Campground' : 'Activities'}
                      </Badge>
                    </div>
                    <span className="text-sm text-gray-600 font-medium">{day.location}</span>
                  </div>

                  {/* Title */}
                  <h5 className="font-medium text-gray-800 mb-2">{day.title}</h5>
                  
                  {/* Campground Details */}
                  {day.campground && (
                    <div className="bg-green-50 rounded-lg p-3 mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <h6 className="font-medium text-green-800">{day.campground.name}</h6>
                        <Badge variant="outline" className="text-xs">
                          ${day.campground.pricePerNight}/night
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm text-green-700">
                        <div>Check-in: {day.campground.checkInDate}</div>
                        <div>Check-out: {day.campground.checkOutDate}</div>
                        {day.campground.siteNumber && (
                          <div>Site: #{day.campground.siteNumber}</div>
                        )}
                        <div className="flex items-center">
                          <span className={`w-2 h-2 rounded-full mr-1 ${day.campground.status === 'confirmed' ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                          {day.campground.status}
                        </div>
                      </div>
                      {day.campground.amenities && day.campground.amenities.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {day.campground.amenities.slice(0, 3).map((amenity, i) => (
                            <Badge key={i} variant="outline" className="text-xs bg-white">
                              {amenity}
                            </Badge>
                          ))}
                          {day.campground.amenities.length > 3 && (
                            <Badge variant="outline" className="text-xs bg-white">
                              +{day.campground.amenities.length - 3} more
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Routes */}
                  {day.routes && day.routes.length > 0 && (
                    <div className="bg-blue-50 rounded-lg p-3 mb-3">
                      {day.routes.map((route, i) => (
                        <div key={i} className="flex items-center justify-between text-sm text-blue-800">
                          <div className="flex items-center">
                            <Route className="w-4 h-4 mr-2" />
                            <span>{route.fromLocation} → {route.toLocation}</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span>{route.miles} mi</span>
                            <span>{route.driveTime}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Activities */}
                  {day.activities && day.activities.length > 0 && (
                    <div className="bg-yellow-50 rounded-lg p-3 mb-3">
                      <h6 className="font-medium text-yellow-800 mb-2">Planned Activities</h6>
                      <div className="space-y-1">
                        {day.activities.map((activity, i) => (
                          <div key={i} className="flex items-center justify-between text-sm text-yellow-700">
                            <span>{activity.name}</span>
                            {activity.cost && (
                              <Badge variant="outline" className="text-xs">
                                ${activity.cost}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                      >
                        <CloudSun className="w-3 h-3 mr-1" />
                        Weather
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs"
                      >
                        <Fuel className="w-3 h-3 mr-1" />
                        Fuel Stops
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs text-forest hover:text-forest"
                    >
                      <Navigation className="w-3 h-3 mr-1" />
                      View on Map
                    </Button>
                  </div>

                  {/* Location & Description */}
                  <p className="text-gray-700 mb-3">{day.description}</p>

                  {/* Enhanced Travel Info */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                    <div className="flex items-center text-sm text-gray-600">
                      <Route className="w-4 h-4 mr-1 text-forest" />
                      <span className="font-medium">{day.miles || 0}</span>
                      <span className="ml-1">miles</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="w-4 h-4 mr-1 text-sky" />
                      <span className="font-medium">{optimizedDriveTime}</span>
                      <span className="ml-1">drive</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <CloudSun className="w-4 h-4 mr-1 text-sunset" />
                      <span className="font-medium">{weather.description}</span>
                    </div>
                    {day.campgroundId && (
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="w-4 h-4 mr-1 text-earth" />
                        <span className="font-medium">Campground</span>
                      </div>
                    )}
                  </div>

                  {/* Weather & Travel Alerts */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {weather.precipitation > 30 && (
                      <Badge variant="destructive" className="text-xs">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        {weather.precipitation}% Rain Risk
                      </Badge>
                    )}
                    {(day.miles || 0) > 350 && (
                      <Badge variant="outline" className="text-xs border-orange-300 text-orange-600">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Long Drive Day
                      </Badge>
                    )}
                    {weather.uvIndex > 7 && (
                      <Badge variant="outline" className="text-xs border-yellow-300 text-yellow-600">
                        <Sun className="w-3 h-3 mr-1" />
                        High UV Index
                      </Badge>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowWeatherDetails(showWeatherDetails === day.id ? null : day.id)}
                        className="text-xs"
                      >
                        <CloudSun className="w-3 h-3 mr-1" />
                        Weather Details
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowFuelStops(showFuelStops === day.id ? null : day.id)}
                        className="text-xs"
                      >
                        <Fuel className="w-3 h-3 mr-1" />
                        Fuel Stops
                      </Button>
                    </div>
                    <div className="text-xs text-gray-500">
                      Updated: {new Date().toLocaleDateString()}
                    </div>
                  </div>

                  {/* Weather Details Expandable */}
                  {showWeatherDetails === day.id && (
                    <div className="mt-4 p-3 bg-sky-50 rounded-lg border border-sky-200">
                      <h5 className="font-semibold text-sky-800 mb-2">Detailed Weather Forecast</h5>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600">Condition:</span>
                          <div className="font-medium flex items-center">
                            {getWeatherIcon(weather.condition)}
                            <span className="ml-1 capitalize">{weather.condition}</span>
                          </div>
                        </div>
                        <div>
                          <span className="text-gray-600">Temperature:</span>
                          <div className="font-medium">{weather.temperature}°F</div>
                        </div>
                        <div>
                          <span className="text-gray-600">Wind:</span>
                          <div className="font-medium">{weather.windSpeed} mph</div>
                        </div>
                        <div>
                          <span className="text-gray-600">UV Index:</span>
                          <div className="font-medium">{weather.uvIndex}/10</div>
                        </div>
                      </div>
                      <div className="mt-2 text-xs text-sky-700">
                        💡 <strong>RV Tip:</strong> {weather.condition === 'rainy' ? 'Consider indoor activities or covered attractions' : 
                            weather.condition === 'sunny' ? 'Perfect for outdoor RV activities and solar power generation' : 
                            'Good day for moderate outdoor activities'}
                      </div>
                    </div>
                  )}

                  {/* Fuel Stops Expandable */}
                  {showFuelStops === day.id && (
                    <div className="mt-4 p-3 bg-forest-50 rounded-lg border border-forest-200">
                      <h5 className="font-semibold text-forest-800 mb-3">RV-Friendly Fuel Stops</h5>
                      <div className="space-y-3">
                        {fuelStopsForDay.map((stop, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-white rounded border">
                            <div>
                              <div className="font-medium text-sm">{stop.name}</div>
                              <div className="text-xs text-gray-600">{stop.distance} miles ahead</div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {stop.amenities.slice(0, 3).map(amenity => (
                                  <Badge key={amenity} variant="outline" className="text-xs py-0">
                                    {amenity}
                                  </Badge>
                                ))}
                                {stop.amenities.length > 3 && (
                                  <Badge variant="outline" className="text-xs py-0">
                                    +{stop.amenities.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-forest">${stop.pricePerGallon.toFixed(2)}</div>
                              <div className="text-xs text-gray-600">per gallon</div>
                              {stop.rvFriendly && (
                                <Badge className="text-xs mt-1 bg-forest text-white">RV Friendly</Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
        </div>

        <Button 
          onClick={addNewDay}
          disabled={addDayMutation.isPending}
          className="mt-4 bg-forest hover:bg-forest/90 text-white border-0"
        >
          <Plus className="w-4 h-4 mr-2 text-white" />
          <span className="text-white font-medium">Add Day</span>
        </Button>
      </div>

      {/* Enhanced Quick Actions & Stats */}
      <div>
        <h3 className="text-xl font-semibold text-foreground mb-4">Quick Actions</h3>
        <div className="space-y-3">
          <Button variant="outline" className="w-full justify-start hover:bg-forest/5">
            <Map className="w-4 h-4 mr-3 text-forest" />
            <span className="font-medium">View Route Map</span>
          </Button>
          <Button variant="outline" className="w-full justify-start hover:bg-sky/5">
            <Navigation className="w-4 h-4 mr-3 text-sky" />
            <span className="font-medium">Optimize Route</span>
          </Button>
          <Button variant="outline" className="w-full justify-start hover:bg-sunset/5">
            <FileText className="w-4 h-4 mr-3 text-sunset" />
            <span className="font-medium">Export Itinerary</span>
          </Button>
          <Button variant="outline" className="w-full justify-start hover:bg-earth/5">
            <Printer className="w-4 h-4 mr-3 text-earth" />
            <span className="font-medium">Print Trip Plan</span>
          </Button>
        </div>

        {/* Enhanced Trip Stats */}
        <Card className="mt-6 bg-gradient-to-r from-forest to-sky text-white">
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Trip Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="flex items-center">
                  <Calendar className="w-3 h-3 mr-1" />
                  Total Days:
                </span>
                <span className="font-bold">{itineraryDays.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center">
                  <Route className="w-3 h-3 mr-1" />
                  Total Miles:
                </span>
                <span className="font-bold">{itineraryDays.reduce((sum, day) => sum + (day.miles || 0), 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  Drive Time:
                </span>
                <span className="font-bold">
                  {Math.floor(itineraryDays.reduce((sum, day) => sum + (day.miles || 0), 0) / 55)}h
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center">
                  <MapPin className="w-3 h-3 mr-1" />
                  Campgrounds:
                </span>
                <span className="font-bold">{itineraryDays.filter(day => day.campgroundId).length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center">
                  <Fuel className="w-3 h-3 mr-1" />
                  Est. Fuel Cost:
                </span>
                <span className="font-bold">
                  ${Math.round(itineraryDays.reduce((sum, day) => sum + (day.miles || 0), 0) / 8 * 3.89).toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Weather Summary */}
        <Card className="mt-4 border-sky-200 bg-sky-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-sky-800 flex items-center">
              <CloudSun className="w-4 h-4 mr-2" />
              Trip Weather Outlook
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center space-x-2">
                <Sun className="w-4 h-4 text-yellow-500" />
                <span className="text-sky-700">Mostly sunny</span>
              </div>
              <span className="text-sky-800 font-semibold">65-82°F</span>
            </div>
            <div className="mt-2 text-xs text-sky-600">
              Perfect weather for RV travel and outdoor activities
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Day Dialog */}
      <Dialog open={!!editingDay} onOpenChange={() => setEditingDay(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Edit className="w-5 h-5 mr-2 text-forest" />
              Edit Day {editingDay?.dayNumber}
            </DialogTitle>
          </DialogHeader>
          
          {editingDay && (
            <form onSubmit={form.handleSubmit(handleSaveDay)} className="space-y-4">
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  {...form.register('location')}
                  placeholder="Enter destination location"
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="Describe activities and plans for this day"
                  className="mt-1"
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="miles">Miles to Travel</Label>
                  <Input
                    id="miles"
                    type="number"
                    {...form.register('miles', { valueAsNumber: true })}
                    placeholder="0"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="driveTime">Drive Time</Label>
                  <Input
                    id="driveTime"
                    {...form.register('driveTime')}
                    placeholder="2h 30m"
                    className="mt-1"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingDay(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-forest hover:bg-forest/90 text-white"
                  disabled={updateDayMutation.isPending}
                >
                  {updateDayMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
