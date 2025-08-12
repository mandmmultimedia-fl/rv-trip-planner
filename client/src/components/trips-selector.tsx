import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Calendar, MapPin } from 'lucide-react';
import { WelcomeButton } from './WelcomeButton';

interface Trip {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  destinations: string[];
  routeCount: number;
  campgroundCount: number;
  activityCount: number;
}

interface TripsSelectorProps {
  currentTripId: number;
  onTripSelect: (tripId: number) => void;
  onNewTrip: () => void;
}

export function TripsSelector({ currentTripId, onTripSelect, onNewTrip }: TripsSelectorProps) {
  // For now, use mock data until we implement the backend
  const mockTrips: Trip[] = [
    {
      id: 1,
      name: "Southwest Adventure",
      startDate: "2025-07-01",
      endDate: "2025-07-15",
      destinations: ["Arizona", "Utah", "Nevada"],
      routeCount: 4,
      campgroundCount: 6,
      activityCount: 8
    },
    {
      id: 2,
      name: "2025 Cross-Country RV Adventure",
      startDate: "2025-07-18",
      endDate: "2025-08-01",
      destinations: ["Ocala, FL", "West Yellowstone, MT", "Colter Bay, WY", "Newport, OR", "Moab, UT"],
      routeCount: 3,
      campgroundCount: 5,
      activityCount: 5
    }
  ];

  const { data: trips = mockTrips } = useQuery({
    queryKey: ['/api/trips'],
    enabled: false // Disable until backend is ready
  });

  const currentTrip = trips.find(trip => trip.id === currentTripId);

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Trip Selection
          </span>
          <div className="flex items-center gap-2">
            <WelcomeButton />
            <Button onClick={onNewTrip} size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-1" />
              New Trip
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Select Active Trip:</label>
            <Select value={currentTripId.toString()} onValueChange={(value) => onTripSelect(parseInt(value))}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a trip" />
              </SelectTrigger>
              <SelectContent>
                {trips.map((trip) => (
                  <SelectItem key={trip.id} value={trip.id.toString()}>
                    <div className="flex flex-col items-start">
                      <span className="font-medium">{trip.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {trip.destinations.slice(0, 2).join(', ')}
                        {trip.destinations.length > 2 && ` +${trip.destinations.length - 2} more`}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {currentTrip && (
            <div className="grid grid-cols-2 gap-4 pt-2 border-t">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4" />
                  <span>{currentTrip.startDate} to {currentTrip.endDate}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {currentTrip.destinations.length} destinations
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-muted rounded p-2">
                  <div className="font-semibold text-sm">{currentTrip.routeCount}</div>
                  <div className="text-xs text-muted-foreground">Routes</div>
                </div>
                <div className="bg-muted rounded p-2">
                  <div className="font-semibold text-sm">{currentTrip.campgroundCount}</div>
                  <div className="text-xs text-muted-foreground">Camps</div>
                </div>
                <div className="bg-muted rounded p-2">
                  <div className="font-semibold text-sm">{currentTrip.activityCount}</div>
                  <div className="text-xs text-muted-foreground">Activities</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}