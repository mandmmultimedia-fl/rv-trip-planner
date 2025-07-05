import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Calendar, 
  Camera, 
  MapPin, 
  Clock, 
  Star, 
  Heart, 
  Share2, 
  Download, 
  Plus, 
  Edit,
  Image as ImageIcon,
  Mic,
  Video,
  FileText,
  MoreHorizontal,
  Eye,
  ThumbsUp,
  MessageCircle,
  Bookmark,
  CloudSun
} from "lucide-react";
import { format } from "date-fns";

interface TravelLogEntry {
  id: number;
  tripId: number;
  date: string;
  location: string;
  coordinates?: { lat: number; lng: number };
  title: string;
  content: string;
  photos: string[];
  videos: string[];
  audioNotes: string[];
  rating: number;
  weather?: {
    condition: string;
    temperature: number;
    description: string;
  };
  mood: 'excited' | 'happy' | 'content' | 'tired' | 'challenging' | 'amazing';
  highlights: string[];
  expenses: Array<{
    category: string;
    amount: number;
    description: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface TravelLogProps {
  tripId: number;
}

export default function TravelLogTab({ tripId }: TravelLogProps) {
  const [activeSubTab, setActiveSubTab] = useState("entries");
  const [isCreating, setIsCreating] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TravelLogEntry | null>(null);
  const [viewMode, setViewMode] = useState<'timeline' | 'gallery' | 'map'>('timeline');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch travel log entries
  const { data: logEntries, isLoading } = useQuery({
    queryKey: [`/api/trips/${tripId}/travel-log`],
    enabled: !!tripId,
  });

  // Fetch trip photos and media
  const { data: tripMedia } = useQuery({
    queryKey: [`/api/trips/${tripId}/media`],
    enabled: !!tripId,
  });

  // Create travel log entry mutation
  const createEntryMutation = useMutation({
    mutationFn: (data: Partial<TravelLogEntry>) => 
      apiRequest(`/api/trips/${tripId}/travel-log`, "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/travel-log`] });
      setIsCreating(false);
      toast({
        title: "Travel Log Entry Created",
        description: "Your memory has been saved to the trip log.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create travel log entry.",
        variant: "destructive",
      });
    },
  });

  // Sample data for demonstration
  const sampleEntries: TravelLogEntry[] = [
    {
      id: 1,
      tripId,
      date: "2024-07-15",
      location: "Red Rock Canyon, Nevada",
      coordinates: { lat: 36.1352, lng: -115.4269 },
      title: "Stunning Desert Sunrise",
      content: "Woke up early to catch the sunrise over Red Rock Canyon. The colors were absolutely breathtaking - deep oranges and reds painting the rock formations. Perfect start to our desert adventure!",
      photos: ["/sample-red-rock-1.jpg", "/sample-red-rock-2.jpg"],
      videos: ["/sample-sunrise-video.mp4"],
      audioNotes: ["/sample-audio-note-1.mp3"],
      rating: 5,
      weather: {
        condition: "Clear",
        temperature: 85,
        description: "Perfect weather for hiking"
      },
      mood: 'amazing',
      highlights: ["Epic sunrise", "Great hiking trails", "Peaceful campground"],
      expenses: [
        { category: "campground", amount: 45, description: "Red Rock Canyon campsite" },
        { category: "food", amount: 25, description: "Breakfast supplies" }
      ],
      createdAt: "2024-07-15T06:30:00Z",
      updatedAt: "2024-07-15T06:30:00Z"
    },
    {
      id: 2,
      tripId,
      date: "2024-07-16",
      location: "Zion National Park, Utah",
      coordinates: { lat: 37.2982, lng: -113.0263 },
      title: "Angels Landing Challenge",
      content: "Attempted the Angels Landing hike today. The chains section was intense but manageable. Views from the top were absolutely worth every step. Feeling accomplished!",
      photos: ["/sample-zion-1.jpg", "/sample-angels-landing.jpg"],
      videos: [],
      audioNotes: ["/sample-audio-zion.mp3"],
      rating: 5,
      weather: {
        condition: "Partly Cloudy",
        temperature: 92,
        description: "Hot but manageable for hiking"
      },
      mood: 'excited',
      highlights: ["Conquered Angels Landing", "Amazing views", "Great workout"],
      expenses: [
        { category: "campground", amount: 35, description: "Zion River Resort" },
        { category: "activity", amount: 15, description: "Park entrance fee" }
      ],
      createdAt: "2024-07-16T18:45:00Z",
      updatedAt: "2024-07-16T18:45:00Z"
    }
  ];

  const currentEntries: TravelLogEntry[] = (logEntries as TravelLogEntry[]) || sampleEntries;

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
        <div className="flex items-center gap-2">
          <Select value={viewMode} onValueChange={(value: any) => setViewMode(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="timeline">Timeline</SelectItem>
              <SelectItem value="gallery">Gallery</SelectItem>
              <SelectItem value="map">Map View</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={isCreating} onOpenChange={setIsCreating}>
            <DialogTrigger asChild>
              <Button className="bg-forest-600 hover:bg-forest-700 text-white">
                <Plus className="w-4 h-4 mr-2" />
                New Entry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Travel Log Entry</DialogTitle>
                <DialogDescription>
                  Capture your travel memories and experiences
                </DialogDescription>
              </DialogHeader>
              <CreateEntryForm
                tripId={tripId}
                onSubmit={(data) => createEntryMutation.mutate(data)}
                isLoading={createEntryMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </div>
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
          {viewMode === 'timeline' && (
            <div className="space-y-4">
              {currentEntries.map((entry) => (
                <TravelLogEntryCard key={entry.id} entry={entry} />
              ))}
            </div>
          )}
          
          {viewMode === 'gallery' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentEntries.map((entry) => (
                <PhotoGalleryCard key={entry.id} entry={entry} />
              ))}
            </div>
          )}

          {viewMode === 'map' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-forest-600" />
                  Travel Route Map
                </CardTitle>
                <CardDescription>
                  Interactive map showing your travel log locations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">Interactive map coming soon</p>
                    <p className="text-sm text-muted-foreground">Will show all travel log locations</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Photo Gallery */}
        <TabsContent value="photos" className="space-y-4">
          <PhotoGalleryView entries={currentEntries} />
        </TabsContent>

        {/* Trip Highlights */}
        <TabsContent value="highlights" className="space-y-4">
          <TripHighlightsView entries={currentEntries} />
        </TabsContent>

        {/* Travel Statistics */}
        <TabsContent value="stats" className="space-y-4">
          <TravelStatsView entries={currentEntries} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Travel Log Entry Card Component
function TravelLogEntryCard({ entry }: { entry: TravelLogEntry }) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const getMoodColor = (mood: string) => {
    const colors = {
      'excited': 'bg-orange-100 text-orange-800 border-orange-200',
      'happy': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'content': 'bg-green-100 text-green-800 border-green-200',
      'tired': 'bg-blue-100 text-blue-800 border-blue-200',
      'challenging': 'bg-red-100 text-red-800 border-red-200',
      'amazing': 'bg-purple-100 text-purple-800 border-purple-200'
    };
    return colors[mood as keyof typeof colors] || colors.content;
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {format(new Date(entry.date), 'MMMM d, yyyy')}
              </span>
              <Badge className={getMoodColor(entry.mood)}>
                {entry.mood}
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
          {isExpanded ? entry.content : `${entry.content.slice(0, 150)}...`}
          {entry.content.length > 150 && (
            <Button
              variant="link"
              className="p-0 h-auto text-forest-600"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? ' Show less' : ' Read more'}
            </Button>
          )}
        </p>

        {/* Media Preview */}
        {(entry.photos.length > 0 || entry.videos.length > 0) && (
          <div className="flex items-center gap-2">
            {entry.photos.length > 0 && (
              <Badge variant="outline" className="text-xs">
                <Camera className="w-3 h-3 mr-1" />
                {entry.photos.length} photos
              </Badge>
            )}
            {entry.videos.length > 0 && (
              <Badge variant="outline" className="text-xs">
                <Video className="w-3 h-3 mr-1" />
                {entry.videos.length} videos
              </Badge>
            )}
            {entry.audioNotes.length > 0 && (
              <Badge variant="outline" className="text-xs">
                <Mic className="w-3 h-3 mr-1" />
                {entry.audioNotes.length} voice notes
              </Badge>
            )}
          </div>
        )}

        {/* Highlights */}
        {entry.highlights.length > 0 && (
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
        )}

        {/* Weather */}
        {entry.weather && (
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <CloudSun className="w-4 h-4" />
              <span>{entry.weather.condition}</span>
            </div>
            <span>{entry.weather.temperature}°F</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2 border-t">
          <Button variant="ghost" size="sm">
            <Heart className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Like</span>
          </Button>
          <Button variant="ghost" size="sm">
            <MessageCircle className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Comment</span>
          </Button>
          <Button variant="ghost" size="sm">
            <Share2 className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Share</span>
          </Button>
          <Button variant="ghost" size="sm">
            <Bookmark className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Save</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Create Entry Form Component
function CreateEntryForm({ 
  tripId, 
  onSubmit, 
  isLoading 
}: { 
  tripId: number; 
  onSubmit: (data: Partial<TravelLogEntry>) => void; 
  isLoading: boolean; 
}) {
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    content: '',
    rating: 5,
    mood: 'happy' as const,
    highlights: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      highlights: formData.highlights.split(',').map(h => h.trim()).filter(Boolean),
      photos: [],
      videos: [],
      audioNotes: []
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            placeholder="Where are you?"
            value={formData.location}
            onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          placeholder="Give your entry a memorable title"
          value={formData.title}
          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Your Experience</Label>
        <Textarea
          id="content"
          placeholder="Describe your experience, what you saw, how you felt..."
          className="min-h-24"
          value={formData.content}
          onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="mood">Mood</Label>
          <Select value={formData.mood} onValueChange={(value: any) => setFormData(prev => ({ ...prev, mood: value }))}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="excited">🤩 Excited</SelectItem>
              <SelectItem value="happy">😊 Happy</SelectItem>
              <SelectItem value="content">😌 Content</SelectItem>
              <SelectItem value="tired">😴 Tired</SelectItem>
              <SelectItem value="challenging">😅 Challenging</SelectItem>
              <SelectItem value="amazing">🤯 Amazing</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rating">Rating (1-5 stars)</Label>
          <Input
            id="rating"
            type="number"
            min="1"
            max="5"
            value={formData.rating}
            onChange={(e) => setFormData(prev => ({ ...prev, rating: parseInt(e.target.value) }))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="highlights">Highlights (comma-separated)</Label>
        <Input
          id="highlights"
          placeholder="Epic views, great food, friendly people..."
          value={formData.highlights}
          onChange={(e) => setFormData(prev => ({ ...prev, highlights: e.target.value }))}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? "Creating Entry..." : "Create Travel Log Entry"}
      </Button>
    </form>
  );
}

// Photo Gallery Card Component
function PhotoGalleryCard({ entry }: { entry: TravelLogEntry }) {
  return (
    <Card className="overflow-hidden">
      <div className="aspect-square bg-muted flex items-center justify-center">
        {entry.photos.length > 0 ? (
          <div className="relative w-full h-full">
            <img 
              src={entry.photos[0]} 
              alt={entry.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                target.nextElementSibling?.classList.remove('hidden');
              }}
            />
            <div className="hidden absolute inset-0 flex items-center justify-center">
              <ImageIcon className="w-12 h-12 text-muted-foreground" />
            </div>
            {entry.photos.length > 1 && (
              <Badge className="absolute top-2 right-2 bg-black/70 text-white">
                +{entry.photos.length - 1}
              </Badge>
            )}
          </div>
        ) : (
          <ImageIcon className="w-12 h-12 text-muted-foreground" />
        )}
      </div>
      <CardContent className="p-3">
        <h3 className="font-medium text-sm line-clamp-1">{entry.title}</h3>
        <p className="text-xs text-muted-foreground line-clamp-1">{entry.location}</p>
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-muted-foreground">
            {format(new Date(entry.date), 'MMM d')}
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3 h-3 ${
                  star <= entry.rating
                    ? 'text-yellow-400 fill-yellow-400'
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Photo Gallery View Component
function PhotoGalleryView({ entries }: { entries: TravelLogEntry[] }) {
  const allPhotos = entries.flatMap(entry => 
    entry.photos.map(photo => ({ ...entry, photo }))
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Trip Photo Gallery</h3>
        <Badge variant="outline">{allPhotos.length} photos</Badge>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {allPhotos.map((item, index) => (
          <div key={index} className="aspect-square bg-muted rounded-lg overflow-hidden">
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon className="w-8 h-8 text-muted-foreground" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Trip Highlights View Component
function TripHighlightsView({ entries }: { entries: TravelLogEntry[] }) {
  const allHighlights = entries.flatMap(entry => entry.highlights);
  const highlightCounts = allHighlights.reduce((acc, highlight) => {
    acc[highlight] = (acc[highlight] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topHighlights = Object.entries(highlightCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10);

  return (
    <div className="space-y-6">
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
            {topHighlights.map(([highlight, count], index) => (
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

      <Card>
        <CardHeader>
          <CardTitle>Best Rated Experiences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {entries
              .filter(entry => entry.rating >= 4)
              .sort((a, b) => b.rating - a.rating)
              .slice(0, 5)
              .map(entry => (
                <div key={entry.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm">{entry.title}</h4>
                    <p className="text-xs text-muted-foreground">{entry.location}</p>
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
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Travel Statistics View Component
function TravelStatsView({ entries }: { entries: TravelLogEntry[] }) {
  const totalEntries = entries.length;
  const averageRating = entries.reduce((sum, entry) => sum + entry.rating, 0) / totalEntries;
  const totalExpenses = entries.reduce((sum, entry) => 
    sum + entry.expenses.reduce((entrySum, expense) => entrySum + expense.amount, 0), 0
  );
  const uniqueLocations = new Set(entries.map(entry => entry.location)).size;

  const moodCounts = entries.reduce((acc, entry) => {
    acc[entry.mood] = (acc[entry.mood] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{totalEntries}</div>
            <div className="text-sm text-muted-foreground">Log Entries</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{uniqueLocations}</div>
            <div className="text-sm text-muted-foreground">Locations</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">{averageRating.toFixed(1)}</div>
            <div className="text-sm text-muted-foreground">Avg Rating</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-forest-600">${totalExpenses}</div>
            <div className="text-sm text-muted-foreground">Logged Expenses</div>
          </CardContent>
        </Card>
      </div>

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
            {Object.entries(moodCounts).map(([mood, count]) => (
              <div key={mood} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-forest-600"></div>
                  <span className="capitalize text-sm">{mood}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-muted rounded-full h-2">
                    <div 
                      className="bg-forest-600 h-2 rounded-full"
                      style={{ width: `${(count / totalEntries) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-muted-foreground">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Journal Timeline</CardTitle>
          <CardDescription>
            Your travel log activity over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {entries
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map(entry => (
                <div key={entry.id} className="flex items-center gap-3 py-2">
                  <div className="w-2 h-2 rounded-full bg-forest-600 flex-shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{entry.title}</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3 h-3 ${
                              star <= entry.rating
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {entry.location} • {format(new Date(entry.date), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}