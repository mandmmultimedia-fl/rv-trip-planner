import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Clock, Construction, FileText, Printer, Map } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { ItineraryDay } from "@shared/schema";

interface ItineraryTabProps {
  tripId: number;
}

export default function ItineraryTab({ tripId }: ItineraryTabProps) {
  const queryClient = useQueryClient();

  const { data: itineraryDays = [], isLoading } = useQuery<ItineraryDay[]>({
    queryKey: [`/api/trips/${tripId}/itinerary`],
    enabled: !!tripId,
  });

  const addDayMutation = useMutation({
    mutationFn: async (dayData: Partial<ItineraryDay>) => {
      const response = await apiRequest("POST", "/api/itinerary", dayData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/itinerary`] });
    },
  });

  const addNewDay = () => {
    const nextDayNumber = itineraryDays.length + 1;
    const startDate = new Date("2024-06-15"); // Would normally calculate from trip start
    const newDate = new Date(startDate);
    newDate.setDate(startDate.getDate() + nextDayNumber - 1);

    addDayMutation.mutate({
      tripId,
      dayNumber: nextDayNumber,
      date: newDate.toISOString().split('T')[0],
      location: "New Location",
      description: "Add description",
      miles: 0,
      driveTime: "0h 0m",
    });
  };

  const getBorderColor = (index: number) => {
    const colors = ['border-forest', 'border-sky', 'border-sunset', 'border-earth'];
    return colors[index % colors.length];
  };

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-50 rounded-lg p-4 animate-pulse">
              <div className="h-6 bg-gray-300 rounded w-1/3 mb-2"></div>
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
      {/* Timeline */}
      <div className="lg:col-span-2">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Trip Timeline</h3>
        <div className="space-y-4">
          {itineraryDays.map((day, index) => (
            <Card key={day.id} className={`border-l-4 ${getBorderColor(index)}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-900">
                    Day {day.dayNumber} - {new Date(day.date + 'T00:00:00').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    })}
                  </h4>
                  <span className="text-sm text-gray-600">{day.location}</span>
                </div>
                <p className="text-gray-700 mb-2">{day.description}</p>
                <div className="flex items-center text-sm text-gray-600 space-x-4">
                  <span className="flex items-center">
                    <Construction className="w-4 h-4 mr-1" />
                    {day.miles || 0} miles
                  </span>
                  <span className="flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {day.driveTime || "0h 0m"}
                  </span>
                  {day.campgroundId && (
                    <span className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      Campground
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button 
          onClick={addNewDay}
          disabled={addDayMutation.isPending}
          className="mt-4 bg-forest hover:bg-forest/90 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Day
        </Button>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="space-y-3">
          <Button variant="outline" className="w-full justify-start">
            <Map className="w-4 h-4 mr-3 text-forest" />
            <span className="font-medium">View Route Map</span>
          </Button>
          <Button variant="outline" className="w-full justify-start">
            <FileText className="w-4 h-4 mr-3 text-sky" />
            <span className="font-medium">Export Itinerary</span>
          </Button>
          <Button variant="outline" className="w-full justify-start">
            <Printer className="w-4 h-4 mr-3 text-earth" />
            <span className="font-medium">Print Trip Plan</span>
          </Button>
        </div>

        {/* Trip Stats */}
        <Card className="mt-6 bg-gradient-to-r from-forest to-sky text-white">
          <CardHeader>
            <CardTitle className="text-lg">Trip Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Total Days:</span>
                <span>{itineraryDays.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Miles:</span>
                <span>{itineraryDays.reduce((sum, day) => sum + (day.miles || 0), 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Campgrounds:</span>
                <span>{itineraryDays.filter(day => day.campgroundId).length}</span>
              </div>
              <div className="flex justify-between">
                <span>States:</span>
                <span>3</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
