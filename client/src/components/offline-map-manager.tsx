import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Download, 
  Trash2, 
  Map, 
  HardDrive, 
  MapPin,
  Calendar,
  Zap,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { gpsService, OfflineMapRegion } from '../services/gps-service';
import { useToast } from '@/hooks/use-toast';

interface OfflineMapManagerProps {
  tripId: string;
  tripBounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

export function OfflineMapManager({ tripId, tripBounds }: OfflineMapManagerProps) {
  const [regions, setRegions] = useState<OfflineMapRegion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingRegion, setDownloadingRegion] = useState<string | null>(null);
  const [newRegion, setNewRegion] = useState({
    name: '',
    north: tripBounds?.north || 40.0,
    south: tripBounds?.south || 39.0,
    east: tripBounds?.east || -104.0,
    west: tripBounds?.west || -105.0,
    minZoom: 8,
    maxZoom: 14
  });
  
  const { toast } = useToast();

  useEffect(() => {
    loadOfflineRegions();
  }, []);

  const loadOfflineRegions = async () => {
    setIsLoading(true);
    try {
      const offlineRegions = await gpsService.getOfflineMapRegions();
      setRegions(offlineRegions);
    } catch (error) {
      console.error('Error loading offline regions:', error);
      toast({
        title: "Error",
        description: "Failed to load offline map regions",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const calculateRegionSize = (region: { north: number; south: number; east: number; west: number; minZoom: number; maxZoom: number }) => {
    // Rough estimate of tile count and storage size
    let totalTiles = 0;
    
    for (let zoom = region.minZoom; zoom <= region.maxZoom; zoom++) {
      const latRange = region.north - region.south;
      const lonRange = region.east - region.west;
      const tilesPerDegree = Math.pow(2, zoom) / 360;
      const tilesX = Math.ceil(lonRange * tilesPerDegree);
      const tilesY = Math.ceil(latRange * tilesPerDegree);
      totalTiles += tilesX * tilesY;
    }
    
    // Estimate ~20KB per tile
    const estimatedSizeMB = (totalTiles * 20) / 1024;
    return { tiles: totalTiles, sizeMB: Math.round(estimatedSizeMB * 10) / 10 };
  };

  const downloadOfflineMap = async () => {
    if (!newRegion.name.trim()) {
      toast({
        title: "Invalid Input",
        description: "Please enter a region name",
        variant: "destructive"
      });
      return;
    }

    const regionId = `${tripId}_${Date.now()}`;
    setDownloadingRegion(regionId);

    try {
      const region = {
        id: regionId,
        name: newRegion.name,
        bounds: {
          north: newRegion.north,
          south: newRegion.south,
          east: newRegion.east,
          west: newRegion.west
        },
        minZoom: newRegion.minZoom,
        maxZoom: newRegion.maxZoom
      };

      await gpsService.downloadOfflineMap(region);
      
      toast({
        title: "Download Complete",
        description: `Offline map "${newRegion.name}" downloaded successfully`,
      });
      
      await loadOfflineRegions();
      setNewRegion(prev => ({ ...prev, name: '' }));
    } catch (error) {
      console.error('Error downloading offline map:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download offline map. Please try again.",
        variant: "destructive"
      });
    } finally {
      setDownloadingRegion(null);
    }
  };

  const deleteOfflineMap = async (regionId: string) => {
    try {
      await gpsService.deleteOfflineMapRegion(regionId);
      toast({
        title: "Region Deleted",
        description: "Offline map region deleted successfully",
      });
      await loadOfflineRegions();
    } catch (error) {
      console.error('Error deleting offline map:', error);
      toast({
        title: "Delete Failed",
        description: "Failed to delete offline map region",
        variant: "destructive"
      });
    }
  };

  const formatFileSize = (sizeMB: number): string => {
    if (sizeMB < 1) {
      return `${Math.round(sizeMB * 1024)} KB`;
    } else if (sizeMB < 1024) {
      return `${sizeMB} MB`;
    } else {
      return `${(sizeMB / 1024).toFixed(1)} GB`;
    }
  };

  const formatDate = (timestamp: number): string => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getTotalStorageUsed = (): number => {
    return regions.reduce((total, region) => {
      const size = calculateRegionSize({
        north: region.bounds.north,
        south: region.bounds.south,
        east: region.bounds.east,
        west: region.bounds.west,
        minZoom: region.minZoom,
        maxZoom: region.maxZoom
      });
      return total + size.sizeMB;
    }, 0);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 border-t-gray-600" />
            <span className="ml-3">Loading offline maps...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Storage Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Storage Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Downloaded Regions</p>
              <p className="text-2xl font-bold">{regions.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Storage Used</p>
              <p className="text-2xl font-bold">{formatFileSize(getTotalStorageUsed())}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Download New Region */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Download Offline Map
          </CardTitle>
          <CardDescription>
            Download map tiles for offline access during your RV trip
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="regionName">Region Name</Label>
              <Input
                id="regionName"
                placeholder="e.g., Yellowstone Route"
                value={newRegion.name}
                onChange={(e) => setNewRegion(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="north">North Latitude</Label>
                <Input
                  id="north"
                  type="number"
                  step="0.01"
                  value={newRegion.north}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, north: parseFloat(e.target.value) }))}
                />
              </div>
              <div>
                <Label htmlFor="south">South Latitude</Label>
                <Input
                  id="south"
                  type="number"
                  step="0.01"
                  value={newRegion.south}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, south: parseFloat(e.target.value) }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="west">West Longitude</Label>
                <Input
                  id="west"
                  type="number"
                  step="0.01"
                  value={newRegion.west}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, west: parseFloat(e.target.value) }))}
                />
              </div>
              <div>
                <Label htmlFor="east">East Longitude</Label>
                <Input
                  id="east"
                  type="number"
                  step="0.01"
                  value={newRegion.east}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, east: parseFloat(e.target.value) }))}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="minZoom">Min Zoom Level</Label>
                <Input
                  id="minZoom"
                  type="number"
                  min="1"
                  max="18"
                  value={newRegion.minZoom}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, minZoom: parseInt(e.target.value) }))}
                />
              </div>
              <div>
                <Label htmlFor="maxZoom">Max Zoom Level</Label>
                <Input
                  id="maxZoom"
                  type="number"
                  min="1"
                  max="18"
                  value={newRegion.maxZoom}
                  onChange={(e) => setNewRegion(prev => ({ ...prev, maxZoom: parseInt(e.target.value) }))}
                />
              </div>
            </div>
          </div>
          
          {/* Download Preview */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Estimated download: {calculateRegionSize(newRegion).tiles.toLocaleString()} tiles 
              (~{formatFileSize(calculateRegionSize(newRegion).sizeMB)})
            </AlertDescription>
          </Alert>
          
          <Button 
            onClick={downloadOfflineMap}
            disabled={downloadingRegion !== null || !newRegion.name.trim()}
            className="w-full"
          >
            {downloadingRegion ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600 mr-2" />
                Downloading Map Tiles...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download Offline Map
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Downloaded Regions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Map className="h-5 w-5" />
            Downloaded Regions
          </CardTitle>
          <CardDescription>
            Manage your offline map downloads
          </CardDescription>
        </CardHeader>
        <CardContent>
          {regions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No offline maps downloaded yet</p>
              <p className="text-sm">Download maps above to access them offline</p>
            </div>
          ) : (
            <div className="space-y-4">
              {regions.map((region) => {
                const size = calculateRegionSize({
                  north: region.bounds.north,
                  south: region.bounds.south,
                  east: region.bounds.east,
                  west: region.bounds.west,
                  minZoom: region.minZoom,
                  maxZoom: region.maxZoom
                });
                
                return (
                  <div key={region.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{region.name}</h4>
                        <div className="grid grid-cols-2 gap-4 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            Zoom {region.minZoom}-{region.maxZoom}
                          </div>
                          <div className="flex items-center gap-1">
                            <HardDrive className="h-3 w-3" />
                            {formatFileSize(size.sizeMB)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(region.lastUpdated)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            {size.tiles.toLocaleString()} tiles
                          </div>
                        </div>
                        
                        {region.downloadProgress < 100 && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span>Downloading...</span>
                              <span>{Math.round(region.downloadProgress)}%</span>
                            </div>
                            <Progress value={region.downloadProgress} className="h-2" />
                          </div>
                        )}
                        
                        {region.downloadProgress === 100 && (
                          <Badge variant="outline" className="mt-2">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Complete
                          </Badge>
                        )}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteOfflineMap(region.id)}
                        className="ml-4"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}