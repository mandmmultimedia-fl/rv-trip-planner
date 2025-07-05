import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map, Navigation } from "lucide-react";
import MapTab from "@/components/tabs/map-tab";
import { GPSNavigationTab } from "@/components/tabs/gps-navigation-tab";

interface MapGPSTabProps {
  tripId: number;
  tripData?: any;
}

export default function MapGPSTab({ tripId, tripData }: MapGPSTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("map");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">Maps & Navigation</h2>
        <p className="text-gray-600">
          Interactive maps, GPS navigation, and real-time location services for your RV journey
        </p>
      </div>

      {/* Map & GPS Sub-tabs */}
      <Tabs value={activeSubTab} onValueChange={setActiveSubTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger 
            value="map" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "map" ? "active" : "inactive"}
          >
            <Map className="h-4 w-4" />
            Interactive Map
          </TabsTrigger>
          <TabsTrigger 
            value="gps" 
            className="flex items-center gap-2"
            data-state={activeSubTab === "gps" ? "active" : "inactive"}
          >
            <Navigation className="h-4 w-4" />
            GPS Navigation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="map" className="space-y-6">
          <MapTab tripId={tripId} />
        </TabsContent>

        <TabsContent value="gps" className="space-y-6">
          <GPSNavigationTab 
            tripId={String(tripId)}
            tripData={tripData}
            tripBounds={tripData ? {
              north: 45.0,
              south: 32.0,
              east: -104.0,
              west: -125.0
            } : undefined}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}