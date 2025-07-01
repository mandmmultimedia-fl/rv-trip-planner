import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, DollarSign, Save, Share } from "lucide-react";
import type { Trip } from "@shared/schema";

interface TripHeaderProps {
  tripId: number;
}

export default function TripHeader({ tripId }: TripHeaderProps) {
  const { data: trip } = useQuery<Trip>({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  if (!trip) {
    return (
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
            <div className="flex space-x-4">
              <div className="h-4 bg-gray-300 rounded w-32"></div>
              <div className="h-4 bg-gray-300 rounded w-32"></div>
              <div className="h-4 bg-gray-300 rounded w-32"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {trip.name || "Summer 2024 Southwest Adventure"}
            </h2>
            <p className="text-gray-600 mb-4">
              {trip.description || "14-day journey through Arizona, Utah, and Colorado"}
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <span className="flex items-center text-gray-700">
                <Calendar className="w-4 h-4 mr-2 text-sky" />
                {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
              </span>
              <span className="flex items-center text-gray-700">
                <MapPin className="w-4 h-4 mr-2 text-forest" />
                {trip.totalMiles || 0} miles total
              </span>
              <span className="flex items-center text-gray-700">
                <DollarSign className="w-4 h-4 mr-2 text-sunset" />
                ${trip.estimatedBudget || 0} estimated budget
              </span>
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            <Button className="bg-forest hover:bg-forest/90 text-white">
              <Save className="w-4 h-4 mr-2" />
              Save Trip
            </Button>
            <Button variant="outline" className="border-sky text-sky hover:bg-sky hover:text-white">
              <Share className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
