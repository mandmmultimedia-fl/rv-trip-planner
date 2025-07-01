import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Calendar, MapPin, DollarSign, Dog, Wifi, Car, Search } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Campground } from "@shared/schema";

interface CampgroundsTabProps {
  tripId: number;
}

export default function CampgroundsTab({ tripId }: CampgroundsTabProps) {
  const queryClient = useQueryClient();
  const [searchLocation, setSearchLocation] = useState("");
  const [checkIn, setCheckIn] = useState("2024-06-15");
  const [checkOut, setCheckOut] = useState("2024-06-17");

  const { data: campgrounds = [], isLoading } = useQuery<Campground[]>({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const addCampgroundMutation = useMutation({
    mutationFn: async (campgroundData: Partial<Campground>) => {
      const response = await apiRequest("POST", "/api/campgrounds", campgroundData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/campgrounds`] });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-100 text-green-800">Confirmed</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800">Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getAmenityBadges = (campground: Campground) => {
    const badges = [];
    
    if (campground.hasHookups) {
      badges.push(<Badge key="hookups" className="bg-blue-100 text-blue-800">Full Hookups</Badge>);
    } else {
      badges.push(<Badge key="no-hookups" className="bg-orange-100 text-orange-800">No Hookups</Badge>);
    }
    
    if (campground.hasWifi) {
      badges.push(<Badge key="wifi" className="bg-green-100 text-green-800">Wi-Fi</Badge>);
    }
    
    if (campground.hasLaundry) {
      badges.push(<Badge key="laundry" className="bg-purple-100 text-purple-800">Laundry</Badge>);
    }
    
    return badges;
  };

  const totalCost = campgrounds.reduce((sum, campground) => {
    const nights = Math.ceil(
      (new Date(campground.checkOutDate).getTime() - new Date(campground.checkInDate).getTime()) 
      / (1000 * 60 * 60 * 24)
    );
    return sum + (campground.pricePerNight || 0) * nights;
  }, 0);

  const totalNights = campgrounds.reduce((sum, campground) => {
    return sum + Math.ceil(
      (new Date(campground.checkOutDate).getTime() - new Date(campground.checkInDate).getTime()) 
      / (1000 * 60 * 60 * 24)
    );
  }, 0);

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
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
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Campground List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-gray-900">Campground Reservations</h3>
          <Button className="bg-forest hover:bg-forest/90 text-white">
            <Plus className="w-4 h-4 mr-2" />
            Add Campground
          </Button>
        </div>

        <div className="space-y-4">
          {campgrounds.map((campground) => (
            <Card key={campground.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold text-gray-900">{campground.name}</h4>
                    <p className="text-gray-600">{campground.location}</p>
                  </div>
                  {getStatusBadge(campground.status)}
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mb-3">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-1" />
                    {new Date(campground.checkInDate + 'T00:00:00').toLocaleDateString()} - {new Date(campground.checkOutDate + 'T00:00:00').toLocaleDateString()}
                  </div>
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-1" />
                    Site #{campground.siteNumber || 'TBD'}
                  </div>
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 mr-1" />
                    ${campground.pricePerNight || 0}/night
                  </div>
                  <div className="flex items-center">
                    {campground.petFriendly ? (
                      <>
                        <Dog className="w-4 h-4 mr-1" />
                        Pet Friendly
                      </>
                    ) : (
                      <>
                        <Dog className="w-4 h-4 mr-1 opacity-30" />
                        No Pets
                      </>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 flex-wrap">
                  {getAmenityBadges(campground)}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {campgrounds.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <MapPin className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600">No campgrounds added yet</p>
                <p className="text-sm text-gray-500">Start by adding your first campground reservation</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Find Campgrounds</h3>
        
        {/* Search Form */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  placeholder="City, State or Park Name"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="checkin">Check-in</Label>
                  <Input
                    id="checkin"
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="checkout">Check-out</Label>
                  <Input
                    id="checkout"
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Amenities</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="hookups" />
                    <Label htmlFor="hookups" className="text-sm">Full Hookups</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="pets" />
                    <Label htmlFor="pets" className="text-sm">Pet Friendly</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="wifi" />
                    <Label htmlFor="wifi" className="text-sm">Wi-Fi</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="laundry" />
                    <Label htmlFor="laundry" className="text-sm">Laundry</Label>
                  </div>
                </div>
              </div>

              <Button className="w-full bg-forest hover:bg-forest/90 text-white">
                <Search className="w-4 h-4 mr-2" />
                Search Campgrounds
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reservation Summary */}
        <Card className="bg-gradient-to-r from-sky to-forest text-white">
          <CardHeader>
            <CardTitle>Reservation Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Total Nights:</span>
                <span>{totalNights}</span>
              </div>
              <div className="flex justify-between">
                <span>Campground Fees:</span>
                <span>${totalCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Reservation Fees:</span>
                <span>${(totalNights * 2).toFixed(2)}</span>
              </div>
              <hr className="border-white/30" />
              <div className="flex justify-between font-semibold">
                <span>Total:</span>
                <span>${(totalCost + totalNights * 2).toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
