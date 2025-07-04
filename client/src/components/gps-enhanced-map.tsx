import { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Navigation, 
  MapPin, 
  Crosshair, 
  Wifi, 
  WifiOff,
  Satellite
} from 'lucide-react';
import { useGPS } from '@/hooks/use-gps';
import { gpsService } from '../services/gps-service';

// Fix Leaflet default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom GPS marker icon
const gpsIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10" fill="#3b82f6" stroke="white" stroke-width="3"/>
      <circle cx="12" cy="12" r="4" fill="white"/>
    </svg>
  `),
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

// Component to handle GPS location updates
function GPSLocationHandler() {
  const map = useMap();
  const { gpsState } = useGPS();
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    if (gpsState.currentPosition && isFollowing) {
      map.setView([gpsState.currentPosition.latitude, gpsState.currentPosition.longitude], map.getZoom());
    }
  }, [gpsState.currentPosition, isFollowing, map]);

  return null;
}

// Component to handle offline tile loading
function OfflineTileHandler() {
  const map = useMap();

  useEffect(() => {
    // Custom tile layer that checks offline storage first
    const customTileLayerOptions = {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      crossOrigin: true,
    };

    // Add event listener for tile load errors to attempt offline fallback
    map.on('tileerror', async (e: any) => {
      const { coords } = e;
      if (coords) {
        try {
          const offlineUrl = await gpsService.getOfflineTile(coords.x, coords.y, coords.z);
          if (offlineUrl && e.tile) {
            e.tile.src = offlineUrl;
          }
        } catch (error) {
          console.log('No offline tile available for', coords);
        }
      }
    });

    return () => {
      map.off('tileerror');
    };
  }, [map]);

  return null;
}

// Component to track map clicks for route tracking
function MapClickHandler({ onLocationSelect }: { onLocationSelect?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return null;
}

interface GPSEnhancedMapProps {
  children?: React.ReactNode;
  onLocationSelect?: (lat: number, lng: number) => void;
  showGPSControls?: boolean;
  followGPS?: boolean;
  center?: [number, number];
  zoom?: number;
  className?: string;
}

export function GPSEnhancedMap({ 
  children, 
  onLocationSelect, 
  showGPSControls = true,
  followGPS = false,
  center = [39.5, -105.0], 
  zoom = 10,
  className = "h-[500px] rounded-lg overflow-hidden"
}: GPSEnhancedMapProps) {
  const { gpsState, getCurrentLocation, startTracking, stopTracking, isGPSAvailable } = useGPS();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isFollowing, setIsFollowing] = useState(followGPS);
  const [mapCenter, setMapCenter] = useState<[number, number]>(center);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (gpsState.currentPosition && isFollowing) {
      setMapCenter([gpsState.currentPosition.latitude, gpsState.currentPosition.longitude]);
    }
  }, [gpsState.currentPosition, isFollowing]);

  const handleCenterOnGPS = async () => {
    if (!gpsState.currentPosition) {
      await getCurrentLocation();
    }
    
    if (gpsState.currentPosition) {
      setMapCenter([gpsState.currentPosition.latitude, gpsState.currentPosition.longitude]);
      setIsFollowing(true);
    }
  };

  const handleToggleTracking = () => {
    if (gpsState.isTracking) {
      stopTracking();
    } else {
      startTracking();
    }
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy <= 10) return 'bg-green-500';
    if (accuracy <= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="relative">
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        className={className}
        ref={mapRef}
      >
        {/* Tile Layer with offline support */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* GPS Components */}
        <GPSLocationHandler />
        <OfflineTileHandler />
        {onLocationSelect && <MapClickHandler onLocationSelect={onLocationSelect} />}
        
        {/* GPS Position Marker */}
        {gpsState.currentPosition && (
          <Marker
            position={[gpsState.currentPosition.latitude, gpsState.currentPosition.longitude]}
            icon={gpsIcon}
          >
            <Popup>
              <div className="p-2 min-w-[200px]">
                <h4 className="font-medium mb-2">Current Location</h4>
                <div className="space-y-1 text-sm">
                  <div>
                    <span className="text-muted-foreground">Coordinates:</span>
                    <br />
                    <span className="font-mono">
                      {gpsState.currentPosition.latitude.toFixed(6)}, {gpsState.currentPosition.longitude.toFixed(6)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Accuracy:</span> ±{Math.round(gpsState.currentPosition.accuracy)}m
                  </div>
                  {gpsState.currentPosition.speed && (
                    <div>
                      <span className="text-muted-foreground">Speed:</span> {Math.round(gpsState.currentPosition.speed * 2.237)} mph
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Updated:</span> {new Date(gpsState.currentPosition.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        )}
        
        {children}
      </MapContainer>
      
      {/* GPS Controls Overlay */}
      {showGPSControls && (
        <Card className="absolute top-4 right-4 z-[1000] shadow-lg">
          <CardContent className="p-3">
            <div className="flex flex-col gap-2">
              {/* Connection Status */}
              <div className="flex items-center gap-2 text-sm">
                {isOnline ? (
                  <Wifi className="h-4 w-4 text-green-500" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-500" />
                )}
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </div>
              
              {/* GPS Status */}
              {isGPSAvailable && (
                <div className="flex items-center gap-2 text-sm">
                  <Satellite className="h-4 w-4" />
                  <span>GPS</span>
                  {gpsState.accuracy && (
                    <Badge variant="outline" className="flex items-center gap-1 text-xs">
                      <div className={`w-2 h-2 rounded-full ${getAccuracyColor(gpsState.accuracy)}`} />
                      ±{Math.round(gpsState.accuracy)}m
                    </Badge>
                  )}
                </div>
              )}
              
              {/* Control Buttons */}
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCenterOnGPS}
                  disabled={!isGPSAvailable}
                  title="Center on GPS location"
                >
                  <Crosshair className="h-4 w-4" />
                </Button>
                
                <Button
                  size="sm"
                  variant={gpsState.isTracking ? "default" : "outline"}
                  onClick={handleToggleTracking}
                  disabled={!isGPSAvailable}
                  title={gpsState.isTracking ? "Stop GPS tracking" : "Start GPS tracking"}
                >
                  <Navigation className="h-4 w-4" />
                </Button>
                
                <Button
                  size="sm"
                  variant={isFollowing ? "default" : "outline"}
                  onClick={() => setIsFollowing(!isFollowing)}
                  disabled={!gpsState.currentPosition}
                  title={isFollowing ? "Stop following GPS" : "Follow GPS"}
                >
                  <MapPin className="h-4 w-4" />
                </Button>
              </div>
              
              {/* Error Display */}
              {gpsState.error && (
                <div className="text-xs text-red-500 max-w-[200px]">
                  {gpsState.error}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}