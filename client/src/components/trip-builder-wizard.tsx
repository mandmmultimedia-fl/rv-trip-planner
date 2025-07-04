import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import SmartLocationSearch from "@/components/smart-location-search";
import { CalendarDays, MapPin, Bed, Star, DollarSign, Clock, Plus, X, Check, Loader2 } from "lucide-react";

interface TripLeg {
  id: string;
  destination: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  isAnalyzed: boolean;
  recommendations?: LegRecommendations;
}

interface LegRecommendations {
  campgrounds: CampgroundRecommendation[];
  activities: ActivityRecommendation[];
  routeInfo: RouteInfo;
  estimatedCosts: CostBreakdown;
}

interface CampgroundRecommendation {
  id: string;
  name: string;
  location: string;
  pricePerNight: number;
  rating: number;
  amenities: string[];
  rvFriendly: boolean;
  availabilityStatus: 'available' | 'limited' | 'unavailable';
  reservationUrl?: string;
}

interface ActivityRecommendation {
  id: string;
  name: string;
  category: string;
  description: string;
  duration: string;
  difficulty: 'easy' | 'moderate' | 'difficult';
  cost: number;
  rvParking: boolean;
}

interface RouteInfo {
  fromLocation: string;
  toLocation: string;
  distance: number;
  driveTime: string;
  fuelCost: number;
  routeWarnings: string[];
}

interface CostBreakdown {
  campgrounds: number;
  fuel: number;
  activities: number;
  meals: number;
  total: number;
}

interface TripBuilderWizardProps {
  tripId?: number;
  onComplete: (tripData: any) => void;
  onCancel: () => void;
}

