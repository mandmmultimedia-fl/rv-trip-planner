import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import SmartLocationSearch from "@/components/smart-location-search";
import { MapPin, Star, Globe, Phone, Car, ExternalLink } from "lucide-react";

export interface DiscoverySearchParams {
  route: {
    fromLocation: string;
    toLocation: string;
    waypoints?: string[];
  };
  searchRadius: number;
  categories: string[];
  maxResults?: number;
}

export interface DiscoveryResult {
  id: string;
  name: string;
  category: string;
  description: string;
  location: {
    address: string;
    city: string;
    state: string;
    latitude: number;
    longitude: number;
  };
  distanceFromRoute: number;
  detourTime: number;
  rating: number;
  reviewCount: number;
  priceLevel: '$' | '$$' | '$$$' | '$$$$';
  website?: string;
  phone?: string;
  specialFeatures: string[];
  rvFriendly: boolean;
  parkingInfo: string;
}

interface RouteDiscoveryProps {
  tripId: number;
}

const categoryOptions = [
  { id: 'roadside-oddities', label: 'Roadside Oddities', icon: '🎪', recommended: true, description: 'Perfect for RVs - roadside accessible' },
  { id: 'outdoor-adventures', label: 'Outdoor Adventures', icon: '🏔️', recommended: true, description: 'RV travelers love the outdoors' },
  { id: 'breweries', label: 'Breweries', icon: '🍺', recommended: true, description: 'Popular with RV communities' },
  { id: 'restaurants', label: 'Restaurants', icon: '🍽️', recommended: true, description: 'Local dining experiences' },
  { id: 'waterfalls', label: 'Waterfalls', icon: '🏞️', recommended: true, description: 'Natural attractions with scenic parking' },
  { id: 'lighthouses', label: 'Lighthouses', icon: '🗼', recommended: true, description: 'Historic coastal landmarks' },
  { id: 'historic-sites', label: 'Historic Sites', icon: '🏛️', recommended: true, description: 'Museums, monuments, and historic landmarks' },
  { id: 'tv-food-restaurants', label: 'TV Food Map Restaurants', icon: '📺', recommended: true, description: 'Famous restaurants from TV shows' },
  { id: 'amusement-parks', label: 'Amusement Parks', icon: '🎢', recommended: false, description: 'Limited RV parking' },
  { id: 'wineries', label: 'Wineries', icon: '🍷', recommended: false, description: 'Challenging parking for large RVs' }
];

