import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Route, Settings, Wand2 } from "lucide-react";
import TripBuilderWizard from "@/components/trip-builder-wizard";
import TripOptimizer from "@/components/trip-optimizer";
import RoutesTab from "./routes-tab";

interface UnifiedPlanTabProps {
  tripId: number;
}

export function UnifiedPlanTab({ tripId }: UnifiedPlanTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("route-planner");

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <h2 className="unified-tab-title">Trip Planning</h2>
        <p className="unified-tab-description">
          Plan routes, build multi-leg trips, and optimize your RV adventures
        </p>
      </div>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger 
            value="route-planner"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Route className="h-4 w-4" />
            <span className="hidden sm:inline">Route Planner</span>
          </TabsTrigger>
          <TabsTrigger 
            value="trip-builder"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Wand2 className="h-4 w-4" />
            <span className="hidden sm:inline">Trip Builder</span>
          </TabsTrigger>
          <TabsTrigger 
            value="optimizer"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Optimizer</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="route-planner" className="mt-0">
          <RoutesTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="trip-builder" className="mt-0">
          <TripBuilderWizard 
            onComplete={(tripData) => {
              // Handle trip creation completion
              window.location.href = `/trip/${tripData.trip.id}`;
            }}
            onCancel={() => {
              setActiveSubTab("route-planner");
            }}
          />
        </TabsContent>

        <TabsContent value="optimizer" className="mt-0">
          <TripOptimizer tripId={tripId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}