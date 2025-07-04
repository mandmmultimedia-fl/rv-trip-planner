import localforage from 'localforage';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  speed?: number;
  heading?: number;
  altitude?: number;
}

export interface GPSTrackingOptions {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
}

export interface RouteTracking {
  id: string;
  startTime: number;
  endTime?: number;
  positions: GPSPosition[];
  totalDistance: number;
  averageSpeed: number;
  status: 'active' | 'paused' | 'completed';
}

export interface OfflineMapTile {
  x: number;
  y: number;
  z: number;
  url: string;
  data?: Blob;
  timestamp: number;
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
  minZoom: number;
  maxZoom: number;
  tiles: OfflineMapTile[];
  downloadProgress: number;
  lastUpdated: number;
}

class GPSService {
  private watchId: number | null = null;
  private currentPosition: GPSPosition | null = null;
  private tracking: RouteTracking | null = null;
  private listeners: ((position: GPSPosition) => void)[] = [];
  private offlineMapStorage: LocalForage;
  private trackingStorage: LocalForage;

  constructor() {
    this.offlineMapStorage = localforage.createInstance({
      name: 'RVTripPlanner',
      storeName: 'offlineMaps'
    });
    
    this.trackingStorage = localforage.createInstance({
      name: 'RVTripPlanner',
      storeName: 'gpsTracking'
    });
  }

  /**
   * Check if GPS is available on the device
   */
  isGPSAvailable(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Request GPS permission and get current position
   */
  async getCurrentPosition(options: Partial<GPSTrackingOptions> = {}): Promise<GPSPosition> {
    if (!this.isGPSAvailable()) {
      throw new Error('GPS is not available on this device');
    }

    const defaultOptions: GPSTrackingOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
      ...options
    };

    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const gpsPosition: GPSPosition = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
            speed: position.coords.speed || undefined,
            heading: position.coords.heading || undefined,
            altitude: position.coords.altitude || undefined
          };
          
