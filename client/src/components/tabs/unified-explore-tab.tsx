import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mountain, CloudSun, BookOpen } from "lucide-react";

// Import existing components
import ActivitiesTab from "./activities-tab";
import WeatherTab from "./weather-tab";
import TravelLogTab from "./travel-log-tab";

interface UnifiedExploreTabProps {
  tripId: number;
}

export function UnifiedExploreTab({ tripId }: UnifiedExploreTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("activities");

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground mb-2">Explore & Discover</h2>
        <p className="text-sm text-muted-foreground">
          Discover attractions, check local forecasts, and log your travel experiences
        </p>
      </div>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger 
            value="activities"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Mountain className="h-4 w-4" />
            <span className="hidden sm:inline">Activities</span>
          </TabsTrigger>
          <TabsTrigger 
            value="weather"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <CloudSun className="h-4 w-4" />
            <span className="hidden sm:inline">Weather</span>
          </TabsTrigger>
          <TabsTrigger 
            value="travel-log"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Travel Log</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activities" className="mt-0">
          <ActivitiesTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="weather" className="mt-0">
          <WeatherTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="travel-log" className="mt-0">
          <TravelLogTab tripId={tripId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}