import { toast } from '@/hooks/use-toast';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  speed?: number;
  heading?: number;
  altitude?: number;
}

export interface GPSTrackingData {
  id: string;
  tripId: string;
  name: string;
  startTime: number;
  endTime?: number;
  positions: GPSPosition[];
  totalDistance: number;
  totalDuration: number;
  maxSpeed: number;
  averageSpeed: number;
  isActive: boolean;
}

export interface OfflineMapRegion {
  id: string;
  name: string;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  zoomLevels: number[];
  downloadedTiles: number;
  totalTiles: number;
  downloadProgress: number;
  isDownloaded: boolean;
  size: number; // in MB
}

class GPSService {
  private watchId: number | null = null;
  private currentPosition: GPSPosition | null = null;
  private tracking: GPSTrackingData | null = null;
  private trackingInterval: NodeJS.Timeout | null = null;
  private onPositionUpdate: ((position: GPSPosition) => void) | null = null;
  private onTrackingUpdate: ((tracking: GPSTrackingData) => void) | null = null;

  // Check if geolocation is available
  isGPSAvailable(): boolean {
    return 'geolocation' in navigator;
  }

  // Get current position
  async getCurrentPosition(): Promise<GPSPosition> {
    if (!this.isGPSAvailable()) {
      throw new Error('GPS is not available on this device');
    }

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const gpsPosition: GPSPosition = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: Date.now(),
            speed: position.coords.speed || undefined,
            heading: position.coords.heading || undefined,
            altitude: position.coords.altitude || undefined,
          };
          
