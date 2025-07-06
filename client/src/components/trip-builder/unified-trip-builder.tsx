import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Calendar, Users, MessageCircle, Route, Sparkles, Plus, X } from "lucide-react";
import { EnhancedHarveyChat } from "@/components/enhanced-harvey-chat";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface TripStop {
  id: string;
  name: string;
  state?: string;
  latitude?: number;
  longitude?: number;
  arrivalDate?: string;
  departureDate?: string;
  type: 'destination' | 'campground' | 'activity' | 'fuel' | 'suggested';
}

interface TripPreferences {
  rvType: string;
  travelers: number;
  budget: string;
  interests: string[];
  avoidHighways: boolean;
  maxDailyMiles: number;
}

export function UnifiedTripBuilder({ tripId }: { tripId: number }) {
  const [buildMode, setBuildMode] = useState<'simple' | 'conversational'>('simple');
  const [isBuilding, setIsBuilding] = useState(false);
  const [tripStops, setTripStops] = useState<TripStop[]>([]);
  const [preferences, setPreferences] = useState<TripPreferences>({
    rvType: 'motorhome',
    travelers: 2,
    budget: 'moderate',
    interests: [],
    avoidHighways: false,
    maxDailyMiles: 300
  });
  
  // Simple mode inputs
  const [startLocation, setStartLocation] = useState('');
  const [endLocation, setEndLocation] = useState('');
  const [intermediateStops, setIntermediateStops] = useState<string[]>(['']);
  const [tripDuration, setTripDuration] = useState('');
  
  // Conversational mode state
  const [conversationStarted, setConversationStarted] = useState(false);
  const [tripDescription, setTripDescription] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState<any[]>([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const buildTripMutation = useMutation({
    mutationFn: async (tripData: any) => {
      return apiRequest(`/api/trips/${tripId}/build-intelligent-itinerary`, {
        method: 'POST',
        body: JSON.stringify(tripData)
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Trip Built Successfully!",
        description: "Your intelligent itinerary has been created with RV Harvey's recommendations."
      });
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}`] });
      setIsBuilding(false);
    },
    onError: (error) => {
      toast({
        title: "Trip Building Failed",
        description: "RV Harvey encountered an issue. Please try again.",
        variant: "destructive"
      });
      setIsBuilding(false);
    }
  });

  const handleSimpleBuild = async () => {
    if (!startLocation || !endLocation) {
      toast({
        title: "Missing Information",
        description: "Please provide at least start and end locations.",
        variant: "destructive"
      });
      return;
    }

    setIsBuilding(true);
    
    const allStops = [
      startLocation,
      ...intermediateStops.filter(stop => stop.trim() !== ''),
      endLocation
    ];

    const tripData = {
      mode: 'simple',
      stops: allStops,
      duration: tripDuration,
      preferences,
      buildType: 'intelligent_route'
    };

    buildTripMutation.mutate(tripData);
  };

  const handleConversationalBuild = async () => {
    if (!tripDescription.trim()) {
      toast({
        title: "Tell RV Harvey About Your Trip",
        description: "Please describe what kind of adventure you're looking for.",
        variant: "destructive"
      });
      return;
    }

    setIsBuilding(true);
    setConversationStarted(true);

    const tripData = {
      mode: 'conversational',
      description: tripDescription,
      preferences,
      buildType: 'ai_discovery'
    };

    buildTripMutation.mutate(tripData);
  };

  const addIntermediateStop = () => {
    setIntermediateStops([...intermediateStops, '']);
  };

  const removeIntermediateStop = (index: number) => {
    setIntermediateStops(intermediateStops.filter((_, i) => i !== index));
  };

  const updateIntermediateStop = (index: number, value: string) => {
    const updated = [...intermediateStops];
    updated[index] = value;
    setIntermediateStops(updated);
  };

  const interestOptions = [
    'National Parks', 'Scenic Routes', 'Historic Sites', 'Food & Dining',
    'Outdoor Activities', 'Museums', 'Beach/Coastal', 'Mountains',
    'Music Venues', 'Sports Events', 'Local Culture', 'Photography'
  ];

  const toggleInterest = (interest: string) => {
    setPreferences(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }));
  };

  return (
    <div className="unified-content-wrapper">
      <div className="unified-tab-header">
        <h2 className="unified-text-h2">Intelligent Trip Builder</h2>
        <p className="unified-text-muted">
          Build your perfect RV adventure with AI-powered route planning and discovery
        </p>
      </div>

      <Tabs value={buildMode} onValueChange={(value) => setBuildMode(value as 'simple' | 'conversational')} className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="simple" className="flex items-center gap-2">
            <Route className="h-4 w-4" />
            Simple Route Builder
          </TabsTrigger>
          <TabsTrigger value="conversational" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            RV Harvey Discovery
          </TabsTrigger>
        </TabsList>

        {/* Trip Preferences - Shared */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Trip Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="unified-grid-3">
              <div>
                <label className="block text-sm font-medium mb-2">RV Type</label>
                <select 
                  className="w-full p-2 border rounded-md"
                  value={preferences.rvType}
                  onChange={(e) => setPreferences(prev => ({ ...prev, rvType: e.target.value }))}
                >
                  <option value="motorhome">Motorhome</option>
                  <option value="travel-trailer">Travel Trailer</option>
                  <option value="fifth-wheel">Fifth Wheel</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Travelers</label>
                <Input
                  type="number"
                  min="1"
                  max="12"
                  value={preferences.travelers}
                  onChange={(e) => setPreferences(prev => ({ ...prev, travelers: parseInt(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Budget</label>
                <select 
                  className="w-full p-2 border rounded-md"
                  value={preferences.budget}
                  onChange={(e) => setPreferences(prev => ({ ...prev, budget: e.target.value }))}
                >
                  <option value="budget">Budget-Friendly</option>
                  <option value="moderate">Moderate</option>
                  <option value="luxury">Luxury Experience</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Interests & Activities</label>
              <div className="flex flex-wrap gap-2">
                {interestOptions.map(interest => (
                  <Badge
                    key={interest}
                    variant={preferences.interests.includes(interest) ? "default" : "outline"}
                    className="cursor-pointer hover:bg-forest-600 hover:text-white"
                    onClick={() => toggleInterest(interest)}
                  >
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <TabsContent value="simple" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Define Your Route
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="unified-grid-2">
                <div>
                  <label className="block text-sm font-medium mb-2">Start Location</label>
                  <Input
                    placeholder="e.g., Phoenix, AZ"
                    value={startLocation}
                    onChange={(e) => setStartLocation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">End Location</label>
                  <Input
                    placeholder="e.g., Seattle, WA"
                    value={endLocation}
                    onChange={(e) => setEndLocation(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Intermediate Stops (Optional)</label>
                {intermediateStops.map((stop, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      placeholder={`Stop ${index + 1} (e.g., Denver, CO)`}
                      value={stop}
                      onChange={(e) => updateIntermediateStop(index, e.target.value)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeIntermediateStop(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={addIntermediateStop}
                  className="mt-2"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Stop
                </Button>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Trip Duration</label>
                <Input
                  placeholder="e.g., 2 weeks, 10 days"
                  value={tripDuration}
                  onChange={(e) => setTripDuration(e.target.value)}
                />
              </div>

              <Button
                onClick={handleSimpleBuild}
                disabled={isBuilding}
                className="w-full unified-button-primary"
              >
                {isBuilding ? "Building Your Adventure..." : "Build Intelligent Route"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conversational" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Chat with RV Harvey
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Describe Your Dream RV Adventure
                </label>
                <Textarea
                  placeholder="Tell RV Harvey what you're looking for... 

Examples:
• 'We want a 2-week Southwest adventure hitting all the major national parks'
• 'Looking for a coastal route from California to Oregon with great food stops'
• 'Family-friendly trip from Texas to Colorado with outdoor activities'
• 'Music lover's road trip through Nashville, Memphis, and New Orleans'"
                  value={tripDescription}
                  onChange={(e) => setTripDescription(e.target.value)}
                  rows={6}
                />
              </div>

              <Button
                onClick={handleConversationalBuild}
                disabled={isBuilding}
                className="w-full unified-button-primary"
              >
                {isBuilding ? "RV Harvey is Planning..." : "Start Planning with RV Harvey"}
              </Button>

              {conversationStarted && (
                <div className="mt-6 p-4 bg-forest-50 rounded-lg">
                  <p className="text-sm text-forest-700">
                    RV Harvey is now building your personalized itinerary! You can continue the conversation below to refine your trip, add specific stops, or explore recommendations.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* RV Harvey Chat Interface */}
      {conversationStarted && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Continue Planning with RV Harvey
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EnhancedHarveyChat 
              tripId={tripId}
              context="trip-building"
              initialMessage="I've started building your trip! What would you like to add or adjust?"
              onAddToTrip={(item) => {
                // Handle adding suggested items to the trip
                console.log('Adding to trip:', item);
                toast({
                  title: "Added to Trip",
                  description: `${item.name} has been added to your itinerary.`
                });
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}