import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  MapPin, 
  Navigation, 
  Play, 
  Pause, 
  Square, 
  Clock, 
  Gauge, 
  Route,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Satellite
} from 'lucide-react';
import { useGPS } from '@/hooks/use-gps';

interface GPSTrackerProps {
  tripId: string;
  onRouteComplete?: (route: any) => void;
}

export function GPSTracker({ tripId, onRouteComplete }: GPSTrackerProps) {
  const {
    gpsState,
    getCurrentLocation,
    startTracking,
    stopTracking,
    startRouteTracking,
    pauseRouteTracking,
    resumeRouteTracking,
    stopRouteTracking,
    currentRoute,
    isGPSAvailable
  } = useGPS();

  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  const handleGetLocation = async () => {
    setIsLoadingLocation(true);
    try {
      await getCurrentLocation();
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const handleStartRouteTracking = async () => {
    setIsLoadingRoute(true);
    try {
      await startRouteTracking(tripId);
    } finally {
      setIsLoadingRoute(false);
    }
  };

  const handleStopRouteTracking = async () => {
    setIsLoadingRoute(true);
    try {
      const completedRoute = await stopRouteTracking();
      if (completedRoute && onRouteComplete) {
        onRouteComplete(completedRoute);
      }
    } finally {
      setIsLoadingRoute(false);
    }
  };

  const formatDuration = (milliseconds: number): string => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const formatSpeed = (speed: number): string => {
    // Convert m/s to mph
    const mph = speed * 2.237;
    return `${Math.round(mph)} mph`;
  };

  const formatDistance = (distance: number): string => {
    // Convert km to miles
    const miles = distance * 0.621371;
    return `${miles.toFixed(1)} mi`;
  };

  const getPermissionIcon = () => {
    switch (gpsState.permissions) {
      case 'granted':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'denied':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'prompt':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy <= 10) return 'bg-green-500';
    if (accuracy <= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (!isGPSAvailable) {
    return (
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          GPS is not available on this device. GPS tracking requires a device with location services.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Permission Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Satellite className="h-5 w-5" />
            GPS Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getPermissionIcon()}
              <span className="font-medium capitalize">{gpsState.permissions}</span>
            </div>
            
            {gpsState.permissions === 'granted' && gpsState.accuracy && (
              <Badge variant="outline" className="flex items-center gap-1">
                <div className={`w-2 h-2 rounded-full ${getAccuracyColor(gpsState.accuracy)}`} />
                ±{Math.round(gpsState.accuracy)}m
              </Badge>
            )}
          </div>
          
          {gpsState.error && (
            <Alert className="mt-3">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{gpsState.error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="location" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="location">Current Location</TabsTrigger>
          <TabsTrigger value="tracking">Route Tracking</TabsTrigger>
        </TabsList>
        
        <TabsContent value="location" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Current Position
              </CardTitle>
              <CardDescription>
                Get your current GPS coordinates and location accuracy
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={handleGetLocation}
                disabled={isLoadingLocation || gpsState.permissions === 'denied'}
                className="w-full"
              >
                {isLoadingLocation ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600 mr-2" />
                    Getting Location...
                  </>
                ) : (
                  <>
                    <Navigation className="h-4 w-4 mr-2" />
                    Get Current Location
                  </>
                )}
              </Button>
              
              {gpsState.currentPosition && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <p className="text-sm text-muted-foreground">Latitude</p>
                    <p className="font-mono text-sm">{gpsState.currentPosition.latitude.toFixed(6)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Longitude</p>
                    <p className="font-mono text-sm">{gpsState.currentPosition.longitude.toFixed(6)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Accuracy</p>
                    <p className="font-mono text-sm">±{Math.round(gpsState.currentPosition.accuracy)}m</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Speed</p>
                    <p className="font-mono text-sm">
                      {gpsState.currentPosition.speed ? formatSpeed(gpsState.currentPosition.speed) : 'N/A'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="tracking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                Route Tracking
              </CardTitle>
              <CardDescription>
                Track your RV route with continuous GPS monitoring
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!currentRoute ? (
                <Button 
                  onClick={handleStartRouteTracking}
                  disabled={isLoadingRoute || gpsState.permissions === 'denied'}
                  className="w-full"
                >
                  {isLoadingRoute ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600 mr-2" />
                      Starting Tracking...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Start Route Tracking
                    </>
                  )}
                </Button>
              ) : (
                <div className="space-y-4">
                  {/* Route Status */}
                  <div className="flex items-center justify-between">
                    <Badge variant={currentRoute.status === 'active' ? 'default' : 'secondary'}>
                      {currentRoute.status === 'active' ? 'Tracking Active' : 'Tracking Paused'}
                    </Badge>
                    
                    <div className="flex gap-2">
                      {currentRoute.status === 'active' ? (
                        <Button size="sm" variant="outline" onClick={pauseRouteTracking}>
                          <Pause className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={resumeRouteTracking}>
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      
                      <Button size="sm" variant="destructive" onClick={handleStopRouteTracking}>
                        <Square className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  {/* Route Statistics */}
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Duration
                      </p>
                      <p className="font-mono text-sm">
                        {formatDuration(Date.now() - currentRoute.startTime)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Route className="h-3 w-3" />
                        Distance
                      </p>
                      <p className="font-mono text-sm">
                        {formatDistance(currentRoute.totalDistance)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Gauge className="h-3 w-3" />
                        Avg Speed
                      </p>
                      <p className="font-mono text-sm">
                        {currentRoute.averageSpeed > 0 ? formatSpeed(currentRoute.averageSpeed) : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        GPS Points
                      </p>
                      <p className="font-mono text-sm">
                        {currentRoute.positions.length}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}