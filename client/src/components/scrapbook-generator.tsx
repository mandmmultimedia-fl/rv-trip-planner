import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Book, Camera, Download, Eye, Heart, MapPin, Calendar, Clock, Star } from 'lucide-react';
import { scrapbookService, ScrapbookPage, ScrapbookTemplate } from '@/services/scrapbook-service';
import { PhotoImport } from '@/components/photo-import';
import { toast } from '@/hooks/use-toast';

interface ScrapbookGeneratorProps {
  tripId: string;
  tripName: string;
}

export function ScrapbookGenerator({ tripId, tripName }: ScrapbookGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedScrapbook, setGeneratedScrapbook] = useState<ScrapbookPage | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ScrapbookTemplate | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [savedScrapbooks, setSavedScrapbooks] = useState<ScrapbookPage[]>([]);
  const [photoMemories, setPhotoMemories] = useState<any[]>([]);

  // Load saved scrapbooks on mount
  useEffect(() => {
    try {
      setSavedScrapbooks(scrapbookService.getSavedScrapbooks());
    } catch (error) {
      console.error('Failed to load saved scrapbooks:', error);
    }
  }, []);

  const templates = scrapbookService.getTemplates();

  // Fetch trip data for photo matching
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId
  });

  const { data: campgrounds = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId
  });

  const { data: activities = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId
  });

  const { data: routes = [] } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId
  });

  const handleGenerateScrapbook = async () => {
    if (!tripId) {
      toast({
        title: 'No Trip Selected',
        description: 'Please select a trip to generate a scrapbook',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    try {
      console.log('Generating scrapbook for trip ID:', tripId);
      const scrapbook = await scrapbookService.generateScrapbook(tripId, photoMemories);
      console.log('Scrapbook generated:', scrapbook);
      setGeneratedScrapbook(scrapbook);
      setSavedScrapbooks(scrapbookService.getSavedScrapbooks());
    } catch (error) {
      console.error('Failed to generate scrapbook:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      toast({
        title: 'Generation Failed',
        description: `Failed to generate your scrapbook: ${error.message || 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePhotosMatched = (newPhotoMemories: any[]) => {
    setPhotoMemories(newPhotoMemories);
    toast({
      title: 'Photos Ready!',
      description: `${newPhotoMemories.length} personal photos ready to include in your scrapbook`,
      duration: 4000,
    });
  };

  const handleExportScrapbook = async (scrapbook: ScrapbookPage) => {
    try {
      await scrapbookService.exportToPDF(scrapbook);
    } catch (error) {
      console.error('Failed to export scrapbook:', error);
      toast({
        title: 'Export Failed',
        description: 'Failed to export your scrapbook',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteScrapbook = (id: string) => {
    scrapbookService.deleteScrapbook(id);
    setSavedScrapbooks(scrapbookService.getSavedScrapbooks());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2 flex items-center justify-center gap-2">
          <Book className="h-6 w-6" />
          One Click Trip Memory Scrapbook
        </h2>
        <p className="text-muted-foreground">
          Automatically generate a beautiful scrapbook from your RV trip data
        </p>
      </div>

      {/* Generate Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Generate New Scrapbook
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card 
                  key={template.id}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedTemplate?.id === template.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => setSelectedTemplate(template)}
                >
                  <CardContent className="p-4">
                    <img 
                      src={template.preview} 
                      alt={template.name}
                      className="w-full h-24 object-cover rounded-md mb-3"
                    />
                    <h3 className="font-semibold">{template.name}</h3>
                    <p className="text-sm text-muted-foreground">{template.description}</p>
                    <div className="flex gap-1 mt-2">
                      <Badge variant="outline">{template.layout}</Badge>
                      <Badge variant="outline">{template.theme}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            <div className="text-center">
              <Button 
                onClick={handleGenerateScrapbook}
                disabled={isGenerating}
                size="lg"
                className="w-full md:w-auto"
              >
                {isGenerating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Generating Scrapbook...
                  </>
                ) : (
                  <>
                    <Book className="h-4 w-4 mr-2" />
                    Generate Scrapbook for {tripName}
                  </>
                )}
              </Button>
            </div>

            {isGenerating && (
              <div className="space-y-2">
                <Progress value={60} className="w-full" />
                <p className="text-sm text-center text-muted-foreground">
                  Analyzing your trip data and creating memories...
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Photo Import Section */}
      {trip && campgrounds && activities && routes && (
        <PhotoImport
          tripId={tripId}
          tripData={{
            campgrounds,
            activities,
            routes,
            startDate: trip.startDate,
            endDate: trip.endDate
          }}
          onPhotosMatched={handlePhotosMatched}
        />
      )}

      {/* Generated Scrapbook Preview */}
      {generatedScrapbook && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-500" />
              Your Generated Scrapbook
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrapbookPreview 
              scrapbook={generatedScrapbook}
              onExport={handleExportScrapbook}
              onPreview={() => setPreviewOpen(true)}
            />
          </CardContent>
        </Card>
      )}

      {/* Saved Scrapbooks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Book className="h-5 w-5" />
            Saved Scrapbooks ({savedScrapbooks.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {savedScrapbooks.length === 0 ? (
            <div className="text-center py-8">
              <Book className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No scrapbooks created yet</p>
              <p className="text-sm text-muted-foreground">Generate your first scrapbook above!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedScrapbooks.map((scrapbook) => (
                <ScrapbookCard 
                  key={scrapbook.id}
                  scrapbook={scrapbook}
                  onExport={handleExportScrapbook}
                  onDelete={handleDeleteScrapbook}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Scrapbook Preview</DialogTitle>
          </DialogHeader>
          {generatedScrapbook && (
            <ScrapbookFullPreview scrapbook={generatedScrapbook} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ScrapbookPreview({ 
  scrapbook, 
  onExport, 
  onPreview 
}: { 
  scrapbook: ScrapbookPage;
  onExport: (scrapbook: ScrapbookPage) => void;
  onPreview: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <img 
          src={scrapbook.coverPhoto} 
          alt="Cover"
          className="w-24 h-24 object-cover rounded-lg"
        />
        <div className="flex-1">
          <h3 className="text-xl font-semibold">{scrapbook.title}</h3>
          <p className="text-muted-foreground">{scrapbook.subtitle}</p>
          <div className="flex gap-2 mt-2">
            <Badge variant="outline">{scrapbook.layout}</Badge>
            <Badge variant="outline">{scrapbook.theme}</Badge>
            <Badge variant="outline">{scrapbook.memories.length} memories</Badge>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-muted rounded-lg p-3">
          <div className="text-2xl font-bold">{scrapbook.stats.totalMiles}</div>
          <div className="text-sm text-muted-foreground">Miles</div>
        </div>
        <div className="bg-muted rounded-lg p-3">
          <div className="text-2xl font-bold">{scrapbook.stats.totalDays}</div>
          <div className="text-sm text-muted-foreground">Days</div>
        </div>
        <div className="bg-muted rounded-lg p-3">
          <div className="text-2xl font-bold">{scrapbook.stats.campgroundsVisited}</div>
          <div className="text-sm text-muted-foreground">Campgrounds</div>
        </div>
        <div className="bg-muted rounded-lg p-3">
          <div className="text-2xl font-bold">{scrapbook.stats.statesVisited.length}</div>
          <div className="text-sm text-muted-foreground">States</div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={onPreview} variant="outline">
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
        <Button onClick={() => onExport(scrapbook)}>
          <Download className="h-4 w-4 mr-2" />
          Export HTML
        </Button>
      </div>
    </div>
  );
}

function ScrapbookCard({ 
  scrapbook, 
  onExport, 
  onDelete 
}: { 
  scrapbook: ScrapbookPage;
  onExport: (scrapbook: ScrapbookPage) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <img 
          src={scrapbook.coverPhoto} 
          alt="Cover"
          className="w-full h-32 object-cover rounded-md mb-3"
        />
        <h3 className="font-semibold mb-1">{scrapbook.title}</h3>
        <p className="text-sm text-muted-foreground mb-2">{scrapbook.subtitle}</p>
        <div className="flex gap-1 mb-3">
          <Badge variant="outline" className="text-xs">{scrapbook.memories.length} memories</Badge>
          <Badge variant="outline" className="text-xs">{scrapbook.theme}</Badge>
        </div>
        <div className="flex gap-2">
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onExport(scrapbook)}
            className="flex-1"
          >
            <Download className="h-3 w-3 mr-1" />
            Export
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => onDelete(scrapbook.id)}
            className="text-red-600 hover:text-red-700"
          >
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ScrapbookFullPreview({ scrapbook }: { scrapbook: ScrapbookPage }) {
  return (
    <div className="space-y-6">
      {/* Cover */}
      <div className="text-center">
        <img 
          src={scrapbook.coverPhoto} 
          alt="Cover"
          className="w-full h-48 object-cover rounded-lg mb-4"
        />
        <h1 className="text-3xl font-bold mb-2">{scrapbook.title}</h1>
        <p className="text-lg text-muted-foreground">{scrapbook.subtitle}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div className="bg-muted rounded-lg p-4">
          <div className="text-3xl font-bold">{scrapbook.stats.totalMiles}</div>
          <div className="text-sm text-muted-foreground">Miles Traveled</div>
        </div>
        <div className="bg-muted rounded-lg p-4">
          <div className="text-3xl font-bold">{scrapbook.stats.totalDays}</div>
          <div className="text-sm text-muted-foreground">Days of Adventure</div>
        </div>
        <div className="bg-muted rounded-lg p-4">
          <div className="text-3xl font-bold">{scrapbook.stats.campgroundsVisited}</div>
          <div className="text-sm text-muted-foreground">Campgrounds</div>
        </div>
        <div className="bg-muted rounded-lg p-4">
          <div className="text-3xl font-bold">{scrapbook.stats.statesVisited.length}</div>
          <div className="text-sm text-muted-foreground">States Visited</div>
        </div>
      </div>

      {/* Memories */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Trip Memories</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scrapbook.memories.map((memory) => (
            <Card key={memory.id}>
              <CardContent className="p-4">
                <img 
                  src={memory.photos[0]} 
                  alt={memory.title}
                  className="w-full h-32 object-cover rounded-md mb-3"
                />
                <h3 className="font-semibold mb-1">{memory.title}</h3>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <MapPin className="h-3 w-3" />
                  {memory.location}
                  <Calendar className="h-3 w-3 ml-2" />
                  {memory.date}
                </div>
                <p className="text-sm mb-2">{memory.description}</p>
                <div className="flex items-center gap-2 mb-2">
                  <Star className="h-3 w-3 text-yellow-500" />
                  <span className="text-sm">{memory.rating.toFixed(1)}</span>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {memory.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}