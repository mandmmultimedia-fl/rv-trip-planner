import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Route, Settings, Wand2 } from "lucide-react";
import TripBuilderWizard from "@/components/trip-builder-wizard";
import TripOptimizer from "@/components/trip-optimizer";
import ItineraryTab from "@/components/tabs/itinerary-tab";
import RoutesTab from "@/components/tabs/routes-tab";

interface PlanningTabProps {
  tripId: number;
  onWizardComplete?: (tripData: any) => void;
  onTabChange?: (tab: string) => void;
}

export default function PlanningTab({ tripId, onWizardComplete, onTabChange }: PlanningTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("itinerary");

  // Listen for sub-tab navigation events
  useEffect(() => {
    const handleSubTabNavigation = (event: CustomEvent) => {
      const { subTab } = event.detail;
      if (subTab) {
        setActiveSubTab(subTab);
      }
    };

    window.addEventListener('setActiveSubTab', handleSubTabNavigation as EventListener);
    
    return () => {
      window.removeEventListener('setActiveSubTab', handleSubTabNavigation as EventListener);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Trip Planning</h2>
        <p className="text-gray-600">
          Plan your itinerary, build routes, optimize your trip, and create new adventures
        </p>
      </div>

      {/* Planning Sub-tabs */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger 
            value="itinerary" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "itinerary" ? "active" : "inactive"}
          >
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Itinerary</span>
          </TabsTrigger>
          <TabsTrigger 
            value="routes" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "routes" ? "active" : "inactive"}
          >
            <Route className="h-4 w-4" />
            <span className="hidden sm:inline">Routes</span>
          </TabsTrigger>
          <TabsTrigger 
            value="optimizer" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "optimizer" ? "active" : "inactive"}
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Optimizer</span>
          </TabsTrigger>
          <TabsTrigger 
            value="wizard" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "wizard" ? "active" : "inactive"}
          >
            <Wand2 className="h-4 w-4" />
            <span className="hidden sm:inline">Trip Builder</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="itinerary" className="space-y-6">
          <ItineraryTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="routes" className="space-y-6">
          <RoutesTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="optimizer" className="space-y-6">
          <TripOptimizer tripId={tripId} />
        </TabsContent>

        <TabsContent value="wizard" className="space-y-6">
          <TripBuilderWizard 
            onComplete={(tripData) => {
              if (onWizardComplete) {
                onWizardComplete(tripData);
              } else {
                // Default behavior - navigate to new trip
                window.location.href = `/trip/${tripData.trip.id}`;
              }
            }}
            onCancel={() => {
              setActiveSubTab("itinerary");
              if (onTabChange) {
                onTabChange("dashboard");
              }
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}