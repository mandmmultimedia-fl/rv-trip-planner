import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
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

import { UnifiedPlanTab } from "@/components/tabs/unified-plan-tab";
import { UnifiedDriveTab } from "@/components/tabs/unified-drive-tab";
import { UnifiedExploreTab } from "@/components/tabs/unified-explore-tab";
import CommunityTab from "@/components/tabs/community-tab";
import { ScrapbookGenerator } from "@/components/scrapbook-generator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Construction, MapPin, Truck, Mountain, CloudSun, Calculator, Navigation, Menu, Map, Zap, Wand2, Users, Satellite, Bot, BookOpen, Book } from "lucide-react";

export default function TripPlanner() {
  const { id } = useParams();
  const tripId = id ? parseInt(id) : 2; // Default to trip 2 (real cross-country data)
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isMobile, setIsMobile] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Tab order for swipe navigation
  const tabs = ["dashboard", "plan", "drive", "explore", "budget", "community", "scrapbook"];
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

  // Handle URL hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.includes('drive')) {
        setActiveTab('drive');
      }
    };

    // Handle custom navigation events for route builder
    const handleRouteBuilderNavigation = (event: CustomEvent) => {
      const { tab, subTab } = event.detail;
      if (tab === 'plan') {
        setActiveTab('plan');
        // Store the sub-tab preference to pass to the planning component
        setTimeout(() => {
          const planningEvent = new CustomEvent('setActiveSubTab', {
            detail: { subTab }
          });
          window.dispatchEvent(planningEvent);
        }, 100);
      }
    };

    window.addEventListener('navigateToRouteBuilder', handleRouteBuilderNavigation as EventListener);
    
    return () => {
      window.removeEventListener('navigateToRouteBuilder', handleRouteBuilderNavigation as EventListener);
    };

    handleHashChange(); // Check on mount
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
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
              <Link href="/" className="text-muted-foreground hover:text-forest-600 transition-colors">Dashboard</Link>
              <Link href="/my-trips" className="text-muted-foreground hover:text-forest-600 transition-colors">My Trips</Link>
              <Link href="/saved-places" className="text-muted-foreground hover:text-forest-600 transition-colors">Saved Places</Link>
              <Link href="/profile" className="text-muted-foreground hover:text-forest-600 transition-colors">Profile</Link>
            </nav>
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden text-muted-foreground p-2 rounded-lg hover:bg-muted active:bg-accent transition-colors touch-manipulation"
            >
              <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>
        </div>
        
        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-t shadow-lg">
            <nav className="px-4 py-3 space-y-3">
              <Link 
                href="/" 
                className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link 
                href="/my-trips" 
                className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                My Trips
              </Link>
              <Link 
                href="/saved-places" 
                className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Saved Places
              </Link>
              <Link 
                href="/profile" 
                className="block text-muted-foreground hover:text-forest-600 transition-colors py-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Profile
              </Link>
            </nav>
          </div>
        )}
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
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 bg-transparent border-b rounded-none h-auto p-0 md:overflow-x-auto">
              <TabsTrigger 
                value="dashboard" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <BarChart3 className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger 
                value="plan" 
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <MapPin className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Plan</span>
              </TabsTrigger>
              <TabsTrigger 
                value="drive"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Navigation className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Drive</span>
              </TabsTrigger>
              <TabsTrigger 
                value="explore"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Mountain className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Explore</span>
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
                value="scrapbook"
                className="flex flex-col items-center justify-center space-y-1 py-4 px-2 sm:px-3 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[64px] sm:min-h-[60px] touch-manipulation active:bg-gray-100 transition-colors"
              >
                <Book className="h-5 w-5 sm:h-4 sm:w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center font-medium">Scrapbook</span>
              </TabsTrigger>
            </TabsList>

            <div className="p-3 sm:p-6" {...swipeHandlers}>
              <TabsContent value="dashboard">
                <div className="unified-tab-content">
                  <div className="unified-tab-header">
                    <h2 className="unified-tab-title">Trip Dashboard</h2>
                    <p className="unified-tab-description">
                      Overview of your trip progress, key metrics, and important alerts
                    </p>
                  </div>
                  <TripDashboard tripId={tripId} />
                </div>
              </TabsContent>
              
              <TabsContent value="plan">
                <UnifiedPlanTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="drive">
                <UnifiedDriveTab tripId={tripId} tripData={trip} />
              </TabsContent>
              
              <TabsContent value="explore">
                <UnifiedExploreTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="budget">
                <div className="unified-tab-content">
                  <div className="unified-tab-header">
                    <h2 className="unified-tab-title">Budget Tracking</h2>
                    <p className="unified-tab-description">
                      Track expenses, monitor budget categories, and manage your trip's financial planning
                    </p>
                  </div>
                  <BudgetTab tripId={tripId} />
                </div>
              </TabsContent>
              
              <TabsContent value="community">
                <div className="unified-tab-content">
                  <div className="unified-tab-header">
                    <h2 className="unified-tab-title">RV Community</h2>
                    <p className="unified-tab-description">
                      Connect with fellow RVers, share experiences, and discover community recommendations
                    </p>
                  </div>
                  <CommunityTab tripId={tripId} />
                </div>
              </TabsContent>
              
              <TabsContent value="scrapbook">
                <div className="unified-tab-content">
                  <div className="unified-tab-header">
                    <h2 className="unified-tab-title">Trip Memory Scrapbook</h2>
                    <p className="unified-tab-description">
                      Create beautiful digital scrapbooks from your RV trip memories with one click
                    </p>
                  </div>
                  <ScrapbookGenerator tripId={tripId.toString()} tripName={trip?.name || 'RV Trip'} />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
