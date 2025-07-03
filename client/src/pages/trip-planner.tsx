import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import TripHeader from "@/components/trip-header";
import TripDashboard from "@/components/trip-dashboard";
import ItineraryTab from "@/components/tabs/itinerary-tab";
import CampgroundsTab from "@/components/tabs/campgrounds-tab";
import LogisticsTab from "@/components/tabs/logistics-tab";
import ActivitiesTab from "@/components/tabs/activities-tab";
import WeatherTab from "@/components/tabs/weather-tab";
import BudgetTab from "@/components/tabs/budget-tab";
import MaintenanceTab from "@/components/tabs/maintenance-tab";
import RoutesTab from "@/components/tabs/routes-tab";
import MapTab from "@/components/tabs/map-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Construction, MapPin, Truck, Mountain, CloudSun, Calculator, Wrench, Navigation, Menu, Map } from "lucide-react";

export default function TripPlanner() {
  const { id } = useParams();
  const tripId = id ? parseInt(id) : 1; // Default to trip 1 for demo

  const { data: trip, isLoading } = useQuery({
    queryKey: [`/api/trips/${tripId}`],
    enabled: !!tripId,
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
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Construction className="h-8 w-8 text-forest" />
              <h1 className="text-2xl font-bold text-gray-900">RV Trip Planner</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#" className="text-gray-700 hover:text-forest transition-colors">Dashboard</a>
              <a href="#" className="text-gray-700 hover:text-forest transition-colors">My Trips</a>
              <a href="#" className="text-gray-700 hover:text-forest transition-colors">Saved Places</a>
              <a href="#" className="text-gray-700 hover:text-forest transition-colors">Profile</a>
            </nav>
            <button className="md:hidden text-gray-700">
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TripHeader tripId={tripId} />

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-md">
          <Tabs defaultValue="dashboard" className="w-full">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6 lg:grid-cols-10 bg-transparent border-b rounded-none h-auto p-0">
              <TabsTrigger 
                value="dashboard" 
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger 
                value="itinerary" 
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Construction className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Itinerary</span>
              </TabsTrigger>
              <TabsTrigger 
                value="campgrounds"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <MapPin className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Campgrounds</span>
              </TabsTrigger>
              <TabsTrigger 
                value="logistics"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Truck className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Logistics</span>
              </TabsTrigger>
              <TabsTrigger 
                value="activities"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Mountain className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Activities</span>
              </TabsTrigger>
              <TabsTrigger 
                value="weather"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <CloudSun className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Weather</span>
              </TabsTrigger>
              <TabsTrigger 
                value="budget"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Calculator className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Budget</span>
              </TabsTrigger>
              <TabsTrigger 
                value="maintenance"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Wrench className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Maintenance</span>
              </TabsTrigger>
              <TabsTrigger 
                value="routes"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Navigation className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Routes</span>
              </TabsTrigger>
              <TabsTrigger 
                value="map"
                className="flex flex-col items-center justify-center space-y-1 py-3 px-1 sm:px-2 lg:px-4 border-b-2 border-transparent data-[state=active]:border-forest data-[state=active]:text-forest rounded-none min-h-[60px]"
              >
                <Map className="h-4 w-4 shrink-0" />
                <span className="text-[10px] sm:text-xs lg:text-sm leading-tight text-center">Map</span>
              </TabsTrigger>
            </TabsList>

            <div className="p-6">
              <TabsContent value="dashboard">
                <TripDashboard tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="itinerary">
                <ItineraryTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="campgrounds">
                <CampgroundsTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="logistics">
                <LogisticsTab tripId={tripId} />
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
              
              <TabsContent value="maintenance">
                <MaintenanceTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="routes">
                <RoutesTab tripId={tripId} />
              </TabsContent>
              
              <TabsContent value="map">
                <MapTab tripId={tripId} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