          this.currentPosition = gpsPosition;
          resolve(gpsPosition);
        },
        (error) => {
          let errorMessage = 'Location access denied';
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Please allow location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out.';
              break;
          }
          
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  }

  // Start real-time GPS tracking
  startPositionTracking(callback: (position: GPSPosition) => void): void {
    if (!this.isGPSAvailable()) {
      throw new Error('GPS is not available on this device');
    }

    this.onPositionUpdate = callback;

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const gpsPosition: GPSPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now(),
          speed: position.coords.speed || undefined,
          heading: position.coords.heading || undefined,
          altitude: position.coords.altitude || undefined,
        };
        
        this.currentPosition = gpsPosition;
        this.onPositionUpdate?.(gpsPosition);
      },
      (error) => {
        console.error('GPS tracking error:', error);
        toast({
          title: 'GPS Tracking Error',
          description: 'Unable to track your location. Please check your location settings.',
          variant: 'destructive',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );
  }

  // Stop position tracking
  stopPositionTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.onPositionUpdate = null;
  }

  // Start route tracking
  startRouteTracking(tripId: string, routeName: string): GPSTrackingData {
    if (this.tracking?.isActive) {
      throw new Error('Route tracking is already active');
    }

    const tracking: GPSTrackingData = {
      id: `track_${Date.now()}`,
      tripId,
      name: routeName,
      startTime: Date.now(),
      positions: [],
      totalDistance: 0,
      totalDuration: 0,
      maxSpeed: 0,
      averageSpeed: 0,
      isActive: true,
    };

    this.tracking = tracking;
    this.onTrackingUpdate?.(tracking);

    // Start position tracking for route recording
    this.startPositionTracking((position) => {
      if (this.tracking?.isActive) {
        this.addTrackingPosition(position);
      }
    });

    // Update tracking stats every 5 seconds
    this.trackingInterval = setInterval(() => {
      if (this.tracking?.isActive) {
        this.updateTrackingStats();
      }
    }, 5000);

    toast({
      title: 'Route Tracking Started',
      description: `Now tracking "${routeName}" for your RV trip`,
    });

    return tracking;
  }

  // Stop route tracking
  stopRouteTracking(): GPSTrackingData | null {
    if (!this.tracking?.isActive) {
      return null;
    }

    this.tracking.isActive = false;
    this.tracking.endTime = Date.now();
    this.tracking.totalDuration = this.tracking.endTime - this.tracking.startTime;

    this.stopPositionTracking();

    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }

    this.updateTrackingStats();

    const completedTracking = { ...this.tracking };
    
    // Save to localStorage
    this.saveTrackingData(completedTracking);

    toast({
      title: 'Route Tracking Completed',
      description: `Tracked ${(completedTracking.totalDistance / 1000).toFixed(1)} km in ${Math.round(completedTracking.totalDuration / 60000)} minutes`,
    });

    return completedTracking;
  }

  // Add position to current tracking
  private addTrackingPosition(position: GPSPosition): void {
    if (!this.tracking?.isActive) return;

    this.tracking.positions.push(position);

    // Calculate distance from last position
    if (this.tracking.positions.length > 1) {
      const lastPosition = this.tracking.positions[this.tracking.positions.length - 2];
      const distance = this.calculateDistance(
        lastPosition.latitude,
        lastPosition.longitude,
        position.latitude,
        position.longitude
      );
      this.tracking.totalDistance += distance;
    }

    // Update max speed
    if (position.speed && position.speed > this.tracking.maxSpeed) {
      this.tracking.maxSpeed = position.speed;
    }

    this.onTrackingUpdate?.(this.tracking);
  }

  // Update tracking statistics
  private updateTrackingStats(): void {
    if (!this.tracking?.isActive) return;

    const currentTime = Date.now();
    const duration = currentTime - this.tracking.startTime;
    
    this.tracking.totalDuration = duration;
    
    // Calculate average speed
    if (duration > 0) {
      this.tracking.averageSpeed = this.tracking.totalDistance / (duration / 1000); // m/s
    }

    this.onTrackingUpdate?.(this.tracking);
  }

  // Calculate distance between two points (Haversine formula)
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000; // Earth's radius in meters
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Save tracking data to localStorage
  private saveTrackingData(tracking: GPSTrackingData): void {
    try {
      const saved = localStorage.getItem('gps_tracking_data');
      const trackingData = saved ? JSON.parse(saved) : [];
      trackingData.push(tracking);
      localStorage.setItem('gps_tracking_data', JSON.stringify(trackingData));
    } catch (error) {
      console.error('Failed to save tracking data:', error);
    }
  }

  // Get saved tracking data
  getSavedTrackingData(): GPSTrackingData[] {
    try {
      const saved = localStorage.getItem('gps_tracking_data');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Failed to load tracking data:', error);
      return [];
    }
  }

  // Set tracking update callback
  setTrackingUpdateCallback(callback: (tracking: GPSTrackingData) => void): void {
    this.onTrackingUpdate = callback;
  }

  // Get current tracking
  getCurrentTracking(): GPSTrackingData | null {
    return this.tracking;
  }

  // Get current position
  getCurrentGPSPosition(): GPSPosition | null {
    return this.currentPosition;
  }

  // Format coordinates for display
  formatCoordinates(lat: number, lon: number): string {
    const latDir = lat >= 0 ? 'N' : 'S';
    const lonDir = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(6)}°${latDir}, ${Math.abs(lon).toFixed(6)}°${lonDir}`;
  }

  // Format speed for display
  formatSpeed(speedMs: number): string {
    const speedKmh = speedMs * 3.6;
    const speedMph = speedMs * 2.237;
    return `${speedKmh.toFixed(1)} km/h (${speedMph.toFixed(1)} mph)`;
  }

  // Format distance for display
  formatDistance(meters: number): string {
    if (meters < 1000) {
      return `${meters.toFixed(0)} m`;
    } else {
      const km = meters / 1000;
      const miles = meters / 1609.34;
      return `${km.toFixed(1)} km (${miles.toFixed(1)} mi)`;
    }
  }

  // Format duration for display
  formatDuration(milliseconds: number): string {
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
  }
}

export const gpsService = new GPSService();