export default function TripBuilderWizard({ tripId, onComplete, onCancel }: TripBuilderWizardProps) {
  const [step, setStep] = useState(1);
  const [tripName, setTripName] = useState("");
  const [tripDescription, setTripDescription] = useState("");
  const [startingLocation, setStartingLocation] = useState("");
  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [currentLeg, setCurrentLeg] = useState<Partial<TripLeg>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingLegId, setAnalyzingLegId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const analyzeLegMutation = useMutation({
    mutationFn: async (leg: TripLeg) => {
      const response = await apiRequest('POST', '/api/trips/analyze-leg', {
        destination: leg.destination,
        arrivalDate: leg.arrivalDate,
        departureDate: leg.departureDate,
        previousLocation: legs.length > 0 ? legs[legs.length - 1].destination : startingLocation
      });
      return await response.json();
    },
    onSuccess: (data, variables) => {
      setLegs(prev => prev.map(leg => 
        leg.id === variables.id 
          ? { ...leg, isAnalyzed: true, recommendations: data }
          : leg
      ));
      setAnalyzingLegId(null);
      toast({
        title: "Analysis Complete",
        description: `Found ${data.campgrounds?.length || 0} campgrounds and ${data.activities?.length || 0} activities for ${variables.destination}`
      });
    },
    onError: (error) => {
      setAnalyzingLegId(null);
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze leg. Please try again.",
        variant: "destructive"
      });
    }
  });

  const createTripMutation = useMutation({
    mutationFn: async (tripData: any) => {
      const response = await apiRequest('POST', '/api/trips/create-multi-leg', tripData);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/trips'] });
      onComplete(data);
      toast({
        title: "Trip Created",
        description: `${tripName} has been created with ${legs.length} legs`
      });
    },
    onError: (error) => {
      toast({
        title: "Creation Failed",
        description: "Failed to create trip. Please try again.",
        variant: "destructive"
      });
    }
  });

  const addLeg = () => {
    if (!currentLeg.destination || !currentLeg.arrivalDate || !currentLeg.departureDate) {
      toast({
        title: "Missing Information",
        description: "Please fill in all leg details",
        variant: "destructive"
      });
      return;
    }

    const arrivalDate = new Date(currentLeg.arrivalDate!);
    const departureDate = new Date(currentLeg.departureDate!);
    const nights = Math.ceil((departureDate.getTime() - arrivalDate.getTime()) / (1000 * 60 * 60 * 24));

    const newLeg: TripLeg = {
      id: Date.now().toString(),
      destination: currentLeg.destination!,
      arrivalDate: currentLeg.arrivalDate!,
      departureDate: currentLeg.departureDate!,
      nights,
      isAnalyzed: false
    };

    setLegs(prev => [...prev, newLeg]);
    setCurrentLeg({});
  };

  const removeLeg = (legId: string) => {
    setLegs(prev => prev.filter(leg => leg.id !== legId));
  };

  const analyzeLeg = async (leg: TripLeg) => {
    setAnalyzingLegId(leg.id);
    analyzeLegMutation.mutate(leg);
  };

  const analyzeAllLegs = async () => {
    setIsAnalyzing(true);
    for (const leg of legs) {
      if (!leg.isAnalyzed) {
        await analyzeLeg(leg);
      }
    }
    setIsAnalyzing(false);
  };

  const createTrip = () => {
    if (!tripName || legs.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please add a trip name and at least one leg",
        variant: "destructive"
      });
      return;
    }

    const tripData = {
      name: tripName,
      description: tripDescription,
      startingLocation,
      legs: legs.map(leg => ({
        destination: leg.destination,
        arrivalDate: leg.arrivalDate,
        departureDate: leg.departureDate,
        nights: leg.nights,
        recommendations: leg.recommendations
      }))
    };

    createTripMutation.mutate(tripData);
  };

  const totalDays = legs.reduce((sum, leg) => sum + leg.nights, 0);
  const totalCost = legs.reduce((sum, leg) => 
    sum + (leg.recommendations?.estimatedCosts?.total || 0), 0
  );
  const analyzedLegs = legs.filter(leg => leg.isAnalyzed).length;
  const progress = legs.length > 0 ? (analyzedLegs / legs.length) * 100 : 0;

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-2">Create Your Multi-Leg RV Adventure</h2>
              <p className="text-gray-600">Build a comprehensive trip with intelligent recommendations</p>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Trip Details</CardTitle>
                <CardDescription>Basic information about your RV adventure</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="trip-name">Trip Name</Label>
                  <Input
                    id="trip-name"
                    placeholder="Summer 2024 National Parks Adventure"
                    value={tripName}
                    onChange={(e) => setTripName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="trip-description">Description (Optional)</Label>
                  <Textarea
                    id="trip-description"
                    placeholder="14-day journey through the Southwest's most stunning national parks..."
                    value={tripDescription}
                    onChange={(e) => setTripDescription(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="starting-location">Starting Location</Label>
                  <SmartLocationSearch
                    placeholder="Search for your starting city, state..."
                    value={startingLocation}
                    onLocationSelect={(location) => {
                      setStartingLocation(`${location.name}, ${location.state}`);
                    }}
                    className="w-full"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-2">Build Your Route</h2>
              <p className="text-gray-600">Add destinations and we'll analyze each leg</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Add New Leg</CardTitle>
                <CardDescription>Enter your next destination</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="destination">Destination</Label>
                  <SmartLocationSearch
                    placeholder="Search for your destination..."
                    value={currentLeg.destination || ""}
                    onLocationSelect={(location) => {
                      setCurrentLeg(prev => ({ ...prev, destination: `${location.name}, ${location.state}` }));
                    }}
                    className="w-full"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="arrival-date">Arrival Date</Label>
                    <Input
                      id="arrival-date"
                      type="date"
                      value={currentLeg.arrivalDate || ""}
                      onChange={(e) => setCurrentLeg(prev => ({ ...prev, arrivalDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="departure-date">Departure Date</Label>
                    <Input
                      id="departure-date"
                      type="date"
                      value={currentLeg.departureDate || ""}
                      onChange={(e) => setCurrentLeg(prev => ({ ...prev, departureDate: e.target.value }))}
                    />
                  </div>
                </div>
                <Button onClick={addLeg} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Leg
                </Button>
              </CardContent>
            </Card>

            {legs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Your Route ({legs.length} legs)</CardTitle>
                  <CardDescription>
                    {totalDays} total days • {analyzedLegs}/{legs.length} analyzed
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {legs.map((leg, index) => (
                      <div key={leg.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{index + 1}</Badge>
                            <span className="font-medium">{leg.destination}</span>
                            {leg.isAnalyzed && <Check className="h-4 w-4 text-green-600" />}
                            {analyzingLegId === leg.id && <Loader2 className="h-4 w-4 animate-spin" />}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            {leg.arrivalDate} to {leg.departureDate} • {leg.nights} nights
                          </div>
                          {leg.recommendations && (
                            <div className="text-sm text-green-600 mt-1">
                              {leg.recommendations.campgrounds.length} campgrounds • {leg.recommendations.activities.length} activities
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!leg.isAnalyzed && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => analyzeLeg(leg)}
                              disabled={analyzingLegId === leg.id}
                            >
                              {analyzingLegId === leg.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Analyze"}
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeLeg(leg.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={analyzeAllLegs}
                      disabled={isAnalyzing || analyzedLegs === legs.length}
                      className="flex-1"
                    >
                      {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Analyze All Legs
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-2">Review & Create</h2>
              <p className="text-gray-600">Review your trip and create it</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Trip Summary</CardTitle>
                <CardDescription>{tripName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{legs.length}</div>
                    <div className="text-sm text-gray-600">Destinations</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{totalDays}</div>
                    <div className="text-sm text-gray-600">Total Days</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{analyzedLegs}</div>
                    <div className="text-sm text-gray-600">Analyzed Legs</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">${totalCost.toFixed(0)}</div>
                    <div className="text-sm text-gray-600">Est. Cost</div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Analysis Progress</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {legs.filter(leg => leg.isAnalyzed).map((leg) => (
              <Card key={leg.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    {leg.destination}
                  </CardTitle>
                  <CardDescription>
                    {leg.arrivalDate} to {leg.departureDate} • {leg.nights} nights
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {leg.recommendations && (
                    <div className="grid gap-4">
                      <div>
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                          <Bed className="h-4 w-4" />
                          Top Campgrounds ({leg.recommendations.campgrounds.length})
                        </h4>
                        <div className="grid gap-2">
                          {leg.recommendations.campgrounds.slice(0, 3).map((campground) => (
                            <div key={campground.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                              <div>
                                <div className="font-medium">{campground.name}</div>
                                <div className="text-sm text-gray-600">{campground.location}</div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold">${campground.pricePerNight}/night</div>
                                <div className="flex items-center gap-1 text-sm">
                                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                  {campground.rating}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-semibold mb-2">Top Activities ({leg.recommendations.activities.length})</h4>
                        <div className="flex flex-wrap gap-2">
                          {leg.recommendations.activities.slice(0, 6).map((activity) => (
                            <Badge key={activity.id} variant="outline">
                              {activity.name}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Distance:</span> {leg.recommendations.routeInfo.distance} miles
                        </div>
                        <div>
                          <span className="font-medium">Drive Time:</span> {leg.recommendations.routeInfo.driveTime}
                        </div>
                        <div>
                          <span className="font-medium">Fuel Cost:</span> ${leg.recommendations.routeInfo.fuelCost}
                        </div>
                        <div>
                          <span className="font-medium">Est. Total:</span> ${leg.recommendations.estimatedCosts.total}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        );
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">Multi-Leg Trip Builder</h1>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
        <div className="flex items-center gap-4 mb-4">
          {[1, 2, 3].map((stepNum) => (
            <div key={stepNum} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= stepNum ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {stepNum}
              </div>
              <span className={`text-sm ${step >= stepNum ? 'text-blue-600' : 'text-gray-600'}`}>
                {stepNum === 1 ? 'Trip Details' : stepNum === 2 ? 'Build Route' : 'Review & Create'}
              </span>
              {stepNum < 3 && <div className="w-8 h-px bg-gray-300" />}
            </div>
          ))}
        </div>
      </div>

      {renderStepContent()}

      <div className="flex justify-between mt-8">
        <Button
          variant="outline"
          onClick={() => setStep(Math.max(1, step - 1))}
          disabled={step === 1}
        >
          Previous
        </Button>
        <div className="flex gap-2">
          {step < 3 && (
            <Button
              onClick={() => setStep(Math.min(3, step + 1))}
              disabled={step === 1 && !tripName}
            >
              Next
            </Button>
          )}
          {step === 3 && (
            <Button
              onClick={createTrip}
              disabled={createTripMutation.isPending || analyzedLegs !== legs.length}
            >
              {createTripMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Create Trip
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}