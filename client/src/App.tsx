import { Switch, Route, useRoute } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FloatingRVHarvey } from "@/components/floating-rv-harvey";
import { TripContext } from "@/services/ai-assistant";
import TripPlanner from "@/pages/trip-planner";
import SavedPlacesPage from "@/pages/saved-places";
import ProfilePage from "@/pages/profile";
import MyTripsPage from "@/pages/my-trips";
import PackingListPage from "@/pages/packing-list";
import NotFound from "@/pages/not-found";

function AppWithChatbot() {
  const [match, params] = useRoute("/trip/:id");
  const tripId = params?.id;

  // Fetch trip data for chatbot context (only when on a trip page)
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
    <>
      <Switch>
        <Route path="/" component={() => <TripPlanner />} />
        <Route path="/trip-planner" component={() => <TripPlanner />} />
        <Route path="/trip/:id" component={TripPlanner} />
        <Route path="/saved-places" component={SavedPlacesPage} />
        <Route path="/profile" component={ProfilePage} />
        <Route path="/my-trips" component={MyTripsPage} />
        <Route path="/packing-list" component={PackingListPage} />
        <Route component={NotFound} />
      </Switch>
      
      {/* Floating RV Harvey Chatbot */}
      <FloatingRVHarvey tripContext={tripContext} />
    </>
  );
}

function Router() {
  return <AppWithChatbot />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
