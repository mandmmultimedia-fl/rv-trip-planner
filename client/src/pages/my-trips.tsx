import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Calendar, MapPin, DollarSign, Star, Eye, Edit2, Trash2, Clock, Route, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import SharedHeader from "@/components/shared-header";
import { NewTripWizard } from "@/components/new-trip-wizard";
import type { Trip, TripListItem, InsertTripListItem } from "@shared/schema";

const TRIP_ROLES = [
  "Owner",
  "Co-planner", 
  "Participant",
  "Viewer"
];

const STATUS_COLORS: Record<string, string> = {
  "Planning": "bg-blue-100 text-blue-800",
  "Confirmed": "bg-green-100 text-green-800",
  "In Progress": "bg-orange-100 text-orange-800",
  "Completed": "bg-gray-100 text-gray-800",
  "Cancelled": "bg-red-100 text-red-800"
};

export default function MyTripsPage() {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [isAddTripDialogOpen, setIsAddTripDialogOpen] = useState(false);
  const [isNewTripWizardOpen, setIsNewTripWizardOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: userTrips, isLoading } = useQuery<(TripListItem & { trip: Trip })[]>({
    queryKey: ["/api/my-trips/demo-user"],
    enabled: true
  });

  const addTripMutation = useMutation({
    mutationFn: (tripData: InsertTripListItem) => apiRequest("/api/my-trips", {
      method: "POST",
      body: tripData
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips/demo-user"] });
      setIsAddTripDialogOpen(false);
      toast({
        title: "Trip added successfully",
        description: "The trip has been added to your trips list."
      });
    },
    onError: () => {
      toast({
        title: "Error adding trip",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const updateTripMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number } & Partial<InsertTripListItem>) => 
      apiRequest(`/api/my-trips/${id}`, {
        method: "PATCH",
        body: data
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips/demo-user"] });
      toast({
        title: "Trip updated successfully",
        description: "Your changes have been saved."
      });
    },
    onError: () => {
      toast({
        title: "Error updating trip",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const removeTripMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/my-trips/${id}`, {
      method: "DELETE"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/my-trips/demo-user"] });
      toast({
        title: "Trip removed",
        description: "The trip has been removed from your trips list."
      });
    },
    onError: () => {
      toast({
        title: "Error removing trip",
        description: "Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleViewTrip = (tripId: number) => {
    setLocation(`/trip-planner?tripId=${tripId}`);
  };

  const handleToggleFavorite = (tripListId: number, currentFavorite: boolean) => {
    updateTripMutation.mutate({
      id: tripListId,
      isFavorite: !currentFavorite
    });
  };

  const handleRemoveTrip = (tripListId: number, tripName: string) => {
    if (confirm(`Are you sure you want to remove "${tripName}" from your trips?`)) {
      removeTripMutation.mutate(tripListId);
    }
  };

  const handleAddExistingTrip = () => {
    // For demo purposes, add one of the existing trips
    const tripId = Math.random() > 0.5 ? 1 : 2;
    addTripMutation.mutate({
      userId: "demo-user",
      tripId: tripId,
      role: "Owner",
      isFavorite: false,
      lastAccessedAt: new Date()
    });
  };

  const handleTripCreated = (tripId: number) => {
    // Navigate to the newly created trip
    setLocation(`/trip-planner?tripId=${tripId}`);
  };

  const filteredTrips = userTrips?.filter(tripItem => {
    if (roleFilter === "all") return true;
    return tripItem.role === roleFilter;
  }) || [];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateDuration = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getTripStatus = (startDate: string, endDate: string) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (now < start) return "Planning";
    if (now >= start && now <= end) return "In Progress";
    if (now > end) return "Completed";
    return "Planning";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SharedHeader />
      <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">My Trips</h1>
          <p className="text-muted-foreground">Manage and access all your RV trip plans</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={() => setIsNewTripWizardOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create New Trip
          </Button>
          <Dialog open={isAddTripDialogOpen} onOpenChange={setIsAddTripDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Sample Trip
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Existing Trip</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  For this demo, we'll add one of the existing sample trips to your trips list.
                </p>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddTripDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddExistingTrip} disabled={addTripMutation.isPending}>
                    {addTripMutation.isPending ? "Adding..." : "Add Sample Trip"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {TRIP_ROLES.map(role => (
              <SelectItem key={role} value={role}>{role}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Trips Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  <div className="h-8 bg-gray-200 rounded"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="text-center py-12">
          <Route className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No trips found</h3>
          <p className="text-muted-foreground mb-4">
            {roleFilter !== "all" 
              ? "No trips found for the selected role filter" 
              : "You haven't added any trips to your collection yet"}
          </p>
          <Button onClick={() => setIsAddTripDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Your First Trip
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTrips.map((tripItem) => {
            const trip = tripItem.trip;
            const status = getTripStatus(trip.startDate, trip.endDate);
            const duration = calculateDuration(trip.startDate, trip.endDate);
            
            return (
              <Card key={tripItem.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg leading-tight">{trip.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {tripItem.role}
                        </Badge>
                        <Badge className={STATUS_COLORS[status] || "bg-gray-100 text-gray-800"}>
                          {status}
                        </Badge>
                        {tripItem.isFavorite && (
                          <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleFavorite(tripItem.id, tripItem.isFavorite || false)}
                      >
                        <Star className={`h-4 w-4 ${tripItem.isFavorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveTrip(tripItem.id, trip.name)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>
                        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{duration} days</span>
                    </div>
                    {trip.totalMiles && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span>{trip.totalMiles.toLocaleString()} miles</span>
                      </div>
                    )}
                    {trip.estimatedBudget && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span>${trip.estimatedBudget.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                  
                  {trip.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {trip.description}
                    </p>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button 
                      onClick={() => handleViewTrip(trip.id)}
                      className="flex-1"
                      size="sm"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Trip
                    </Button>
                    {tripItem.role === "Owner" && (
                      <Button 
                        variant="outline"
                        onClick={() => handleViewTrip(trip.id)}
                        size="sm"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {tripItem.lastAccessedAt && (
                    <div className="text-xs text-muted-foreground pt-2 border-t">
                      Last accessed: {formatDate(tripItem.lastAccessedAt.toString())}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Summary Stats */}
      {filteredTrips.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-6 border-t">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{filteredTrips.length}</div>
              <div className="text-sm text-muted-foreground">Total Trips</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {filteredTrips.filter(t => t.isFavorite).length}
              </div>
              <div className="text-sm text-muted-foreground">Favorites</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {filteredTrips.filter(t => getTripStatus(t.trip.startDate, t.trip.endDate) === "Planning").length}
              </div>
              <div className="text-sm text-muted-foreground">Planning</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {filteredTrips.filter(t => getTripStatus(t.trip.startDate, t.trip.endDate) === "Completed").length}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
        </div>
      )}
      </div>

      {/* New Trip Wizard */}
      <NewTripWizard
        open={isNewTripWizardOpen}
        onOpenChange={setIsNewTripWizardOpen}
        onTripCreated={handleTripCreated}
      />
    </div>
  );
}