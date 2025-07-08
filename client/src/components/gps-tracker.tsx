import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { 
  Play, 
  Pause, 
  Square, 
  MapPin, 
  Clock, 
  Gauge, 
  Navigation,
  AlertCircle,
  CheckCircle,
  Trash2,
  Download
} from 'lucide-react';
import { gpsService, type GPSPosition, type RouteRecording } from '@/services/gps-service';

interface GPSTrackerProps {
  tripId: number;
  onPositionUpdate?: (position: GPSPosition) => void;
}

export default function GPSTracker({ tripId, onPositionUpdate }: GPSTrackerProps) {
  const [currentPosition, setCurrentPosition] = useState<GPSPosition | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [currentRecording, setCurrentRecording] = useState<RouteRecording | null>(null);
  const [recordings, setRecordings] = useState<RouteRecording[]>([]);
  const [recordingName, setRecordingName] = useState('');
  const [gpsStatus, setGpsStatus] = useState<'unknown' | 'denied' | 'granted' | 'error'>('unknown');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  // Check GPS permission and load recordings on mount
  useEffect(() => {
    checkGPSPermission();
    loadRecordings();
    
    // Set up position update callbacks
    gpsService.onPositionUpdate(handlePositionUpdate);
    gpsService.onError(handleGPSError);
    
    return () => {
      gpsService.stopTracking();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Update recording display every second
  useEffect(() => {
    if (currentRecording && currentRecording.status === 'recording') {
      intervalRef.current = setInterval(() => {
        setCurrentRecording(prev => prev ? {...prev} : null);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [currentRecording?.status]);

  const checkGPSPermission = async () => {
    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      setGpsStatus(permission.state);
      
      permission.onchange = () => {
        setGpsStatus(permission.state);
      };
    } catch (err) {
      setGpsStatus('error');
    }
  };

  const loadRecordings = async () => {
    try {
      const allRecordings = await gpsService.getRecordings();
      setRecordings(allRecordings.filter(r => r.tripId === tripId));
    } catch (err) {
      console.error('Failed to load recordings:', err);
    }
  };

  const handlePositionUpdate = (position: GPSPosition) => {
    setCurrentPosition(position);
    setLastUpdate(new Date());
    setError(null);
    
    if (onPositionUpdate) {
      onPositionUpdate(position);
    }
  };

  const handleGPSError = (error: GeolocationPositionError) => {
    let errorMessage = 'GPS error occurred';
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = 'GPS permission denied';
        setGpsStatus('denied');
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = 'GPS position unavailable';
        break;
      case error.TIMEOUT:
        errorMessage = 'GPS timeout';
        break;
    }
    
    setError(errorMessage);
    toast({
      title: "GPS Error",
      description: errorMessage,
      variant: "destructive",
    });
  };

  const getCurrentPosition = async () => {
    try {
      setError(null);
      const position = await gpsService.requestCurrentPosition();
      handlePositionUpdate(position);
      
      toast({
        title: "GPS Location Found",
        description: `Accuracy: ${Math.round(position.accuracy)}m`,
        variant: "default",
      });
    } catch (err) {
      handleGPSError(err as GeolocationPositionError);
    }
  };

  const startTracking = async () => {
    try {
      setError(null);
      gpsService.startTracking();
      setIsTracking(true);
      
      toast({
        title: "GPS Tracking Started",
        description: "Now tracking your location",
        variant: "default",
      });
    } catch (err) {
      handleGPSError(err as GeolocationPositionError);
    }
  };

  const stopTracking = () => {
    gpsService.stopTracking();
    setIsTracking(false);
    
    toast({
      title: "GPS Tracking Stopped",
      description: "Location tracking has been stopped",
      variant: "default",
    });
  };

  const startRecording = async () => {
    if (!recordingName.trim()) {
      toast({
        title: "Recording Name Required",
        description: "Please enter a name for your route recording",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const recording = await gpsService.startRecording(tripId, recordingName);
      setCurrentRecording(recording);
      setRecordingName('');
      
      toast({
        title: "Route Recording Started",
        description: `Recording "${recording.name}"`,
        variant: "default",
      });
    } catch (err) {
      toast({
        title: "Recording Failed",
        description: "Failed to start route recording",
        variant: "destructive",
      });
    }
  };

  const pauseRecording = () => {
    gpsService.pauseRecording();
    setCurrentRecording(prev => prev ? {...prev, status: 'paused'} : null);
  };

  const resumeRecording = () => {
    gpsService.resumeRecording();
    setCurrentRecording(prev => prev ? {...prev, status: 'recording'} : null);
  };

  const stopRecording = async () => {
    try {
      const completed = await gpsService.stopRecording();
      setCurrentRecording(null);
      
      if (completed) {
        await loadRecordings();
        toast({
          title: "Recording Completed",
          description: `"${completed.name}" saved successfully`,
          variant: "default",
        });
      }
    } catch (err) {
      toast({
        title: "Recording Error",
        description: "Failed to stop recording",
        variant: "destructive",
      });
    }
  };

  const deleteRecording = async (recordingId: string) => {
    try {
      await gpsService.deleteRecording(recordingId);
      await loadRecordings();
      
      toast({
        title: "Recording Deleted",
        description: "Route recording has been deleted",
        variant: "default",
      });
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete recording",
        variant: "destructive",
      });
    }
  };

  const exportRecording = (recording: RouteRecording) => {
    const gpxData = generateGPX(recording);
    const blob = new Blob([gpxData], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recording.name}.gpx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateGPX = (recording: RouteRecording): string => {
    const tracks = recording.positions.map(pos => 
      `<trkpt lat="${pos.latitude}" lon="${pos.longitude}">
        <time>${new Date(pos.timestamp).toISOString()}</time>
        ${pos.altitude ? `<ele>${pos.altitude}</ele>` : ''}
      </trkpt>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="RV Trip Planner">
  <trk>
    <name>${recording.name}</name>
    <trkseg>
      ${tracks}
    </trkseg>
  </trk>
</gpx>`;
  };

  const formatDuration = (startTime: number, endTime?: number) => {
    const duration = (endTime || Date.now()) - startTime;
    const hours = Math.floor(duration / 3600000);
    const minutes = Math.floor((duration % 3600000) / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const formatDistance = (meters: number) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    } else {
      return `${(meters / 1000).toFixed(1)}km`;
    }
  };

  const formatSpeed = (metersPerSecond: number) => {
    const kmh = metersPerSecond * 3.6;
    return `${Math.round(kmh)} km/h`;
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy <= 5) return 'bg-green-500';
    if (accuracy <= 10) return 'bg-yellow-500';
    if (accuracy <= 20) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getAccuracyText = (accuracy: number) => {
    if (accuracy <= 5) return 'Excellent';
    if (accuracy <= 10) return 'Good';
    if (accuracy <= 20) return 'Fair';
    return 'Poor';
  };

  return (
    <div className="space-y-6">
      {/* GPS Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" />
            GPS Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Permission:</span>
                <Badge variant={gpsStatus === 'granted' ? 'default' : 'destructive'}>
                  {gpsStatus === 'granted' ? 'Granted' : 
                   gpsStatus === 'denied' ? 'Denied' : 
                   gpsStatus === 'error' ? 'Error' : 'Unknown'}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Tracking:</span>
                <Badge variant={isTracking ? 'default' : 'outline'}>
                  {isTracking ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
            
            <div className="space-y-2">
              {currentPosition && (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Accuracy:</span>
                    <div className="flex items-center gap-1">
                      <div className={`w-2 h-2 rounded-full ${getAccuracyColor(currentPosition.accuracy)}`} />
                      <span className="text-sm">{Math.round(currentPosition.accuracy)}m ({getAccuracyText(currentPosition.accuracy)})</span>
                    </div>
                  </div>
                  
                  {lastUpdate && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">Last Update:</span>
                      <span className="text-sm text-muted-foreground">
                        {lastUpdate.toLocaleTimeString()}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            </div>
          )}
          
          <div className="mt-4 flex gap-2">
            <Button onClick={getCurrentPosition} size="sm">
              <MapPin className="h-4 w-4 mr-2" />
              Get Current Location
            </Button>
            
            {!isTracking ? (
              <Button onClick={startTracking} size="sm">
                <Play className="h-4 w-4 mr-2" />
                Start Tracking
              </Button>
            ) : (
              <Button onClick={stopTracking} variant="outline" size="sm">
                <Square className="h-4 w-4 mr-2" />
                Stop Tracking
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Current Position */}
      {currentPosition && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Current Position
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm font-medium">Coordinates</div>
                <div className="font-mono text-sm text-muted-foreground">
                  {currentPosition.latitude.toFixed(6)}, {currentPosition.longitude.toFixed(6)}
                </div>
              </div>
              
              {currentPosition.speed && (
                <div>
                  <div className="text-sm font-medium">Speed</div>
                  <div className="flex items-center gap-1">
                    <Gauge className="h-4 w-4" />
                    <span className="text-sm">{formatSpeed(currentPosition.speed)}</span>
                  </div>
                </div>
              )}
              
              {currentPosition.altitude && (
                <div>
                  <div className="text-sm font-medium">Altitude</div>
                  <div className="text-sm">{Math.round(currentPosition.altitude)}m</div>
                </div>
              )}
              
              {currentPosition.heading && (
                <div>
                  <div className="text-sm font-medium">Heading</div>
                  <div className="text-sm">{Math.round(currentPosition.heading)}°</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Route Recording */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Route Recording
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!currentRecording ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recording-name">Recording Name</Label>
                <Input
                  id="recording-name"
                  value={recordingName}
                  onChange={(e) => setRecordingName(e.target.value)}
                  placeholder="Enter route name..."
                />
              </div>
              
              <Button onClick={startRecording} disabled={!recordingName.trim()}>
                <Play className="h-4 w-4 mr-2" />
                Start Recording
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{currentRecording.name}</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDuration(currentRecording.startTime)}
                  </div>
                </div>
                <Badge variant={currentRecording.status === 'recording' ? 'default' : 'outline'}>
                  {currentRecording.status === 'recording' ? 'Recording' : 'Paused'}
                </Badge>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="font-medium">Distance</div>
                  <div>{formatDistance(currentRecording.totalDistance)}</div>
                </div>
                <div>
                  <div className="font-medium">Points</div>
                  <div>{currentRecording.positions.length}</div>
                </div>
                <div>
                  <div className="font-medium">Max Speed</div>
                  <div>{formatSpeed(currentRecording.maxSpeed)}</div>
                </div>
              </div>
              
              <div className="flex gap-2">
                {currentRecording.status === 'recording' ? (
                  <Button onClick={pauseRecording} variant="outline" size="sm">
                    <Pause className="h-4 w-4 mr-2" />
                    Pause
                  </Button>
                ) : (
                  <Button onClick={resumeRecording} size="sm">
                    <Play className="h-4 w-4 mr-2" />
                    Resume
                  </Button>
                )}
                
                <Button onClick={stopRecording} variant="destructive" size="sm">
                  <Square className="h-4 w-4 mr-2" />
                  Stop & Save
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recorded Routes */}
      {recordings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recorded Routes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recordings.map((recording) => (
                <div key={recording.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{recording.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(recording.startTime).toLocaleDateString()} • {
                          formatDuration(recording.startTime, recording.endTime)
                        }
                      </div>
                    </div>
                    <Badge variant={recording.status === 'completed' ? 'default' : 'outline'}>
                      {recording.status}
                    </Badge>
                  </div>
                  
                  <div className="mt-2 grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <div className="font-medium">Distance</div>
                      <div>{formatDistance(recording.totalDistance)}</div>
                    </div>
                    <div>
                      <div className="font-medium">Avg Speed</div>
                      <div>{formatSpeed(recording.avgSpeed / 3.6)}</div>
                    </div>
                    <div>
                      <div className="font-medium">Points</div>
                      <div>{recording.positions.length}</div>
                    </div>
                  </div>
                  
                  <div className="mt-2 flex gap-2">
                    <Button
                      onClick={() => exportRecording(recording)}
                      variant="outline"
                      size="sm"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export GPX
                    </Button>
                    
                    <Button
                      onClick={() => deleteRecording(recording.id)}
                      variant="destructive"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}