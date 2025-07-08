import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Music, 
  Play, 
  Pause, 
  SkipForward, 
  Download, 
  Share, 
  Settings,
  Shuffle,
  Volume2,
  Clock,
  MapPin,
  Cloud,
  Sun,
  CloudRain,
  Snowflake,
  Trash2,
  ExternalLink,
  Headphones,
  Radio,
  Music2,
  ListMusic
} from 'lucide-react';
import { 
  soundtrackService, 
  type MusicPreferences, 
  type RoutePlaylist, 
  type Track,
  type ActivitySoundtrack,
  type WeatherAdaptivePlaylist,
  MOOD_PROFILES 
} from '@/services/soundtrack-service';

interface PersonalizedSoundtrackProps {
  tripId: number;
}

export default function PersonalizedSoundtrack({ tripId }: PersonalizedSoundtrackProps) {
  const [activeTab, setActiveTab] = useState<'preferences' | 'route' | 'activity' | 'weather' | 'playlists'>('preferences');
  const [preferences, setPreferences] = useState<MusicPreferences>({
    favoriteGenres: [],
    favoriteArtists: [],
    dislikedGenres: [],
    energyLevel: 70,
    explicitContent: false,
    era: 'all',
    tripMood: 'adventure'
  });
  const [currentlyPlaying, setCurrentlyPlaying] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlaylist, setCurrentPlaylist] = useState<RoutePlaylist | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Load saved preferences
  const { data: savedPreferences } = useQuery({
    queryKey: ['/api/soundtrack/preferences', tripId],
    queryFn: () => soundtrackService.loadPreferences(tripId),
  });

  // Load trip playlists
  const { data: playlists = [] } = useQuery({
    queryKey: ['/api/soundtrack/playlists', tripId],
    queryFn: () => soundtrackService.getTripPlaylists(tripId),
  });

  // Get trip routes for soundtrack generation
  const { data: routes = [] } = useQuery({
    queryKey: ['/api/trips', tripId, 'routes'],
  });

  // Get trip activities for soundtrack generation
  const { data: activities = [] } = useQuery({
    queryKey: ['/api/trips', tripId, 'activities'],
  });

  // Weather data for adaptive playlists
  const { data: weather } = useQuery({
    queryKey: ['/api/trips', tripId, 'weather'],
  });

  // Initialize preferences when loaded
  useEffect(() => {
    if (savedPreferences) {
      setPreferences(savedPreferences);
    }
  }, [savedPreferences]);

  // Save preferences mutation
  const savePreferencesMutation = useMutation({
    mutationFn: (prefs: MusicPreferences) => soundtrackService.savePreferences(tripId, prefs),
    onSuccess: () => {
      toast({
        title: "Preferences Saved",
        description: "Your music preferences have been saved successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/soundtrack/preferences', tripId] });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save music preferences",
        variant: "destructive",
      });
    }
  });

  // Generate route playlist mutation
  const generateRoutePlaylistMutation = useMutation({
    mutationFn: (routeData: any) => soundtrackService.generateRoutePlaylist(tripId, routeData, preferences),
    onSuccess: (playlist) => {
      setCurrentPlaylist(playlist);
      toast({
        title: "Playlist Generated",
        description: `Created "${playlist.routeSegment}" playlist with ${playlist.tracks.length} tracks`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/soundtrack/playlists', tripId] });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate route playlist",
        variant: "destructive",
      });
    }
  });

  // Generate activity soundtrack mutation
  const generateActivitySoundtrackMutation = useMutation({
    mutationFn: (activityData: any) => soundtrackService.generateActivitySoundtrack(
      activityData.activity,
      activityData.location,
      activityData.timeOfDay,
      activityData.duration,
      preferences
    ),
    onSuccess: (soundtrack) => {
      toast({
        title: "Activity Soundtrack Created",
        description: `Generated ${soundtrack.tracks.length} tracks for ${soundtrack.activity}`,
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate activity soundtrack",
        variant: "destructive",
      });
    }
  });

  // Generate weather playlist mutation
  const generateWeatherPlaylistMutation = useMutation({
    mutationFn: (weatherData: any) => soundtrackService.generateWeatherPlaylist(
      weatherData.condition,
      weatherData.temperature,
      weatherData.season,
      preferences
    ),
    onSuccess: (playlist) => {
      toast({
        title: "Weather Playlist Created",
        description: `Generated ${playlist.tracks.length} tracks for ${playlist.weatherCondition} weather`,
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate weather playlist",
        variant: "destructive",
      });
    }
  });

  const handlePreferenceChange = (field: keyof MusicPreferences, value: any) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  const handleGenreToggle = (genre: string, type: 'favorite' | 'disliked') => {
    const field = type === 'favorite' ? 'favoriteGenres' : 'dislikedGenres';
    const current = preferences[field];
    
    if (current.includes(genre)) {
      handlePreferenceChange(field, current.filter(g => g !== genre));
    } else {
      handlePreferenceChange(field, [...current, genre]);
    }
  };

  const handleArtistAdd = (artist: string) => {
    if (artist.trim() && !preferences.favoriteArtists.includes(artist.trim())) {
      handlePreferenceChange('favoriteArtists', [...preferences.favoriteArtists, artist.trim()]);
    }
  };

  const handleArtistRemove = (artist: string) => {
    handlePreferenceChange('favoriteArtists', preferences.favoriteArtists.filter(a => a !== artist));
  };

  const generateRoutePlaylist = (route: any) => {
    const routeSegment = {
      startLocation: route.fromLocation,
      endLocation: route.toLocation,
      duration: route.duration || 120, // Default 2 hours
      distance: route.distance || 100, // Default 100 miles
      scenery: ['scenic'], // You could enhance this based on route data
      timeOfDay: 'afternoon'
    };
    
    generateRoutePlaylistMutation.mutate(routeSegment);
  };

  const generateActivitySoundtrack = (activity: any) => {
    const activityData = {
      activity: activity.name,
      location: activity.location || 'Unknown',
      timeOfDay: 'afternoon' as const,
      duration: activity.duration || 60
    };
    
    generateActivitySoundtrackMutation.mutate(activityData);
  };

  const generateWeatherPlaylist = (weatherCondition: string) => {
    if (!weather) return;
    
    const weatherData = {
      condition: weatherCondition,
      temperature: weather.temperature || 70,
      season: getCurrentSeason()
    };
    
    generateWeatherPlaylistMutation.mutate(weatherData);
  };

  const getCurrentSeason = (): string => {
    const month = new Date().getMonth();
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'fall';
    return 'winter';
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getTotalPlaylistDuration = (tracks: Track[]): string => {
    const totalSeconds = tracks.reduce((sum, track) => sum + track.duration, 0);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const availableGenres = [
    'rock', 'pop', 'country', 'folk', 'jazz', 'blues', 'electronic', 'hip-hop',
    'indie', 'classical', 'reggae', 'funk', 'r&b', 'alternative', 'acoustic',
    'americana', 'bluegrass', 'world', 'ambient', 'instrumental'
  ];

  const tripMoods = [
    { value: 'adventure', label: 'Adventure & Exploration' },
    { value: 'relaxation', label: 'Relaxation & Peace' },
    { value: 'discovery', label: 'Discovery & Wonder' },
    { value: 'nostalgia', label: 'Nostalgia & Memories' },
    { value: 'celebration', label: 'Celebration & Joy' }
  ];

  const eras = [
    { value: 'all', label: 'All Eras' },
    { value: '1950s', label: '1950s' },
    { value: '1960s', label: '1960s' },
    { value: '1970s', label: '1970s' },
    { value: '1980s', label: '1980s' },
    { value: '1990s', label: '1990s' },
    { value: '2000s', label: '2000s' },
    { value: '2010s', label: '2010s' },
    { value: '2020s', label: '2020s' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Music className="h-6 w-6 text-green-600" />
          <h2 className="text-2xl font-bold">Personalized RV Soundtrack</h2>
        </div>
        <p className="text-muted-foreground">
          AI-curated music for every mile of your journey
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 justify-center">
        {[
          { id: 'preferences', label: 'Music Preferences', icon: Settings },
          { id: 'route', label: 'Route Playlists', icon: MapPin },
          { id: 'activity', label: 'Activity Soundtracks', icon: Radio },
          { id: 'weather', label: 'Weather-Adaptive', icon: Cloud },
          { id: 'playlists', label: 'My Playlists', icon: ListMusic }
        ].map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={activeTab === id ? "default" : "outline"}
            onClick={() => setActiveTab(id as any)}
            className="flex items-center gap-2"
          >
            <Icon className="h-4 w-4" />
            {label}
          </Button>
        ))}
      </div>

      {/* Music Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Music Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Energy Level */}
              <div className="space-y-2">
                <Label>Energy Level ({preferences.energyLevel}%)</Label>
                <Slider
                  value={[preferences.energyLevel]}
                  onValueChange={([value]) => handlePreferenceChange('energyLevel', value)}
                  max={100}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Chill & Relaxed</span>
                  <span>High Energy & Upbeat</span>
                </div>
              </div>

              {/* Trip Mood */}
              <div className="space-y-2">
                <Label>Trip Mood</Label>
                <Select value={preferences.tripMood} onValueChange={(value) => handlePreferenceChange('tripMood', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tripMoods.map(mood => (
                      <SelectItem key={mood.value} value={mood.value}>
                        {mood.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Era Preference */}
              <div className="space-y-2">
                <Label>Era Preference</Label>
                <Select value={preferences.era} onValueChange={(value) => handlePreferenceChange('era', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eras.map(era => (
                      <SelectItem key={era.value} value={era.value}>
                        {era.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Explicit Content */}
              <div className="flex items-center justify-between">
                <Label>Allow Explicit Content</Label>
                <Switch
                  checked={preferences.explicitContent}
                  onCheckedChange={(checked) => handlePreferenceChange('explicitContent', checked)}
                />
              </div>

              {/* Favorite Genres */}
              <div className="space-y-3">
                <Label>Favorite Genres</Label>
                <div className="flex flex-wrap gap-2">
                  {availableGenres.map(genre => (
                    <Badge
                      key={genre}
                      variant={preferences.favoriteGenres.includes(genre) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => handleGenreToggle(genre, 'favorite')}
                    >
                      {genre}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Disliked Genres */}
              <div className="space-y-3">
                <Label>Genres to Avoid</Label>
                <div className="flex flex-wrap gap-2">
                  {availableGenres.map(genre => (
                    <Badge
                      key={genre}
                      variant={preferences.dislikedGenres.includes(genre) ? "destructive" : "outline"}
                      className="cursor-pointer"
                      onClick={() => handleGenreToggle(genre, 'disliked')}
                    >
                      {genre}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Favorite Artists */}
              <div className="space-y-3">
                <Label>Favorite Artists</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {preferences.favoriteArtists.map(artist => (
                    <Badge key={artist} variant="default" className="flex items-center gap-1">
                      {artist}
                      <button onClick={() => handleArtistRemove(artist)}>×</button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add favorite artist..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleArtistAdd(e.currentTarget.value);
                        e.currentTarget.value = '';
                      }
                    }}
                  />
                </div>
              </div>

              <Button 
                onClick={() => savePreferencesMutation.mutate(preferences)}
                disabled={savePreferencesMutation.isPending}
                className="w-full"
              >
                {savePreferencesMutation.isPending ? 'Saving...' : 'Save Preferences'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Route Playlists Tab */}
      {activeTab === 'route' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Route-Specific Playlists
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {routes.map((route: any) => (
                  <div key={route.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{route.fromLocation} → {route.toLocation}</div>
                      <div className="text-sm text-muted-foreground">
                        {route.distance} miles • {Math.round(route.duration / 60)} hours
                      </div>
                    </div>
                    <Button
                      onClick={() => generateRoutePlaylist(route)}
                      disabled={generateRoutePlaylistMutation.isPending}
                      size="sm"
                    >
                      <Music className="h-4 w-4 mr-2" />
                      Generate Playlist
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Current Route Playlist */}
          {currentPlaylist && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Headphones className="h-5 w-5" />
                  {currentPlaylist.routeSegment}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      {currentPlaylist.tracks.length} tracks • {getTotalPlaylistDuration(currentPlaylist.tracks)}
                    </div>
                    <Badge>{currentPlaylist.mood}</Badge>
                  </div>
                  
                  <div className="space-y-2">
                    {currentPlaylist.tracks.map((track, index) => (
                      <div key={track.id} className="flex items-center justify-between p-2 rounded border">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground w-6">{index + 1}</span>
                          <div>
                            <div className="font-medium">{track.title}</div>
                            <div className="text-sm text-muted-foreground">{track.artist}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{track.genre}</Badge>
                          <span className="text-sm text-muted-foreground">{formatDuration(track.duration)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Activity Soundtracks Tab */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="h-5 w-5" />
                Activity Soundtracks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activities.map((activity: any) => (
                  <div key={activity.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">{activity.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {activity.location} • {activity.duration || 60} minutes
                      </div>
                    </div>
                    <Button
                      onClick={() => generateActivitySoundtrack(activity)}
                      disabled={generateActivitySoundtrackMutation.isPending}
                      size="sm"
                    >
                      <Music2 className="h-4 w-4 mr-2" />
                      Create Soundtrack
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Weather-Adaptive Tab */}
      {activeTab === 'weather' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Weather-Adaptive Playlists
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { condition: 'sunny', icon: Sun, label: 'Sunny Drive' },
                  { condition: 'cloudy', icon: Cloud, label: 'Cloudy Cruise' },
                  { condition: 'rainy', icon: CloudRain, label: 'Rainy Road' },
                  { condition: 'snowy', icon: Snowflake, label: 'Snow Scene' }
                ].map(({ condition, icon: Icon, label }) => (
                  <Card key={condition} className="p-4 cursor-pointer hover:bg-accent" 
                        onClick={() => generateWeatherPlaylist(condition)}>
                    <div className="text-center space-y-2">
                      <Icon className="h-8 w-8 mx-auto text-blue-500" />
                      <div className="font-medium">{label}</div>
                      <Button size="sm" variant="outline">
                        Generate
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* My Playlists Tab */}
      {activeTab === 'playlists' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListMusic className="h-5 w-5" />
                My Trip Playlists
              </CardTitle>
            </CardHeader>
            <CardContent>
              {playlists.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Music className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No playlists created yet</p>
                  <p className="text-sm">Generate route or activity playlists to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {playlists.map((playlist: RoutePlaylist) => (
                    <Card key={playlist.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-medium">{playlist.routeSegment}</div>
                            <div className="text-sm text-muted-foreground">
                              {playlist.tracks.length} tracks • {getTotalPlaylistDuration(playlist.tracks)}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <Share className="h-4 w-4 mr-2" />
                              Export
                            </Button>
                            <Button size="sm" variant="outline">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <Badge>{playlist.mood}</Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}