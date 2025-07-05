import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Construction, MapPin, Wand2, Zap, Navigation } from "lucide-react";

// Import existing components
import ItineraryTab from "./itinerary-tab";
import CampgroundsTab from "./campgrounds-tab";
import PlanningTab from "./planning-tab";
import TripOptimizer from "../trip-optimizer";
import RoutesTab from "./routes-tab";

interface UnifiedPlanTabProps {
  tripId: number;
}

export function UnifiedPlanTab({ tripId }: UnifiedPlanTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("itinerary");

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground mb-2">Trip Planning</h2>
        <p className="text-sm text-muted-foreground">
          Design your trip, optimize routes, manage stops, and schedule campground stays
        </p>
      </div>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger 
            value="itinerary"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Construction className="h-4 w-4" />
            <span className="hidden sm:inline">Itinerary</span>
          </TabsTrigger>
          <TabsTrigger 
            value="campgrounds"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <MapPin className="h-4 w-4" />
            <span className="hidden sm:inline">Campgrounds</span>
          </TabsTrigger>
          <TabsTrigger 
            value="routes"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Navigation className="h-4 w-4" />
            <span className="hidden sm:inline">Routes</span>
          </TabsTrigger>
          <TabsTrigger 
            value="optimizer"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Optimizer</span>
          </TabsTrigger>
          <TabsTrigger 
            value="builder"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Wand2 className="h-4 w-4" />
            <span className="hidden sm:inline">Trip Builder</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="itinerary" className="mt-0">
          <ItineraryTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="campgrounds" className="mt-0">
          <CampgroundsTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="routes" className="mt-0">
          <RoutesTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="optimizer" className="mt-0">
          <TripOptimizer tripId={tripId} />
        </TabsContent>

        <TabsContent value="builder" className="mt-0">
          <PlanningTab 
            tripId={tripId}
            onWizardComplete={(tripData) => {
              // Handle trip creation completion
              window.location.href = `/trip/${tripData.trip.id}`;
            }}
            onTabChange={() => {}}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}