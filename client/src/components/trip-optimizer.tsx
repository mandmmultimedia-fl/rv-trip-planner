import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Zap, 
  MapPin, 
  CloudSun, 
  Clock, 
  TrendingDown, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Fuel,
  Route,
  Calendar,
  Navigation,
  ThermometerSun,
  Droplets,
  Wind,
  Eye,
  Shield
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import RouteAnalyzer from "./route-analyzer";

interface TripOptimizerProps {
  tripId: number;
}

interface OptimizationPreferences {
  priority: 'fuel_efficiency' | 'scenic_routes' | 'time_optimal' | 'campground_availability';
  rvType: 'motorhome' | 'travel_trailer' | 'fifth_wheel';
  rvLength: number;
  fuelBudget?: number;
  avoidTolls: boolean;
  avoidMountainPasses: boolean;
  maxDrivingHours: number;
  preferredCampgroundTypes: string[];
}

export default function TripOptimizer({ tripId }: TripOptimizerProps) {
  const [activeTab, setActiveTab] = useState('route');
  const [preferences, setPreferences] = useState<OptimizationPreferences>({
    priority: 'fuel_efficiency',
    rvType: 'travel_trailer',
    rvLength: 28,
    avoidTolls: false,
    avoidMountainPasses: true,
    maxDrivingHours: 8,
    preferredCampgroundTypes: ['state_park', 'national_park']
  });

  const [optimizationResults, setOptimizationResults] = useState<any>(null);
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [checkInDate, setCheckInDate] = useState<string>('');
  const [checkOutDate, setCheckOutDate] = useState<string>('');

  const queryClient = useQueryClient();

  // Get trip data
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: activities } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const { data: routes } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  // Route optimization mutation
  const routeOptimizationMutation = useMutation({
    mutationFn: (prefs: OptimizationPreferences) => 
      apiRequest(`/api/trips/${tripId}/optimize-route`, {
        method: 'POST',
        body: prefs
      }),
    onSuccess: (data) => {
      setOptimizationResults(data);
    }
  });

  // Campground predictions query
  const { data: campgroundPredictions, refetch: refetchPredictions } = useQuery({
    queryKey: [`/api/trips/${tripId}/campground-predictions`, selectedLocation, checkInDate, checkOutDate, preferences.rvLength, preferences.rvType],
    queryFn: () => {
      if (!selectedLocation || !checkInDate || !checkOutDate) return null;
      const params = new URLSearchParams({
        location: selectedLocation,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        rvLength: preferences.rvLength.toString(),
        rvType: preferences.rvType
      });
      return fetch(`/api/trips/${tripId}/campground-predictions?${params}`).then(res => res.json());
    },
    enabled: !!(selectedLocation && checkInDate && checkOutDate)
  });

  // Activity optimization mutation
  const activityOptimizationMutation = useMutation({
    mutationFn: () => 
      apiRequest(`/api/trips/${tripId}/optimize-activities`, {
        method: 'POST',
        body: { activities: activities || [] }
      })
  });

  // Departure optimization mutation
  const departureOptimizationMutation = useMutation({
    mutationFn: (departureTime: string) => 
      apiRequest(`/api/trips/${tripId}/optimize-departure`, {
        method: 'POST',
        body: { 
          route: routes || [],
          preferredDepartureTime: departureTime
        }
      })
  });

  const handleOptimizeRoute = () => {
    routeOptimizationMutation.mutate(preferences);
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'fuel_efficiency': return <Fuel className="h-4 w-4" />;
      case 'scenic_routes': return <MapPin className="h-4 w-4" />;
      case 'time_optimal': return <Clock className="h-4 w-4" />;
      case 'campground_availability': return <Route className="h-4 w-4" />;
      default: return <Zap className="h-4 w-4" />;
    }
  };

  const getAvailabilityColor = (probability: number) => {
    if (probability >= 0.8) return "text-green-600";
    if (probability >= 0.6) return "text-yellow-600";
    return "text-red-600";
  };

  const getWeatherScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="space-y-6">
      {/* Optimization Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-blue-600" />
            Smart Trip Optimization
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            AI-powered optimization for routes, campgrounds, activities, and timing
          </p>
        </CardHeader>
      </Card>

      <div className="w-full">
        <div className="bg-gray-50 rounded-lg p-2">
          <div className="grid grid-cols-5 gap-2">
            <button
              onClick={() => setActiveTab('route')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center transition-colors ${
                activeTab === 'route' 
                  ? 'bg-forest text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <Route className="w-4 h-4 mr-2" />
              Route Optimization
            </button>
            <button
              onClick={() => setActiveTab('campgrounds')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center transition-colors ${
                activeTab === 'campgrounds' 
                  ? 'bg-forest text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <MapPin className="w-4 h-4 mr-2" />
              Campground Predictions
            </button>
            <button
              onClick={() => setActiveTab('activities')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center transition-colors ${
                activeTab === 'activities' 
                  ? 'bg-forest text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <CloudSun className="w-4 h-4 mr-2" />
              Weather Activities
            </button>
            <button
              onClick={() => setActiveTab('timing')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center transition-colors ${
                activeTab === 'timing' 
                  ? 'bg-forest text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <Clock className="w-4 h-4 mr-2" />
              Traffic Timing
            </button>
            <button
              onClick={() => setActiveTab('safety')}
              className={`py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center transition-colors ${
                activeTab === 'safety' 
                  ? 'bg-forest text-white shadow-sm' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              <Shield className="w-4 h-4 mr-2" />
              Route Safety
            </button>
          </div>
        </div>

        {/* Route Optimization Tab */}
        {activeTab === 'route' && <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                Route Optimization Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Optimization Priority</Label>
                  <Select 
                    value={preferences.priority} 
                    onValueChange={(value: any) => setPreferences({...preferences, priority: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fuel_efficiency">Fuel Efficiency</SelectItem>
                      <SelectItem value="scenic_routes">Scenic Routes</SelectItem>
                      <SelectItem value="time_optimal">Time Optimal</SelectItem>
                      <SelectItem value="campground_availability">Campground Availability</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>RV Type</Label>
                  <Select 
                    value={preferences.rvType} 
                    onValueChange={(value: any) => setPreferences({...preferences, rvType: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="motorhome">Motorhome</SelectItem>
                      <SelectItem value="travel_trailer">Travel Trailer</SelectItem>
                      <SelectItem value="fifth_wheel">Fifth Wheel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>RV Length (feet)</Label>
                  <Input 
                    type="number" 
                    value={preferences.rvLength} 
                    onChange={(e) => setPreferences({...preferences, rvLength: parseInt(e.target.value)})}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Max Driving Hours/Day</Label>
                  <Input 
                    type="number" 
                    value={preferences.maxDrivingHours} 
                    onChange={(e) => setPreferences({...preferences, maxDrivingHours: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={preferences.avoidTolls}
                    onCheckedChange={(checked) => setPreferences({...preferences, avoidTolls: checked})}
                  />
                  <Label>Avoid toll roads</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={preferences.avoidMountainPasses}
                    onCheckedChange={(checked) => setPreferences({...preferences, avoidMountainPasses: checked})}
                  />
                  <Label>Avoid challenging mountain passes</Label>
                </div>
              </div>

              <Button 
                onClick={handleOptimizeRoute} 
                disabled={routeOptimizationMutation.isPending}
                className="w-full"
              >
                {routeOptimizationMutation.isPending ? 'Optimizing...' : 'Optimize Route'}
              </Button>
            </CardContent>
          </Card>

          {/* Optimization Results */}
          {optimizationResults && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Optimization Results
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <TrendingDown className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-green-600">
                      ${optimizationResults.savings?.fuelCost?.toFixed(0) || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Fuel Savings</div>
                  </div>
                  
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <Clock className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-blue-600">
                      {Math.round((optimizationResults.savings?.drivingTime || 0) / 60)}h
                    </div>
                    <div className="text-sm text-muted-foreground">Time Saved</div>
                  </div>
                  
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <Navigation className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-purple-600">
                      {optimizationResults.savings?.distance || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Miles Reduced</div>
                  </div>
                </div>

                {optimizationResults.improvements?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-green-700">Improvements:</h4>
                    {optimizationResults.improvements.map((improvement: string, index: number) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        {improvement}
                      </div>
                    ))}
                  </div>
                )}

                {optimizationResults.warnings?.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-orange-700">Warnings:</h4>
                    {optimizationResults.warnings.map((warning: string, index: number) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <AlertTriangle className="h-4 w-4 text-orange-600" />
                        {warning}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>}

        {/* Campground Predictions Tab */}
        {activeTab === 'campgrounds' && <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Campground Availability Predictions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input 
                    placeholder="City, State or Park Name"
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Check-in Date</Label>
                  <Input 
                    type="date"
                    value={checkInDate}
                    onChange={(e) => setCheckInDate(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Check-out Date</Label>
                  <Input 
                    type="date"
                    value={checkOutDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {campgroundPredictions && campgroundPredictions.length > 0 && (
            <div className="space-y-4">
              {campgroundPredictions.map((prediction: any, index: number) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold">{prediction.name}</h3>
                        <p className="text-sm text-muted-foreground">{prediction.location}</p>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-bold ${getAvailabilityColor(prediction.availabilityProbability)}`}>
                          {Math.round(prediction.availabilityProbability * 100)}%
                        </div>
                        <div className="text-sm text-muted-foreground">Available</div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="font-medium">Predicted Price</div>
                        <div className="text-green-600">${prediction.predictedPrice}/night</div>
                      </div>
                      <div>
                        <div className="font-medium">Confidence</div>
                        <div>{Math.round(prediction.confidence * 100)}%</div>
                      </div>
                      <div>
                        <div className="font-medium">Season Factor</div>
                        <div>{Math.round(prediction.factors.seasonality * 100)}%</div>
                      </div>
                      <div>
                        <div className="font-medium">Weather Impact</div>
                        <div>{Math.round(prediction.factors.weatherImpact * 100)}%</div>
                      </div>
                    </div>

                    {prediction.factors.events?.length > 0 && (
                      <div className="mt-3">
                        <div className="text-sm font-medium mb-1">Local Events:</div>
                        <div className="flex flex-wrap gap-1">
                          {prediction.factors.events.map((event: string, i: number) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {event}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <Progress 
                      value={prediction.availabilityProbability * 100} 
                      className="mt-3"
                    />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>}

        {/* Weather-Optimized Activities Tab */}
        {activeTab === 'activities' && <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CloudSun className="h-5 w-5" />
                Weather-Optimized Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={() => activityOptimizationMutation.mutate()}
                disabled={activityOptimizationMutation.isPending || !activities?.length}
                className="w-full"
              >
                {activityOptimizationMutation.isPending ? 'Analyzing...' : 'Optimize Activities for Weather'}
              </Button>
            </CardContent>
          </Card>

          {activityOptimizationMutation.data && (
            <div className="space-y-4">
              {activityOptimizationMutation.data.map((activity: any, index: number) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold">{activity.name}</h3>
                        <p className="text-sm text-muted-foreground">{activity.location}</p>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-bold ${getWeatherScoreColor(activity.weatherScore)}`}>
                          {activity.weatherScore}/10
                        </div>
                        <div className="text-sm text-muted-foreground">Weather Score</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div className="flex items-center gap-2">
                        <ThermometerSun className="h-4 w-4" />
                        <span>{activity.weatherFactors.temperature}°F</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4" />
                        <span>{Math.round(activity.weatherFactors.precipitation * 100)}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Wind className="h-4 w-4" />
                        <span>{activity.weatherFactors.wind} mph</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4" />
                        <span>{activity.weatherFactors.visibility} mi</span>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg">
                      <div className="font-medium text-blue-800">Optimal Timing</div>
                      <div className="text-sm text-blue-700">
                        {activity.optimalTiming.timeRange} ({Math.round(activity.optimalTiming.confidence * 100)}% confidence)
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>}

        {/* Traffic Timing Tab */}
        {activeTab === 'timing' && <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Traffic-Optimized Departure Times
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Preferred Departure Time</Label>
                  <Input 
                    type="time"
                    defaultValue="08:00"
                    onChange={(e) => {
                      if (e.target.value) {
                        departureOptimizationMutation.mutate(e.target.value);
                      }
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {departureOptimizationMutation.data && (
            <div className="space-y-4">
              {departureOptimizationMutation.data.map((optimization: any, index: number) => (
                <Card key={index}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-semibold">Route Segment {index + 1}</h3>
                      <Badge variant={optimization.trafficDelayMinutes < 30 ? "default" : "destructive"}>
                        {optimization.trafficDelayMinutes} min delay
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="font-medium">Recommended Departure</div>
                        <div className="text-green-600">{optimization.recommendedDepartureTime}</div>
                      </div>
                      <div>
                        <div className="font-medium">Estimated Arrival</div>
                        <div>{optimization.estimatedArrivalTime}</div>
                      </div>
                      <div>
                        <div className="font-medium">Fuel Impact</div>
                        <div className={optimization.fuelImpact > 0 ? "text-red-600" : "text-green-600"}>
                          {optimization.fuelImpact > 0 ? '+' : ''}${optimization.fuelImpact}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1">
                      {optimization.factors.rushHourAvoidance && (
                        <div className="flex items-center gap-2 text-sm text-green-700">
                          <CheckCircle className="h-3 w-3" />
                          Avoids rush hour traffic
                        </div>
                      )}
                      {optimization.factors.constructionZones?.length > 0 && (
                        <div className="flex items-center gap-2 text-sm text-orange-700">
                          <AlertTriangle className="h-3 w-3" />
                          Construction zones detected
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>}

        {/* Route Safety Analysis Tab */}
        {activeTab === 'safety' && <div className="space-y-4">
          <RouteAnalyzer tripId={tripId} />
        </div>}
      </div>
    </div>
  );
}