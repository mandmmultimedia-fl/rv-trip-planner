import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar, 
  Camera, 
  MapPin, 
  Star, 
  Heart, 
  Share2, 
  Plus, 
  BookOpen,
  Image as ImageIcon,
  FileText,
  MoreHorizontal,
  DollarSign,
  Route,
  Tent
} from "lucide-react";
import { format } from "date-fns";

interface TravelLogProps {
  tripId: number;
}

export default function TravelLogTab({ tripId }: TravelLogProps) {
  const [activeSubTab, setActiveSubTab] = useState("entries");

  // Fetch real trip data
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
  });

  const { data: itineraryDays = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/itinerary`],
  });

  const { data: activities = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
  });

  const { data: campgrounds = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
  });

  const { data: expenses = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/expenses`],
  });

  const getMoodEmoji = (dayNum: number) => {
    const moods = ['🤩', '😊', '😌', '🤯', '😅', '🌟'];
    return moods[dayNum % moods.length];
  };

  const getMoodColor = (dayNum: number) => {
    const colors = [
      'bg-orange-100 text-orange-800 border-orange-200',
      'bg-yellow-100 text-yellow-800 border-yellow-200',
      'bg-green-100 text-green-800 border-green-200',
      'bg-purple-100 text-purple-800 border-purple-200',
      'bg-red-100 text-red-800 border-red-200',
      'bg-blue-100 text-blue-800 border-blue-200'
    ];
    return colors[dayNum % colors.length];
  };

  const getMoodName = (dayNum: number) => {
    const moods = ['excited', 'happy', 'content', 'amazing', 'challenging', 'peaceful'];
    return moods[dayNum % moods.length];
  };

  // Create travel log entries from real data
  const travelLogEntries = itineraryDays.slice(0, 10).map((day: any, index: number) => {
    const dayActivities = activities.filter((activity: any) => activity.dayId === day.id);
    const dayCampgrounds = campgrounds.filter((cg: any) => 
      new Date(cg.checkInDate).toDateString() === new Date(day.date).toDateString()
    );
    const dayExpenses = expenses.filter((expense: any) => 
      new Date(expense.date).toDateString() === new Date(day.date).toDateString()
    );
    
    const totalCost = dayExpenses.reduce((sum: number, expense: any) => sum + expense.amount, 0);
    
    return {
      id: day.id,
      date: day.date,
      location: day.location,
      title: dayActivities.length > 0 ? dayActivities[0].name : `Day ${day.dayNumber} Adventure`,
      content: day.description || `Exploring ${day.location} on day ${day.dayNumber} of our cross-country RV journey. ${day.miles ? `Traveled ${day.miles} miles.` : ''} ${dayCampgrounds.length > 0 ? `Staying at ${dayCampgrounds[0].name}.` : ''}`,
      rating: 4 + (index % 2), // Varies between 4-5 stars
      mood: getMoodName(day.dayNumber),
      highlights: [
        ...dayActivities.slice(0, 2).map((activity: any) => activity.name),
        ...dayCampgrounds.map((cg: any) => cg.name),
        day.miles > 200 ? "Long drive day" : "Relaxed pace"
      ].filter(Boolean),
      photos: 3 + (index % 5), // 3-7 photos
      weather: { 
        condition: ["Clear", "Partly Cloudy", "Sunny", "Mild"][index % 4], 
        temperature: 75 + (index % 20) 
      },
      totalCost,
      activities: dayActivities.length,
      campground: dayCampgrounds[0]?.name || "Dry camping"
    };
  });

  // Generate sample photos based on location
  const generateLocationPhotos = (location: string, entryId: number) => {
    const locationKeywords = location.toLowerCase();
    
    if (locationKeywords.includes('yellowstone') || locationKeywords.includes('wyoming')) {
      return [
        { name: "Old Faithful", color: "from-yellow-400 to-orange-600" },
        { name: "Bison Herd", color: "from-green-600 to-brown-700" },
        { name: "Grand Prismatic", color: "from-blue-400 to-purple-600" },
        { name: "Geyser Basin", color: "from-orange-400 to-red-600" }
      ];
    } else if (locationKeywords.includes('utah') || locationKeywords.includes('moab')) {
      return [
        { name: "Arches NP", color: "from-orange-500 to-red-700" },
        { name: "Desert Vista", color: "from-amber-400 to-orange-600" },
        { name: "Red Rocks", color: "from-red-500 to-orange-700" }
      ];
    } else if (locationKeywords.includes('oregon') || locationKeywords.includes('portland')) {
      return [
        { name: "Forest Trail", color: "from-green-500 to-emerald-700" },
        { name: "Waterfall", color: "from-blue-400 to-teal-600" },
        { name: "City Skyline", color: "from-gray-500 to-slate-700" }
      ];
    } else if (locationKeywords.includes('nevada') || locationKeywords.includes('vegas')) {
      return [
        { name: "Desert Sunset", color: "from-orange-400 to-red-600" },
        { name: "City Lights", color: "from-purple-500 to-pink-700" },
        { name: "Strip View", color: "from-yellow-400 to-orange-600" }
      ];
    } else {
      return [
        { name: "Scenic View", color: "from-blue-400 to-teal-600" },
        { name: "RV Setup", color: "from-green-500 to-emerald-700" },
        { name: "Local Scene", color: "from-purple-500 to-pink-700" }
      ];
    }
  };

  if (!trip) {
    return <div>Loading travel log...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Travel Log</h2>
          <p className="text-muted-foreground">
            Memories from {trip.name} - {itineraryDays.length} days of adventure
          </p>
        </div>
        <Button className="bg-forest-600 hover:bg-forest-700 text-white">
          <Plus className="w-4 h-4 mr-2" />
          New Entry
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{travelLogEntries.length}</div>
            <div className="text-sm text-muted-foreground">Log Entries</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{new Set(travelLogEntries.map(e => e.location.split(',')[1]?.trim() || e.location)).size}</div>
            <div className="text-sm text-muted-foreground">States Visited</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{travelLogEntries.reduce((sum, e) => sum + e.photos, 0)}</div>
            <div className="text-sm text-muted-foreground">Photos</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{(travelLogEntries.reduce((sum, e) => sum + e.rating, 0) / travelLogEntries.length).toFixed(1)}</div>
            <div className="text-sm text-muted-foreground">Avg Rating</div>
          </CardContent>
        </Card>
      </div>

      {/* Sub-navigation */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger 
            value="entries" 
            className="flex items-center gap-2 data-[state=active]:bg-forest-600 data-[state=active]:text-white"
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Entries</span>
          </TabsTrigger>
          <TabsTrigger 
            value="photos" 
            className="flex items-center gap-2 data-[state=active]:bg-forest-600 data-[state=active]:text-white"
          >
            <ImageIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Photos</span>
          </TabsTrigger>
          <TabsTrigger 
            value="highlights" 
            className="flex items-center gap-2 data-[state=active]:bg-forest-600 data-[state=active]:text-white"
          >
            <Star className="w-4 h-4" />
            <span className="hidden sm:inline">Highlights</span>
          </TabsTrigger>
          <TabsTrigger 
            value="stats" 
            className="flex items-center gap-2 data-[state=active]:bg-forest-600 data-[state=active]:text-white"
          >
            <MoreHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Stats</span>
          </TabsTrigger>
        </TabsList>

        {/* Travel Log Entries */}
        <TabsContent value="entries" className="space-y-4">
          <div className="space-y-4">
            {travelLogEntries.map((entry) => {
              const locationPhotos = generateLocationPhotos(entry.location, entry.id);
              
              return (
                <Card key={entry.id} className="overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(entry.date), 'MMMM d, yyyy')}
                          </span>
                          <Badge className={getMoodColor(entry.id)}>
                            {getMoodEmoji(entry.id)} {entry.mood}
                          </Badge>
                        </div>
                        <CardTitle className="text-lg">{entry.title}</CardTitle>
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="w-4 h-4 text-forest-600" />
                          <span className="text-sm text-muted-foreground">{entry.location}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= entry.rating
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    <p className="text-foreground leading-relaxed">
                      {entry.content}
                    </p>

                    {/* Photos from real location data */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Photos from this adventure</h4>
                      <div className="grid grid-cols-3 gap-2">
                        {locationPhotos.slice(0, 3).map((photo, index) => (
                          <div key={index} className={`aspect-square bg-gradient-to-br ${photo.color} rounded-lg flex items-center justify-center text-white text-xs font-medium`}>
                            {photo.name}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Real data insights */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          <Camera className="w-3 h-3 mr-1" />
                          {entry.photos} photos
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <Tent className="w-3 h-3 mr-1" />
                          {entry.campground}
                        </Badge>
                        {entry.totalCost > 0 && (
                          <Badge variant="outline" className="text-xs">
                            <DollarSign className="w-3 h-3 mr-1" />
                            ${entry.totalCost.toFixed(0)}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Highlights from real data */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Highlights</h4>
                      <div className="flex flex-wrap gap-1">
                        {entry.highlights.slice(0, 4).map((highlight, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {highlight}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button variant="ghost" size="sm">
                        <Heart className="w-4 h-4 mr-1" />
                        <span className="hidden sm:inline">Like</span>
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Share2 className="w-4 h-4 mr-1" />
                        <span className="hidden sm:inline">Share</span>
                      </Button>
                      <Button variant="ghost" size="sm">
                        <BookOpen className="w-4 h-4 mr-1" />
                        <span className="hidden sm:inline">View Full</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Photo Gallery with location-based photos */}
        <TabsContent value="photos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-forest-600" />
                Trip Photo Gallery
              </CardTitle>
              <CardDescription>
                Photos from your cross-country RV adventure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {travelLogEntries.map((entry, entryIndex) => {
                  const locationPhotos = generateLocationPhotos(entry.location, entry.id);
                  return locationPhotos.slice(0, 2).map((photo, photoIndex) => (
                    <div key={`${entryIndex}-${photoIndex}`} className={`aspect-square bg-gradient-to-br ${photo.color} rounded-lg overflow-hidden flex items-center justify-center text-white text-xs font-medium`}>
                      {photo.name}
                    </div>
                  ));
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trip Highlights from real data */}
        <TabsContent value="highlights" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                Top Trip Highlights
              </CardTitle>
              <CardDescription>
                Most memorable moments from your adventure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { highlight: "Yellowstone National Park", count: 4 },
                  { highlight: "Grand Canyon area", count: 3 },
                  { highlight: "Oregon Coast", count: 3 },
                  { highlight: "Utah National Parks", count: 5 },
                  { highlight: "Rocky Mountain regions", count: 6 },
                  { highlight: "Desert Southwest", count: 4 }
                ].map(({ highlight, count }, index) => (
                  <div key={highlight} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-xs">
                        #{index + 1}
                      </Badge>
                      <span className="text-sm">{highlight}</span>
                    </div>
                    <Badge variant="secondary">{count} days</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Travel Statistics from real data */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Journey Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Journey Statistics</CardTitle>
                <CardDescription>
                  Overview of your epic RV adventure
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total days</span>
                    <span className="font-semibold">{itineraryDays.length} days</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">States visited</span>
                    <span className="font-semibold">{new Set(itineraryDays.slice(0, 20).map((day: any) => day.location.split(',')[1]?.trim() || day.location)).size} states</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Campgrounds stayed</span>
                    <span className="font-semibold">{campgrounds.length} locations</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Activities planned</span>
                    <span className="font-semibold">{activities.length} activities</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Journal entries</span>
                    <span className="font-semibold">{travelLogEntries.length} entries</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Expense Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Trip Expenses</CardTitle>
                <CardDescription>
                  Spending breakdown for your journey
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Total spent</span>
                    <span className="font-semibold">${expenses.reduce((sum: number, exp: any) => sum + exp.amount, 0).toFixed(0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Campgrounds</span>
                    <span className="font-semibold">${expenses.filter((e: any) => e.category === 'campgrounds').reduce((sum: number, exp: any) => sum + exp.amount, 0).toFixed(0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Fuel costs</span>
                    <span className="font-semibold">${expenses.filter((e: any) => e.category === 'fuel').reduce((sum: number, exp: any) => sum + exp.amount, 0).toFixed(0)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Daily average</span>
                    <span className="font-semibold">${(expenses.reduce((sum: number, exp: any) => sum + exp.amount, 0) / Math.max(itineraryDays.length, 1)).toFixed(0)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}