          this.currentPosition = gpsPosition;
          resolve(gpsPosition);
        },
        (error) => {
          reject(this.handleGPSError(error));
        },
        defaultOptions
      );
    });
  }

  /**
   * Start continuous GPS tracking
   */
  async startTracking(options: Partial<GPSTrackingOptions> = {}): Promise<void> {
    if (!this.isGPSAvailable()) {
      throw new Error('GPS is not available on this device');
    }

    const defaultOptions: GPSTrackingOptions = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 5000,
      ...options
    };

    this.stopTracking(); // Stop any existing tracking

    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const gpsPosition: GPSPosition = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
          speed: position.coords.speed || undefined,
          heading: position.coords.heading || undefined,
          altitude: position.coords.altitude || undefined
        };

        this.currentPosition = gpsPosition;
        this.updateRouteTracking(gpsPosition);
        this.notifyListeners(gpsPosition);
      },
      (error) => {
        console.error('GPS tracking error:', this.handleGPSError(error));
      },
      defaultOptions
    );
  }

  /**
   * Stop GPS tracking
   */
  stopTracking(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  /**
   * Subscribe to GPS position updates
   */
  onPositionUpdate(callback: (position: GPSPosition) => void): () => void {
    this.listeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Get current GPS position
   */
  getCurrentGPSPosition(): GPSPosition | null {
    return this.currentPosition;
  }

  /**
   * Start route tracking for a trip
   */
  async startRouteTracking(tripId: string): Promise<void> {
    this.tracking = {
      id: tripId,
      startTime: Date.now(),
      positions: [],
      totalDistance: 0,
      averageSpeed: 0,
      status: 'active'
    };

    await this.trackingStorage.setItem(`route_${tripId}`, this.tracking);
    await this.startTracking();
  }

  /**
   * Pause route tracking
   */
  async pauseRouteTracking(): Promise<void> {
    if (this.tracking) {
      this.tracking.status = 'paused';
      await this.trackingStorage.setItem(`route_${this.tracking.id}`, this.tracking);
    }
  }

  /**
   * Resume route tracking
   */
  async resumeRouteTracking(): Promise<void> {
    if (this.tracking) {
      this.tracking.status = 'active';
      await this.trackingStorage.setItem(`route_${this.tracking.id}`, this.tracking);
    }
  }

  /**
   * Stop route tracking
   */
  async stopRouteTracking(): Promise<RouteTracking | null> {
    if (this.tracking) {
      this.tracking.status = 'completed';
      this.tracking.endTime = Date.now();
      
      // Calculate final statistics
      this.calculateRouteStats();
      
      await this.trackingStorage.setItem(`route_${this.tracking.id}`, this.tracking);
      const completedRoute = this.tracking;
      this.tracking = null;
      
      this.stopTracking();
      return completedRoute;
    }
    return null;
  }

  /**
   * Get current route tracking data
   */
  getCurrentRouteTracking(): RouteTracking | null {
    return this.tracking;
  }

  /**
   * Get saved route tracking data
   */
  async getSavedRouteTracking(tripId: string): Promise<RouteTracking | null> {
    try {
      return await this.trackingStorage.getItem(`route_${tripId}`);
    } catch (error) {
      console.error('Error loading route tracking:', error);
      return null;
    }
  }

  /**
   * Download offline map tiles for a specific region
   */
  async downloadOfflineMap(region: Omit<OfflineMapRegion, 'tiles' | 'downloadProgress' | 'lastUpdated'>): Promise<void> {
    const tiles: OfflineMapTile[] = [];
    let downloadedCount = 0;
    
    // Calculate total tiles needed
    const totalTiles = this.calculateTileCount(region.bounds, region.minZoom, region.maxZoom);
    
    // Create region with initial data
    const offlineRegion: OfflineMapRegion = {
      ...region,
      tiles: [],
      downloadProgress: 0,
      lastUpdated: Date.now()
    };

    try {
      // Generate tile URLs and download
      for (let zoom = region.minZoom; zoom <= region.maxZoom; zoom++) {
        const tileBounds = this.getTileBounds(region.bounds, zoom);
        
        for (let x = tileBounds.minX; x <= tileBounds.maxX; x++) {
          for (let y = tileBounds.minY; y <= tileBounds.maxY; y++) {
            const tileUrl = this.getTileUrl(x, y, zoom);
            
            try {
              const response = await fetch(tileUrl);
              if (response.ok) {
                const blob = await response.blob();
                const tile: OfflineMapTile = {
                  x,
                  y,
                  z: zoom,
                  url: tileUrl,
                  data: blob,
                  timestamp: Date.now()
                };
                
                tiles.push(tile);
                downloadedCount++;
                
                // Update progress
                offlineRegion.downloadProgress = (downloadedCount / totalTiles) * 100;
                await this.offlineMapStorage.setItem(`region_${region.id}`, offlineRegion);
              }
            } catch (error) {
              console.error(`Failed to download tile ${x},${y},${zoom}:`, error);
            }
          }
        }
      }
      
      // Save final region data
      offlineRegion.tiles = tiles;
      offlineRegion.downloadProgress = 100;
      await this.offlineMapStorage.setItem(`region_${region.id}`, offlineRegion);
      
    } catch (error) {
      console.error('Error downloading offline map:', error);
      throw error;
    }
  }

  /**
   * Get offline map regions
   */
  async getOfflineMapRegions(): Promise<OfflineMapRegion[]> {
    const regions: OfflineMapRegion[] = [];
    
    try {
      await this.offlineMapStorage.iterate((value: OfflineMapRegion, key: string) => {
        if (key.startsWith('region_')) {
          regions.push(value);
        }
      });
    } catch (error) {
      console.error('Error loading offline map regions:', error);
    }
    
    return regions;
  }

  /**
   * Delete offline map region
   */
  async deleteOfflineMapRegion(regionId: string): Promise<void> {
    try {
      await this.offlineMapStorage.removeItem(`region_${regionId}`);
    } catch (error) {
      console.error('Error deleting offline map region:', error);
      throw error;
    }
  }

  /**
   * Get offline map tile if available
   */
  async getOfflineTile(x: number, y: number, z: number): Promise<string | null> {
    try {
      const regions = await this.getOfflineMapRegions();
      
      for (const region of regions) {
        const tile = region.tiles.find(t => t.x === x && t.y === y && t.z === z);
        if (tile && tile.data) {
          return URL.createObjectURL(tile.data);
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error getting offline tile:', error);
      return null;
    }
  }

  /**
   * Calculate distance between two GPS positions
   */
  calculateDistance(pos1: GPSPosition, pos2: GPSPosition): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(pos2.latitude - pos1.latitude);
    const dLon = this.toRadians(pos2.longitude - pos1.longitude);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(pos1.latitude)) * Math.cos(this.toRadians(pos2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in kilometers
  }

  private updateRouteTracking(position: GPSPosition): void {
    if (!this.tracking || this.tracking.status !== 'active') {
      return;
    }

    this.tracking.positions.push(position);
    
    // Calculate distance if we have a previous position
    if (this.tracking.positions.length > 1) {
      const lastPos = this.tracking.positions[this.tracking.positions.length - 2];
      const distance = this.calculateDistance(lastPos, position);
      this.tracking.totalDistance += distance;
    }
    
    // Calculate average speed
    if (this.tracking.positions.length > 1) {
      const timeElapsed = (Date.now() - this.tracking.startTime) / 1000 / 3600; // hours
      this.tracking.averageSpeed = this.tracking.totalDistance / timeElapsed;
    }
    
    // Save to storage
    this.trackingStorage.setItem(`route_${this.tracking.id}`, this.tracking);
  }

  private calculateRouteStats(): void {
    if (!this.tracking) return;
    
    const positions = this.tracking.positions;
    if (positions.length < 2) return;
    
    let totalDistance = 0;
    for (let i = 1; i < positions.length; i++) {
      totalDistance += this.calculateDistance(positions[i-1], positions[i]);
    }
    
    this.tracking.totalDistance = totalDistance;
    
    const timeElapsed = (this.tracking.endTime! - this.tracking.startTime) / 1000 / 3600; // hours
    this.tracking.averageSpeed = totalDistance / timeElapsed;
  }

  private notifyListeners(position: GPSPosition): void {
    this.listeners.forEach(listener => {
      try {
        listener(position);
      } catch (error) {
        console.error('Error in GPS listener:', error);
      }
    });
  }

  private handleGPSError(error: GeolocationPositionError): Error {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return new Error('GPS access denied by user');
      case error.POSITION_UNAVAILABLE:
        return new Error('GPS position unavailable');
      case error.TIMEOUT:
        return new Error('GPS request timed out');
      default:
        return new Error('Unknown GPS error');
    }
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private getTileUrl(x: number, y: number, z: number): string {
    // Using OpenStreetMap tile server
    return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  }

  private calculateTileCount(bounds: OfflineMapRegion['bounds'], minZoom: number, maxZoom: number): number {
    let count = 0;
    
    for (let zoom = minZoom; zoom <= maxZoom; zoom++) {
      const tileBounds = this.getTileBounds(bounds, zoom);
      const width = tileBounds.maxX - tileBounds.minX + 1;
      const height = tileBounds.maxY - tileBounds.minY + 1;
      count += width * height;
    }
    
    return count;
  }

  private getTileBounds(bounds: OfflineMapRegion['bounds'], zoom: number) {
    const minX = Math.floor(this.lon2tile(bounds.west, zoom));
    const maxX = Math.floor(this.lon2tile(bounds.east, zoom));
    const minY = Math.floor(this.lat2tile(bounds.north, zoom));
    const maxY = Math.floor(this.lat2tile(bounds.south, zoom));
    
    return { minX, maxX, minY, maxY };
  }

  private lon2tile(lon: number, zoom: number): number {
    return (lon + 180) / 360 * Math.pow(2, zoom);
  }

  private lat2tile(lat: number, zoom: number): number {
    return (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom);
  }
}

// Create singleton instance
export const gpsService = new GPSService();