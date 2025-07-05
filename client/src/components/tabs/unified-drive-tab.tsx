import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map, Satellite, Truck } from "lucide-react";

// Import existing components
import MapGPSTab from "./map-gps-tab";
import MyRigTab from "./my-rig-tab";

interface UnifiedDriveTabProps {
  tripId: number;
  tripData?: any;
}

export function UnifiedDriveTab({ tripId, tripData }: UnifiedDriveTabProps) {
  const [activeSubTab, setActiveSubTab] = useState("map");

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground mb-2">Navigation & RV Management</h2>
        <p className="text-sm text-muted-foreground">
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
            value="gps"
            className="flex items-center gap-2 data-[state=active]:bg-forest data-[state=active]:text-white"
          >
            <Satellite className="h-4 w-4" />
            <span className="hidden sm:inline">GPS Navigation</span>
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

        <TabsContent value="gps" className="mt-0">
          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-4">GPS Navigation</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Real-time GPS tracking and navigation features coming soon.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Current Location</h4>
                <p className="text-sm text-muted-foreground">GPS coordinates will appear here</p>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Next Destination</h4>
                <p className="text-sm text-muted-foreground">Route guidance will appear here</p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="rig" className="mt-0">
          <MyRigTab tripId={tripId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}