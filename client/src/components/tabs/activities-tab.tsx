import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search, Backpack, Camera, Mountain, Utensils, Star, Clock, DollarSign, PawPrint } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Activity } from "@shared/schema";

interface ActivitiesTabProps {
  tripId: number;
}

export default function ActivitiesTab({ tripId }: ActivitiesTabProps) {
  const queryClient = useQueryClient();
  const [searchLocation, setSearchLocation] = useState("Current Location");
  const [priceRange, setPriceRange] = useState("any");
  const [petFriendlyFilter, setPetFriendlyFilter] = useState(true);

  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const addActivityMutation = useMutation({
    mutationFn: async (activityData: Partial<Activity>) => {
      const response = await apiRequest("POST", "/api/activities", activityData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/activities`] });
    },
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'hiking':
        return <Backpack className="w-4 h-4" />;
      case 'museums':
        return <Camera className="w-4 h-4" />;
      case 'tours':
        return <Mountain className="w-4 h-4" />;
      case 'food':
        return <Utensils className="w-4 h-4" />;
      default:
        return <Mountain className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'hiking':
        return 'bg-forest text-white';
      case 'museums':
        return 'bg-sky text-white';
      case 'tours':
        return 'bg-sunset text-white';
      case 'food':
        return 'bg-earth text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  const getDifficultyBadge = (difficulty?: string) => {
    if (!difficulty) return null;
    
    switch (difficulty) {
      case 'easy':
        return <Badge className="bg-green-100 text-green-800">Easy</Badge>;
      case 'moderate':
        return <Badge className="bg-yellow-100 text-yellow-800">Moderate</Badge>;
      case 'strenuous':
        return <Badge className="bg-red-100 text-red-800">Strenuous</Badge>;
      default:
        return <Badge variant="secondary">{difficulty}</Badge>;
    }
  };

  // Sample activities if none in database
  const sampleActivities = activities.length > 0 ? activities : [
    {
      id: 1,
      tripId,
      name: "Cathedral Rock Trail",
      location: "Sedona, AZ",
      description: "Moderate 1.2 mile hike with stunning red rock views",
      category: "hiking",
      time: "9:00 AM",
      duration: "2-3 hours",
      cost: 5,
      rating: 4.6,
      petFriendly: true,
      difficulty: "moderate"
    },
    {
      id: 2,
      tripId,
      name: "Grand Canyon Visitor Center",
      location: "Grand Canyon, AZ",
      description: "Educational exhibits and IMAX theater",
      category: "museums",
      time: "10:00 AM",
      duration: "1-2 hours",
      cost: 0,
      rating: 4.4,
      petFriendly: false,
      difficulty: "easy"
    },
    {
      id: 3,
      tripId,
      name: "Bright Angel Trail",
      location: "Grand Canyon, AZ",
      description: "1.5 mile rest house hike into the canyon",
      category: "hiking",
      time: "2:00 PM",
      duration: "3-4 hours",
      cost: 0,
      rating: 4.8,
      petFriendly: false,
      difficulty: "strenuous"
    },
    {
      id: 4,
      tripId,
      name: "Local Brewery Tour",
      location: "Sedona, AZ",
      description: "Taste local craft beers with red rock views",
      category: "food",
      time: "5:00 PM",
      duration: "2 hours",
      cost: 25,
      rating: 4.3,
      petFriendly: false,
      difficulty: "easy"
    }
  ];

  const displayActivities = petFriendlyFilter 
    ? sampleActivities.filter(activity => activity.petFriendly)
    : sampleActivities;

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border rounded-lg p-4 animate-pulse">
              <div className="h-6 bg-gray-300 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Activity List */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Planned Activities & Attractions</h3>
          <Button className="bg-forest hover:bg-forest/90 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Add Activity
          </Button>
        </div>

        <div className="space-y-4">
          {displayActivities.map((activity) => (
            <Card key={activity.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start space-x-3">
                    <div className={`rounded-lg p-2 ${getCategoryColor(activity.category)}`}>
                      {getCategoryIcon(activity.category)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{activity.name}</h4>
                      <p className="text-gray-600">{activity.location}</p>
                      <p className="text-sm text-gray-500 mt-1">{activity.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-600">{activity.time}</div>
                    <div className="flex items-center space-x-1 mt-1">
                      {activity.petFriendly && (
                        <Badge className="bg-green-100 text-green-600 text-xs">Pet Friendly</Badge>
                      )}
                      {getDifficultyBadge(activity.difficulty)}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 text-xs text-gray-600">
                  <span className="flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {activity.duration}
                  </span>
                  <span className="flex items-center">
                    <DollarSign className="w-3 h-3 mr-1" />
                    {activity.cost === 0 ? 'Free' : `$${activity.cost}`}
                  </span>
                  {activity.rating && (
                    <span className="flex items-center">
                      <Star className="w-3 h-3 mr-1" />
                      {activity.rating}/5 rating
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {displayActivities.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Backpack className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No activities match your filters</p>
                <p className="text-sm text-gray-500">Try adjusting your search criteria</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Activity Search & Categories */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Discover Activities</h3>
        
        {/* Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="search-location">Search Near</Label>
                <Select value={searchLocation} onValueChange={setSearchLocation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">Current Location</SelectItem>
                    <SelectItem value="sedona">Sedona, AZ</SelectItem>
                    <SelectItem value="grand-canyon">Grand Canyon, AZ</SelectItem>
                    <SelectItem value="zion">Zion, UT</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">Activity Type</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="hiking" defaultChecked />
                    <Label htmlFor="hiking" className="text-sm">Backpack</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="museums" />
                    <Label htmlFor="museums" className="text-sm">Museums</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="tours" />
                    <Label htmlFor="tours" className="text-sm">Tours</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="food" />
                    <Label htmlFor="food" className="text-sm">Food & Drink</Label>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="price-range">Price Range</Label>
                <Select value={priceRange} onValueChange={setPriceRange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any Price</SelectItem>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="under-25">Under $25</SelectItem>
                    <SelectItem value="25-50">$25 - $50</SelectItem>
                    <SelectItem value="50-plus">$50+</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button className="w-full bg-forest hover:bg-forest/90 text-white">
                <Search className="w-4 h-4 mr-2" />
                Find Activities
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Categories */}
        <div className="space-y-3 mb-6">
          <h4 className="font-semibold text-gray-900">Popular Categories</h4>
          <Button variant="outline" className="w-full justify-start">
            <Backpack className="w-4 h-4 mr-3 text-forest" />
            <span className="font-medium">Backpack Trails</span>
          </Button>
          <Button variant="outline" className="w-full justify-start">
            <Camera className="w-4 h-4 mr-3 text-sky" />
            <span className="font-medium">Photo Spots</span>
          </Button>
          <Button variant="outline" className="w-full justify-start">
            <Utensils className="w-4 h-4 mr-3 text-sunset" />
            <span className="font-medium">Local Dining</span>
          </Button>
          <Button variant="outline" className="w-full justify-start">
            <Mountain className="w-4 h-4 mr-3 text-earth" />
            <span className="font-medium">Shopping</span>
          </Button>
        </div>

        {/* Pet-Friendly Filter */}
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center mb-2">
              <PawPrint className="w-4 h-4 text-green-600 mr-2" />
              <span className="font-semibold text-green-800">Pet-Friendly Options</span>
            </div>
            <p className="text-sm text-green-700 mb-3">Show only activities that welcome your furry companions</p>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="pet-filter"
                checked={petFriendlyFilter}
                onCheckedChange={(checked) => setPetFriendlyFilter(!!checked)}
              />
              <Label htmlFor="pet-filter" className="text-sm text-green-800">
                Enable pet-friendly filter
              </Label>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
