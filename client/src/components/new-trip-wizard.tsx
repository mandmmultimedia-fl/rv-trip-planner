import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Calendar, MapPin, Users, Car, Plus, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface NewTripWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTripCreated: (tripId: number) => void;
}

interface TripFormData {
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  rvType: string;
  travelers: number;
  budget: number;
  destinations: string[];
  currentDestination: string;
}

const RV_TYPES = [
  'Class A Motorhome',
  'Class B Motorhome', 
  'Class C Motorhome',
  'Travel Trailer',
  'Fifth Wheel',
  'Truck Camper',
  'Pop-up Camper'
];

export function NewTripWizard({ open, onOpenChange, onTripCreated }: NewTripWizardProps) {
  const [step, setStep] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<TripFormData>({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    rvType: '',
    travelers: 2,
    budget: 5000,
    destinations: [],
    currentDestination: ''
  });

  const createTripMutation = useMutation({
    mutationFn: async (tripData: any) => {
      const response = await apiRequest('/api/trips', {
        method: 'POST',
        body: tripData
      });
      return response;
    }
  });

  const addDestination = () => {
    if (formData.currentDestination.trim() && !formData.destinations.includes(formData.currentDestination.trim())) {
      setFormData(prev => ({
        ...prev,
        destinations: [...prev.destinations, prev.currentDestination.trim()],
        currentDestination: ''
      }));
    }
  };

  const removeDestination = (index: number) => {
    setFormData(prev => ({
      ...prev,
      destinations: prev.destinations.filter((_, i) => i !== index)
    }));
  };

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
  };

  const handlePrevious = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleCreateTrip = async () => {
    setIsCreating(true);
    
    try {
      // Create the main trip
      const tripResponse = await createTripMutation.mutateAsync({
        name: formData.name,
        description: formData.description,
        startDate: formData.startDate,
        endDate: formData.endDate,
        budget: formData.budget,
        travelers: formData.travelers,
        status: 'Planning'
      });

      const tripId = tripResponse.id;

      // Add basic vehicle info
      if (formData.rvType) {
        await apiRequest(`/api/trips/${tripId}/vehicles`, {
          method: 'POST',
          body: {
            tripId,
            type: formData.rvType,
            name: 'My RV',
            length: 30,
            width: 8,
            height: 12,
            weight: 15000,
            fuelCapacity: 80,
            mpg: 8
          }
        });
      }

      // Create basic itinerary from destinations
      let dayNumber = 1;
      const tripStartDate = new Date(formData.startDate);
      
      for (let i = 0; i < formData.destinations.length; i++) {
        const destination = formData.destinations[i];
        const stayDate = new Date(tripStartDate);
        stayDate.setDate(stayDate.getDate() + (i * 3)); // 3 days between destinations

        // Add itinerary day
        await apiRequest(`/api/trips/${tripId}/itinerary`, {
          method: 'POST',
          body: {
            tripId,
            date: stayDate.toISOString().split('T')[0],
            dayNumber: dayNumber + i,
            location: destination,
            weather: null,
            notes: `Exploring ${destination}`
          }
        });

        // Add sample campground
        await apiRequest(`/api/trips/${tripId}/campgrounds`, {
          method: 'POST',
          body: {
            tripId,
            name: `${destination} RV Park`,
            location: destination,
            checkInDate: stayDate.toISOString().split('T')[0],
            checkOutDate: new Date(stayDate.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 2 nights
            pricePerNight: 45 + Math.random() * 40, // Random price $45-85
            status: 'planning',
            amenities: ['Electric Hookup', 'Water Hookup', 'Sewer Hookup'],
            petFriendly: true,
            hasHookups: true,
            hasWifi: true,
            hasLaundry: Math.random() > 0.5
          }
        });

        // Add sample activity
        await apiRequest(`/api/trips/${tripId}/activities`, {
          method: 'POST',
          body: {
            tripId,
            name: `Explore ${destination}`,
            description: `Discover the highlights and attractions of ${destination}`,
            location: destination,
            category: 'Sightseeing',
            duration: 4,
            cost: 25 + Math.random() * 50, // Random cost $25-75
            bookingRequired: false,
            status: 'planned'
          }
        });

        // Add route if not the first destination
        if (i > 0) {
          const fromLocation = formData.destinations[i - 1];
          const estimatedMiles = 200 + Math.random() * 300; // Random 200-500 miles
          const estimatedTime = Math.round(estimatedMiles / 55); // Assume 55 mph average

          await apiRequest(`/api/trips/${tripId}/routes`, {
            method: 'POST',
            body: {
              tripId,
              fromLocation,
              toLocation: destination,
              miles: Math.round(estimatedMiles),
              driveTime: `${estimatedTime}h ${Math.round((estimatedMiles / 55 - estimatedTime) * 60)}m`,
              routeDescription: `Scenic drive from ${fromLocation} to ${destination}`,
              dayNumber: dayNumber + i - 1
            }
          });
        }
      }

      // Add user to trip
      await apiRequest('/api/my-trips', {
        method: 'POST',
        body: {
          userId: 'demo-user',
          tripId: tripId,
          role: 'Owner',
          isFavorite: false,
          lastAccessedAt: new Date()
        }
      });

      queryClient.invalidateQueries({ queryKey: ['/api/my-trips/demo-user'] });
      
      toast({
        title: 'Trip Created Successfully!',
        description: `"${formData.name}" has been created with ${formData.destinations.length} destinations, campgrounds, activities, and routes.`,
        duration: 6000,
      });

      onTripCreated(tripId);
      onOpenChange(false);
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        rvType: '',
        travelers: 2,
        budget: 5000,
        destinations: [],
        currentDestination: ''
      });
      setStep(1);

    } catch (error) {
      console.error('Failed to create trip:', error);
      toast({
        title: 'Failed to Create Trip',
        description: 'There was an error creating your trip. Please try again.',
        variant: 'destructive',
        duration: 6000,
      });
    } finally {
      setIsCreating(false);
    }
  };

  const canProceedFromStep = (currentStep: number) => {
    switch (currentStep) {
      case 1:
        return formData.name.trim().length > 0 && formData.startDate && formData.endDate;
      case 2:
        return formData.rvType && formData.travelers > 0;
      case 3:
        return formData.destinations.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Calendar className="h-12 w-12 mx-auto mb-2 text-primary" />
              <h3 className="text-lg font-semibold">Trip Basics</h3>
              <p className="text-sm text-muted-foreground">Tell us about your RV adventure</p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="tripName">Trip Name *</Label>
                <Input
                  id="tripName"
                  placeholder="e.g., Pacific Northwest Adventure"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your trip plans..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="endDate">End Date *</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="budget">Estimated Budget</Label>
                <Input
                  id="budget"
                  type="number"
                  placeholder="5000"
                  value={formData.budget}
                  onChange={(e) => setFormData(prev => ({ ...prev, budget: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Car className="h-12 w-12 mx-auto mb-2 text-primary" />
              <h3 className="text-lg font-semibold">RV & Travel Details</h3>
              <p className="text-sm text-muted-foreground">Configure your travel setup</p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="rvType">RV Type *</Label>
                <Select value={formData.rvType} onValueChange={(value) => setFormData(prev => ({ ...prev, rvType: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your RV type" />
                  </SelectTrigger>
                  <SelectContent>
                    {RV_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="travelers">Number of Travelers *</Label>
                <Select 
                  value={formData.travelers.toString()} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, travelers: Number(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} {num === 1 ? 'Person' : 'People'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <MapPin className="h-12 w-12 mx-auto mb-2 text-primary" />
              <h3 className="text-lg font-semibold">Destinations</h3>
              <p className="text-sm text-muted-foreground">Add the places you want to visit</p>
            </div>

            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., Yellowstone National Park"
                  value={formData.currentDestination}
                  onChange={(e) => setFormData(prev => ({ ...prev, currentDestination: e.target.value }))}
                  onKeyPress={(e) => e.key === 'Enter' && addDestination()}
                />
                <Button onClick={addDestination} disabled={!formData.currentDestination.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {formData.destinations.length > 0 && (
                <div className="space-y-2">
                  <Label>Your Destinations ({formData.destinations.length})</Label>
                  <div className="flex flex-wrap gap-2">
                    {formData.destinations.map((destination, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="cursor-pointer hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => removeDestination(index)}
                      >
                        {destination} ×
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">Click a destination to remove it</p>
                </div>
              )}

              {formData.destinations.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No destinations added yet</p>
                  <p className="text-xs">Add at least one destination to continue</p>
                </div>
              )}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <Check className="h-12 w-12 mx-auto mb-2 text-green-600" />
              <h3 className="text-lg font-semibold">Review & Create</h3>
              <p className="text-sm text-muted-foreground">Confirm your trip details</p>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{formData.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Start Date:</span> {formData.startDate}
                    </div>
                    <div>
                      <span className="font-medium">End Date:</span> {formData.endDate}
                    </div>
                    <div>
                      <span className="font-medium">RV Type:</span> {formData.rvType}
                    </div>
                    <div>
                      <span className="font-medium">Travelers:</span> {formData.travelers}
                    </div>
                    <div>
                      <span className="font-medium">Budget:</span> ${formData.budget.toLocaleString()}
                    </div>
                    <div>
                      <span className="font-medium">Destinations:</span> {formData.destinations.length}
                    </div>
                  </div>
                  
                  {formData.description && (
                    <div>
                      <span className="font-medium">Description:</span>
                      <p className="text-sm text-muted-foreground mt-1">{formData.description}</p>
                    </div>
                  )}

                  <div>
                    <span className="font-medium">Destinations:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {formData.destinations.map((destination, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {destination}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="bg-muted p-4 rounded-lg">
                <h4 className="font-medium mb-2">What will be created:</h4>
                <ul className="text-sm space-y-1 text-muted-foreground">
                  <li>• Trip with basic details and itinerary</li>
                  <li>• RV specifications and vehicle info</li>
                  <li>• Campground reservations for each destination</li>
                  <li>• Sample activities at each location</li>
                  <li>• Route planning between destinations</li>
                  <li>• Budget tracking setup</li>
                </ul>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New Trip
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Step {step} of 4</span>
              <span>{Math.round((step / 4) * 100)}%</span>
            </div>
            <Progress value={(step / 4) * 100} />
          </div>

          {/* Step Content */}
          {renderStep()}

          {/* Navigation */}
          <div className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={handlePrevious}
              disabled={step === 1}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            {step < 4 ? (
              <Button 
                onClick={handleNext}
                disabled={!canProceedFromStep(step)}
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button 
                onClick={handleCreateTrip}
                disabled={isCreating}
                className="bg-green-600 hover:bg-green-700"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating Trip...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Create Trip
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}