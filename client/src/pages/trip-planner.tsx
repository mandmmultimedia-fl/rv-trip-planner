import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useSwipeable } from 'react-swipeable';
import TripHeader from "@/components/trip-header";
import TripDashboard from "@/components/trip-dashboard";
import TripOptimizer from "@/components/trip-optimizer";
import TripBuilderWizard from "@/components/trip-builder-wizard";
import { MobileEnhancements } from "@/components/mobile-enhancements";
import ItineraryTab from "@/components/tabs/itinerary-tab";
import CampgroundsTab from "@/components/tabs/campgrounds-tab";
import MyRigTab from "@/components/tabs/my-rig-tab";
import ActivitiesTab from "@/components/tabs/activities-tab";
import WeatherTab from "@/components/tabs/weather-tab";
import BudgetTab from "@/components/tabs/budget-tab";

import RoutesTab from "@/components/tabs/routes-tab-new";
import MapTab from "@/components/tabs/map-tab";
import CommunityTab from "@/components/tabs/community-tab";
import { GPSNavigationTab } from "@/components/tabs/gps-navigation-tab";
import { AIAssistantTab } from "@/components/tabs/ai-assistant-tab";
import TravelLogTab from "@/components/tabs/travel-log-simple";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Construction, MapPin, Truck, Mountain, CloudSun, Calculator, Navigation, Menu, Map, Zap, Wand2, Users, Satellite, Bot, BookOpen } from "lucide-react";

export default function TripPlanner() {
  const { id } = useParams();
  const tripId = id ? parseInt(id) : 2; // Default to trip 2 (real cross-country data)
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isMobile, setIsMobile] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Tab order for swipe navigation
  const tabs = ["dashboard", "wizard", "optimizer", "itinerary", "campgrounds", "my-rig", "activities", "weather", "budget", "community", "routes", "map", "gps", "travel-log", "ai-assistant"];
  const [showWizard, setShowWizard] = useState(false);

  const { data: trip, isLoading, refetch } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
  });

  // Handle pull-to-refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
      // Add a small delay for better UX
      setTimeout(() => setIsRefreshing(false), 1000);
    } catch (error) {
      setIsRefreshing(false);
    }
  };

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Swipe handlers for mobile tab navigation
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (isMobile) {
        const currentIndex = tabs.indexOf(activeTab);
        const nextIndex = Math.min(currentIndex + 1, tabs.length - 1);
        setActiveTab(tabs[nextIndex]);
      }
    },
    onSwipedRight: () => {
      if (isMobile) {
        const currentIndex = tabs.indexOf(activeTab);
        const prevIndex = Math.max(currentIndex - 1, 0);
        setActiveTab(tabs[prevIndex]);
      }
    },
    trackMouse: false,
    trackTouch: true,
    delta: 100, // Increased from 50 to 100 for less sensitivity
    preventScrollOnSwipe: false, // Allow vertical scrolling
    swipeDuration: 300, // Require swipe within 300ms
    touchEventOptions: { passive: false },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Enhancements */}
      {isMobile && (
        <MobileEnhancements 
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />
      )}
      
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <Construction className="h-6 w-6 sm:h-8 sm:w-8 text-forest" />
              <h1 className="text-lg sm:text-2xl font-bold text-foreground">RV Trip Planner</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#" className="text-muted-foreground hover:text-forest-600 transition-colors">Dashboard</a>
              <a href="#" className="text-muted-foreground hover:text-forest-600 transition-colors">My Trips</a>
              <a href="#" className="text-muted-foreground hover:text-forest-600 transition-colors">Saved Places</a>
              <a href="#" className="text-muted-foreground hover:text-forest-600 transition-colors">Profile</a>
            </nav>
            <button className="md:hidden text-muted-foreground p-2 rounded-lg hover:bg-muted active:bg-accent transition-colors touch-manipulation">
              <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TripHeader tripId={tripId} />

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-md">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            {/* Mobile swipe indicator */}
            {isMobile && (
              <div className="px-4 py-2 text-center text-xs text-muted-foreground bg-muted border-b">
                Swipe left/right to navigate tabs • {tabs.indexOf(activeTab) + 1} of {tabs.length}
              </div>
            )}
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 bg-transparent border-b rounded-none h-auto p-0 md:overflow-x-auto">
              <TabsTrigger 
                value="dashboard" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <BarChart3 className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger 
                value="wizard" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Wand2 className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Trip Builder</span>
              </TabsTrigger>
              <TabsTrigger 
                value="optimizer" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Zap className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Optimizer</span>
              </TabsTrigger>
              <TabsTrigger 
                value="itinerary" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Construction className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Itinerary</span>
              </TabsTrigger>
              <TabsTrigger 
                value="campgrounds"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <MapPin className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Campgrounds</span>
              </TabsTrigger>
              <TabsTrigger 
                value="my-rig"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Truck className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">My Rig</span>
              </TabsTrigger>
              <TabsTrigger 
                value="activities"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Mountain className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Activities</span>
              </TabsTrigger>
              <TabsTrigger 
                value="weather"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <CloudSun className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Weather</span>
              </TabsTrigger>
              <TabsTrigger 
                value="budget"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Calculator className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Budget</span>
              </TabsTrigger>
              <TabsTrigger 
                value="community"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Users className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Community</span>
              </TabsTrigger>
              <TabsTrigger 
                value="routes"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Navigation className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Routes</span>
              </TabsTrigger>
              <TabsTrigger 
                value="map"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Map className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Map</span>
              </TabsTrigger>
              <TabsTrigger 
                value="gps"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Satellite className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">GPS</span>
              </TabsTrigger>
              <TabsTrigger 
                value="travel-log"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <BookOpen className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Travel Log</span>
              </TabsTrigger>
              <TabsTrigger 
                value="ai-assistant"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Bot className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" style={{ color: '#cc5500' }} />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">RV Harvey</span>
              </TabsTrigger>
            </TabsList>

            <div className="p-3 sm:p-6" {...swipeHandlers}>
              <TabsContent value="dashboard">
                <TripDashboard tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="wizard">
                <TripBuilderWizard 
                  onComplete={(tripData) => {
                    // Handle trip creation completion
                    window.location.href = `/trip/${tripData.trip.id}`;
                  }}
                  onCancel={() => setActiveTab("dashboard")}
                />
              </TabsContent>
              
              <TabsContent value="optimizer">
                <TripOptimizer tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="itinerary">
                <ItineraryTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="campgrounds">
                <CampgroundsTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="my-rig">
                <MyRigTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="activities">
                <ActivitiesTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="weather">
                <WeatherTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="budget">
                <BudgetTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="community">
                <CommunityTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="routes">
                <RoutesTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="map">
                <MapTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="gps">
                <GPSNavigationTab 
                  tripId={String(tripId)}
                  tripData={trip}
                  tripBounds={trip ? {
                    north: 45.0,
                    south: 32.0,
                    east: -104.0,
                    west: -125.0
                  } : undefined}
                />
              </TabsContent>
              
              <TabsContent value="travel-log">
                <TravelLogTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="ai-assistant">
                <AIAssistantTab tripId={String(tripId)} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
