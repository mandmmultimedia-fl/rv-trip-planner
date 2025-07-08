import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Route, Settings, Wand2, Calendar, Tent, Package, Bot } from "lucide-react";
import TripBuilderWizard from "@/components/trip-builder-wizard";
import TripOptimizer from "@/components/trip-optimizer";
import RoutesTab from "./routes-tab";
import ItineraryTab from "./itinerary-tab";
import CampgroundsTab from "./campgrounds-tab";
import { UnifiedTripBuilder } from "@/components/trip-builder/unified-trip-builder";
import PackingListPage from "@/pages/packing-list";
import AutoBooking from "@/components/auto-booking";

interface UnifiedPlanTabProps {
  tripId: number;
}

export function UnifiedPlanTab({ tripId }: UnifiedPlanTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("itinerary");

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <h2 className="unified-tab-title">Trip Planning</h2>
        <p className="unified-tab-description">
          Plan itineraries, manage campgrounds, build routes, and optimize your RV adventures
        </p>
      </div>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-7 mb-6">
          <TabsTrigger 
            value="itinerary"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Itinerary</span>
          </TabsTrigger>
          <TabsTrigger 
            value="campgrounds"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Tent className="h-4 w-4" />
            <span className="hidden sm:inline">Campgrounds</span>
          </TabsTrigger>
          <TabsTrigger 
            value="routes"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Route className="h-4 w-4" />
            <span className="hidden sm:inline">Routes</span>
          </TabsTrigger>
          <TabsTrigger 
            value="optimizer"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Optimizer</span>
          </TabsTrigger>
          <TabsTrigger 
            value="trip-builder"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Wand2 className="h-4 w-4" />
            <span className="hidden sm:inline">Trip Builder</span>
          </TabsTrigger>
          <TabsTrigger 
            value="packing-list"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Package className="h-4 w-4" />
            <span className="hidden sm:inline">Packing List</span>
          </TabsTrigger>
          <TabsTrigger 
            value="auto-booking"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Bot className="h-4 w-4" />
            <span className="hidden sm:inline">Auto-Booking</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="itinerary" className="mt-0">
          <ItineraryTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="campgrounds" className="mt-0">
          <CampgroundsTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="routes" className="mt-0">
          <UnifiedTripBuilder tripId={tripId} />
        </TabsContent>

        <TabsContent value="optimizer" className="mt-0">
          <TripOptimizer tripId={tripId} />
        </TabsContent>

        <TabsContent value="trip-builder" className="mt-0">
          <TripBuilderWizard 
            onComplete={(tripData) => {
              // Handle trip creation completion
              window.location.href = `/trip/${tripData.trip.id}`;
            }}
            onCancel={() => {
              setActiveSubTab("itinerary");
            }}
          />
        </TabsContent>

        <TabsContent value="packing-list" className="mt-0">
          <PackingListPage />
        </TabsContent>

        <TabsContent value="auto-booking" className="mt-0">
          <AutoBooking />
        </TabsContent>
      </Tabs>
    </div>
  );
}