export default function RouteDiscovery({ tripId }: RouteDiscoveryProps) {
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [searchRadius, setSearchRadius] = useState([25]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [maxResults, setMaxResults] = useState(20);
  const [discoveries, setDiscoveries] = useState<DiscoveryResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const { toast } = useToast();

  const discoverMutation = useMutation({
    mutationFn: async (params: DiscoverySearchParams) => {
      const response = await apiRequest('POST', '/api/routes/discover', params);
      return await response.json();
    },
    onSuccess: (data: any) => {
      setDiscoveries(data.discoveries || []);
      setShowResults(true);
      toast({
        title: "Discovery Complete",
        description: `Found ${data.discoveries?.length || 0} attractions along your route!`
      });
    },
    onError: (error) => {
      toast({
        title: "Discovery Failed",
        description: "Failed to discover attractions. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSearch = () => {
    if (!fromLocation || !toLocation) {
      toast({
        title: "Missing Information",
        description: "Please enter both from and to locations",
        variant: "destructive"
      });
      return;
    }

    if (selectedCategories.length === 0) {
      toast({
        title: "No Categories Selected",
        description: "Please select at least one category to search",
        variant: "destructive"
      });
      return;
    }

    const searchParams: DiscoverySearchParams = {
      route: {
        fromLocation,
        toLocation
      },
      searchRadius: searchRadius[0],
      categories: selectedCategories,
      maxResults
    };

    discoverMutation.mutate(searchParams);
  };

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const getPriceLevelColor = (priceLevel: string) => {
    switch (priceLevel) {
      case '$': return 'bg-green-100 text-green-800';
      case '$$': return 'bg-yellow-100 text-yellow-800';
      case '$$$': return 'bg-orange-100 text-orange-800';
      case '$$$$': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    const categoryOption = categoryOptions.find(opt => opt.id === category);
    return categoryOption?.icon || '📍';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Route Discovery</h2>
        {showResults && (
          <Button onClick={() => setShowResults(false)} variant="outline">
            New Search
          </Button>
        )}
      </div>

      {!showResults && (
        <>
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Route Information</CardTitle>
                <CardDescription>
                  Enter your travel route to discover attractions along the way
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="from-location">From Location</Label>
                    <SmartLocationSearch
                      placeholder="Phoenix, AZ"
                      value={fromLocation}
                      onLocationSelect={(location) => setFromLocation(location.name + ', ' + location.state)}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <Label htmlFor="to-location">To Location</Label>
                    <SmartLocationSearch
                      placeholder="Flagstaff, AZ"
                      value={toLocation}
                      onLocationSelect={(location) => setToLocation(location.name + ', ' + location.state)}
                      className="w-full"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Search Parameters</CardTitle>
                <CardDescription>
                  Customize your discovery preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Search Radius: {searchRadius[0]} miles</Label>
                  <Slider
                    value={searchRadius}
                    onValueChange={setSearchRadius}
                    max={100}
                    min={5}
                    step={5}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Maximum Results: {maxResults}</Label>
                  <Slider
                    value={[maxResults]}
                    onValueChange={(value) => setMaxResults(value[0])}
                    max={50}
                    min={5}
                    step={5}
                    className="mt-2"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Categories</CardTitle>
                <CardDescription>
                  Select the types of attractions you'd like to discover. Recommended categories offer optimal RV accessibility.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {categoryOptions.map((category) => (
                    <div key={category.id} className={`flex items-center space-x-2 p-2 rounded-lg border ${
                      category.recommended 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-gray-50 border-gray-200'
                    }`}>
                      <Checkbox
                        id={category.id}
                        checked={selectedCategories.includes(category.id)}
                        onCheckedChange={() => handleCategoryToggle(category.id)}
                      />
                      <Label
                        htmlFor={category.id}
                        className="flex-1 flex items-center gap-2 text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        <span>{category.icon}</span>
                        <div>
                          <div className="flex items-center gap-1">
                            {category.label}
                            {category.recommended && (
                              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                                Recommended
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {category.description}
                          </div>
                        </div>
                      </Label>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Button
            onClick={handleSearch}
            disabled={discoverMutation.isPending}
            className="w-full"
            size="lg"
          >
            {discoverMutation.isPending ? (
              "Discovering Attractions..."
            ) : (
              "Discover Route Attractions"
            )}
          </Button>
        </>
      )}

      {showResults && (
        <div className="grid gap-4">
          {discoveries.map((discovery) => (
            <Card key={discovery.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{getCategoryIcon(discovery.category)}</span>
                    <div>
                      <CardTitle className="text-lg">{discovery.name}</CardTitle>
                      <CardDescription className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {discovery.location.city}, {discovery.location.state}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={getPriceLevelColor(discovery.priceLevel)}>
                      {discovery.priceLevel}
                    </Badge>
                    {discovery.rvFriendly && (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        <Car className="h-3 w-3 mr-1" />
                        RV Friendly
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">{discovery.description}</p>

                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">{discovery.rating}</span>
                    <span className="text-gray-500">({discovery.reviewCount} reviews)</span>
                  </div>
                  <div className="text-gray-500">
                    {discovery.distanceFromRoute.toFixed(1)} miles from route
                  </div>
                  <div className="text-gray-500">
                    +{discovery.detourTime} min detour
                  </div>
                </div>

                {discovery.specialFeatures && discovery.specialFeatures.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {discovery.specialFeatures.map((feature, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="text-sm text-gray-600">
                  <strong>RV Parking:</strong> {discovery.parkingInfo}
                </div>

                <div className="flex gap-2">
                  {discovery.website && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={discovery.website} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-4 w-4 mr-1" />
                        Website
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    </Button>
                  )}
                  {discovery.phone && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`tel:${discovery.phone}`}>
                        <Phone className="h-4 w-4 mr-1" />
                        Call
                      </a>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&destination=${discovery.location.latitude},${discovery.location.longitude}`}
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      <MapPin className="h-4 w-4 mr-1" />
                      Directions
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}