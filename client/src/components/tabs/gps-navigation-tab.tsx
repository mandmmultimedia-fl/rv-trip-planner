import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Satellite, 
  Map, 
  Download, 
  Navigation,
  MapPin,
  Route,
  Wifi,
  WifiOff,
  AlertTriangle
} from 'lucide-react';
import { GPSTracker } from '../gps-tracker';
import { OfflineMapManager } from '../offline-map-manager';
import { GPSEnhancedMap } from '../gps-enhanced-map';
import { useGPS } from '@/hooks/use-gps';

interface GPSNavigationTabProps {
  tripId: string;
  tripData?: any;
  tripBounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

export function GPSNavigationTab({ tripId, tripData, tripBounds }: GPSNavigationTabProps) {
  const { gpsState, isGPSAvailable } = useGPS();
  const [isOnline] = useState(navigator.onLine);
  const [selectedCoords, setSelectedCoords] = useState<[number, number] | null>(null);

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedCoords([lat, lng]);
  };

  const getConnectionStatus = () => {
    if (!isGPSAvailable) {
      return { status: 'unavailable', color: 'bg-gray-500', text: 'GPS Unavailable' };
    }
    
    if (gpsState.permissions === 'denied') {
      return { status: 'denied', color: 'bg-red-500', text: 'GPS Denied' };
    }
    
    if (gpsState.currentPosition) {
      return { status: 'active', color: 'bg-green-500', text: 'GPS Active' };
    }
    
    return { status: 'inactive', color: 'bg-yellow-500', text: 'GPS Ready' };
  };

  const connectionStatus = getConnectionStatus();

  return (
    <div className="space-y-6">
      {/* Header with Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">GPS Navigation</h2>
          <p className="text-muted-foreground">Real-time tracking and offline map access</p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Online/Offline Status */}
          <Badge variant="outline" className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="h-3 w-3 text-green-500" />
            ) : (
              <WifiOff className="h-3 w-3 text-red-500" />
            )}
            {isOnline ? 'Online' : 'Offline'}
          </Badge>
          
          {/* GPS Status */}
          <Badge variant="outline" className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${connectionStatus.color}`} />
            {connectionStatus.text}
          </Badge>
        </div>
      </div>

      {/* GPS Availability Check */}
      {!isGPSAvailable && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            GPS is not available on this device. Some features require a device with location services capability.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="tracking" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="tracking" className="flex items-center gap-2">
            <Satellite className="h-4 w-4" />
            <span className="hidden sm:inline">GPS Tracking</span>
            <span className="sm:hidden">GPS</span>
          </TabsTrigger>
          <TabsTrigger value="live-map" className="flex items-center gap-2">
            <Navigation className="h-4 w-4" />
            <span className="hidden sm:inline">Live Map</span>
            <span className="sm:hidden">Map</span>
          </TabsTrigger>
          <TabsTrigger value="offline" className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Offline Maps</span>
            <span className="sm:hidden">Offline</span>
          </TabsTrigger>
          <TabsTrigger value="navigation" className="flex items-center gap-2">
            <Route className="h-4 w-4" />
            <span className="hidden sm:inline">Navigation</span>
            <span className="sm:hidden">Nav</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tracking" className="space-y-4">
          <GPSTracker 
            tripId={tripId}
            onRouteComplete={(route) => {
              console.log('Route completed:', route);
              // Could integrate with trip data storage here
            }}
          />
        </TabsContent>

        <TabsContent value="live-map" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Live GPS Map
              </CardTitle>
              <CardDescription>
                Interactive map with real-time GPS tracking and trip visualization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <GPSEnhancedMap
                onLocationSelect={handleLocationSelect}
                showGPSControls={true}
                followGPS={false}
                center={tripBounds ? [
                  (tripBounds.north + tripBounds.south) / 2,
                  (tripBounds.east + tripBounds.west) / 2
                ] : undefined}
                className="h-[600px] rounded-lg overflow-hidden"
              >
                {/* Add existing trip markers if available */}
                {tripData?.campgrounds?.map((camp: any, index: number) => (
                  <div key={`camp-${index}`}>
                    {/* Trip markers would go here */}
                  </div>
                ))}
              </GPSEnhancedMap>
              
              {selectedCoords && (
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Selected Location:</p>
                  <p className="font-mono text-sm">
                    {selectedCoords[0].toFixed(6)}, {selectedCoords[1].toFixed(6)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="offline" className="space-y-4">
          <OfflineMapManager 
            tripId={tripId}
            tripBounds={tripBounds}
          />
        </TabsContent>

        <TabsContent value="navigation" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                RV Navigation
              </CardTitle>
              <CardDescription>
                Turn-by-turn navigation optimized for RV travel
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Navigation className="h-4 w-4" />
                <AlertDescription>
                  Navigation features are coming soon! This will include:
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>RV-specific routing with bridge height and weight restrictions</li>
                    <li>Turn-by-turn voice guidance</li>
                    <li>Offline navigation with downloaded maps</li>
                    <li>Integration with campground and activity locations</li>
                    <li>Real-time traffic and road condition updates</li>
                  </ul>
                </AlertDescription>
              </Alert>
              
              {/* Placeholder for navigation controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center text-muted-foreground">
                      <Route className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium">Route Planning</p>
                      <p className="text-sm">Plan RV-safe routes between destinations</p>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center text-muted-foreground">
                      <Navigation className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium">Voice Guidance</p>
                      <p className="text-sm">Turn-by-turn directions with voice prompts</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}