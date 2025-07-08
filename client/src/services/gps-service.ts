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

export interface RouteRecording {
  id: string;
  tripId: number;
  name: string;
  startTime: number;
  endTime?: number;
  positions: GPSPosition[];
  totalDistance: number;
  maxSpeed: number;
  avgSpeed: number;
  status: 'recording' | 'paused' | 'completed';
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
  downloadProgress: number;
  totalTiles: number;
  downloadedTiles: number;
  status: 'pending' | 'downloading' | 'completed' | 'error';
  downloadedAt?: number;
  size: number; // in MB
}

class GPSService {
  private watchId: number | null = null;
  private currentPosition: GPSPosition | null = null;
  private isTracking = false;
  private currentRecording: RouteRecording | null = null;
  private positionCallbacks: ((position: GPSPosition) => void)[] = [];
  private errorCallbacks: ((error: GeolocationPositionError) => void)[] = [];

  // GPS Position Tracking
  async requestCurrentPosition(): Promise<GPSPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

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
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        }
      );
    });
  }

  startTracking(callback?: (position: GPSPosition) => void) {
    if (!navigator.geolocation) {
      throw new Error('Geolocation not supported');
    }

    if (callback) {
      this.positionCallbacks.push(callback);
    }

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
        this.isTracking = true;

        // Add to current recording if active
        if (this.currentRecording && this.currentRecording.status === 'recording') {
          this.addPositionToRecording(gpsPosition);
        }

        // Notify callbacks
        this.positionCallbacks.forEach(cb => cb(gpsPosition));
      },
      (error) => {
        this.errorCallbacks.forEach(cb => cb(error));
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 1000,
      }
    );
  }

  stopTracking() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    this.positionCallbacks = [];
    this.errorCallbacks = [];
  }

  // Route Recording
  async startRecording(tripId: number, name: string): Promise<RouteRecording> {
    const recording: RouteRecording = {
      id: `route_${Date.now()}`,
      tripId,
      name,
      startTime: Date.now(),
      positions: [],
      totalDistance: 0,
      maxSpeed: 0,
      avgSpeed: 0,
      status: 'recording',
    };

    this.currentRecording = recording;
    await localforage.setItem(`recording_${recording.id}`, recording);
    
    if (!this.isTracking) {
      this.startTracking();
    }

    return recording;
  }

  pauseRecording() {
    if (this.currentRecording) {
      this.currentRecording.status = 'paused';
      this.saveCurrentRecording();
    }
  }

  resumeRecording() {
    if (this.currentRecording) {
      this.currentRecording.status = 'recording';
      this.saveCurrentRecording();
    }
  }

  async stopRecording(): Promise<RouteRecording | null> {
    if (!this.currentRecording) return null;

    this.currentRecording.status = 'completed';
    this.currentRecording.endTime = Date.now();
    
    // Calculate final statistics
    this.calculateRecordingStats();
    
    await this.saveCurrentRecording();
    const completed = this.currentRecording;
    this.currentRecording = null;
    
    return completed;
  }

  private addPositionToRecording(position: GPSPosition) {
    if (!this.currentRecording) return;

    const lastPosition = this.currentRecording.positions[this.currentRecording.positions.length - 1];
    
    // Add position
    this.currentRecording.positions.push(position);
    
    // Calculate distance and speed
    if (lastPosition) {
      const distance = this.calculateDistance(lastPosition, position);
      this.currentRecording.totalDistance += distance;
      
      if (position.speed && position.speed > this.currentRecording.maxSpeed) {
        this.currentRecording.maxSpeed = position.speed;
      }
    }
    
    // Save periodically
    if (this.currentRecording.positions.length % 10 === 0) {
      this.saveCurrentRecording();
    }
  }

  private calculateDistance(pos1: GPSPosition, pos2: GPSPosition): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = pos1.latitude * Math.PI / 180;
    const φ2 = pos2.latitude * Math.PI / 180;
    const Δφ = (pos2.latitude - pos1.latitude) * Math.PI / 180;
    const Δλ = (pos2.longitude - pos1.longitude) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  }

  private calculateRecordingStats() {
    if (!this.currentRecording || this.currentRecording.positions.length === 0) return;

    const positions = this.currentRecording.positions;
    const duration = (this.currentRecording.endTime || Date.now()) - this.currentRecording.startTime;
    
    // Calculate average speed
    if (duration > 0) {
      this.currentRecording.avgSpeed = (this.currentRecording.totalDistance / 1000) / (duration / 3600000); // km/h
    }
  }

  private async saveCurrentRecording() {
    if (this.currentRecording) {
      await localforage.setItem(`recording_${this.currentRecording.id}`, this.currentRecording);
    }
  }

  async getRecordings(): Promise<RouteRecording[]> {
    const recordings: RouteRecording[] = [];
    
    await localforage.iterate((value: any, key: string) => {
      if (key.startsWith('recording_')) {
        recordings.push(value as RouteRecording);
      }
    });
    
    return recordings.sort((a, b) => b.startTime - a.startTime);
  }

  async deleteRecording(recordingId: string): Promise<void> {
    await localforage.removeItem(`recording_${recordingId}`);
  }

  // Offline Maps
  async downloadMapRegion(region: OfflineMapRegion): Promise<void> {
    const tileUrlTemplate = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    
    region.status = 'downloading';
    region.downloadProgress = 0;
    region.downloadedTiles = 0;
    
    await localforage.setItem(`map_region_${region.id}`, region);
    
    const tiles = this.generateTileList(region);
    region.totalTiles = tiles.length;
    
    let downloadedCount = 0;
    
    for (const tile of tiles) {
      try {
        const response = await fetch(tileUrlTemplate
          .replace('{z}', tile.z.toString())
          .replace('{x}', tile.x.toString())
          .replace('{y}', tile.y.toString()));
        
        if (response.ok) {
          const blob = await response.blob();
          const tileKey = `tile_${region.id}_${tile.z}_${tile.x}_${tile.y}`;
          await localforage.setItem(tileKey, blob);
          
          downloadedCount++;
          region.downloadedTiles = downloadedCount;
          region.downloadProgress = (downloadedCount / tiles.length) * 100;
          
          // Update progress periodically
          if (downloadedCount % 10 === 0) {
            await localforage.setItem(`map_region_${region.id}`, region);
          }
        }
      } catch (error) {
        console.error(`Failed to download tile ${tile.z}/${tile.x}/${tile.y}:`, error);
      }
    }
    
    region.status = 'completed';
    region.downloadProgress = 100;
    region.downloadedAt = Date.now();
    region.size = Math.round((downloadedCount * 15) / 1024); // Estimate ~15KB per tile
    
    await localforage.setItem(`map_region_${region.id}`, region);
  }

  private generateTileList(region: OfflineMapRegion): Array<{x: number, y: number, z: number}> {
    const tiles: Array<{x: number, y: number, z: number}> = [];
    
    for (let z = region.minZoom; z <= region.maxZoom; z++) {
      const minX = this.lonToTileX(region.bounds.west, z);
      const maxX = this.lonToTileX(region.bounds.east, z);
      const minY = this.latToTileY(region.bounds.north, z);
      const maxY = this.latToTileY(region.bounds.south, z);
      
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          tiles.push({x, y, z});
        }
      }
    }
    
    return tiles;
  }

  private lonToTileX(lon: number, zoom: number): number {
    return Math.floor((lon + 180) / 360 * Math.pow(2, zoom));
  }

  private latToTileY(lat: number, zoom: number): number {
    return Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * Math.pow(2, zoom));
  }

  async getOfflineRegions(): Promise<OfflineMapRegion[]> {
    const regions: OfflineMapRegion[] = [];
    
    await localforage.iterate((value: any, key: string) => {
      if (key.startsWith('map_region_')) {
        regions.push(value as OfflineMapRegion);
      }
    });
    
    return regions;
  }

  async deleteOfflineRegion(regionId: string): Promise<void> {
    // Delete region metadata
    await localforage.removeItem(`map_region_${regionId}`);
    
    // Delete all tiles for this region
    await localforage.iterate((value: any, key: string) => {
      if (key.startsWith(`tile_${regionId}_`)) {
        localforage.removeItem(key);
      }
    });
  }

  async getOfflineTile(regionId: string, z: number, x: number, y: number): Promise<Blob | null> {
    const tileKey = `tile_${regionId}_${z}_${x}_${y}`;
    return await localforage.getItem(tileKey);
  }

  // Utility methods
  getCurrentPosition(): GPSPosition | null {
    return this.currentPosition;
  }

  isCurrentlyTracking(): boolean {
    return this.isTracking;
  }

  getCurrentRecording(): RouteRecording | null {
    return this.currentRecording;
  }

  onPositionUpdate(callback: (position: GPSPosition) => void) {
    this.positionCallbacks.push(callback);
  }

  onError(callback: (error: GeolocationPositionError) => void) {
    this.errorCallbacks.push(callback);
  }
}

export const gpsService = new GPSService();