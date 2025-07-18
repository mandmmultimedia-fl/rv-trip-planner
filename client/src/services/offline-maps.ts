import localforage from 'localforage';
import { toast } from '@/hooks/use-toast';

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
  downloadDate: number;
}

export interface MapTile {
  url: string;
  z: number;
  x: number;
  y: number;
  blob: Blob;
}

class OfflineMapsService {
  private tileStorage: LocalForage;
  private regionStorage: LocalForage;
  private downloadQueue: Map<string, AbortController> = new Map();

  constructor() {
    this.tileStorage = localforage.createInstance({
      name: 'OfflineMaps',
      storeName: 'tiles',
    });

    this.regionStorage = localforage.createInstance({
      name: 'OfflineMaps',
      storeName: 'regions',
    });
  }

  // Calculate tile coordinates for a given lat/lng and zoom level
  private getTileCoordinates(lat: number, lng: number, zoom: number): { x: number; y: number } {
    const latRad = lat * (Math.PI / 180);
    const n = Math.pow(2, zoom);
    const x = Math.floor((lng + 180) / 360 * n);
    const y = Math.floor((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2 * n);
    return { x, y };
  }

  // Get all tiles needed for a region
  private getTilesForRegion(region: OfflineMapRegion): Array<{ z: number; x: number; y: number }> {
    const tiles: Array<{ z: number; x: number; y: number }> = [];
    
    for (const zoom of region.zoomLevels) {
      const topLeft = this.getTileCoordinates(region.bounds.north, region.bounds.west, zoom);
      const bottomRight = this.getTileCoordinates(region.bounds.south, region.bounds.east, zoom);
      
      for (let x = topLeft.x; x <= bottomRight.x; x++) {
        for (let y = topLeft.y; y <= bottomRight.y; y++) {
          tiles.push({ z: zoom, x, y });
        }
      }
    }
    
    return tiles;
  }

  // Generate tile URL (using OpenStreetMap tiles)
  private getTileUrl(z: number, x: number, y: number): string {
    const servers = ['a', 'b', 'c'];
    const server = servers[Math.floor(Math.random() * servers.length)];
    return `https://${server}.tile.openstreetmap.org/${z}/${x}/${y}.png`;
  }

  // Download a single tile
  private async downloadTile(z: number, x: number, y: number, signal: AbortSignal): Promise<MapTile> {
    const url = this.getTileUrl(z, x, y);
    const tileKey = `${z}-${x}-${y}`;
    
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) {
        throw new Error(`Failed to download tile: ${response.status}`);
      }
      
      const blob = await response.blob();
      const tile: MapTile = { url, z, x, y, blob };
      
      // Store tile in local storage
      await this.tileStorage.setItem(tileKey, {
        url,
        z,
        x,
        y,
        blob: await blob.arrayBuffer(),
        timestamp: Date.now(),
      });
      
      return tile;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw error;
      }
      throw new Error(`Failed to download tile ${tileKey}: ${error.message}`);
    }
  }

  // Download map region
  async downloadRegion(
    region: OfflineMapRegion,
    onProgress?: (progress: number, downloadedCount: number, totalCount: number) => void
  ): Promise<void> {
    const tiles = this.getTilesForRegion(region);
    region.totalTiles = tiles.length;
    region.downloadedTiles = 0;
    region.downloadProgress = 0;
    
    // Calculate estimated size (average 15KB per tile)
    const estimatedSize = tiles.length * 15 / 1024; // in MB
    region.size = estimatedSize;
    
    const controller = new AbortController();
    this.downloadQueue.set(region.id, controller);
    
    try {
      const downloadPromises = tiles.map(async (tile, index) => {
        try {
          await this.downloadTile(tile.z, tile.x, tile.y, controller.signal);
          region.downloadedTiles++;
          region.downloadProgress = (region.downloadedTiles / region.totalTiles) * 100;
          
          onProgress?.(region.downloadProgress, region.downloadedTiles, region.totalTiles);
          
          // Small delay to prevent overwhelming the server
          if (index % 10 === 0) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        } catch (error) {
          if (error.name !== 'AbortError') {
            console.error(`Failed to download tile ${tile.z}-${tile.x}-${tile.y}:`, error);
          }
          throw error;
        }
      });
      
      await Promise.all(downloadPromises);
      
      region.isDownloaded = true;
      region.downloadDate = Date.now();
      
      await this.saveRegion(region);
      
      toast({
        title: 'Download Complete',
        description: `${region.name} offline map downloaded successfully (${region.downloadedTiles} tiles)`,
      });
      
    } catch (error) {
      if (error.name === 'AbortError') {
        toast({
          title: 'Download Cancelled',
          description: `Download of ${region.name} was cancelled`,
        });
      } else {
        toast({
          title: 'Download Failed',
          description: `Failed to download ${region.name}: ${error.message}`,
          variant: 'destructive',
        });
      }
      throw error;
    } finally {
      this.downloadQueue.delete(region.id);
    }
  }

  // Cancel download
  cancelDownload(regionId: string): void {
    const controller = this.downloadQueue.get(regionId);
    if (controller) {
      controller.abort();
      this.downloadQueue.delete(regionId);
    }
  }

  // Get offline tile
  async getOfflineTile(z: number, x: number, y: number): Promise<Blob | null> {
    const tileKey = `${z}-${x}-${y}`;
    
    try {
      const tileData = await this.tileStorage.getItem<any>(tileKey);
      if (tileData && tileData.blob) {
        return new Blob([tileData.blob]);
      }
      return null;
    } catch (error) {
      console.error('Failed to get offline tile:', error);
      return null;
    }
  }

  // Check if tile is available offline
  async isTileAvailable(z: number, x: number, y: number): Promise<boolean> {
    const tileKey = `${z}-${x}-${y}`;
    const tileData = await this.tileStorage.getItem(tileKey);
    return !!tileData;
  }

  // Save region to storage
  async saveRegion(region: OfflineMapRegion): Promise<void> {
    await this.regionStorage.setItem(region.id, region);
  }

  // Get all saved regions
  async getSavedRegions(): Promise<OfflineMapRegion[]> {
    const regions: OfflineMapRegion[] = [];
    
    try {
      await this.regionStorage.iterate((value: OfflineMapRegion) => {
        regions.push(value);
      });
    } catch (error) {
      console.error('Failed to get saved regions:', error);
    }
    
    return regions;
  }

  // Delete region
  async deleteRegion(regionId: string): Promise<void> {
    try {
      const region = await this.regionStorage.getItem<OfflineMapRegion>(regionId);
      if (region) {
        // Delete all tiles for this region
        const tiles = this.getTilesForRegion(region);
        for (const tile of tiles) {
          const tileKey = `${tile.z}-${tile.x}-${tile.y}`;
          await this.tileStorage.removeItem(tileKey);
        }
        
        // Delete region data
        await this.regionStorage.removeItem(regionId);
        
        toast({
          title: 'Region Deleted',
          description: `${region.name} offline map deleted`,
        });
      }
    } catch (error) {
      console.error('Failed to delete region:', error);
      toast({
        title: 'Delete Failed',
        description: 'Failed to delete offline map region',
        variant: 'destructive',
      });
    }
  }

  // Get storage usage
  async getStorageUsage(): Promise<{ totalSize: number; tileCount: number }> {
    let totalSize = 0;
    let tileCount = 0;
    
    try {
      await this.tileStorage.iterate((value: any) => {
        if (value.blob) {
          totalSize += value.blob.byteLength;
          tileCount++;
        }
      });
    } catch (error) {
      console.error('Failed to calculate storage usage:', error);
    }
    
    return { totalSize, tileCount };
  }

  // Clear all offline data
  async clearAllData(): Promise<void> {
    try {
      await this.tileStorage.clear();
      await this.regionStorage.clear();
      
      toast({
        title: 'Offline Data Cleared',
        description: 'All offline maps have been deleted',
      });
    } catch (error) {
      console.error('Failed to clear offline data:', error);
      toast({
        title: 'Clear Failed',
        description: 'Failed to clear offline map data',
        variant: 'destructive',
      });
    }
  }

  // Create predefined regions for popular RV destinations
  getPredefinedRegions(): OfflineMapRegion[] {
    return [
      {
        id: 'yellowstone',
        name: 'Yellowstone National Park',
        bounds: {
          north: 45.1,
          south: 44.1,
          east: -110.0,
          west: -111.2,
        },
        zoomLevels: [8, 9, 10, 11, 12, 13, 14],
        downloadedTiles: 0,
        totalTiles: 0,
        downloadProgress: 0,
        isDownloaded: false,
        size: 0,
        downloadDate: 0,
      },
      {
        id: 'grand-canyon',
        name: 'Grand Canyon National Park',
        bounds: {
          north: 36.3,
          south: 35.9,
          east: -111.8,
          west: -112.5,
        },
        zoomLevels: [8, 9, 10, 11, 12, 13, 14],
        downloadedTiles: 0,
        totalTiles: 0,
        downloadProgress: 0,
        isDownloaded: false,
        size: 0,
        downloadDate: 0,
      },
      {
        id: 'great-smoky-mountains',
        name: 'Great Smoky Mountains',
        bounds: {
          north: 35.8,
          south: 35.4,
          east: -83.0,
          west: -83.9,
        },
        zoomLevels: [8, 9, 10, 11, 12, 13, 14],
        downloadedTiles: 0,
        totalTiles: 0,
        downloadProgress: 0,
        isDownloaded: false,
        size: 0,
        downloadDate: 0,
      },
      {
        id: 'pacific-coast',
        name: 'Pacific Coast Highway',
        bounds: {
          north: 42.0,
          south: 32.5,
          east: -124.0,
          west: -124.5,
        },
        zoomLevels: [8, 9, 10, 11, 12, 13],
        downloadedTiles: 0,
        totalTiles: 0,
        downloadProgress: 0,
        isDownloaded: false,
        size: 0,
        downloadDate: 0,
      },
    ];
  }

  // Format storage size
  formatStorageSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    } else if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    } else {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
  }
}

export const offlineMapsService = new OfflineMapsService();