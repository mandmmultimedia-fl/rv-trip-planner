import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  MapPin, 
  ExternalLink, 
  Search, 
  Route, 
  Map, 
  Camera, 
  Utensils,
  Clock,
  Star,
  Filter,
  Eye,
  Mountain,
  Building,
  Loader2
} from 'lucide-react';

interface AtlasObscuraPlace {
  id: string;
  name: string;
  location: string;
  description: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  image?: string;
  url?: string;
  type: 'unusual' | 'food' | 'historical' | 'natural';
  rvFriendly: boolean;
  rating?: number;
  distance?: number;
}

interface AtlasObscuraDiscoveryProps {
  tripId: number;
  currentLocation?: { lat: number; lng: number; name: string };
  routes?: Array<{
    fromLocation: string;
    toLocation: string;
    fromCoords?: { lat: number; lng: number };
    toCoords?: { lat: number; lng: number };
  }>;
}

export default function AtlasObscuraDiscovery({ tripId, currentLocation, routes = [] }: AtlasObscuraDiscoveryProps) {
  const [places, setPlaces] = useState<AtlasObscuraPlace[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedType, setSelectedType] = useState<'all' | 'unusual' | 'food' | 'historical' | 'natural'>('all');
  const [searchRadius, setSearchRadius] = useState(25);
  const [activeTab, setActiveTab] = useState('location');
  const [searchLocation, setSearchLocation] = useState('');
  const [selectedStates, setSelectedStates] = useState<string[]>([]);

  // States from your real trip data
  const tripStates = [
    'Florida', 'Georgia', 'Tennessee', 'Kentucky', 'Illinois', 'Wyoming', 
    'Montana', 'Idaho', 'Oregon', 'Utah', 'Colorado', 'New Mexico', 'Arizona'
  ];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'unusual': return <Eye className="w-4 h-4" />;
      case 'food': return <Utensils className="w-4 h-4" />;
      case 'historical': return <Building className="w-4 h-4" />;
      case 'natural': return <Mountain className="w-4 h-4" />;
      default: return <MapPin className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'unusual': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'food': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'historical': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'natural': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const searchNearLocation = async (lat: number, lng: number) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/atlas-obscura/search?lat=${lat}&lng=${lng}&radius=${searchRadius}&limit=20&includeFood=true&rvAccessible=true`
      );
      const data = await response.json();
      
      if (data.success) {
        setPlaces(data.places);
      } else {
        console.error('Atlas Obscura search failed:', data.error);
        setPlaces([]);
      }
    } catch (error) {
      console.error('Failed to search Atlas Obscura:', error);
      setPlaces([]);
    } finally {
      setIsLoading(false);
    }
  };

  const searchAlongRoute = async (route: any) => {
    if (!route.fromCoords || !route.toCoords) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/atlas-obscura/route?startLat=${route.fromCoords.lat}&startLng=${route.fromCoords.lng}&endLat=${route.toCoords.lat}&endLng=${route.toCoords.lng}&corridorWidth=25`
      );
      const data = await response.json();
      
      if (data.success) {
        setPlaces(data.places);
      } else {
        console.error('Atlas Obscura route search failed:', data.error);
        setPlaces([]);
      }
    } catch (error) {
      console.error('Failed to search Atlas Obscura along route:', error);
      setPlaces([]);
    } finally {
      setIsLoading(false);
    }
  };

  const searchByRegion = async (states: string[]) => {
    if (states.length === 0) return;
    
    setIsLoading(true);
    try {
      const stateParams = states.map(state => `states=${encodeURIComponent(state)}`).join('&');
      const response = await fetch(`/api/atlas-obscura/regions?${stateParams}`);
      const data = await response.json();
      
      if (data.success) {
        setPlaces(data.places);
      } else {
        console.error('Atlas Obscura regional search failed:', data.error);
        setPlaces([]);
      }
    } catch (error) {
      console.error('Failed to search Atlas Obscura by region:', error);
      setPlaces([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPlaces = places.filter(place => {
    if (selectedType === 'all') return true;
    return place.type === selectedType;
  });

  const handleCurrentLocationSearch = () => {
    if (currentLocation) {
      searchNearLocation(currentLocation.lat, currentLocation.lng);
    }
  };

  const handleStateToggle = (state: string) => {
    setSelectedStates(prev => 
      prev.includes(state) 
        ? prev.filter(s => s !== state)
        : [...prev, state]
    );
  };

  const handleRegionSearch = () => {
    if (selectedStates.length > 0) {
      searchByRegion(selectedStates);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Camera className="w-5 h-5 text-purple-600" />
        <h2 className="text-xl font-semibold">Atlas Obscura - Hidden Gems & Roadside Oddities</h2>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="location" className="flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            Location
          </TabsTrigger>
          <TabsTrigger value="route" className="flex items-center gap-2">
            <Route className="w-4 h-4" />
            Route
          </TabsTrigger>
          <TabsTrigger value="regions" className="flex items-center gap-2">
            <Map className="w-4 h-4" />
            Regions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="location" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Search Near Location</CardTitle>
              <CardDescription>Find unique attractions around a specific location</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Label htmlFor="search-radius">Search Radius (miles)</Label>
                  <Input
                    id="search-radius"
                    type="number"
                    value={searchRadius}
                    onChange={(e) => setSearchRadius(parseInt(e.target.value) || 25)}
                    min="5"
                    max="100"
                    className="w-full"
                  />
                </div>
                <Button
                  onClick={handleCurrentLocationSearch}
                  disabled={!currentLocation || isLoading}
                  className="mt-6"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Search className="w-4 h-4 mr-2" />
                  )}
                  Search Current Area
                </Button>
              </div>
              
              {currentLocation && (
                <div className="text-sm text-muted-foreground">
                  Current location: {currentLocation.name}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="route" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Search Along Route</CardTitle>
              <CardDescription>Discover hidden gems along your planned routes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {routes.length > 0 ? (
                <div className="space-y-2">
                  {routes.map((route, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{route.fromLocation} → {route.toLocation}</div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => searchAlongRoute(route)}
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Search className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  No routes found. Add some routes to your trip to discover attractions along the way.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="regions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Search by States</CardTitle>
              <CardDescription>Find attractions in specific states from your trip</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {tripStates.map(state => (
                  <Button
                    key={state}
                    variant={selectedStates.includes(state) ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleStateToggle(state)}
                    className="justify-start"
                  >
                    {state}
                  </Button>
                ))}
              </div>
              
              <Button
                onClick={handleRegionSearch}
                disabled={selectedStates.length === 0 || isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Search className="w-4 h-4 mr-2" />
                )}
                Search Selected States ({selectedStates.length})
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Filter Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Button
          variant={selectedType === 'all' ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedType('all')}
        >
          All ({places.length})
        </Button>
        <Button
          variant={selectedType === 'unusual' ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedType('unusual')}
          className="flex items-center gap-1"
        >
          <Eye className="w-3 h-3" />
          Unusual ({places.filter(p => p.type === 'unusual').length})
        </Button>
        <Button
          variant={selectedType === 'food' ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedType('food')}
          className="flex items-center gap-1"
        >
          <Utensils className="w-3 h-3" />
          Food ({places.filter(p => p.type === 'food').length})
        </Button>
        <Button
          variant={selectedType === 'historical' ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedType('historical')}
          className="flex items-center gap-1"
        >
          <Building className="w-3 h-3" />
          Historical ({places.filter(p => p.type === 'historical').length})
        </Button>
        <Button
          variant={selectedType === 'natural' ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedType('natural')}
          className="flex items-center gap-1"
        >
          <Mountain className="w-3 h-3" />
          Natural ({places.filter(p => p.type === 'natural').length})
        </Button>
      </div>

      {/* Results */}
      <ScrollArea className="h-96">
        <div className="space-y-4">
          {filteredPlaces.length > 0 ? (
            filteredPlaces.map((place, index) => (
              <Card key={place.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {place.image && (
                      <img 
                        src={place.image} 
                        alt={place.name}
                        className="w-16 h-16 object-cover rounded-lg flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-lg leading-tight">{place.name}</h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <MapPin className="w-3 h-3" />
                            <span>{place.location}</span>
                            {place.distance && (
                              <>
                                <span>•</span>
                                <span>{Math.round(place.distance)} miles away</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge className={getTypeColor(place.type)}>
                            {getTypeIcon(place.type)}
                            <span className="ml-1 capitalize">{place.type}</span>
                          </Badge>
                          {place.rvFriendly && (
                            <Badge variant="secondary">RV Friendly</Badge>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {place.description}
                      </p>
                      
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-2">
                          {place.rating && (
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-yellow-500 fill-current" />
                              <span className="text-sm">{place.rating}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {place.url && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(place.url, '_blank')}
                            >
                              <ExternalLink className="w-3 h-3 mr-1" />
                              Learn More
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => window.open(`https://maps.google.com/search/${encodeURIComponent(place.name + ' ' + place.location)}`, '_blank')}
                          >
                            <MapPin className="w-3 h-3 mr-1" />
                            Directions
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-12">
              <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Hidden Gems Found</h3>
              <p className="text-muted-foreground">
                {places.length === 0 
                  ? "Try searching for attractions using the tabs above"
                  : "No places match your current filters. Try selecting 'All' to see all results."
                }
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}