import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { MapPin, Star, Clock, DollarSign, Car, ExternalLink, Phone, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DiscoverySearchParams {
  route: {
    fromLocation: string;
    toLocation: string;
    waypoints?: string[];
  };
  searchRadius: number;
  categories: string[];
  maxResults?: number;
}

interface DiscoveryResult {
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
  priceLevel: string;
  website?: string;
  phone?: string;
  specialFeatures: string[];
  rvFriendly: boolean;
  parkingInfo?: string;
  seasonalInfo?: string;
  admissionFee?: number;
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
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'roadside-oddities',
    'outdoor-adventures', 
    'breweries',
    'restaurants',
    'waterfalls',
    'lighthouses',
    'historic-sites',
    'tv-food-restaurants'
  ]);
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

  if (showResults) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Route Discoveries</h2>
          <Button onClick={() => setShowResults(false)} variant="outline">
            New Search
          </Button>
        </div>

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
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span>{discovery.detourTime} min detour</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-gray-500" />
                    <span>{discovery.distanceFromRoute.toFixed(1)} mi from route</span>
                  </div>
                </div>

                {discovery.specialFeatures.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {discovery.specialFeatures.map((feature, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {feature}
                      </Badge>
                    ))}
                  </div>
                )}

                {discovery.parkingInfo && (
                  <div className="bg-blue-50 p-2 rounded-md">
                    <p className="text-sm font-medium text-blue-900">RV Parking Info:</p>
                    <p className="text-sm text-blue-800">{discovery.parkingInfo}</p>
                  </div>
                )}

                {discovery.seasonalInfo && (
                  <div className="bg-orange-50 p-2 rounded-md">
                    <p className="text-sm font-medium text-orange-900">Seasonal Info:</p>
                    <p className="text-sm text-orange-800">{discovery.seasonalInfo}</p>
                  </div>
                )}

                {discovery.admissionFee && (
                  <div className="flex items-center gap-1 text-sm">
                    <DollarSign className="h-4 w-4 text-green-600" />
                    <span>Admission: ${discovery.admissionFee}</span>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  {discovery.website && (
                    <Button size="sm" variant="outline" asChild>
                      <a href={discovery.website} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-4 w-4 mr-1" />
                        Website
                      </a>
                    </Button>
                  )}
                  {discovery.phone && (
                    <Button size="sm" variant="outline" asChild>
                      <a href={`tel:${discovery.phone}`}>
                        <Phone className="h-4 w-4 mr-1" />
                        Call
                      </a>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${discovery.location.latitude},${discovery.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Directions
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Discover Route Attractions</h2>
        <p className="text-gray-600">
          Find roadside oddities, adventures, dining, and entertainment along your route using AI-powered recommendations.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Route Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="from">From Location</Label>
              <Input
                id="from"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                placeholder="Enter starting location"
              />
            </div>
            <div>
              <Label htmlFor="to">To Location</Label>
              <Input
                id="to"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                placeholder="Enter destination"
              />
            </div>
            <div>
              <Label htmlFor="radius">Search Radius: {searchRadius[0]} miles</Label>
              <Slider
                id="radius"
                min={5}
                max={100}
                step={5}
                value={searchRadius}
                onValueChange={setSearchRadius}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="maxResults">Max Results: {maxResults}</Label>
              <Slider
                id="maxResults"
                min={5}
                max={50}
                step={5}
                value={[maxResults]}
                onValueChange={(value) => setMaxResults(value[0])}
                className="mt-2"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>
              Select the types of attractions you'd like to discover. Recommended categories are pre-selected for optimal RV accessibility.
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
    </div>
  );
}