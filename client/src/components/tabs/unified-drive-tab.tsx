import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map, Truck, Music } from "lucide-react";

// Import existing components
import MapGPSTab from "./map-gps-tab";
import MyRigTab from "./my-rig-tab";
import PersonalizedSoundtrack from "../personalized-soundtrack";

interface UnifiedDriveTabProps {
  tripId: number;
  tripData?: any;
}

export function UnifiedDriveTab({ tripId, tripData }: UnifiedDriveTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("map");

  return (
    <div className="unified-tab-content">
      <div className="unified-tab-header">
        <h2 className="unified-tab-title">Navigation & RV Management</h2>
        <p className="unified-tab-description">
          Interactive maps, GPS tracking, and RV specifications for safe travels
        </p>
      </div>

      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger 
            value="map"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Map className="h-4 w-4" />
            <span className="hidden sm:inline">Interactive Map</span>
          </TabsTrigger>
          <TabsTrigger 
            value="soundtrack"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Music className="h-4 w-4" />
            <span className="hidden sm:inline">Road Soundtrack</span>
          </TabsTrigger>
          <TabsTrigger 
            value="rig"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Truck className="h-4 w-4" />
            <span className="hidden sm:inline">My Rig</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="map" className="mt-0">
          <MapGPSTab tripId={tripId} tripData={tripData} />
        </TabsContent>

        <TabsContent value="soundtrack" className="mt-0">
          <PersonalizedSoundtrack tripId={tripId} />
        </TabsContent>

        <TabsContent value="rig" className="mt-0">
          <MyRigTab tripId={tripId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}