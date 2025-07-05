import { useState } from "react";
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
  MoreHorizontal
} from "lucide-react";
import { format } from "date-fns";

interface TravelLogProps {
  tripId: number;
}

export default function TravelLogTab({ tripId }: TravelLogProps) {
  const [activeSubTab, setActiveSubTab] = useState("entries");

  // Enhanced travel log entries inspired by real trip data
  const sampleEntries = [
    {
      id: 1,
      date: "2025-08-28",
      location: "Ocala, FL",
      title: "Journey Begins at Silver Springs",
      content: "Day 1 of our epic 71-day cross-country RV adventure! Started in Fort Myers and made our way to Silver Springs State Park in Ocala. The journey of a lifetime begins with crystal clear springs and Florida's natural beauty. Riley loved the shaded trails despite the humidity.",
      rating: 5,
      mood: "excited",
      highlights: ["Trip launch day", "Silver Springs State Park", "Great RV hookups", "Shaded pet trails"],
      photos: 4,
      weather: { condition: "Partly Cloudy", temperature: 89 }
    },
    {
      id: 2,
      date: "2025-09-16",
      location: "West Yellowstone, MT",
      title: "Yellowstone Gateway Adventure",
      content: "Finally reached the crown jewel of our trip - Yellowstone National Park! Staying at Rainbow Point Campground and spent the day exploring geysers, hot springs, and watching for wildlife. Old Faithful didn't disappoint, and we spotted a bison herd on our way back to camp.",
      rating: 5,
      mood: "amazing",
      highlights: ["Old Faithful eruption", "Bison sighting", "Geyser basin hikes", "Amazing photography"],
      photos: 12,
      weather: { condition: "Clear", temperature: 72 }
    },
    {
      id: 3,
      date: "2025-09-20",
      location: "Colter Bay, WY",
      title: "Grand Teton Majesty",
      content: "Three days at Colter Bay RV Park with full hookups and the most spectacular mountain views of our entire trip. Took a Jackson Lake cruise, hiked to Jenny Lake, and watched the sunrise paint the Teton peaks in gold. This is why we RV - experiences money can't buy!",
      rating: 5,
      mood: "peaceful",
      highlights: ["Jackson Lake cruise", "Jenny Lake hike", "Mountain sunrise", "Full hookup luxury"],
      photos: 15,
      weather: { condition: "Clear", temperature: 68 }
    },
    {
      id: 4,
      date: "2025-10-01",
      location: "Newport, OR",
      title: "Oregon Coast Magic",
      content: "Reached the Pacific! After weeks of deserts and mountains, the Oregon coast feels like a completely different world. Watching whales from our campground, exploring tide pools, and enjoying the freshest seafood. The lighthouse tours and coastal hikes are absolutely spectacular.",
      rating: 5,
      mood: "happy",
      highlights: ["Whale watching", "Lighthouse tours", "Fresh seafood", "Coastal hiking"],
      photos: 8,
      weather: { condition: "Partly Cloudy", temperature: 64 }
    },
    {
      id: 5,
      date: "2025-10-19",
      location: "Moab, UT",
      title: "Red Rock Paradise",
      content: "Two days in Moab exploring Arches and Canyonlands National Parks. The red rock formations are otherworldly - every turn reveals another postcard-perfect vista. Delicate Arch at sunset was the highlight, and the night sky here is incredible with minimal light pollution.",
      rating: 5,
      mood: "amazed",
      highlights: ["Delicate Arch sunset", "Canyonlands vistas", "Dark sky stargazing", "Red rock hiking"],
      photos: 10,
      weather: { condition: "Sunny", temperature: 74 }
    }
  ];

  const getMoodEmoji = (mood: string) => {
    const emojis = {
      'excited': '🤩',
      'happy': '😊',
      'content': '😌',
      'tired': '😴',
      'challenging': '😅',
      'amazing': '🤯'
    };
    return emojis[mood as keyof typeof emojis] || '😊';
  };

  const getMoodColor = (mood: string) => {
    const colors = {
      'excited': 'bg-orange-100 text-orange-800 border-orange-200',
      'happy': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'content': 'bg-green-100 text-green-800 border-green-200',
      'tired': 'bg-blue-100 text-blue-800 border-blue-200',
      'challenging': 'bg-red-100 text-red-800 border-red-200',
      'amazing': 'bg-purple-100 text-purple-800 border-purple-200'
    };
    return colors[mood as keyof typeof colors] || 'bg-green-100 text-green-800 border-green-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Travel Log</h2>
          <p className="text-muted-foreground">
            Capture memories, photos, and experiences from your RV adventure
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
            <div className="text-2xl font-bold text-forest-600">{sampleEntries.length}</div>
            <div className="text-sm text-muted-foreground">Log Entries</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">15</div>
            <div className="text-sm text-muted-foreground">States</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{sampleEntries.reduce((sum, e) => sum + e.photos, 0)}</div>
            <div className="text-sm text-muted-foreground">Photos</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">71</div>
            <div className="text-sm text-muted-foreground">Trip Days</div>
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
            {sampleEntries.map((entry) => (
              <Card key={entry.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          {format(new Date(entry.date), 'MMMM d, yyyy')}
                        </span>
                        <Badge className={getMoodColor(entry.mood)}>
                          {getMoodEmoji(entry.mood)} {entry.mood}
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

                  {/* Sample Photos for entries */}
                  {entry.id === 1 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Photos from this adventure</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="aspect-square bg-gradient-to-br from-orange-400 to-red-600 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Sunrise
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-red-500 to-orange-700 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Red Rocks
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-amber-400 to-orange-600 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Canyon View
                        </div>
                      </div>
                    </div>
                  )}

                  {entry.id === 2 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Photos from this adventure</h4>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="aspect-square bg-gradient-to-br from-gray-600 to-stone-800 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Angels Landing
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-blue-500 to-teal-700 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Virgin River
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-orange-500 to-red-700 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Zion Canyon
                        </div>
                      </div>
                    </div>
                  )}

                  {entry.id === 3 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">Photos from this adventure</h4>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="aspect-square bg-gradient-to-br from-orange-400 to-red-600 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Hoodoos
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-purple-500 to-pink-700 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Sunset Point
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-amber-400 to-orange-600 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Navajo Loop
                        </div>
                        <div className="aspect-square bg-gradient-to-br from-red-500 to-orange-700 rounded-lg flex items-center justify-center text-white text-xs font-medium">
                          Thor's Hammer
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Media and Weather */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        <Camera className="w-3 h-3 mr-1" />
                        {entry.photos} photos
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {entry.weather.condition} • {entry.weather.temperature}°F
                      </Badge>
                    </div>
                  </div>

                  {/* Highlights */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-foreground">Highlights</h4>
                    <div className="flex flex-wrap gap-1">
                      {entry.highlights.map((highlight, index) => (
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
            ))}
          </div>
        </TabsContent>

        {/* Photo Gallery */}
        <TabsContent value="photos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-forest-600" />
                Trip Photo Gallery
              </CardTitle>
              <CardDescription>
                All photos from your RV adventure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 16 }, (_, i) => (
                  <div key={i} className="aspect-square bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                    <ImageIcon className="w-8 h-8 text-muted-foreground" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trip Highlights */}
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
                  { highlight: "Epic sunrise", count: 2 },
                  { highlight: "Amazing views", count: 2 },
                  { highlight: "Great hiking trails", count: 2 },
                  { highlight: "Conquered Angels Landing", count: 1 },
                  { highlight: "Unique rock formations", count: 1 },
                  { highlight: "Peaceful campground", count: 1 }
                ].map(({ highlight, count }, index) => (
                  <div key={highlight} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-xs">
                        #{index + 1}
                      </Badge>
                      <span className="text-sm">{highlight}</span>
                    </div>
                    <Badge variant="secondary">{count}x</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Travel Statistics */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Mood Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Trip Mood Analysis</CardTitle>
                <CardDescription>
                  How you've been feeling throughout your journey
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { mood: "amazing", count: 1 },
                    { mood: "excited", count: 1 },
                    { mood: "happy", count: 1 }
                  ].map(({ mood, count }) => (
                    <div key={mood} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getMoodEmoji(mood)}</span>
                        <span className="capitalize text-sm">{mood}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-32 bg-muted rounded-full h-2">
                          <div 
                            className="bg-forest-600 h-2 rounded-full"
                            style={{ width: `${(count / 3) * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-muted-foreground">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Activity Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Activity Summary</CardTitle>
                <CardDescription>
                  Overview of your travel activities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Days traveled</span>
                    <span className="font-semibold">3 days</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">National parks visited</span>
                    <span className="font-semibold">2 parks</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Hiking trails completed</span>
                    <span className="font-semibold">4 trails</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Photos captured</span>
                    <span className="font-semibold">16 photos</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Journal entries</span>
                    <span className="font-semibold">3 entries</span>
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