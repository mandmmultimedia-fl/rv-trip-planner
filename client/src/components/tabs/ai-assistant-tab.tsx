import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Bot, 
  Sparkles, 
  MessageSquare,
  Navigation,
  MapPin,
  Mountain,
  Truck,
  Info
} from 'lucide-react';
import { AIAssistantChat } from '../ai-assistant-chat';
import { TripContext } from '../../services/ai-assistant';

interface AIAssistantTabProps {
  tripId: string;
}

export function AIAssistantTab({ tripId }: AIAssistantTabProps) {
  // Fetch trip data to provide context to AI
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  const { data: campgrounds } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const { data: activities } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: !!tripId,
  });

  const { data: routes } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  const { data: vehicles } = useQuery({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: !!tripId,
  });

  // Build trip context for AI assistant
  const tripContext: TripContext | undefined = trip ? {
    tripId: String(tripId),
    tripName: (trip as any).name || 'RV Trip',
    destinations: (campgrounds as any[])?.map((c: any) => c.location).filter(Boolean) || [],
    startDate: (trip as any).start_date || new Date().toISOString().split('T')[0],
    endDate: (trip as any).end_date || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    rvType: (vehicles as any[])?.[0]?.type || 'RV',
    travelers: (trip as any).travelers || 2,
    budget: (trip as any).budget,
    campgrounds: (campgrounds as any[]) || [],
    activities: (activities as any[]) || [],
    routes: (routes as any[]) || []
  } : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Bot className="h-6 w-6" style={{ color: '#cc5500' }} />
            RV Harvey
          </h2>
          <p className="text-muted-foreground">Your friendly RV travel expert and adventure planning companion</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Powered by GPT-4o
          </Badge>
        </div>
      </div>

      {/* Trip Context Overview */}
      {tripContext && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Info className="h-5 w-5" />
              Your Trip Context
            </CardTitle>
            <CardDescription>
              The AI assistant knows about your trip and can provide personalized advice
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{tripContext.destinations.length} Destinations</p>
                  <p className="text-xs text-muted-foreground">Route planned</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{tripContext.campgrounds?.length || 0} Campgrounds</p>
                  <p className="text-xs text-muted-foreground">Reservations</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Mountain className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{tripContext.activities?.length || 0} Activities</p>
                  <p className="text-xs text-muted-foreground">Planned</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{tripContext.rvType}</p>
                  <p className="text-xs text-muted-foreground">RV Type</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Usage Tips */}
      <Alert>
        <MessageSquare className="h-4 w-4" />
        <AlertDescription>
          <strong>Pro Tips:</strong> Ask about RV-specific routes, campground recommendations, 
          activity suggestions, weather considerations, maintenance tips, or budget planning. 
          The assistant knows about your current trip details and can provide personalized advice.
        </AlertDescription>
      </Alert>

      {/* AI Chat Interface */}
      <div className="min-h-[600px]">
        <AIAssistantChat 
          tripContext={tripContext}
          className="h-[600px]"
        />
      </div>

      {/* Feature Highlights */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">What I Can Help With</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Navigation className="h-4 w-4 text-blue-500" />
                Route Planning
              </h4>
              <p className="text-sm text-muted-foreground">
                RV-safe routes, bridge heights, weight restrictions, and scenic alternatives
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4 text-green-500" />
                Campground Advice
              </h4>
              <p className="text-sm text-muted-foreground">
                Reservations, amenities, RV-friendly sites, and boondocking options
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Mountain className="h-4 w-4 text-orange-500" />
                Activity Suggestions
              </h4>
              <p className="text-sm text-muted-foreground">
                RV-accessible attractions, hiking trails, and family-friendly activities
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Truck className="h-4 w-4 text-purple-500" />
                RV Maintenance
              </h4>
              <p className="text-sm text-muted-foreground">
                Pre-trip checks, troubleshooting, and safety tips for your RV type
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                Local Insights
              </h4>
              <p className="text-sm text-muted-foreground">
                Regional regulations, seasonal considerations, and hidden gems
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <Bot className="h-4 w-4 text-gray-500" />
                Trip Optimization
              </h4>
              <p className="text-sm text-muted-foreground">
                Budget planning, timing recommendations, and itinerary improvements
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}