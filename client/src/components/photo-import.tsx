import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Camera, MapPin, Calendar, Upload, CheckCircle2, AlertCircle, Image, Smartphone } from 'lucide-react';
import { photoLocationService, PhotoLocationData, MatchedPhoto } from '@/services/photo-location-service';

interface PhotoImportProps {
  tripId: string;
  tripData: {
    campgrounds: any[];
    activities: any[];
    routes: any[];
    startDate: string;
    endDate: string;
  };
  onPhotosMatched: (photoMemories: any[]) => void;
}

export function PhotoImport({ tripId, tripData, onPhotosMatched }: PhotoImportProps) {
  const [isImporting, setIsImporting] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [importedPhotos, setImportedPhotos] = useState<PhotoLocationData[]>([]);
  const [matchedPhotos, setMatchedPhotos] = useState<MatchedPhoto[]>([]);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const handleImportPhotos = async () => {
    setIsImporting(true);
    setProgress(0);

    try {
      console.log('Starting photo import process...');
      
      // Check device support
      const hasAccess = await photoLocationService.requestPhotoAccess();
      if (!hasAccess) {
        throw new Error('Photo access not supported on this device');
      }

      setProgress(20);
      console.log('Photo access confirmed, importing photos...');
      
      // Import photos from device
      const photos = await photoLocationService.importPhotosFromDevice();
      console.log('Photos imported:', photos.length);
      setImportedPhotos(photos);
      setProgress(50);

      if (photos.length === 0) {
        toast({
          title: 'No Photos Selected',
          description: 'Please select some photos to import and analyze.',
          variant: 'destructive',
          duration: 4000,
        });
        return;
      }

      toast({
        title: 'Photos Imported!',
        description: `Imported ${photos.length} photos. Now analyzing location data...`,
        duration: 4000,
      });

      setProgress(70);
      setIsMatching(true);
      console.log('Starting photo matching with trip data...');

      // Match photos with trip data
      const matches = await photoLocationService.matchPhotosWithTrip(photos, tripData);
      console.log('Photo matching complete:', matches.length, 'matches found');
      setMatchedPhotos(matches);
      setProgress(100);

      const photosWithLocation = photos.filter(p => p.location).length;
      const successfulMatches = matches.length;

      toast({
        title: 'Photo Analysis Complete!',
        description: `Found ${successfulMatches} photos matching your trip from ${photosWithLocation} photos with location data.`,
        duration: 6000,
      });

      // Generate scrapbook memories from matched photos
      const photoMemories = photoLocationService.generatePhotoMemories(matches);
      console.log('Generated photo memories:', photoMemories.length);
      onPhotosMatched(photoMemories);

    } catch (error) {
      console.error('Photo import failed:', error);
      console.error('Error details:', error.message, error.stack);
      toast({
        title: 'Import Failed',
        description: error instanceof Error ? error.message : 'Failed to import photos. Please try again.',
        variant: 'destructive',
        duration: 6000,
      });
    } finally {
      setIsImporting(false);
      setIsMatching(false);
    }
  };

  const getMatchTypeIcon = (type: string) => {
    switch (type) {
      case 'campground': return '⛺';
      case 'activity': return '🎯';
      case 'route': return '🛣️';
      default: return '📍';
    }
  };

  const getMatchTypeColor = (type: string) => {
    switch (type) {
      case 'campground': return 'bg-green-100 text-green-800';
      case 'activity': return 'bg-blue-100 text-blue-800';
      case 'route': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Import Photos from Camera Roll
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Import photos from your smartphone's camera roll. We'll automatically match photos taken during your trip based on location data and timestamps.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {isImporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>{isMatching ? 'Analyzing location data...' : 'Importing photos...'}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          <Button 
            onClick={handleImportPhotos}
            disabled={isImporting}
            className="w-full"
            size="lg"
          >
            {isImporting ? (
              <>
                <Upload className="mr-2 h-4 w-4 animate-spin" />
                {isMatching ? 'Matching Locations...' : 'Importing Photos...'}
              </>
            ) : (
              <>
                <Camera className="mr-2 h-4 w-4" />
                Import Photos from Device
              </>
            )}
          </Button>

          {importedPhotos.length > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="space-y-1">
                <div className="text-2xl font-bold text-blue-600">{importedPhotos.length}</div>
                <div className="text-muted-foreground">Total Photos</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-green-600">
                  {importedPhotos.filter(p => p.location).length}
                </div>
                <div className="text-muted-foreground">With Location</div>
              </div>
              <div className="space-y-1">
                <div className="text-2xl font-bold text-orange-600">{matchedPhotos.length}</div>
                <div className="text-muted-foreground">Trip Matches</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Photo Matches */}
      {matchedPhotos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Matched Photos ({matchedPhotos.length})
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              These photos were automatically matched to locations and dates from your trip.
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedPhotos.slice(0, 6).map((match, index) => (
                <div key={index} className="border rounded-lg p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge className={getMatchTypeColor(match.matchType)}>
                      {getMatchTypeIcon(match.matchType)} {match.matchType}
                    </Badge>
                    <div className="text-xs text-muted-foreground">
                      {Math.round(match.confidence * 100)}% match
                    </div>
                  </div>
                  
                  <div className="aspect-video bg-gray-100 rounded overflow-hidden flex items-center justify-center">
                    <Image className="h-8 w-8 text-gray-400" />
                    <span className="ml-2 text-sm text-gray-500">
                      {match.photo.file.name.slice(0, 20)}...
                    </span>
                  </div>

                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span className="truncate">{match.matchedLocation}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>Day {match.tripDay} ({match.distance.toFixed(1)} mi away)</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {matchedPhotos.length > 6 && (
              <div className="text-center mt-4">
                <p className="text-sm text-muted-foreground">
                  + {matchedPhotos.length - 6} more photos matched and ready for your scrapbook
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600" />
            How Photo Matching Works
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="h-4 w-4 mt-0.5 text-green-600" />
            <div>
              <strong>Location Matching:</strong> Photos are matched based on GPS coordinates embedded in your images and proximity to campgrounds, activities, and routes.
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Calendar className="h-4 w-4 mt-0.5 text-blue-600" />
            <div>
              <strong>Date Filtering:</strong> Only photos taken during your trip dates ({new Date(tripData.startDate).toLocaleDateString()} - {new Date(tripData.endDate).toLocaleDateString()}) are considered.
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Camera className="h-4 w-4 mt-0.5 text-orange-600" />
            <div>
              <strong>Privacy:</strong> Photos are processed locally on your device. No images are uploaded to our servers.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}