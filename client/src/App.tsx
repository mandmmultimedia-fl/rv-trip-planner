import { Switch, Route, useRoute } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FloatingRVHarvey } from "@/components/floating-rv-harvey";
import { TripsSelector } from "@/components/trips-selector";
import { TripContext } from "@/services/ai-assistant";
import { WelcomeWizard } from "@/components/WelcomeWizard";
import { useWelcomeWizard } from "@/hooks/useWelcomeWizard";
import TripPlanner from "@/pages/trip-planner";
import SavedPlacesPage from "@/pages/saved-places";
import ProfilePage from "@/pages/profile";
import MyTripsPage from "@/pages/my-trips";
import PackingListPage from "@/pages/packing-list";
import TripMemoryScrapbookPage from "@/pages/trip-memory-scrapbook";
import NotFound from "@/pages/not-found";
import { useState } from "react";

function AppWithChatbot() {
  const [match, params] = useRoute("/trip/:id");
  const [currentTripId, setCurrentTripId] = useState(2);
  const tripId = params?.id || String(currentTripId); // Use selected trip or URL param
  
  // Welcome wizard state
  const { showWelcome, isLoading, completeWelcome, skipWelcome } = useWelcomeWizard();

  // Fetch trip data for chatbot context (always fetch default trip for RV Harvey)
  const { data: trip } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: true, // Always enabled so RV Harvey always has context
  });

  const { data: campgrounds } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: true, // Always enabled so RV Harvey always has context
  });

  const { data: activities } = useQuery({
    queryKey: [`/api/trips/${tripId}/activities`],
    enabled: true, // Always enabled so RV Harvey always has context
  });

  const { data: routes } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: true, // Always enabled so RV Harvey always has context
  });

  const { data: vehicles } = useQuery({
    queryKey: [`/api/trips/${tripId}/vehicles`],
    enabled: true, // Always enabled so RV Harvey always has context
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

  // Debug logging to track tripContext
  console.log('App.tsx - tripContext:', tripContext);
  console.log('App.tsx - routes data:', routes);

  const handleTripSelect = (newTripId: number) => {
    setCurrentTripId(newTripId);
  };

  const handleNewTrip = () => {
    console.log('Create new trip functionality coming soon!');
  };

  return (
    <>
      {/* Welcome Wizard */}
      <WelcomeWizard 
        isOpen={showWelcome && !isLoading}
        onComplete={completeWelcome}
        onClose={skipWelcome}
      />
      
      <div className="container mx-auto px-4 py-4">
        <TripsSelector 
          currentTripId={currentTripId}
          onTripSelect={handleTripSelect}
          onNewTrip={handleNewTrip}
        />
      </div>
      <Switch>
        <Route path="/" component={() => <TripPlanner />} />
        <Route path="/trip-planner" component={() => <TripPlanner />} />
        <Route path="/trip/:id" component={TripPlanner} />
        <Route path="/scrapbook/:tripId?" component={TripMemoryScrapbookPage} />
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
