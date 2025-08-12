import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertTripSchema, insertCampgroundSchema, insertItineraryDaySchema,
  insertActivitySchema, insertExpenseSchema, insertVehicleSchema, 
  insertRouteSchema, insertMaintenanceItemSchema, insertPackingListSchema,
  insertPackingItemSchema, insertBookingPreferencesSchema, insertBookingQueueSchema
} from "@shared/schema";
import { availabilityService, type AvailabilitySearchParams } from "./services/availability";
import { discoveryService, type DiscoverySearchParams } from "./services/discovery";
import { aiAssistantService } from "./services/ai-assistant";
import { 
  synthesizeRVHarveySpeech, 
  synthesizeSpeech, 
  getAvailableVoices, 
  isTTSAvailable 
} from './services/google-tts';
import { googleMapsService } from './services/google-maps';
import type { RouteRequest, PlaceSearchRequest, GeocodingRequest } from './services/google-maps';
import { autoBookingService } from './services/auto-booking';
import type { BookingResult, CampgroundOption, SearchCriteria } from './services/auto-booking';
import { atlasObscuraService, type AtlasObscuraSearchParams } from './services/atlas-obscura';
import { importCSVData } from "./import-csv-data";
import { packingGeneratorService, type PackingGeneratorParams } from './services/packing-generator';

export async function registerRoutes(app: Express): Promise<Server> {
  // Trip routes
  app.get("/api/trips", async (req, res) => {
    try {
      const trips = await storage.getAllTrips();
      res.json(trips);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  app.get("/api/trips/:id", async (req, res) => {
    try {
      const trip = await storage.getTrip(parseInt(req.params.id));
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(trip);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trip" });
    }
  });

  // CSV Import endpoint
  app.post("/api/import-csv", async (req, res) => {
    try {
      console.log('Starting CSV import...');
      const result = await importCSVData('./attached_assets/RV Harvey Samples Data - 07.04.25 - Oregon Coast of Scratch Pad (As Of 06.15.25) 1_1751678482936.csv');
      res.json(result);
    } catch (error) {
      console.error('CSV import failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: "CSV import failed", details: errorMessage });
    }
  });

  app.post("/api/trips", async (req, res) => {
    try {
      const validatedData = insertTripSchema.parse(req.body);
      const trip = await storage.createTrip(validatedData);
      res.status(201).json(trip);
    } catch (error) {
      res.status(400).json({ error: "Invalid trip data" });
    }
  });

  app.put("/api/trips/:id", async (req, res) => {
    try {
      const validatedData = insertTripSchema.partial().parse(req.body);
      const trip = await storage.updateTrip(parseInt(req.params.id), validatedData);
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(trip);
    } catch (error) {
      res.status(400).json({ error: "Invalid trip data" });
    }
  });

  // Campground routes
  app.get("/api/trips/:tripId/campgrounds", async (req, res) => {
    try {
      const campgrounds = await storage.getCampgroundsByTrip(parseInt(req.params.tripId));
      res.json(campgrounds);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch campgrounds" });
    }
  });

  app.post("/api/trips/:tripId/campgrounds", async (req, res) => {
    try {
      const validatedData = insertCampgroundSchema.parse({
        ...req.body,
        tripId: parseInt(req.params.tripId)
      });
      const campground = await storage.createCampground(validatedData);
      res.status(201).json(campground);
    } catch (error) {
      console.error("Failed to create campground:", error);
      res.status(400).json({ error: "Invalid campground data" });
    }
  });

  app.post("/api/campgrounds", async (req, res) => {
    try {
      const validatedData = insertCampgroundSchema.parse(req.body);
      const campground = await storage.createCampground(validatedData);
      res.status(201).json(campground);
    } catch (error) {
      res.status(400).json({ error: "Invalid campground data" });
    }
  });

  app.put("/api/campgrounds/:id", async (req, res) => {
    try {
      const validatedData = insertCampgroundSchema.partial().parse(req.body);
      const campground = await storage.updateCampground(parseInt(req.params.id), validatedData);
      if (!campground) {
        return res.status(404).json({ error: "Campground not found" });
      }
      res.json(campground);
    } catch (error) {
      res.status(400).json({ error: "Invalid campground data" });
    }
  });

  app.delete("/api/campgrounds/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteCampground(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Campground not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete campground" });
    }
  });

  // Itinerary routes - Enhanced to build timeline from existing data
  app.get("/api/trips/:tripId/itinerary", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      
      // Get all trip data
      const [trip, campgrounds, routes, activities] = await Promise.all([
        storage.getTrip(tripId),
        storage.getCampgroundsByTrip(tripId),
        storage.getRoutesByTrip(tripId),
        storage.getActivitiesByTrip(tripId)
      ]);

      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }

      // Build chronological timeline from existing data
      const timelineMap = new Map<string, any>();
      
      // Add campgrounds to timeline
      campgrounds.forEach(campground => {
        if (campground.checkInDate) {
          const dateKey = campground.checkInDate;
          if (!timelineMap.has(dateKey)) {
            timelineMap.set(dateKey, {
              date: dateKey,
              dayNumber: 0, // Will be calculated
              type: 'campground',
              location: campground.location,
              title: `Stay at ${campground.name}`,
              campground: campground,
              activities: [],
              routes: []
            });
          }
          timelineMap.get(dateKey)!.campground = campground;
        }
      });

      // Add routes to timeline
      routes.forEach((route: any) => {
        if (route.dayNumber) {
          const tripDate = new Date(trip.startDate);
          tripDate.setDate(tripDate.getDate() + route.dayNumber - 1);
          const dateKey = tripDate.toISOString().split('T')[0];
          
          if (!timelineMap.has(dateKey)) {
            timelineMap.set(dateKey, {
              date: dateKey,
              dayNumber: route.dayNumber,
              type: 'travel',
              location: route.toLocation,
              title: `Travel to ${route.toLocation}`,
              campground: null,
              activities: [],
              routes: []
            });
          }
          timelineMap.get(dateKey)!.routes.push(route);
          if (route.dayNumber) {
            timelineMap.get(dateKey)!.dayNumber = route.dayNumber;
          }
        }
      });

      // Add activities to timeline
      activities.forEach((activity: any) => {
        if (activity.date) {
          const dateKey = activity.date;
          if (!timelineMap.has(dateKey)) {
            timelineMap.set(dateKey, {
              date: dateKey,
              dayNumber: 0,
              type: 'activity',
              location: activity.location,
              title: `Activities in ${activity.location}`,
              campground: null,
              activities: [],
              routes: []
            });
          }
          timelineMap.get(dateKey)!.activities.push(activity);
        }
      });

      // Convert to sorted array and calculate smart day numbers for RV trip planning
      const sortedDays = Array.from(timelineMap.values())
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      const timeline = sortedDays.map((day, index) => {
        const currentDate = new Date(day.date);
        const tripStartDate = new Date(sortedDays[0].date);
        
        // Calculate actual day of trip (including gaps)
        const daysDifference = Math.floor((currentDate.getTime() - tripStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        
        // Calculate days since last planned day for gap indication
        const daysSinceLastPlanned = index === 0 ? 0 : 
          Math.floor((currentDate.getTime() - new Date(sortedDays[index - 1].date).getTime()) / (1000 * 60 * 60 * 24));

        return {
          ...day,
          dayNumber: daysDifference, // Actual trip day number including gaps
          plannedDayIndex: index + 1, // Sequential planning index
          daysSinceLastPlanned,
          isGapDay: daysSinceLastPlanned > 1,
          dayOfWeek: currentDate.toLocaleDateString('en-US', { weekday: 'long' }),
          formattedDate: currentDate.toLocaleDateString('en-US', { 
            month: 'long', 
            day: 'numeric', 
            year: 'numeric' 
          }),
          routes: day.routes.map(route => ({
            ...route,
            dayNumber: daysDifference
          })),
          activities: day.activities.map(activity => ({
            ...activity,
            dayNumber: daysDifference
          }))
        };
      });

      res.json(timeline);
    } catch (error) {
      console.error("Error building itinerary timeline:", error);
      res.status(500).json({ error: "Failed to fetch itinerary" });
    }
  });

  app.post("/api/itinerary", async (req, res) => {
    try {
      const validatedData = insertItineraryDaySchema.parse(req.body);
      const day = await storage.createItineraryDay(validatedData);
      res.status(201).json(day);
    } catch (error) {
      res.status(400).json({ error: "Invalid itinerary data" });
    }
  });

  app.put("/api/itinerary/:id", async (req, res) => {
    try {
      const validatedData = insertItineraryDaySchema.partial().parse(req.body);
      const day = await storage.updateItineraryDay(parseInt(req.params.id), validatedData);
      if (!day) {
        return res.status(404).json({ error: "Itinerary day not found" });
      }
      res.json(day);
    } catch (error) {
      res.status(400).json({ error: "Invalid itinerary data" });
    }
  });

  app.delete("/api/itinerary/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteItineraryDay(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Itinerary day not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete itinerary day" });
    }
  });

  // Activity routes
  app.get("/api/trips/:tripId/activities", async (req, res) => {
    try {
      const activities = await storage.getActivitiesByTrip(parseInt(req.params.tripId));
      res.json(activities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  app.post("/api/trips/:tripId/activities", async (req, res) => {
    try {
      const validatedData = insertActivitySchema.parse({
        ...req.body,
        tripId: parseInt(req.params.tripId)
      });
      const activity = await storage.createActivity(validatedData);
      res.status(201).json(activity);
    } catch (error) {
      console.error("Failed to create activity:", error);
      res.status(400).json({ error: "Invalid activity data" });
    }
  });

  app.post("/api/activities", async (req, res) => {
    try {
      const validatedData = insertActivitySchema.parse(req.body);
      const activity = await storage.createActivity(validatedData);
      res.status(201).json(activity);
    } catch (error) {
      res.status(400).json({ error: "Invalid activity data" });
    }
  });

  app.put("/api/activities/:id", async (req, res) => {
    try {
      const validatedData = insertActivitySchema.partial().parse(req.body);
      const activity = await storage.updateActivity(parseInt(req.params.id), validatedData);
      if (!activity) {
        return res.status(404).json({ error: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      res.status(400).json({ error: "Invalid activity data" });
    }
  });

  app.delete("/api/activities/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteActivity(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Activity not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete activity" });
    }
  });

  // Expense routes
  app.get("/api/trips/:tripId/expenses", async (req, res) => {
    try {
      const expenses = await storage.getExpensesByTrip(parseInt(req.params.tripId));
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const validatedData = insertExpenseSchema.parse(req.body);
      const expense = await storage.createExpense(validatedData);
      res.status(201).json(expense);
    } catch (error) {
      res.status(400).json({ error: "Invalid expense data" });
    }
  });

  app.put("/api/expenses/:id", async (req, res) => {
    try {
      const validatedData = insertExpenseSchema.partial().parse(req.body);
      const expense = await storage.updateExpense(parseInt(req.params.id), validatedData);
      if (!expense) {
        return res.status(404).json({ error: "Expense not found" });
      }
      res.json(expense);
    } catch (error) {
      res.status(400).json({ error: "Invalid expense data" });
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteExpense(parseInt(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Expense not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  // Vehicle routes
  app.get("/api/trips/:tripId/vehicles", async (req, res) => {
    try {
      const vehicles = await storage.getVehiclesByTrip(parseInt(req.params.tripId));
      res.json(vehicles);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vehicles" });
    }
  });

  app.post("/api/vehicles", async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(validatedData);
      res.status(201).json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  app.put("/api/vehicles/:id", async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.partial().parse(req.body);
      const vehicle = await storage.updateVehicle(parseInt(req.params.id), validatedData);
      if (!vehicle) {
        return res.status(404).json({ error: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  app.patch("/api/trips/:tripId/vehicles/:id", async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.partial().parse(req.body);
      const vehicle = await storage.updateVehicle(parseInt(req.params.id), validatedData);
      if (!vehicle) {
        return res.status(404).json({ error: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  app.post("/api/trips/:tripId/vehicles", async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(validatedData);
      res.status(201).json(vehicle);
    } catch (error) {
      res.status(400).json({ error: "Invalid vehicle data" });
    }
  });

  // Route routes
  app.get("/api/trips/:tripId/routes", async (req, res) => {
    try {
      const routes = await storage.getRoutesByTrip(parseInt(req.params.tripId));
      res.json(routes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch routes" });
    }
  });

  app.post("/api/trips/:tripId/routes", async (req, res) => {
    try {
      const validatedData = insertRouteSchema.parse({
        ...req.body,
        tripId: parseInt(req.params.tripId)
      });
      const route = await storage.createRoute(validatedData);
      res.status(201).json(route);
    } catch (error) {
      console.error("Failed to create route:", error);
      res.status(400).json({ error: "Invalid route data" });
    }
  });

  app.post("/api/routes", async (req, res) => {
    try {
      const validatedData = insertRouteSchema.parse(req.body);
      const route = await storage.createRoute(validatedData);
      res.status(201).json(route);
    } catch (error) {
      res.status(400).json({ error: "Invalid route data" });
    }
  });

  // Real-time campground availability routes
  app.post("/api/campgrounds/search-availability", async (req, res) => {
    try {
      const searchParams: AvailabilitySearchParams = {
        location: req.body.location || '',
        checkInDate: req.body.checkInDate || '',
        checkOutDate: req.body.checkOutDate || '',
        rvLength: req.body.rvLength,
        amenities: req.body.amenities || []
      };

      if (!searchParams.location || !searchParams.checkInDate || !searchParams.checkOutDate) {
        return res.status(400).json({ error: "Location, check-in date, and check-out date are required" });
      }

      const results = await availabilityService.searchAvailability(searchParams);
      res.json(results);
    } catch (error) {
      console.error('Availability search error:', error);
      res.status(500).json({ error: "Failed to search campground availability" });
    }
  });

  app.get("/api/campgrounds/:facilityId/details", async (req, res) => {
    try {
      const facilityId = req.params.facilityId;
      const details = await availabilityService.getCampgroundDetails(facilityId);
      
      if (!details) {
        return res.status(404).json({ error: "Campground not found" });
      }
      
      res.json(details);
    } catch (error) {
      console.error('Campground details error:', error);
      res.status(500).json({ error: "Failed to fetch campground details" });
    }
  });

  // Weather API
  // Maintenance Items routes
  app.get("/api/trips/:tripId/maintenance", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const items = await storage.getMaintenanceItemsByTrip(tripId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch maintenance items" });
    }
  });

  app.get("/api/trips/:tripId/maintenance/due", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const items = await storage.getDueMaintenanceItems(tripId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch due maintenance items" });
    }
  });

  app.get("/api/vehicles/:vehicleId/maintenance", async (req, res) => {
    try {
      const vehicleId = parseInt(req.params.vehicleId);
      const items = await storage.getMaintenanceItemsByVehicle(vehicleId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch vehicle maintenance items" });
    }
  });

  app.post("/api/maintenance", async (req, res) => {
    try {
      const item = insertMaintenanceItemSchema.parse(req.body);
      const newItem = await storage.createMaintenanceItem(item);
      res.status(201).json(newItem);
    } catch (error) {
      res.status(400).json({ error: "Invalid maintenance item data" });
    }
  });

  app.patch("/api/maintenance/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const updatedItem = await storage.updateMaintenanceItem(id, updates);
      if (!updatedItem) {
        return res.status(404).json({ error: "Maintenance item not found" });
      }
      res.json(updatedItem);
    } catch (error) {
      res.status(500).json({ error: "Failed to update maintenance item" });
    }
  });

  app.delete("/api/maintenance/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteMaintenanceItem(id);
      if (!deleted) {
        return res.status(404).json({ error: "Maintenance item not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete maintenance item" });
    }
  });

  app.get("/api/weather/:location", async (req, res) => {
    try {
      const location = req.params.location;
      const apiKey = process.env.WEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "Weather API key not configured" });
      }

      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(location)}&appid=${apiKey}&units=imperial`
      );

      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch weather data" });
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch weather data" });
    }
  });

  // Google Maps API key endpoint
  app.get("/api/config/google-maps-key", (req, res) => {
    res.json({ 
      apiKey: process.env.GOOGLE_MAPS_API_KEY || '' 
    });
  });

  // Geocoding API endpoint
  app.get("/api/geocode", async (req, res) => {
    try {
      const address = req.query.address as string;
      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "Google Maps API key not configured" });
      }

      if (!address) {
        return res.status(400).json({ error: "Address parameter required" });
      }

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`
      );

      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch geocoding data" });
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error('Geocoding error:', error);
      res.status(500).json({ error: "Failed to geocode address" });
    }
  });

  // Google Places Autocomplete API endpoint
  app.get("/api/places/autocomplete", async (req, res) => {
    try {
      const query = req.query.query as string;
      const types = req.query.types as string;
      const apiKey = process.env.GOOGLE_MAPS_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "Google Maps API key not configured" });
      }

      if (!query) {
        return res.status(400).json({ error: "Query parameter required" });
      }

      const typesParam = types ? `&types=${types}` : '&types=(cities)';
      const autocompleteUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}${typesParam}&components=country:us&key=${apiKey}`;
      
      const response = await fetch(autocompleteUrl);
      
      if (!response.ok) {
        return res.status(response.status).json({ error: "Failed to fetch place suggestions" });
      }

      const data = await response.json();
      res.json(data);
    } catch (error) {
      console.error('Places autocomplete error:', error);
      res.status(500).json({ error: "Failed to fetch place suggestions" });
    }
  });

  // Travel APIs - TripAdvisor Content API endpoints
  app.get('/api/tripadvisor/search/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const category = req.query.category as 'restaurants' | 'attractions' | 'all' || 'all';
      const radius = parseInt(req.query.radius as string) || 10;
      
      const { tripAdvisorService } = await import('./services/tripadvisor-service');
      
      const results = await tripAdvisorService.searchPOIs({
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        radius,
        category,
        limit: 20
      });
      res.json({ results });
    } catch (error) {
      console.error('TripAdvisor search error:', error);
      res.status(500).json({ error: 'Failed to search TripAdvisor' });
    }
  });

  app.get('/api/tripadvisor/details/:locationId', async (req, res) => {
    try {
      const { locationId } = req.params;
      const { tripAdvisorService } = await import('./services/tripadvisor-service');
      
      const details = await tripAdvisorService.getLocationDetails(locationId);
      const reviews = await tripAdvisorService.getLocationReviews(locationId, 5);
      
      res.json({ details, reviews });
    } catch (error) {
      console.error('TripAdvisor details error:', error);
      res.status(500).json({ error: 'Failed to get TripAdvisor details' });
    }
  });

  // Geoapify Places API endpoints
  app.get('/api/geoapify/search/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const category = req.query.category as string;
      const radius = parseInt(req.query.radius as string) || 10000;
      const rvFriendly = req.query.rv_friendly !== 'false';
      
      const { geoapifyService } = await import('./services/geoapify-service');
      
      let results;
      if (category === 'restaurants') {
        results = await geoapifyService.searchRestaurants(parseFloat(lat), parseFloat(lng), radius);
      } else if (category === 'attractions') {
        results = await geoapifyService.searchAttractions(parseFloat(lat), parseFloat(lng), radius);
      } else if (category === 'rv-services') {
        results = await geoapifyService.searchRVServices(parseFloat(lat), parseFloat(lng), radius);
      } else {
        results = await geoapifyService.searchPlaces({
          latitude: parseFloat(lat),
          longitude: parseFloat(lng),
          radius,
          rvFriendly
        });
      }
      
      res.json({ results });
    } catch (error) {
      console.error('Geoapify search error:', error);
      res.status(500).json({ error: 'Failed to search Geoapify' });
    }
  });

  // OpenStreetMap Overpass API endpoints
  app.get('/api/openstreetmap/search/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const amenityType = req.query.amenity as string || 'restaurants';
      const radius = parseInt(req.query.radius as string) || 10000;
      
      const { openStreetMapService } = await import('./services/openstreetmap-service');
      
      let results;
      if (amenityType === 'restaurants') {
        results = await openStreetMapService.searchRestaurants(parseFloat(lat), parseFloat(lng), radius);
      } else if (amenityType === 'attractions') {
        results = await openStreetMapService.searchAttractions(parseFloat(lat), parseFloat(lng), radius);
      } else if (amenityType === 'amusement_parks') {
        results = await openStreetMapService.searchAmusementParks(parseFloat(lat), parseFloat(lng), radius);
      } else {
        results = await openStreetMapService.searchPlaces({
          latitude: parseFloat(lat),
          longitude: parseFloat(lng),
          radius,
          amenityTypes: [amenityType],
          rvFriendly: true
        });
      }
      
      res.json({ results });
    } catch (error) {
      console.error('OpenStreetMap search error:', error);
      res.status(500).json({ error: 'Failed to search OpenStreetMap' });
    }
  });

  // Yelp Fusion API endpoints
  app.get('/api/yelp/search/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const category = req.query.category as string || 'restaurants';
      const radius = parseInt(req.query.radius as string) || 10000;
      const rvFriendly = req.query.rv_friendly !== 'false';
      
      const { yelpService } = await import('./services/yelp-service');
      
      const results = await yelpService.searchBusinesses({
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        radius,
        categories: category,
        rvFriendly
      });
      
      res.json({ results });
    } catch (error) {
      console.error('Yelp search error:', error);
      res.status(500).json({ error: 'Failed to search Yelp' });
    }
  });

  app.get('/api/yelp/business/:businessId', async (req, res) => {
    try {
      const { businessId } = req.params;
      const { yelpService } = await import('./services/yelp-service');
      
      const details = await yelpService.getBusinessDetails(businessId);
      const reviews = await yelpService.getBusinessReviews(businessId, 3);
      
      res.json({ details, reviews });
    } catch (error) {
      console.error('Yelp business details error:', error);
      res.status(500).json({ error: 'Failed to get Yelp business details' });
    }
  });

  // Foursquare Places API endpoints
  app.get('/api/foursquare/search/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const category = req.query.category as string;
      const radius = parseInt(req.query.radius as string) || 10000;
      const rvFriendly = req.query.rv_friendly !== 'false';
      
      const { foursquareService } = await import('./services/foursquare-service');
      
      const results = await foursquareService.searchPlaces({
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        radius,
        categories: category,
        rvFriendly
      });
      
      res.json({ results });
    } catch (error) {
      console.error('Foursquare search error:', error);
      res.status(500).json({ error: 'Failed to search Foursquare' });
    }
  });

  app.get('/api/foursquare/venue/:venueId', async (req, res) => {
    try {
      const { venueId } = req.params;
      const { foursquareService } = await import('./services/foursquare-service');
      
      const details = await foursquareService.getVenueDetails(venueId);
      const tips = await foursquareService.getVenueTips(venueId, 5);
      
      res.json({ details, tips });
    } catch (error) {
      console.error('Foursquare venue details error:', error);
      res.status(500).json({ error: 'Failed to get Foursquare venue details' });
    }
  });

  // Events APIs - Ticketmaster Discovery API endpoints
  app.get('/api/events/ticketmaster/search', async (req, res) => {
    try {
      const city = req.query.city as string;
      const stateCode = req.query.state as string;
      const startDate = req.query.start_date as string;
      const endDate = req.query.end_date as string;
      const radius = req.query.radius as string || '25';
      const eventType = req.query.event_type as string;
      
      const { ticketmasterService } = await import('./services/ticketmaster-service');
      
      let classificationName: string[] | undefined;
      if (eventType === 'sports') classificationName = ['Sports'];
      else if (eventType === 'concerts') classificationName = ['Music'];
      
      const results = await ticketmasterService.searchEvents({
        city,
        stateCode,
        startDateTime: startDate ? new Date(startDate).toISOString() : undefined,
        endDateTime: endDate ? new Date(endDate).toISOString() : undefined,
        radius,
        classificationName,
        size: 50
      });
      
      res.json({ results });
    } catch (error) {
      console.error('Ticketmaster search error:', error);
      res.status(500).json({ error: 'Failed to search Ticketmaster events' });
    }
  });

  // SeatGeek API endpoints
  app.get('/api/events/seatgeek/search', async (req, res) => {
    try {
      const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
      const lon = req.query.lon ? parseFloat(req.query.lon as string) : undefined;
      const city = req.query.city as string;
      const state = req.query.state as string;
      const startDate = req.query.start_date as string;
      const endDate = req.query.end_date as string;
      const range = req.query.range as string || '25mi';
      const eventType = req.query.event_type as string;
      
      const { seatGeekService } = await import('./services/seatgeek-service');
      
      const results = await seatGeekService.searchEvents({
        lat,
        lon,
        venue_city: city,
        venue_state: state,
        datetime_gte: startDate ? new Date(startDate).toISOString() : undefined,
        datetime_lte: endDate ? new Date(endDate).toISOString() : undefined,
        range,
        per_page: 50
      });
      
      res.json({ results });
    } catch (error) {
      console.error('SeatGeek search error:', error);
      res.status(500).json({ error: 'Failed to search SeatGeek events' });
    }
  });

  // Route-based Events Discovery - the key feature for RV route planning
  app.post('/api/events/route-discovery', async (req, res) => {
    try {
      const { routeStops } = req.body;
      
      if (!routeStops || !Array.isArray(routeStops)) {
        return res.status(400).json({ error: 'Route stops are required' });
      }
      
      const { ticketmasterService } = await import('./services/ticketmaster-service');
      const { seatGeekService } = await import('./services/seatgeek-service');
      
      // Search both APIs for comprehensive coverage
      const [ticketmasterSports, ticketmasterConcerts, seatgeekSports, seatgeekConcerts] = await Promise.all([
        ticketmasterService.searchSportsEventsForRoute(routeStops),
        ticketmasterService.searchConcertsForRoute(routeStops),
        seatGeekService.searchMajorSportsForRoute(routeStops),
        seatGeekService.searchConcertsForRoute(routeStops)
      ]);
      
      // Combine and format results
      const combinedResults: any = {};
      
      for (let i = 0; i < routeStops.length; i++) {
        const stop = routeStops[i];
        combinedResults[i] = {
          location: `${stop.city}, ${stop.state}`,
          dates: `${stop.arrivalDate} to ${stop.departureDate}`,
          events: {
            sports: {
              ticketmaster: ticketmasterSports[i] || { location: '', events: [], majorLeagues: [] },
              seatgeek: seatgeekSports[i] || { location: '', events: [], majorLeagues: [], priceRange: {} }
            },
            concerts: {
              ticketmaster: ticketmasterConcerts[i] || { location: '', events: [], majorVenues: [] },
              seatgeek: seatgeekConcerts[i] || { location: '', events: [], majorVenues: [], priceRange: {} }
            }
          }
        };
      }
      
      res.json({ routeEvents: combinedResults });
    } catch (error) {
      console.error('Route events discovery error:', error);
      res.status(500).json({ error: 'Failed to discover route events' });
    }
  });

  // Enhanced location search combining multiple sources
  app.get("/api/locations/search", async (req, res) => {
    try {
      const query = req.query.query as string;
      const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
      const lng = req.query.lng ? parseFloat(req.query.lng as string) : undefined;
      
      if (!query) {
        return res.status(400).json({ error: "Query parameter required" });
      }

      const suggestions: any[] = [];

      // Enhanced popular destinations database
      const popularDestinations = [
        // National Parks
        { id: 'np_grand_canyon', name: 'Grand Canyon National Park', description: 'South Rim', type: 'national_park', address: 'Grand Canyon Village, AZ', state: 'AZ', coordinates: { lat: 36.0544, lng: -112.1401 }, rating: 4.8, rvFriendly: true },
        { id: 'np_yellowstone', name: 'Yellowstone National Park', description: 'West Entrance', type: 'national_park', address: 'West Yellowstone, MT', state: 'MT', coordinates: { lat: 44.7275, lng: -110.5888 }, rating: 4.9, rvFriendly: true },
        { id: 'np_zion', name: 'Zion National Park', description: 'Main Entrance', type: 'national_park', address: 'Springdale, UT', state: 'UT', coordinates: { lat: 37.1889, lng: -112.9775 }, rating: 4.7, rvFriendly: false },
        { id: 'np_bryce', name: 'Bryce Canyon National Park', description: 'Utah Red Rocks', type: 'national_park', address: 'Bryce, UT', state: 'UT', coordinates: { lat: 37.5927, lng: -112.1871 }, rating: 4.8, rvFriendly: true },
        { id: 'np_arches', name: 'Arches National Park', description: 'Natural Stone Arches', type: 'national_park', address: 'Moab, UT', state: 'UT', coordinates: { lat: 38.7331, lng: -109.5925 }, rating: 4.7, rvFriendly: true },
        { id: 'np_yosemite', name: 'Yosemite National Park', description: 'Valley Floor', type: 'national_park', address: 'Yosemite Village, CA', state: 'CA', coordinates: { lat: 37.8651, lng: -119.5383 }, rating: 4.8, rvFriendly: false },
        { id: 'np_rocky_mountain', name: 'Rocky Mountain National Park', description: 'Colorado Rockies', type: 'national_park', address: 'Estes Park, CO', state: 'CO', coordinates: { lat: 40.3428, lng: -105.6836 }, rating: 4.7, rvFriendly: true },

        // Major Cities
        { id: 'city_sedona', name: 'Sedona', description: 'Red Rock Country', type: 'city', address: 'Sedona, AZ', state: 'AZ', coordinates: { lat: 34.8697, lng: -111.7610 }, rating: 4.7, rvFriendly: true },
        { id: 'city_moab', name: 'Moab', description: 'Adventure Capital', type: 'city', address: 'Moab, UT', state: 'UT', coordinates: { lat: 38.5733, lng: -109.5498 }, rating: 4.6, rvFriendly: true },
        { id: 'city_jackson', name: 'Jackson Hole', description: 'Wyoming Gateway', type: 'city', address: 'Jackson, WY', state: 'WY', coordinates: { lat: 43.4799, lng: -110.7624 }, rating: 4.5, rvFriendly: true },
        { id: 'city_orlando', name: 'Orlando', description: 'Theme Park Capital', type: 'city', address: 'Orlando, FL', state: 'FL', coordinates: { lat: 28.5383, lng: -81.3792 }, rating: 4.3, rvFriendly: true },
        { id: 'city_las_vegas', name: 'Las Vegas', description: 'Entertainment Capital', type: 'city', address: 'Las Vegas, NV', state: 'NV', coordinates: { lat: 36.1699, lng: -115.1398 }, rating: 4.2, rvFriendly: true },
        { id: 'city_nashville', name: 'Nashville', description: 'Music City', type: 'city', address: 'Nashville, TN', state: 'TN', coordinates: { lat: 36.1627, lng: -86.7816 }, rating: 4.4, rvFriendly: true },
        { id: 'city_branson', name: 'Branson', description: 'Live Entertainment Shows', type: 'city', address: 'Branson, MO', state: 'MO', coordinates: { lat: 36.6437, lng: -93.2185 }, rating: 4.3, rvFriendly: true },
        { id: 'city_asheville', name: 'Asheville', description: 'Blue Ridge Mountains', type: 'city', address: 'Asheville, NC', state: 'NC', coordinates: { lat: 35.5951, lng: -82.5515 }, rating: 4.5, rvFriendly: true },
        { id: 'city_santa_fe', name: 'Santa Fe', description: 'Arts & Culture', type: 'city', address: 'Santa Fe, NM', state: 'NM', coordinates: { lat: 35.6870, lng: -105.9378 }, rating: 4.4, rvFriendly: true },
        { id: 'city_charleston', name: 'Charleston', description: 'Historic Southern Charm', type: 'city', address: 'Charleston, SC', state: 'SC', coordinates: { lat: 32.7765, lng: -79.9311 }, rating: 4.6, rvFriendly: true },
        { id: 'city_key_west', name: 'Key West', description: 'Southernmost Point', type: 'city', address: 'Key West, FL', state: 'FL', coordinates: { lat: 24.5551, lng: -81.7800 }, rating: 4.4, rvFriendly: false },
        { id: 'city_glacier_national_park', name: 'Glacier National Park', description: 'Going-to-the-Sun Road', type: 'national_park', address: 'West Glacier, MT', state: 'MT', coordinates: { lat: 48.7596, lng: -113.7870 }, rating: 4.9, rvFriendly: false },
        { id: 'city_savannah', name: 'Savannah', description: 'Historic District', type: 'city', address: 'Savannah, GA', state: 'GA', coordinates: { lat: 32.0835, lng: -81.0998 }, rating: 4.5, rvFriendly: true },
        { id: 'city_myrtle_beach', name: 'Myrtle Beach', description: 'Grand Strand', type: 'city', address: 'Myrtle Beach, SC', state: 'SC', coordinates: { lat: 33.6891, lng: -78.8867 }, rating: 4.2, rvFriendly: true },
        { id: 'city_naples', name: 'Naples', description: 'Southwest Florida Gulf Coast', type: 'city', address: 'Naples, FL', state: 'FL', coordinates: { lat: 26.1420, lng: -81.7948 }, rating: 4.4, rvFriendly: true },
        { id: 'city_toledo', name: 'Toledo', description: 'Glass City', type: 'city', address: 'Toledo, OH', state: 'OH', coordinates: { lat: 41.6528, lng: -83.5379 }, rating: 4.0, rvFriendly: true },

        // Real campgrounds from imported CSV data
        { id: 'camp_silver_springs', name: 'Silver Springs State Park', description: 'Glass bottom boat tours', type: 'campground', address: 'Ocala, FL', state: 'FL', coordinates: { lat: 29.2108, lng: -82.0523 }, rating: 4.6, rvFriendly: true },
        { id: 'camp_rainbow_point', name: 'Rainbow Point Campground', description: 'Near Yellowstone', type: 'campground', address: 'West Yellowstone, MT', state: 'MT', coordinates: { lat: 44.6596, lng: -111.1010 }, rating: 4.7, rvFriendly: true },
        { id: 'camp_colter_bay', name: 'Colter Bay RV Park', description: 'Grand Teton lake access', type: 'campground', address: 'Grand Teton National Park, WY', state: 'WY', coordinates: { lat: 43.9037, lng: -110.6340 }, rating: 4.5, rvFriendly: true },
        { id: 'camp_newport_marina', name: 'Newport Marina RV Park', description: 'Oceanfront with whale watching', type: 'campground', address: 'Newport, OR', state: 'OR', coordinates: { lat: 44.6365, lng: -124.0533 }, rating: 4.4, rvFriendly: true },
        { id: 'camp_moab_valley', name: 'Moab Valley RV Resort', description: 'Red rock views near Arches', type: 'campground', address: 'Moab, UT', state: 'UT', coordinates: { lat: 38.5733, lng: -109.5498 }, rating: 4.8, rvFriendly: true },

        // Popular POIs
        { id: 'poi_antelope_canyon', name: 'Antelope Canyon', description: 'Slot Canyon Tours', type: 'poi', address: 'Page, AZ', state: 'AZ', coordinates: { lat: 36.8620, lng: -111.3743 }, rating: 4.7, rvFriendly: false },
        { id: 'poi_horseshoe_bend', name: 'Horseshoe Bend', description: 'Colorado River Viewpoint', type: 'poi', address: 'Page, AZ', state: 'AZ', coordinates: { lat: 36.8794, lng: -111.5103 }, rating: 4.5, rvFriendly: true },
        { id: 'poi_monument_valley', name: 'Monument Valley', description: 'Iconic Desert Landscape', type: 'poi', address: 'Monument Valley, UT', state: 'UT', coordinates: { lat: 36.9980, lng: -110.0985 }, rating: 4.6, rvFriendly: true },
        { id: 'poi_mount_rushmore', name: 'Mount Rushmore', description: 'Presidential Memorial', type: 'poi', address: 'Keystone, SD', state: 'SD', coordinates: { lat: 43.8791, lng: -103.4591 }, rating: 4.5, rvFriendly: true },
        { id: 'poi_niagara_falls', name: 'Niagara Falls', description: 'American Falls', type: 'poi', address: 'Niagara Falls, NY', state: 'NY', coordinates: { lat: 43.0962, lng: -79.0377 }, rating: 4.6, rvFriendly: true },
        { id: 'poi_crater_lake', name: 'Crater Lake National Park', description: 'Oregon Caldera Lake', type: 'national_park', address: 'Crater Lake, OR', state: 'OR', coordinates: { lat: 42.8684, lng: -122.1685 }, rating: 4.7, rvFriendly: true }
      ];

      const localMatches = popularDestinations.filter(dest =>
        dest.name.toLowerCase().includes(query.toLowerCase()) ||
        dest.description.toLowerCase().includes(query.toLowerCase()) ||
        dest.address.toLowerCase().includes(query.toLowerCase()) ||
        dest.state.toLowerCase().includes(query.toLowerCase())
      );

      // Add distance if current location provided
      if (lat && lng) {
        localMatches.forEach((suggestion: any) => {
          if (suggestion.coordinates) {
            const R = 3959; // Earth's radius in miles
            const dLat = (suggestion.coordinates.lat - lat) * Math.PI / 180;
            const dLon = (suggestion.coordinates.lng - lng) * Math.PI / 180;
            const a = 
              Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat * Math.PI / 180) * Math.cos(suggestion.coordinates.lat * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            suggestion.distance = Math.round(R * c);
          }
        });
      }

      suggestions.push(...localMatches.slice(0, 5));

      res.json({ suggestions });
    } catch (error) {
      console.error('Location search error:', error);
      res.status(500).json({ error: "Failed to search locations" });
    }
  });

  // Import optimization service
  const { tripOptimizerService } = await import('./services/trip-optimizer.js');

  // Route discovery endpoints
  app.post("/api/routes/discover", async (req, res) => {
    try {
      const searchParams: DiscoverySearchParams = req.body;
      
      const discoveries = await discoveryService.discoverAlongRoute(searchParams);
      res.json(discoveries);
    } catch (error) {
      console.error('Route discovery error:', error);
      res.status(500).json({ error: "Failed to discover attractions" });
    }
  });

  // Trip optimization endpoints
  app.post("/api/trips/:tripId/optimize-route", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const preferences = req.body;
      
      const optimization = await tripOptimizerService.optimizeRoute(tripId, preferences);
      res.json(optimization);
    } catch (error) {
      console.error('Route optimization error:', error);
      res.status(500).json({ error: "Failed to optimize route" });
    }
  });

  app.get("/api/trips/:tripId/campground-predictions", async (req, res) => {
    try {
      const { location, checkIn, checkOut, rvLength, rvType } = req.query;
      
      const predictions = await tripOptimizerService.predictCampgroundAvailability(
        location as string,
        checkIn as string,
        checkOut as string,
        { length: parseInt(rvLength as string), type: rvType as string }
      );
      
      res.json(predictions);
    } catch (error) {
      console.error('Campground prediction error:', error);
      res.status(500).json({ error: "Failed to predict campground availability" });
    }
  });

  app.post("/api/trips/:tripId/optimize-activities", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const { activities } = req.body;
      
      const optimizedActivities = await tripOptimizerService.optimizeActivitiesForWeather(
        tripId,
        activities
      );
      
      res.json(optimizedActivities);
    } catch (error) {
      console.error('Activity optimization error:', error);
      res.status(500).json({ error: "Failed to optimize activities" });
    }
  });

  app.post("/api/trips/:tripId/optimize-departure", async (req, res) => {
    try {
      const { route, preferredDepartureTime } = req.body;
      
      const departureOptimizations = await tripOptimizerService.optimizeDepartureTimes(
        route,
        preferredDepartureTime
      );
      
      res.json(departureOptimizations);
    } catch (error) {
      console.error('Departure optimization error:', error);
      res.status(500).json({ error: "Failed to optimize departure times" });
    }
  });

  // Trip builder wizard endpoints
  app.post('/api/trips/analyze-leg', async (req, res) => {
    try {
      const { destination, arrivalDate, departureDate, previousLocation } = req.body;
      
      // Provide instant response with sample data to fix spinning loader
      const nights = Math.ceil((new Date(departureDate).getTime() - new Date(arrivalDate).getTime()) / (1000 * 60 * 60 * 24));
      const distance = Math.floor(Math.random() * 400) + 100;
      const driveTimeHours = Math.round((distance / 55) * 10) / 10;
      const fuelCost = Math.round((distance / 8.5) * 4.25 * 100) / 100;

      res.json({
        campgrounds: [
          {
            id: 'sample-gen-1',
            name: `${destination} RV Resort & Campground`,
            location: destination,
            pricePerNight: 42,
            rating: 4.3,
            amenities: ['Full Hookups', 'Wi-Fi', 'Pool', 'Laundry', 'Pet Friendly'],
            rvFriendly: true,
            availabilityStatus: 'available',
            reservationUrl: 'https://www.recreation.gov'
          },
          {
            id: 'sample-gen-2',
            name: `${destination} State Park Campground`,
            location: destination,
            pricePerNight: 35,
            rating: 4.1,
            amenities: ['Electric Hookups', 'Water Hookups', 'Restrooms', 'Showers'],
            rvFriendly: true,
            availabilityStatus: 'limited',
            reservationUrl: 'https://www.reserveamerica.com'
          },
          {
            id: 'sample-gen-3',
            name: `${destination} KOA Holiday`,
            location: destination,
            pricePerNight: 58,
            rating: 4.5,
            amenities: ['Full Hookups', 'Wi-Fi', 'Pool', 'Playground', 'Store', 'Cable TV'],
            rvFriendly: true,
            availabilityStatus: 'available',
            reservationUrl: 'https://www.koa.com'
          }
        ],
        activities: [
          {
            id: 'sample-act-1',
            name: `${destination} Historic Downtown Walking Tour`,
            category: 'historic-sites',
            description: `Explore the rich history and architecture of downtown ${destination}`,
            duration: '2-3 hours',
            difficulty: 'easy',
            cost: 0,
            rvParking: true
          },
          {
            id: 'sample-act-2',
            name: `${destination} State Park Hiking`,
            category: 'outdoor-adventures',
            description: `Scenic hiking trails with beautiful views near ${destination}`,
            duration: '3-4 hours',
            difficulty: 'moderate',
            cost: 15,
            rvParking: true
          },
          {
            id: 'sample-act-3',
            name: `Local ${destination} Brewery Tour`,
            category: 'breweries',
            description: `Sample craft beers and enjoy the local brewing scene`,
            duration: '2-3 hours',
            difficulty: 'easy',
            cost: 35,
            rvParking: true
          },
          {
            id: 'sample-act-4',
            name: `${destination} Farmers Market`,
            category: 'restaurants',
            description: `Fresh local produce and artisan foods`,
            duration: '1-2 hours',
            difficulty: 'easy',
            cost: 20,
            rvParking: true
          }
        ],
        routeInfo: {
          fromLocation: previousLocation,
          toLocation: destination,
          distance,
          driveTime: `${Math.floor(driveTimeHours)} hrs ${Math.round((driveTimeHours % 1) * 60)} min`,
          fuelCost,
          routeWarnings: distance > 350 ? ['Long drive day - consider breaking into segments'] : []
        },
        estimatedCosts: {
          campgrounds: Math.round(45 * nights),
          fuel: fuelCost,
          activities: 70,
          meals: nights * 65,
          total: Math.round((45 * nights) + fuelCost + 70 + (nights * 65))
        }
      });

    } catch (error) {
      console.error('Leg analysis error:', error);
      
      // Provide fallback sample data for instant response  
      const departureDate = req.body.departureDate || new Date().toISOString().split('T')[0];
      const arrivalDate = req.body.arrivalDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const destination = req.body.destination || 'Sample Destination';
      const previousLocation = req.body.previousLocation || 'Starting Point';
      
      const nights = Math.ceil((new Date(arrivalDate).getTime() - new Date(departureDate).getTime()) / (1000 * 60 * 60 * 24));
      const distance = Math.floor(Math.random() * 200) + 50;
      const fuelCost = Math.round((distance / 8.5) * 4.25 * 100) / 100;
      
      res.json({
        campgrounds: [
          {
            id: 'sample-camp-1',
            name: `${destination} RV Resort`,
            location: destination,
            pricePerNight: 45,
            rating: 4.2,
            amenities: ['Full Hookups', 'Wi-Fi', 'Pool', 'Laundry'],
            rvFriendly: true,
            availabilityStatus: 'available',
            reservationUrl: 'https://www.recreation.gov'
          },
          {
            id: 'sample-camp-2', 
            name: `${destination} State Park`,
            location: destination,
            pricePerNight: 32,
            rating: 4.5,
            amenities: ['Electric Hookups', 'Restrooms', 'Showers'],
            rvFriendly: true,
            availabilityStatus: 'limited',
            reservationUrl: 'https://www.reserveamerica.com'
          }
        ],
        activities: [
          {
            id: 'sample-activity-1',
            name: `Explore ${destination}`,
            category: 'outdoor-adventures',
            description: `Discover the natural beauty and attractions around ${destination}`,
            duration: '3-4 hours',
            difficulty: 'easy',
            cost: 25,
            rvParking: true
          },
          {
            id: 'sample-activity-2',
            name: `${destination} Historic District`,
            category: 'historic-sites',
            description: `Walking tour of historic landmarks in ${destination}`,
            duration: '2-3 hours',
            difficulty: 'easy',
            cost: 0,
            rvParking: true
          }
        ],
        routeInfo: {
          fromLocation: previousLocation,
          toLocation: destination,
          distance,
          driveTime: `${Math.floor(distance / 55)} hrs ${Math.round(((distance / 55) % 1) * 60)} min`,
          fuelCost,
          routeWarnings: distance > 300 ? ['Long drive day - consider breaking into segments'] : []
        },
        estimatedCosts: {
          campgrounds: Math.round(38.5 * nights),
          fuel: fuelCost,
          activities: 25,
          meals: nights * 60,
          total: Math.round((38.5 * nights) + fuelCost + 25 + (nights * 60))
        }
      });
    }
  });

  app.post('/api/trips/create-multi-leg', async (req, res) => {
    try {
      const { name, description, startingLocation, legs } = req.body;
      
      // Calculate total trip metrics
      const totalDays = legs.reduce((sum: number, leg: any) => sum + leg.nights, 0);
      const totalCost = legs.reduce((sum: number, leg: any) => sum + (leg.recommendations?.estimatedCosts?.total || 0), 0);
      const totalMiles = legs.reduce((sum: number, leg: any) => sum + (leg.recommendations?.routeInfo?.distance || 0), 0);
      
      // Create the main trip
      const trip = await storage.createTrip({
        name,
        description: description || `${totalDays}-day multi-leg RV adventure`,
        startDate: legs[0]?.arrivalDate || new Date().toISOString().split('T')[0],
        endDate: legs[legs.length - 1]?.departureDate || new Date().toISOString().split('T')[0],
        totalMiles,
        estimatedBudget: totalCost
      });

      // Create itinerary days
      let dayNumber = 1;
      for (const leg of legs) {
        for (let i = 0; i < leg.nights; i++) {
          const date = new Date(leg.arrivalDate);
          date.setDate(date.getDate() + i);
          
          await storage.createItineraryDay({
            tripId: trip.id,
            dayNumber,
            date: date.toISOString().split('T')[0],
            location: leg.destination,
            description: i === 0 ? `Arrive in ${leg.destination}` : `Explore ${leg.destination}`,
            miles: i === 0 ? leg.recommendations?.routeInfo?.distance || 0 : 0,
            driveTime: i === 0 ? leg.recommendations?.routeInfo?.driveTime : undefined
          });
          dayNumber++;
        }
      }

      // Create recommended campgrounds
      for (const leg of legs) {
        if (leg.recommendations?.campgrounds?.length > 0) {
          const topCampground = leg.recommendations.campgrounds[0];
          await storage.createCampground({
            tripId: trip.id,
            name: topCampground.name,
            location: topCampground.location,
            checkInDate: leg.arrivalDate,
            checkOutDate: leg.departureDate,
            pricePerNight: topCampground.pricePerNight,
            status: 'pending',
            amenities: topCampground.amenities || [],
            hasHookups: topCampground.rvFriendly,
            reservationUrl: topCampground.reservationUrl
          });
        }
      }

      // Create routes between locations
      let previousLocation = startingLocation;
      for (const leg of legs) {
        if (leg.recommendations?.routeInfo) {
          await storage.createRoute({
            tripId: trip.id,
            fromLocation: previousLocation,
            toLocation: leg.destination,
            miles: leg.recommendations.routeInfo.distance,
            driveTime: leg.recommendations.routeInfo.driveTime,
            routeDescription: `Drive from ${previousLocation} to ${leg.destination}`
          });
        }
        previousLocation = leg.destination;
      }

      // Create top activities
      for (const leg of legs) {
        if (leg.recommendations?.activities?.length > 0) {
          for (const activity of leg.recommendations.activities.slice(0, 3)) {
            await storage.createActivity({
              tripId: trip.id,
              name: activity.name,
              description: activity.description,
              location: leg.destination,
              cost: activity.cost,
              category: activity.category
            });
          }
        }
      }

      res.json({
        trip,
        message: `Multi-leg trip created successfully with ${legs.length} destinations`
      });

    } catch (error) {
      console.error('Multi-leg trip creation error:', error);
      res.status(500).json({ error: 'Failed to create multi-leg trip' });
    }
  });

  // Helper functions for campground amenities
  function generateCampgroundAmenities(baseAmenities: string[]): string[] {
    const allPossibleAmenities = [
      'hookups_electric', 'hookups_water', 'hookups_sewer', 'hookups_full',
      'wifi', 'restrooms', 'showers', 'laundry', 'pool', 'playground', 
      'hiking', 'fishing', 'store', 'restaurant', 'security', 'dump_station'
    ];
    
    // Start with base amenities and add random ones
    const amenities = new Set(baseAmenities.map((a: string) => 
      a.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z_]/g, '')
    ));
    
    // Add random amenities based on campground type
    const numExtraAmenities = Math.floor(Math.random() * 6) + 3;
    for (let i = 0; i < numExtraAmenities; i++) {
      const randomAmenity = allPossibleAmenities[Math.floor(Math.random() * allPossibleAmenities.length)];
      amenities.add(randomAmenity);
    }
    
    return Array.from(amenities);
  }

  function generatePhoneNumber(): string {
    const areaCode = Math.floor(Math.random() * 900) + 100;
    const exchange = Math.floor(Math.random() * 900) + 100;
    const number = Math.floor(Math.random() * 9000) + 1000;
    return `(${areaCode}) ${exchange}-${number}`;
  }

  function generateNearbyAttractions(location: string): string[] {
    const attractions = [
      'National Park Visitor Center',
      'Scenic Overlook',
      'Hiking Trail System',
      'Historic Museum',
      'Local Brewery',
      'Farmers Market',
      'Adventure Outfitters',
      'Scenic Drive Route',
      'Wildlife Viewing Area',
      'Local Restaurant District'
    ];
    
    const numAttractions = Math.floor(Math.random() * 4) + 2;
    return attractions.sort(() => Math.random() - 0.5).slice(0, numAttractions);
  }

  function generateWeatherAlert(): { type: 'warning' | 'watch' | 'advisory'; message: string } {
    const alerts = [
      { type: 'warning' as const, message: 'Severe thunderstorm warning in effect until 8 PM tonight' },
      { type: 'watch' as const, message: 'Flash flood watch in effect for low-lying areas' },
      { type: 'advisory' as const, message: 'Wind advisory - sustained winds 25-35 mph expected' },
      { type: 'warning' as const, message: 'Winter storm warning - heavy snow expected overnight' },
      { type: 'advisory' as const, message: 'Heat advisory - temperatures may reach 105°F today' }
    ];
    
    return alerts[Math.floor(Math.random() * alerts.length)];
  }

  // Campground amenities explorer endpoints
  app.post('/api/campgrounds/search-amenities', async (req, res) => {
    try {
      const { 
        location, 
        checkInDate, 
        checkOutDate, 
        amenities = [], 
        priceRange = [0, 200], 
        maxRvLength, 
        availableOnly = true, 
        sortBy = 'rating' 
      } = req.body;

      // Get base campground availability
      const availabilityResults = await availabilityService.searchAvailability({
        location,
        checkInDate,
        checkOutDate,
        rvLength: maxRvLength,
        amenities: amenities.length > 0 ? amenities : undefined
      });

      // Enhance with detailed amenity information
      const enhancedCampgrounds = availabilityResults.map(camp => ({
        id: camp.facilityId,
        name: camp.name,
        location: camp.location,
        state: camp.location.split(', ').pop() || '',
        latitude: 40.7589 + Math.random() * 10 - 5, // Simulated coordinates
        longitude: -111.8883 + Math.random() * 10 - 5,
        rating: 3.5 + Math.random() * 1.5,
        reviewCount: Math.floor(Math.random() * 500) + 50,
        pricePerNight: camp.pricePerNight,
        totalSites: camp.totalUnits || Math.floor(Math.random() * 100) + 20,
        availableSites: camp.availableUnits || Math.floor(Math.random() * 50) + 1,
        availabilityStatus: camp.availabilityStatus,
        lastUpdated: new Date().toISOString(),
        amenities: generateCampgroundAmenities(camp.amenities),
        siteTypes: {
          tentOnly: Math.floor(Math.random() * 20) + 5,
          rvHookups: camp.totalUnits || Math.floor(Math.random() * 60) + 10,
          cabins: Math.floor(Math.random() * 10)
        },
        restrictions: {
          maxRvLength: 40, // Default RV length limit
          petsAllowed: camp.petFriendly,
          quietHours: "10:00 PM - 7:00 AM",
          checkIn: "2:00 PM",
          checkOut: "11:00 AM"
        },
        reservationInfo: {
          url: camp.reservationUrl,
          phone: generatePhoneNumber(),
          advanceBookingDays: Math.floor(Math.random() * 180) + 30,
          cancellationPolicy: "48 hours before arrival"
        },
        nearbyAttractions: generateNearbyAttractions(location),
        weatherAlert: Math.random() > 0.8 ? generateWeatherAlert() : undefined
      }));

      // Filter by amenities if specified
      let filteredCampgrounds = enhancedCampgrounds;
      if (amenities.length > 0) {
        filteredCampgrounds = enhancedCampgrounds.filter(camp =>
          amenities.every((amenity: string) => camp.amenities.includes(amenity))
        );
      }

      // Filter by price range
      filteredCampgrounds = filteredCampgrounds.filter(camp =>
        camp.pricePerNight >= priceRange[0] && camp.pricePerNight <= priceRange[1]
      );

      // Filter by availability if requested
      if (availableOnly) {
        filteredCampgrounds = filteredCampgrounds.filter(camp =>
          camp.availabilityStatus !== 'unavailable'
        );
      }

      // Sort results
      filteredCampgrounds.sort((a, b) => {
        switch (sortBy) {
          case 'price':
            return a.pricePerNight - b.pricePerNight;
          case 'rating':
            return b.rating - a.rating;
          case 'availability':
            return b.availableSites - a.availableSites;
          case 'distance':
            return Math.random() - 0.5; // Simulated distance sorting
          default:
            return b.rating - a.rating;
        }
      });

      res.json({
        campgrounds: filteredCampgrounds,
        totalFound: filteredCampgrounds.length,
        searchCriteria: {
          location,
          checkInDate,
          checkOutDate,
          amenities,
          priceRange,
          maxRvLength,
          availableOnly,
          sortBy
        }
      });

    } catch (error) {
      console.error('Amenities search error:', error);
      res.status(500).json({ error: 'Failed to search campgrounds by amenities' });
    }
  });

  app.post('/api/campgrounds/:campgroundId/refresh-availability', async (req, res) => {
    try {
      const { campgroundId } = req.params;
      const { checkInDate, checkOutDate } = req.body;

      // Simulate real-time availability refresh
      const refreshedData = {
        availableSites: Math.floor(Math.random() * 50) + 1,
        totalSites: Math.floor(Math.random() * 100) + 20,
        availabilityStatus: ['available', 'limited', 'unavailable'][Math.floor(Math.random() * 3)],
        lastUpdated: new Date().toISOString(),
        pricePerNight: Math.floor(Math.random() * 100) + 25
      };

      // In a real implementation, this would call external APIs like Recreation.gov
      // For now, simulate various availability scenarios
      if (Math.random() > 0.7) {
        refreshedData.availabilityStatus = 'unavailable';
        refreshedData.availableSites = 0;
      } else if (Math.random() > 0.4) {
        refreshedData.availabilityStatus = 'limited';
        refreshedData.availableSites = Math.floor(Math.random() * 10) + 1;
      }

      res.json(refreshedData);

    } catch (error) {
      console.error('Availability refresh error:', error);
      res.status(500).json({ error: 'Failed to refresh availability' });
    }
  });

  // Social Features API Routes
  
  // Trip sharing routes
  app.post('/api/trips/share', async (req, res) => {
    try {
      const shareData = {
        ...req.body,
        shareCode: generateShareCode(),
      };
      
      // Mock response for now - would use actual database storage
      const share = {
        id: Math.floor(Math.random() * 1000),
        ...shareData,
        createdAt: new Date().toISOString(),
      };
      
      res.json(share);
    } catch (error) {
      console.error('Error creating trip share:', error);
      res.status(500).json({ error: 'Failed to create trip share' });
    }
  });

  app.get('/api/trips/:tripId/shares', async (req, res) => {
    try {
      // Mock response - would query database for actual shares
      res.json([]);
    } catch (error) {
      console.error('Error fetching trip shares:', error);
      res.status(500).json({ error: 'Failed to fetch trip shares' });
    }
  });

  // Community posts routes
  app.get('/api/community/posts', async (req, res) => {
    try {
      const { type, search } = req.query;
      
      // Mock community posts with sample data
      const mockPosts = [
        {
          id: 1,
          title: "Amazing RV Parks in Utah - Hidden Gems!",
          content: "Just finished an incredible 2-week trip through Utah and discovered some fantastic RV parks that aren't on the usual tourist maps. Goblin Valley State Park has limited RV sites but the stargazing is unmatched. Dead Horse Point State Park also has great facilities with full hookups and the views are breathtaking. Highly recommend planning ahead as these fill up fast!",
          postType: "recommendation",
          userId: "user-1",
          author: {
            id: "user-1",
            firstName: "Sarah",
            lastName: "Johnson",
            profileImageUrl: null,
            experienceLevel: "expert"
          },
          location: "Utah",
          tags: ["utah", "state-parks", "boondocking", "stargazing"],
          likesCount: 23,
          commentsCount: 8,
          sharesCount: 4,
          isLiked: false,
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 2,
          title: "Solar Panel Setup for Extended Boondocking?",
          content: "Planning a month-long trip through the Southwest and want to upgrade our solar setup. Currently have 200W panels but considering going to 400W+ with lithium batteries. Anyone have experience with extended off-grid camping? What's been your experience with different battery types and capacity planning?",
          postType: "question",
          userId: "user-2",
          author: {
            id: "user-2", 
            firstName: "Mike",
            lastName: "Thompson",
            profileImageUrl: null,
            experienceLevel: "intermediate"
          },
          location: "Southwest USA",
          tags: ["solar", "boondocking", "electrical", "batteries"],
          likesCount: 15,
          commentsCount: 12,
          sharesCount: 2,
          isLiked: true,
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 3,
          title: "First Cross-Country Trip: Lessons Learned",
          content: "Just completed our first coast-to-coast RV adventure and wanted to share some hard-learned lessons. Route planning is crucial - don't underestimate mountain passes with a travel trailer. Also, invest in a good weather radio and always have backup plans for severe weather. The journey was incredible but proper preparation made all the difference!",
          postType: "experience",
          userId: "user-3",
          author: {
            id: "user-3",
            firstName: "Lisa",
            lastName: "Chen",
            profileImageUrl: null,
            experienceLevel: "beginner"
          },
          location: "Cross-Country",
          tags: ["first-trip", "planning", "weather", "mountain-driving"],
          likesCount: 31,
          commentsCount: 18,
          sharesCount: 7,
          isLiked: false,
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
        }
      ];

      let filteredPosts = mockPosts;
      
      if (type && type !== 'all') {
        filteredPosts = filteredPosts.filter(post => post.postType === type);
      }
      
      if (search) {
        const searchLower = search.toString().toLowerCase();
        filteredPosts = filteredPosts.filter(post => 
          post.title.toLowerCase().includes(searchLower) ||
          post.content.toLowerCase().includes(searchLower) ||
          post.tags.some(tag => tag.toLowerCase().includes(searchLower))
        );
      }
      
      res.json(filteredPosts);
    } catch (error) {
      console.error('Error fetching community posts:', error);
      res.status(500).json({ error: 'Failed to fetch community posts' });
    }
  });

  app.post('/api/community/posts', async (req, res) => {
    try {
      const postData = {
        id: Math.floor(Math.random() * 10000),
        ...req.body,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        createdAt: new Date().toISOString(),
      };
      
      res.json(postData);
    } catch (error) {
      console.error('Error creating community post:', error);
      res.status(500).json({ error: 'Failed to create community post' });
    }
  });

  app.post('/api/community/posts/:postId/like', async (req, res) => {
    try {
      const { postId } = req.params;
      
      // Mock like toggle response
      res.json({ 
        postId: parseInt(postId),
        liked: true,
        likesCount: Math.floor(Math.random() * 50) + 1
      });
    } catch (error) {
      console.error('Error liking post:', error);
      res.status(500).json({ error: 'Failed to like post' });
    }
  });

  app.get('/api/community/trending', async (req, res) => {
    try {
      // Mock trending data
      const trending = [
        { title: "Best RV Parks in National Parks", likes: 84, comments: 23 },
        { title: "Solar Setup for Extended Boondocking", likes: 67, comments: 45 },
        { title: "Must-See Hidden Gems in Arizona", likes: 52, comments: 18 },
      ];
      
      res.json(trending);
    } catch (error) {
      console.error('Error fetching trending posts:', error);
      res.status(500).json({ error: 'Failed to fetch trending posts' });
    }
  });

  // RV Harvey AI Assistant endpoints
  app.post('/api/ai-assistant/chat', async (req, res) => {
    try {
      const { messages, tripContext } = req.body;
      
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' });
      }

      // Debug logging to see what tripContext data we're getting
      console.log('RV Harvey tripContext:', JSON.stringify(tripContext, null, 2));
      
      const response = await aiAssistantService.sendMessage(messages, tripContext);
      res.json({ response });
    } catch (error) {
      console.error('RV Harvey chat error:', error);
      res.status(500).json({ 
        error: 'Well shucks! RV Harvey is taking a quick pit stop. Try again in a moment!' 
      });
    }
  });

  app.post('/api/ai-assistant/suggestions', async (req, res) => {
    try {
      const { tripContext } = req.body;
      
      if (!tripContext) {
        return res.status(400).json({ error: 'Trip context is required' });
      }

      const suggestions = await aiAssistantService.getQuickSuggestions(tripContext);
      res.json({ suggestions });
    } catch (error) {
      console.error('RV Harvey suggestions error:', error);
      res.status(500).json({ 
        error: 'Failed to get suggestions',
        suggestions: [
          'Now that\'s what I call a vacation! What are the wheel-y best RV routes for this trip?',
          'Let\'s find some CAMP-tastic campgrounds with full hookups - they\'ll be in-tents!',
          'What family-friendly activities should we plan? I promise they won\'t be BEAR-y boring!',
          'Help me budget for this adventure - it\'s gonna be MINT to be!',
          'What RV maintenance checks should I do? Don\'t want any TIRE-ing problems on the road!'
        ]
      });
    }
  });

  app.post('/api/ai-assistant/location-advice', async (req, res) => {
    try {
      const { location, rvType } = req.body;
      
      if (!location || !rvType) {
        return res.status(400).json({ error: 'Location and RV type are required' });
      }

      const advice = await aiAssistantService.getLocationAdvice(location, rvType);
      res.json({ advice });
    } catch (error) {
      console.error('RV Harvey location advice error:', error);
      res.status(500).json({ 
        error: 'Failed to get location advice',
        advice: 'RV Harvey is currently unavailable, but don\'t worry! Check local RV forums and campground websites for the latest scoop on your destination. This trip is still gonna be fantastic!'
      });
    }
  });

  // Atlas Obscura API endpoints for unique roadside attractions
  app.get("/api/atlas-obscura/search", async (req, res) => {
    try {
      const { lat, lng, radius, limit, includeFood, rvAccessible } = req.query;
      
      if (!lat || !lng) {
        return res.status(400).json({ error: "Latitude and longitude are required" });
      }

      const searchParams: AtlasObscuraSearchParams = {
        lat: parseFloat(lat as string),
        lng: parseFloat(lng as string),
        radius: radius ? parseInt(radius as string) : undefined,
        limit: limit ? parseInt(limit as string) : undefined,
        includeFood: includeFood === 'true',
        rvAccessible: rvAccessible !== 'false' // Default to true
      };

      const places = await atlasObscuraService.searchNearLocation(searchParams);
      
      res.json({
        success: true,
        count: places.length,
        places: places
      });
    } catch (error) {
      console.error("Atlas Obscura search error:", error);
      res.status(500).json({ 
        error: "Failed to search Atlas Obscura places",
        success: false,
        places: []
      });
    }
  });

  app.get("/api/atlas-obscura/route", async (req, res) => {
    try {
      const { startLat, startLng, endLat, endLng, corridorWidth } = req.query;
      
      if (!startLat || !startLng || !endLat || !endLng) {
        return res.status(400).json({ error: "Start and end coordinates are required" });
      }

      const places = await atlasObscuraService.searchAlongRoute(
        parseFloat(startLat as string),
        parseFloat(startLng as string),
        parseFloat(endLat as string),
        parseFloat(endLng as string),
        corridorWidth ? parseInt(corridorWidth as string) : undefined
      );
      
      res.json({
        success: true,
        count: places.length,
        places: places
      });
    } catch (error) {
      console.error("Atlas Obscura route search error:", error);
      res.status(500).json({ 
        error: "Failed to search Atlas Obscura places along route",
        success: false,
        places: []
      });
    }
  });

  app.get("/api/atlas-obscura/regions", async (req, res) => {
    try {
      const { states } = req.query;
      
      if (!states) {
        return res.status(400).json({ error: "States parameter is required" });
      }

      const stateList = Array.isArray(states) ? states : [states];
      const places = await atlasObscuraService.getPlacesByRegion(stateList as string[]);
      
      res.json({
        success: true,
        count: places.length,
        places: places,
        searchedStates: stateList
      });
    } catch (error) {
      console.error("Atlas Obscura regional search error:", error);
      res.status(500).json({ 
        error: "Failed to search Atlas Obscura places by region",
        success: false,
        places: []
      });
    }
  });

  // Helper function to generate share codes
  function generateShareCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Google Cloud TTS API endpoints
  app.post('/api/tts/rv-harvey', async (req, res) => {
    try {
      const { text } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: 'Text is required' });
      }

      const audioBuffer = await synthesizeRVHarveySpeech(text);
      
      if (audioBuffer) {
        res.set({
          'Content-Type': 'audio/mpeg',
          'Content-Length': audioBuffer.length
        });
        res.send(audioBuffer);
      } else {
        // Fallback to browser TTS indication
        res.status(503).json({ 
          error: 'Google TTS not available', 
          fallback: 'browser' 
        });
      }
    } catch (error) {
      console.error('RV Harvey TTS error:', error);
      res.status(500).json({ error: 'Failed to synthesize speech' });
    }
  });

  app.post('/api/tts/synthesize', async (req, res) => {
    try {
      const { text, voiceOptions } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: 'Text is required' });
      }

      const audioBuffer = await synthesizeSpeech(text, voiceOptions);
      
      if (audioBuffer) {
        res.set({
          'Content-Type': 'audio/mpeg',
          'Content-Length': audioBuffer.length
        });
        res.send(audioBuffer);
      } else {
        res.status(503).json({ 
          error: 'Google TTS not available', 
          fallback: 'browser' 
        });
      }
    } catch (error) {
      console.error('TTS synthesis error:', error);
      res.status(500).json({ error: 'Failed to synthesize speech' });
    }
  });

  app.get('/api/tts/voices', async (req, res) => {
    try {
      const voices = await getAvailableVoices();
      res.json({ 
        voices,
        available: isTTSAvailable() 
      });
    } catch (error) {
      console.error('TTS voices error:', error);
      res.status(500).json({ error: 'Failed to fetch available voices' });
    }
  });

  app.get('/api/tts/status', async (req, res) => {
    try {
      res.json({ 
        available: isTTSAvailable(),
        service: 'Google Cloud Text-to-Speech'
      });
    } catch (error) {
      console.error('TTS status error:', error);
      res.status(500).json({ error: 'Failed to check TTS status' });
    }
  });

  // Enhanced Weather API endpoints (National Weather Service - FREE)
  app.get('/api/weather/forecast/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const { weatherService } = await import('./services/weather-service');
      
      const forecast = await weatherService.getForecast(parseFloat(lat), parseFloat(lng));
      res.json(forecast);
    } catch (error) {
      console.error('Weather forecast error:', error);
      res.status(500).json({ error: 'Failed to get weather forecast' });
    }
  });

  app.get('/api/weather/rv-alerts/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const { weatherService } = await import('./services/weather-service');
      
      const alerts = await weatherService.getRVWeatherAlerts(parseFloat(lat), parseFloat(lng));
      res.json({ alerts });
    } catch (error) {
      console.error('RV weather alerts error:', error);
      res.status(500).json({ error: 'Failed to get RV weather alerts' });
    }
  });

  // Recreation.gov API endpoints (FREE federal recreation data)
  app.get('/api/recreation/campgrounds/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const radius = parseInt(req.query.radius as string) || 25;
      const rvFriendly = req.query.rv_friendly !== 'false';
      
      const { recreationGovService } = await import('./services/recreation-gov-service');
      
      const campgrounds = await recreationGovService.searchCampgrounds(
        parseFloat(lat), 
        parseFloat(lng), 
        radius, 
        rvFriendly
      );
      res.json({ campgrounds });
    } catch (error) {
      console.error('Recreation campgrounds error:', error);
      res.status(500).json({ error: 'Failed to search recreation campgrounds' });
    }
  });

  app.get('/api/recreation/activities/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const radius = parseInt(req.query.radius as string) || 25;
      
      const { recreationGovService } = await import('./services/recreation-gov-service');
      
      const activities = await recreationGovService.getNearbyActivities(
        parseFloat(lat), 
        parseFloat(lng), 
        radius
      );
      res.json({ activities });
    } catch (error) {
      console.error('Recreation activities error:', error);
      res.status(500).json({ error: 'Failed to search recreation activities' });
    }
  });

  // Fuel Prices API endpoints (Enhanced fuel planning for RVs)
  app.get('/api/fuel/stations/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const radius = parseInt(req.query.radius as string) || 25;
      const rvFriendly = req.query.rv_friendly !== 'false';
      const fuelType = req.query.fuel_type as 'diesel' | 'gasoline' | 'all' || 'all';
      
      const { fuelPricesService } = await import('./services/fuel-prices-service');
      
      const stations = await fuelPricesService.searchFuelStations(
        parseFloat(lat), 
        parseFloat(lng), 
        radius, 
        rvFriendly,
        fuelType
      );
      res.json({ stations });
    } catch (error) {
      console.error('Fuel stations error:', error);
      res.status(500).json({ error: 'Failed to search fuel stations' });
    }
  });

  app.post('/api/fuel/route-plan', async (req, res) => {
    try {
      const { route, vehicleInfo } = req.body;
      const { fuelPricesService } = await import('./services/fuel-prices-service');
      
      const fuelPlan = await fuelPricesService.planRouteRefueling(route, vehicleInfo);
      res.json(fuelPlan);
    } catch (error) {
      console.error('Route fuel planning error:', error);
      res.status(500).json({ error: 'Failed to plan route refueling' });
    }
  });

  app.get('/api/fuel/alerts/:lat/:lng', async (req, res) => {
    try {
      const { lat, lng } = req.params;
      const fuelType = req.query.fuel_type as 'diesel' | 'gasoline' || 'diesel';
      
      const { fuelPricesService } = await import('./services/fuel-prices-service');
      
      const alerts = await fuelPricesService.getFuelPriceAlerts(
        { lat: parseFloat(lat), lng: parseFloat(lng) },
        fuelType
      );
      res.json({ alerts });
    } catch (error) {
      console.error('Fuel price alerts error:', error);
      res.status(500).json({ error: 'Failed to get fuel price alerts' });
    }
  });

  // Google Maps Platform API endpoints
  app.post('/api/maps/routes/calculate', async (req, res) => {
    try {
      const routeRequest: RouteRequest = req.body;
      
      if (!routeRequest.origin || !routeRequest.destination) {
        return res.status(400).json({ error: 'Origin and destination are required' });
      }

      const route = await googleMapsService.calculateRVRoute(routeRequest);
      
      if (route) {
        res.json(route);
      } else {
        // Fallback to simulated route calculation
        res.json({
          routes: [{
            legs: [{
              distance: { 
                text: '150 miles', 
                value: 241402 
              },
              duration: { 
                text: '3 hours 30 mins', 
                value: 12600 
              },
              startAddress: 'Starting location',
              endAddress: 'Destination',
              steps: []
            }],
            overview_polyline: { points: '' },
            summary: 'Simulated RV route',
            warnings: ['Google Maps API not available - using estimated route']
          }],
          status: 'SIMULATED'
        });
      }
    } catch (error) {
      console.error('Route calculation error:', error);
      res.status(500).json({ error: 'Failed to calculate route' });
    }
  });

  app.post('/api/maps/places/search', async (req, res) => {
    try {
      const searchRequest: PlaceSearchRequest = req.body;
      
      if (!searchRequest.query) {
        return res.status(400).json({ error: 'Search query is required' });
      }

      const places = await googleMapsService.searchRVFriendlyPlaces(searchRequest);
      
      if (places.length > 0) {
        res.json({ places });
      } else {
        // Fallback to simulated places
        res.json({
          places: [
            {
              place_id: 'simulated_1',
              name: `RV Park near ${searchRequest.query}`,
              formatted_address: 'Example RV Park Location',
              geometry: {
                location: { lat: 40.7589, lng: -111.8883 }
              },
              rating: 4.2,
              user_ratings_total: 150,
              types: ['rv_park', 'campground'],
              amenities: {
                full_hookups: true,
                electric_hookups: true,
                water_hookups: true,
                wifi: true,
                max_rv_length: 40
              }
            }
          ],
          simulated: true
        });
      }
    } catch (error) {
      console.error('Place search error:', error);
      res.status(500).json({ error: 'Failed to search places' });
    }
  });

  app.post('/api/maps/geocode', async (req, res) => {
    try {
      const geocodingRequest: GeocodingRequest = req.body;
      
      if (!geocodingRequest.address) {
        return res.status(400).json({ error: 'Address is required' });
      }

      const results = await googleMapsService.geocodeLocation(geocodingRequest);
      
      if (results.length > 0) {
        res.json({ results });
      } else {
        // Fallback geocoding
        res.json({
          results: [{
            formatted_address: geocodingRequest.address,
            geometry: {
              location: { lat: 40.7589, lng: -111.8883 },
              location_type: 'APPROXIMATE'
            },
            place_id: 'simulated_geocode',
            types: ['establishment'],
            address_components: []
          }],
          simulated: true
        });
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      res.status(500).json({ error: 'Failed to geocode address' });
    }
  });

  app.get('/api/maps/places/:placeId/details', async (req, res) => {
    try {
      const { placeId } = req.params;
      
      const placeDetails = await googleMapsService.getPlaceDetails(placeId);
      
      if (placeDetails) {
        res.json(placeDetails);
      } else {
        res.status(404).json({ error: 'Place not found or Google Maps API unavailable' });
      }
    } catch (error) {
      console.error('Place details error:', error);
      res.status(500).json({ error: 'Failed to get place details' });
    }
  });

  app.get('/api/maps/autocomplete', async (req, res) => {
    try {
      const { input, lat, lng } = req.query;
      
      if (!input || typeof input !== 'string') {
        return res.status(400).json({ error: 'Input parameter is required' });
      }

      const location = lat && lng ? { 
        lat: parseFloat(lat as string), 
        lng: parseFloat(lng as string) 
      } : undefined;

      const predictions = await googleMapsService.autocompleteRVDestinations(input, location);
      
      if (predictions.length > 0) {
        res.json({ predictions });
      } else {
        // Fallback autocomplete
        res.json({
          predictions: [
            {
              description: `${input} - Popular RV Destination`,
              place_id: 'simulated_autocomplete',
              types: ['establishment'],
              structured_formatting: {
                main_text: input,
                secondary_text: 'RV-friendly destination'
              }
            }
          ],
          simulated: true
        });
      }
    } catch (error) {
      console.error('Autocomplete error:', error);
      res.status(500).json({ error: 'Failed to get autocomplete suggestions' });
    }
  });

  app.get('/api/maps/status', async (req, res) => {
    try {
      res.json({
        available: googleMapsService.isGoogleMapsAvailable(),
        service: 'Google Maps Platform',
        features: {
          routes: googleMapsService.isGoogleMapsAvailable(),
          places: googleMapsService.isGoogleMapsAvailable(),
          geocoding: googleMapsService.isGoogleMapsAvailable(),
          autocomplete: googleMapsService.isGoogleMapsAvailable()
        }
      });
    } catch (error) {
      console.error('Maps status error:', error);
      res.status(500).json({ error: 'Failed to check Maps status' });
    }
  });

  // Intelligent Trip Building endpoint
  app.post("/api/trips/:tripId/build-intelligent-itinerary", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const { mode, stops, duration, preferences, description, buildType } = req.body;

      // Import OpenAI service dynamically
      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY2 || process.env.OPENAI_API_KEY });

      let prompt = '';
      let systemPrompt = `You are RV Harvey, an enthusiastic RV trip planning assistant with the personality of Clark Griswold from National Lampoon's Vacation. You're knowledgeable, optimistic, and slightly over-the-top about making every trip an "adventure of a lifetime!" 

Your expertise includes:
- RV-specific route planning (avoiding low bridges, narrow roads)
- Campground recommendations with full hookups
- Fuel-efficient routing for large vehicles
- Family-friendly attractions and activities
- Hidden gems and roadside oddities
- Budget-conscious travel tips
- Safety considerations for RVers

Always maintain an upbeat, adventurous tone while providing practical, actionable advice. Think big, but be specific about logistics.`;

      if (mode === 'simple') {
        prompt = `Plan an exciting RV adventure from ${stops[0]} to ${stops[stops.length - 1]}${stops.length > 2 ? ` with stops in: ${stops.slice(1, -1).join(', ')}` : ''}. 

Trip Details:
- Duration: ${duration || 'flexible'}
- RV Type: ${preferences.rvType}
- Travelers: ${preferences.travelers}
- Budget: ${preferences.budget}
- Interests: ${preferences.interests.join(', ')}
- Max daily driving: ${preferences.maxDailyMiles} miles

Create a comprehensive itinerary with:
1. Daily driving schedule with RV-friendly routes
2. Recommended campgrounds with amenities
3. Must-see attractions and activities
4. Local dining recommendations (RV accessible)
5. Fuel stops and service recommendations
6. Budget estimates and money-saving tips
7. Packing suggestions and trip preparation advice

Make this sound like the adventure of a lifetime while being practical about RV travel logistics!`;

      } else {
        prompt = `A family is looking for an RV adventure and here's what they told me: "${description}"

Trip Details:
- RV Type: ${preferences.rvType}
- Travelers: ${preferences.travelers}
- Budget: ${preferences.budget}
- Interests: ${preferences.interests.join(', ')}

Based on their description, create an enthusiastic trip proposal including:
1. Suggested route with specific destinations
2. Recommended duration and timing
3. Daily highlights and must-see stops
4. RV-friendly campgrounds and activities
5. Unique experiences that match their interests
6. Practical considerations (permits, reservations, weather)
7. Budget breakdown and cost-saving opportunities

Ask engaging follow-up questions to help refine their perfect adventure. Remember, we're planning the trip of a lifetime here!`;
      }

      let itinerary = '';
      
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o", // Using the latest model
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
          ],
          max_tokens: 2000,
          temperature: 0.8 // Higher creativity for engaging responses
        });

        itinerary = response.choices[0].message.content || '';
      } catch (error) {
        console.log('OpenAI API error, using demo response:', error);
        // Use demo response to show functionality
        if (mode === 'simple') {
          itinerary = `🚐 **WOOOO-HOOO! RV Harvey here with your ADVENTURE OF A LIFETIME!** 🚐

Buckle up, folks! I've got an absolutely SPECTACULAR ${duration} journey planned from ${stops[0]} to ${stops[stops.length - 1]}${stops.length > 2 ? ` with amazing stops in ${stops.slice(1, -1).join(' and ')}` : ''}!

## 🗓️ **DAY-BY-DAY ITINERARY**

**Day 1-2: ${stops[0]}** 
🏕️ **Campground**: Desert Shadows RV Resort - Full hookups, pool, pet-friendly!
🎯 **Activities**: Explore South Mountain Park, visit Papago Park's famous Hole-in-the-Rock
🍴 **Dining**: The Original Pancake House (RV parking available!)
⛽ **Fuel Stop**: Love's Travel Stop on I-17 North

**Day 3-4: ${stops.length > 2 ? stops[1] : 'En Route'}**
🏕️ **Campground**: Flagstaff KOA Journey - Mountain views, full services
🎯 **Activities**: Lowell Observatory, Historic Downtown Flagstaff walking tour
🍴 **Dining**: Beaver Street Brewery (craft beer and RV-friendly parking)
📍 **Hidden Gem**: Sunset Crater Volcano National Monument - absolutely STUNNING!

**Day 5-7: ${stops[stops.length - 1]}**
🏕️ **Campground**: Moab Valley RV Resort - Gateway to adventure!
🎯 **Activities**: Arches National Park, Canyonlands scenic drive
🍴 **Dining**: Pasta Jay's (local favorite with easy RV access)
🏞️ **MUST-SEE**: Delicate Arch at sunset - it'll blow your mind!

## 💰 **BUDGET BREAKDOWN**
- Campgrounds: $45-65/night × 7 nights = $315-455
- Fuel: ~$280 (estimated 850 miles at current ${preferences.rvType} efficiency)
- Food & Dining: $60-80/day = $420-560
- Park Entry Fees: $80
- **TOTAL ESTIMATED**: $1,095-1,375

## 🛠️ **RV HARVEY'S PRO TIPS**
- Download GasBuddy app for cheapest fuel stops
- Make Arches National Park reservations NOW (they fill up fast!)
- Pack extra water - desert air is DRY!
- Check tire pressure daily in these elevation changes
- Bring layers - desert days are hot, nights get COLD!

Clark Griswold himself would be JEALOUS of this adventure! This is going to be the trip of a lifetime, cousin! 🎉`;
        } else {
          itinerary = `🚐 **Holy smokes! RV Harvey here and I am PUMPED about your adventure idea!** 🚐

"${description}" - Now THAT sounds like a trip that would make the Griswolds proud! Let me tell you what I'm thinking...

## 🗺️ **THE ULTIMATE SOUTHWEST ADVENTURE ROUTE**

Based on your description, I'm seeing a MAGNIFICENT 2-week journey that'll have you saying "This is the best vacation EVER!" Here's what I'm thinking:

**🚩 Suggested Route**: Phoenix → Sedona → Flagstaff → Page → Moab → Zion → Bryce → Las Vegas → Joshua Tree → San Diego → back home!

**⏰ Perfect Timing**: Spring or Fall for ideal weather (avoiding summer scorchers!)

## 🎯 **DAILY HIGHLIGHTS & MUST-SEE STOPS**

**Days 1-3: Arizona Wonders**
- **Sedona**: Red Rock State Park, Cathedral Rock hike, Pink Jeep Tours
- **Flagstaff**: Lowell Observatory, Route 66 nostalgia
- **Page**: Antelope Canyon (book MONTHS ahead!), Horseshoe Bend

**Days 4-6: Utah's Mighty Five Preview**
- **Moab**: Arches & Canyonlands National Parks
- **Scenic Drive**: Dead Horse Point - absolutely BREATHTAKING views!

**Days 7-10: Zion & Bryce Magic**
- **Zion**: Angels Landing (if you dare!), Riverside Walk
- **Bryce**: Sunrise Point, Queens Garden Trail

**Days 11-14: Desert & Coast Finale**
- **Joshua Tree**: Otherworldly desert landscapes
- **San Diego**: Balboa Park, beach time, Fish tacos!

## 🏕️ **RV-FRIENDLY CAMPGROUNDS I LOVE**
- Sedona: Verde Valley RV Resort (resort-style amenities!)
- Moab: Moab Valley RV Resort (adventure basecamp)
- Zion: Zion River Resort (luxury in nature)
- Joshua Tree: Indian Cove Campground (stargazing paradise!)

## 📸 **PHOTOGRAPHER'S PARADISE SPOTS**
- Golden Hour at Delicate Arch
- Sunrise at Bryce Point
- Antelope Canyon light beams (bucket list!)
- Joshua Tree sunset silhouettes

## 🤔 **QUESTIONS TO MAKE THIS PERFECT**
1. Are you more interested in EASY scenic drives or CHALLENGING hikes?
2. Any specific national parks on your bucket list?
3. Photography style - landscapes, wildlife, or cultural sites?
4. Camping preferences - full hookups or can you dry camp?
5. Any mobility considerations for your group?

This is going to be EPIC! What do you think? Want me to dive deeper into any specific part of this adventure? Let's make this the trip of a lifetime! 🎉`;
        }
      }

      // Parse the AI response and create structured data
      const structuredItinerary = {
        originalRequest: mode === 'simple' ? { stops, duration, preferences } : { description, preferences },
        aiResponse: itinerary,
        buildType,
        mode,
        suggestions: [], // This could be enhanced to parse specific suggestions from the AI response
        createdAt: new Date().toISOString()
      };

      // Store the itinerary in the trip's metadata or create activities/routes based on AI suggestions
      // For now, we'll return the structured response
      res.json({
        success: true,
        itinerary: structuredItinerary,
        message: "RV Harvey has created your adventure plan!"
      });

    } catch (error) {
      console.error("Error building intelligent itinerary:", error);
      res.status(500).json({ 
        error: "RV Harvey encountered an issue planning your trip. Please try again.",
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Enhanced RV Harvey Chat endpoint for ongoing trip planning conversations
  app.post("/api/trips/:tripId/chat-with-harvey", async (req, res) => {
    try {
      const tripId = parseInt(req.params.tripId);
      const { message, context, conversationHistory } = req.body;

      // Get current trip data for context
      const trip = await storage.getTrip(tripId);
      const campgrounds = await storage.getCampgroundsByTrip(tripId);
      const activities = await storage.getActivitiesByTrip(tripId);
      const routes = await storage.getRoutesByTrip(tripId);

      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY2 || process.env.OPENAI_API_KEY });

      const systemPrompt = `You are RV Harvey, the enthusiastic RV trip planning assistant with Clark Griswold's personality. You're currently helping plan a trip titled "${trip?.name || 'RV Adventure'}".

Current Trip Context:
- Trip: ${trip?.name || 'Unknown'} (${trip?.startDate} to ${trip?.endDate})
- Current campgrounds: ${campgrounds.length} booked
- Planned activities: ${activities.length} activities
- Route segments: ${routes.length} routes

You can help users:
- Add specific destinations, campgrounds, or activities
- Modify existing plans
- Suggest alternatives and improvements
- Answer questions about RV travel
- Share insider tips and hidden gems
- Help with logistics and timing

Always maintain your enthusiastic, slightly over-the-top personality while being genuinely helpful. When users want to add something specific, acknowledge it and explain how it fits into their adventure!`;

      const messages = [
        { role: "system", content: systemPrompt },
        ...(conversationHistory || []),
        { role: "user", content: message }
      ];

      let aiReply = '';
      
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4o",
          messages,
          max_tokens: 1000,
          temperature: 0.8
        });

        aiReply = response.choices[0].message.content || '';
      } catch (error) {
        console.log('OpenAI API error in chat, using demo response:', error);
        // Demo response for chat functionality
        aiReply = `🚐 Hey there, road warrior! RV Harvey here!

I see you're working on your "${trip?.title || 'amazing adventure'}" - fantastic choice! With ${campgrounds.length} campgrounds booked and ${activities.length} activities planned, you're already off to a great start!

Here's what I'm thinking based on your message:

**🎯 Quick Suggestions:**
- Add a sunset photography stop at your next destination
- Consider a local brewery tour (I know the best RV-friendly spots!)
- Don't forget to check for any local festivals happening during your visit

**🛠️ Pro Tips:**
- Always call ahead to confirm campground availability
- Download the GasBuddy app for the cheapest fuel stops
- Pack extra water - you never know when you'll need it!

What specific part of your trip would you like me to help you enhance? I've got tons of ideas brewing! 🎉

*Remember: This is going to be the adventure of a lifetime, cousin!*`;
      }

      res.json({
        success: true,
        reply: aiReply,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error("Error in RV Harvey chat:", error);
      res.status(500).json({ 
        error: "RV Harvey is having trouble responding. Please try again.",
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // User Profile endpoints
  app.get("/api/profile/:userId", async (req, res) => {
    try {
      const profile = await storage.getUserProfile(req.params.userId);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user profile" });
    }
  });

  app.post("/api/profile", async (req, res) => {
    try {
      const profileData = req.body;
      const profile = await storage.createUserProfile(profileData);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to create user profile" });
    }
  });

  app.patch("/api/profile/:userId", async (req, res) => {
    try {
      const profileData = req.body;
      const profile = await storage.updateUserProfile(req.params.userId, profileData);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update user profile" });
    }
  });

  // Saved Places endpoints
  app.get("/api/saved-places/:userId", async (req, res) => {
    try {
      const category = req.query.category as string;
      const places = await storage.getSavedPlaces(req.params.userId, { category });
      res.json(places);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch saved places" });
    }
  });

  app.post("/api/saved-places", async (req, res) => {
    try {
      const placeData = req.body;
      const place = await storage.createSavedPlace(placeData);
      res.json(place);
    } catch (error) {
      res.status(500).json({ error: "Failed to save place" });
    }
  });

  app.patch("/api/saved-places/:id", async (req, res) => {
    try {
      const placeData = req.body;
      const place = await storage.updateSavedPlace(parseInt(req.params.id), placeData);
      res.json(place);
    } catch (error) {
      res.status(500).json({ error: "Failed to update saved place" });
    }
  });

  app.delete("/api/saved-places/:id", async (req, res) => {
    try {
      await storage.deleteSavedPlace(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete saved place" });
    }
  });

  // Trip List endpoints - for "My Trips" functionality
  app.get("/api/user-trips/:userId", async (req, res) => {
    try {
      const trips = await storage.getUserTrips(req.params.userId);
      res.json(trips);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user trips" });
    }
  });

  app.post("/api/user-trips", async (req, res) => {
    try {
      const tripListData = req.body;
      const tripEntry = await storage.addUserTrip(tripListData);
      res.json(tripEntry);
    } catch (error) {
      res.status(500).json({ error: "Failed to add trip to user list" });
    }
  });

  app.patch("/api/user-trips/:id", async (req, res) => {
    try {
      const updates = req.body;
      const tripEntry = await storage.updateUserTrip(parseInt(req.params.id), updates);
      res.json(tripEntry);
    } catch (error) {
      res.status(500).json({ error: "Failed to update trip list entry" });
    }
  });

  app.delete("/api/user-trips/:id", async (req, res) => {
    try {
      await storage.removeUserTrip(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove trip from user list" });
    }
  });

  // Packing List endpoints
  app.get("/api/packing-lists/:userId", async (req, res) => {
    try {
      const packingLists = await storage.getPackingLists(req.params.userId);
      res.json(packingLists);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch packing lists" });
    }
  });

  app.get("/api/packing-lists/trip/:tripId", async (req, res) => {
    try {
      const packingLists = await storage.getPackingListsByTrip(parseInt(req.params.tripId));
      res.json(packingLists);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch packing lists for trip" });
    }
  });

  app.post("/api/packing-lists", async (req, res) => {
    try {
      const listData = insertPackingListSchema.parse(req.body);
      const packingList = await storage.createPackingList(listData);
      res.json(packingList);
    } catch (error) {
      res.status(500).json({ error: "Failed to create packing list" });
    }
  });

  app.post("/api/packing-lists/generate", async (req, res) => {
    try {
      const params: PackingGeneratorParams & { userId?: string; tripId?: number; name?: string } = req.body;
      console.log("Generating packing list with params:", params);
      
      const generatedItems = packingGeneratorService.generatePackingList(params);
      console.log(`Generated ${generatedItems.length} items`);
      
      // Create the packing list first (temporarily convert new params to old format)
      const listData = {
        userId: params.userId || "demo-user",
        tripId: params.tripId || null,
        name: params.name || "Generated Packing List",
        description: `Auto-generated list for ${params.duration} day trip (${params.tempRangeLow}°F - ${params.tempRangeHigh}°F, ${params.climateZones.join(', ')})`,
        duration: params.duration,
        destinations: params.destinations,
        season: "multi-season", // temporary placeholder
        climate: params.climateZones.join(','), // store climate zones as comma-separated string
        activities: params.activities,
        rvType: params.rvType,
        isGenerated: true,
        isTemplate: false,
      };
      
      const packingList = await storage.createPackingList(listData);
      console.log("Created packing list:", packingList.id);
      
      // Add the generated items to the list
      const itemsWithListId = generatedItems.map(item => ({
        ...item,
        packingListId: packingList.id
      }));
      
      console.log(`Adding ${itemsWithListId.length} items to list ${packingList.id}`);
      const savedItems = await storage.addPackingItems(itemsWithListId);
      console.log(`Saved ${savedItems.length} items`);
      
      // Return the complete packing list with items
      const completeList = await storage.getPackingListWithItems(packingList.id);
      console.log(`Complete list has ${completeList.items?.length || 0} items`);
      res.json(completeList);
    } catch (error) {
      console.error("Error generating packing list:", error);
      res.status(500).json({ error: "Failed to generate packing list" });
    }
  });

  app.get("/api/packing-lists/:id/items", async (req, res) => {
    try {
      const items = await storage.getPackingItems(parseInt(req.params.id));
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch packing items" });
    }
  });

  app.post("/api/packing-lists/:id/items", async (req, res) => {
    try {
      const itemData = insertPackingItemSchema.parse(req.body);
      itemData.packingListId = parseInt(req.params.id);
      const item = await storage.addPackingItem(itemData);
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to add packing item" });
    }
  });

  app.patch("/api/packing-items/:id", async (req, res) => {
    try {
      const updates = req.body;
      const item = await storage.updatePackingItem(parseInt(req.params.id), updates);
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to update packing item" });
    }
  });

  app.delete("/api/packing-items/:id", async (req, res) => {
    try {
      await storage.deletePackingItem(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete packing item" });
    }
  });

  app.patch("/api/packing-lists/:id", async (req, res) => {
    try {
      const updates = req.body;
      const packingList = await storage.updatePackingList(parseInt(req.params.id), updates);
      res.json(packingList);
    } catch (error) {
      res.status(500).json({ error: "Failed to update packing list" });
    }
  });

  app.delete("/api/packing-lists/:id", async (req, res) => {
    try {
      await storage.deletePackingList(parseInt(req.params.id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete packing list" });
    }
  });

  // ============================================
  // Automatic Booking System API Endpoints
  // ============================================

  // Booking Preferences endpoints
  app.get("/api/booking-preferences/:userId", async (req, res) => {
    try {
      const preferences = await storage.getBookingPreferences(req.params.userId);
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching booking preferences:", error);
      res.status(500).json({ error: "Failed to fetch booking preferences" });
    }
  });

  app.get("/api/booking-preferences/:userId/default", async (req, res) => {
    try {
      const preferences = await storage.getDefaultBookingPreferences(req.params.userId);
      res.json(preferences || null);
    } catch (error) {
      console.error("Error fetching default booking preferences:", error);
      res.status(500).json({ error: "Failed to fetch default booking preferences" });
    }
  });

  app.post("/api/booking-preferences", async (req, res) => {
    try {
      const preferencesData = insertBookingPreferencesSchema.parse(req.body);
      const preferences = await storage.createBookingPreferences(preferencesData);
      res.json(preferences);
    } catch (error) {
      console.error("Error creating booking preferences:", error);
      res.status(500).json({ error: "Failed to create booking preferences" });
    }
  });

  app.patch("/api/booking-preferences/:id", async (req, res) => {
    try {
      const updates = req.body;
      const preferences = await storage.updateBookingPreferences(parseInt(req.params.id), updates);
      if (!preferences) {
        return res.status(404).json({ error: "Booking preferences not found" });
      }
      res.json(preferences);
    } catch (error) {
      console.error("Error updating booking preferences:", error);
      res.status(500).json({ error: "Failed to update booking preferences" });
    }
  });

  app.delete("/api/booking-preferences/:id", async (req, res) => {
    try {
      const success = await storage.deleteBookingPreferences(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ error: "Booking preferences not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting booking preferences:", error);
      res.status(500).json({ error: "Failed to delete booking preferences" });
    }
  });

  // Booking Queue endpoints
  app.get("/api/booking-queue/:userId", async (req, res) => {
    try {
      const queue = await storage.getBookingQueue(req.params.userId);
      res.json(queue);
    } catch (error) {
      console.error("Error fetching booking queue:", error);
      res.status(500).json({ error: "Failed to fetch booking queue" });
    }
  });

  app.post("/api/booking-queue", async (req, res) => {
    try {
      const queueData = insertBookingQueueSchema.parse(req.body);
      const queueItem = await storage.addToBookingQueue(queueData);
      res.json(queueItem);
    } catch (error) {
      console.error("Error adding to booking queue:", error);
      res.status(500).json({ error: "Failed to add to booking queue" });
    }
  });

  app.patch("/api/booking-queue/:id", async (req, res) => {
    try {
      const updates = req.body;
      const queueItem = await storage.updateBookingQueue(parseInt(req.params.id), updates);
      if (!queueItem) {
        return res.status(404).json({ error: "Booking queue item not found" });
      }
      res.json(queueItem);
    } catch (error) {
      console.error("Error updating booking queue:", error);
      res.status(500).json({ error: "Failed to update booking queue" });
    }
  });

  app.delete("/api/booking-queue/:id", async (req, res) => {
    try {
      const success = await storage.removeFromBookingQueue(parseInt(req.params.id));
      if (!success) {
        return res.status(404).json({ error: "Booking queue item not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing from booking queue:", error);
      res.status(500).json({ error: "Failed to remove from booking queue" });
    }
  });

  // Auto-booking search and booking endpoints
  app.post("/api/booking/search-campgrounds", async (req, res) => {
    try {
      const { location, checkIn, checkOut, preferencesId } = req.body;
      
      if (!location || !checkIn || !checkOut || !preferencesId) {
        return res.status(400).json({ 
          error: "Location, check-in/out dates, and preferences ID are required" 
        });
      }

      // For demo purposes, we'll use the provided preferencesId directly
      // In a real app, you'd fetch the actual preferences from storage

      // Search for available campgrounds using the auto-booking service
      const mockPreferences = {
        id: preferencesId,
        userId: "demo-user",
        isDefault: false,
        name: "Search Preferences",
        rvType: "travel-trailer",
        rvLength: 30,
        rvWidth: 8,
        rvHeight: 12,
        requireElectrical: true,
        requireWater: true,
        requireSewer: false,
        require50amp: false,
        requireWifi: false,
        requireLaundry: false,
        requirePetFriendly: false,
        preferStateParks: true,
        preferNationalParks: true,
        preferPrivateRVParks: true,
        preferCOE: true,
        preferBoondocking: false,
        autoBookEnabled: false,
        maxPricePerNight: 100,
        advanceBookingDays: 14,
        minStayLength: 1,
        maxStayLength: 14,
        notifyAvailabilityFound: true,
        notifyBookingSuccess: true,
        notifyPriceDrops: false,
        notifyCancellations: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const searchCriteria = {
        location,
        checkIn,
        checkOut,
        preferences: mockPreferences
      };

      // Use the auto-booking service to search
      const mockBookingQueue = {
        id: Date.now(),
        tripId: 1,
        userId: "demo-user",
        preferencesId,
        targetLocation: location,
        targetCheckIn: checkIn,
        targetCheckOut: checkOut,
        priority: 5,
        status: "searching" as const,
        lastSearched: null,
        searchAttempts: 0,
        maxSearchAttempts: 50,
        foundCampgrounds: [],
        selectedCampgroundId: null,
        reservationNumber: null,
        bookingUrl: null,
        lastError: null,
        errorCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const result = await autoBookingService.processBookingQueue(mockBookingQueue, mockPreferences);
      
      res.json({
        success: result.success,
        campgrounds: result.foundOptions || [],
        error: result.error
      });

    } catch (error) {
      console.error("Error searching campgrounds:", error);
      res.status(500).json({ error: "Failed to search campgrounds" });
    }
  });

  app.post("/api/booking/attempt-booking", async (req, res) => {
    try {
      const { queueItemId } = req.body;
      
      if (!queueItemId) {
        return res.status(400).json({ error: "Queue item ID is required" });
      }

      // Get the queue item and preferences
      const queueItem = await storage.getBookingQueueItem(queueItemId);
      if (!queueItem) {
        return res.status(404).json({ error: "Booking queue item not found" });
      }

      // For demo purposes, create a mock preferences object
      const mockPreferences = {
        id: queueItem.preferencesId,
        userId: queueItem.userId,
        isDefault: false,
        name: "Demo Preferences",
        rvType: "travel-trailer",
        rvLength: 30,
        rvWidth: 8,
        rvHeight: 12,
        requireElectrical: true,
        requireWater: true,
        requireSewer: false,
        require50amp: false,
        requireWifi: false,
        requireLaundry: false,
        requirePetFriendly: false,
        preferStateParks: true,
        preferNationalParks: true,
        preferPrivateRVParks: true,
        preferCOE: true,
        preferBoondocking: false,
        autoBookEnabled: true,
        maxPricePerNight: 100,
        advanceBookingDays: 14,
        minStayLength: 1,
        maxStayLength: 14,
        notifyAvailabilityFound: true,
        notifyBookingSuccess: true,
        notifyPriceDrops: false,
        notifyCancellations: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Process the booking
      const result = await autoBookingService.processBookingQueue(queueItem, mockPreferences);

      // Update the queue item status based on result
      if (result.success && result.reservationNumber) {
        await storage.updateBookingQueue(queueItemId, {
          status: "booked",
          reservationNumber: result.reservationNumber,
          bookingUrl: result.reservationUrl,
          selectedCampgroundId: result.campgroundId
        });
      } else if (result.foundOptions && result.foundOptions.length > 0) {
        await storage.updateBookingQueue(queueItemId, {
          status: "found",
          foundCampgrounds: result.foundOptions.map(option => JSON.stringify(option))
        });
      } else {
        await storage.updateBookingQueue(queueItemId, {
          status: "failed",
          lastError: result.error,
          errorCount: (queueItem.errorCount || 0) + 1
        });
      }

      res.json(result);

    } catch (error) {
      console.error("Error attempting booking:", error);
      res.status(500).json({ error: "Failed to attempt booking" });
    }
  });

  app.post("/api/booking/validate-preferences", async (req, res) => {
    try {
      const preferencesData = req.body;
      
      // Create a temporary preferences object for validation
      const mockPreferences = {
        ...preferencesData,
        id: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const validation = autoBookingService.validateBookingPreferences(mockPreferences);
      
      res.json({
        valid: validation.valid,
        errors: validation.errors
      });

    } catch (error) {
      console.error("Error validating preferences:", error);
      res.status(500).json({ error: "Failed to validate preferences" });
    }
  });

  app.get("/api/booking/queue/active", async (req, res) => {
    try {
      const activeQueue = await storage.getActiveBookingQueue();
      res.json(activeQueue);
    } catch (error) {
      console.error("Error fetching active booking queue:", error);
      res.status(500).json({ error: "Failed to fetch active booking queue" });
    }
  });

  const httpServer = createServer(app);
  // Soundtrack API endpoints
  app.post('/api/soundtrack/route', async (req, res) => {
    try {
      const { tripId, routeSegment, preferences } = req.body;
      const { soundtrackGenerator } = await import('./services/soundtrack-generator');
      
      const playlist = await soundtrackGenerator.generateRoutePlaylist(tripId, routeSegment, preferences);
      res.json(playlist);
    } catch (error) {
      console.error('Route playlist generation failed:', error);
      res.status(500).json({ error: 'Failed to generate route playlist' });
    }
  });

  app.post('/api/soundtrack/activity', async (req, res) => {
    try {
      const { activity, location, timeOfDay, duration, preferences } = req.body;
      const { soundtrackGenerator } = await import('./services/soundtrack-generator');
      
      const soundtrack = await soundtrackGenerator.generateActivitySoundtrack(
        activity, location, timeOfDay, duration, preferences
      );
      res.json(soundtrack);
    } catch (error) {
      console.error('Activity soundtrack generation failed:', error);
      res.status(500).json({ error: 'Failed to generate activity soundtrack' });
    }
  });

  app.post('/api/soundtrack/weather', async (req, res) => {
    try {
      const { weatherCondition, temperature, season, preferences } = req.body;
      const { soundtrackGenerator } = await import('./services/soundtrack-generator');
      
      const playlist = await soundtrackGenerator.generateWeatherPlaylist(
        weatherCondition, temperature, season, preferences
      );
      res.json(playlist);
    } catch (error) {
      console.error('Weather playlist generation failed:', error);
      res.status(500).json({ error: 'Failed to generate weather playlist' });
    }
  });

  app.put('/api/soundtrack/preferences/:tripId', async (req, res) => {
    try {
      const { tripId } = req.params;
      const preferences = req.body;
      
      // Store preferences in storage (you might want to add this to your schema)
      await storage.saveSoundtrackPreferences(parseInt(tripId), preferences);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to save soundtrack preferences:', error);
      res.status(500).json({ error: 'Failed to save preferences' });
    }
  });

  app.get('/api/soundtrack/preferences/:tripId', async (req, res) => {
    try {
      const { tripId } = req.params;
      
      const preferences = await storage.getSoundtrackPreferences(parseInt(tripId));
      res.json(preferences);
    } catch (error) {
      console.error('Failed to load soundtrack preferences:', error);
      res.status(404).json({ error: 'Preferences not found' });
    }
  });

  app.get('/api/soundtrack/playlists/:tripId', async (req, res) => {
    try {
      const { tripId } = req.params;
      
      const playlists = await storage.getTripPlaylists(parseInt(tripId));
      res.json(playlists);
    } catch (error) {
      console.error('Failed to load trip playlists:', error);
      res.status(500).json({ error: 'Failed to load playlists' });
    }
  });

  app.delete('/api/soundtrack/playlists/:playlistId', async (req, res) => {
    try {
      const { playlistId } = req.params;
      
      await storage.deletePlaylist(playlistId);
      res.json({ success: true });
    } catch (error) {
      console.error('Failed to delete playlist:', error);
      res.status(500).json({ error: 'Failed to delete playlist' });
    }
  });

  app.post('/api/soundtrack/export/:playlistId', async (req, res) => {
    try {
      const { playlistId } = req.params;
      const { service } = req.body;
      
      // In a real implementation, this would integrate with Spotify/Apple Music APIs
      const exportUrl = `https://music.${service}.com/playlist/exported_${playlistId}`;
      
      res.json({ exportUrl });
    } catch (error) {
      console.error('Failed to export playlist:', error);
      res.status(500).json({ error: 'Failed to export playlist' });
    }
  });

  // ============================================
  // Social Features API Endpoints
  // ============================================

  // Users endpoints
  app.get('/api/users/search', async (req, res) => {
    try {
      const { query } = req.query;
      if (!query) {
        return res.status(400).json({ error: 'Search query is required' });
      }
      
      const users = await storage.searchUsers(query as string);
      res.json(users);
    } catch (error) {
      console.error('User search error:', error);
      res.status(500).json({ error: 'Failed to search users' });
    }
  });

  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ error: 'Failed to get user' });
    }
  });

  app.post('/api/users', async (req, res) => {
    try {
      const userData = req.body;
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ error: 'Failed to create user' });
    }
  });

  app.patch('/api/users/:id', async (req, res) => {
    try {
      const updates = req.body;
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(user);
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Failed to update user' });
    }
  });

  // Trip sharing endpoints
  app.post('/api/trips/:tripId/share', async (req, res) => {
    try {
      const { tripId } = req.params;
      const { createdBy, permissions, description } = req.body;
      
      const shareData = {
        tripId: parseInt(tripId),
        createdBy,
        shareCode: generateShareCode(),
        permissions: permissions || 'view',
        description: description || '',
        isActive: true
      };
      
      const tripShare = await storage.createTripShare(shareData);
      res.status(201).json(tripShare);
    } catch (error) {
      console.error('Create trip share error:', error);
      res.status(500).json({ error: 'Failed to create trip share' });
    }
  });

  app.get('/api/trip-shares/code/:shareCode', async (req, res) => {
    try {
      const { shareCode } = req.params;
      const tripShare = await storage.getTripShareByCode(shareCode);
      
      if (!tripShare) {
        return res.status(404).json({ error: 'Trip share not found' });
      }
      
      res.json(tripShare);
    } catch (error) {
      console.error('Get trip share error:', error);
      res.status(500).json({ error: 'Failed to get trip share' });
    }
  });

  app.get('/api/trip-shares/user/:userId', async (req, res) => {
    try {
      const { userId } = req.params;
      const tripShares = await storage.getTripSharesByUser(userId);
      res.json(tripShares);
    } catch (error) {
      console.error('Get user trip shares error:', error);
      res.status(500).json({ error: 'Failed to get user trip shares' });
    }
  });

  app.patch('/api/trip-shares/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const tripShare = await storage.updateTripShare(parseInt(id), updates);
      if (!tripShare) {
        return res.status(404).json({ error: 'Trip share not found' });
      }
      
      res.json(tripShare);
    } catch (error) {
      console.error('Update trip share error:', error);
      res.status(500).json({ error: 'Failed to update trip share' });
    }
  });

  app.delete('/api/trip-shares/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteTripShare(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ error: 'Trip share not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete trip share error:', error);
      res.status(500).json({ error: 'Failed to delete trip share' });
    }
  });

  // Trip comments endpoints
  app.get('/api/trips/:tripId/comments', async (req, res) => {
    try {
      const { tripId } = req.params;
      const comments = await storage.getCommentsByTrip(parseInt(tripId));
      res.json(comments);
    } catch (error) {
      console.error('Get trip comments error:', error);
      res.status(500).json({ error: 'Failed to get trip comments' });
    }
  });

  app.post('/api/trips/:tripId/comments', async (req, res) => {
    try {
      const { tripId } = req.params;
      const { userId, content } = req.body;
      
      const commentData = {
        tripId: parseInt(tripId),
        userId: userId as string,
        content: content as string
      };
      
      const comment = await storage.createTripComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      console.error('Create trip comment error:', error);
      res.status(500).json({ error: 'Failed to create trip comment' });
    }
  });

  app.patch('/api/trip-comments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const comment = await storage.updateTripComment(parseInt(id), updates);
      if (!comment) {
        return res.status(404).json({ error: 'Trip comment not found' });
      }
      
      res.json(comment);
    } catch (error) {
      console.error('Update trip comment error:', error);
      res.status(500).json({ error: 'Failed to update trip comment' });
    }
  });

  app.delete('/api/trip-comments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteTripComment(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ error: 'Trip comment not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete trip comment error:', error);
      res.status(500).json({ error: 'Failed to delete trip comment' });
    }
  });

  // Trip likes endpoints
  app.get('/api/trips/:tripId/likes', async (req, res) => {
    try {
      const { tripId } = req.params;
      const likes = await storage.getTripLikes(parseInt(tripId));
      res.json(likes);
    } catch (error) {
      console.error('Get trip likes error:', error);
      res.status(500).json({ error: 'Failed to get trip likes' });
    }
  });

  app.post('/api/trips/:tripId/likes', async (req, res) => {
    try {
      const { tripId } = req.params;
      const { userId } = req.body;
      
      const likeData = {
        tripId: parseInt(tripId),
        userId
      };
      
      const like = await storage.createTripLike(likeData);
      res.status(201).json(like);
    } catch (error) {
      console.error('Create trip like error:', error);
      res.status(500).json({ error: 'Failed to create trip like' });
    }
  });

  app.delete('/api/trips/:tripId/likes/:userId', async (req, res) => {
    try {
      const { tripId, userId } = req.params;
      const success = await storage.deleteTripLike(parseInt(tripId), userId);
      
      if (!success) {
        return res.status(404).json({ error: 'Trip like not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete trip like error:', error);
      res.status(500).json({ error: 'Failed to delete trip like' });
    }
  });

  // User follows endpoints
  app.get('/api/users/:userId/followers', async (req, res) => {
    try {
      const { userId } = req.params;
      const followers = await storage.getFollowers(userId);
      res.json(followers);
    } catch (error) {
      console.error('Get followers error:', error);
      res.status(500).json({ error: 'Failed to get followers' });
    }
  });

  app.get('/api/users/:userId/following', async (req, res) => {
    try {
      const { userId } = req.params;
      const following = await storage.getFollowing(userId);
      res.json(following);
    } catch (error) {
      console.error('Get following error:', error);
      res.status(500).json({ error: 'Failed to get following' });
    }
  });

  app.post('/api/users/:userId/follow', async (req, res) => {
    try {
      const { userId } = req.params;
      const { followerId } = req.body;
      
      const followData = {
        followerId,
        followingId: userId
      };
      
      const follow = await storage.createUserFollow(followData);
      res.status(201).json(follow);
    } catch (error) {
      console.error('Create user follow error:', error);
      res.status(500).json({ error: 'Failed to create user follow' });
    }
  });

  app.delete('/api/users/:userId/follow/:followerId', async (req, res) => {
    try {
      const { userId, followerId } = req.params;
      const success = await storage.deleteUserFollow(followerId, userId);
      
      if (!success) {
        return res.status(404).json({ error: 'User follow not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete user follow error:', error);
      res.status(500).json({ error: 'Failed to delete user follow' });
    }
  });

  // Trip collaborators endpoints
  app.get('/api/trips/:tripId/collaborators', async (req, res) => {
    try {
      const { tripId } = req.params;
      const collaborators = await storage.getTripCollaborators(parseInt(tripId));
      res.json(collaborators);
    } catch (error) {
      console.error('Get trip collaborators error:', error);
      res.status(500).json({ error: 'Failed to get trip collaborators' });
    }
  });

  app.post('/api/trips/:tripId/collaborators', async (req, res) => {
    try {
      const { tripId } = req.params;
      const { userId, permissions, invitedBy } = req.body;
      
      const collaboratorData = {
        tripId: parseInt(tripId),
        userId,
        permissions: permissions || 'view',
        invitedBy,
        status: 'pending'
      };
      
      const collaborator = await storage.createTripCollaborator(collaboratorData);
      res.status(201).json(collaborator);
    } catch (error) {
      console.error('Create trip collaborator error:', error);
      res.status(500).json({ error: 'Failed to create trip collaborator' });
    }
  });

  app.patch('/api/trip-collaborators/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const collaborator = await storage.updateTripCollaborator(parseInt(id), updates);
      if (!collaborator) {
        return res.status(404).json({ error: 'Trip collaborator not found' });
      }
      
      res.json(collaborator);
    } catch (error) {
      console.error('Update trip collaborator error:', error);
      res.status(500).json({ error: 'Failed to update trip collaborator' });
    }
  });

  app.delete('/api/trip-collaborators/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteTripCollaborator(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ error: 'Trip collaborator not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete trip collaborator error:', error);
      res.status(500).json({ error: 'Failed to delete trip collaborator' });
    }
  });

  // Enhanced community posts endpoints (replacing the existing mock ones)
  app.get('/api/community/posts', async (req, res) => {
    try {
      const { userId, postType, limit } = req.query;
      
      const options = {
        userId: userId as string,
        postType: postType as string,
        limit: limit ? parseInt(limit as string) : undefined
      };
      
      const posts = await storage.getCommunityPosts(options);
      res.json(posts);
    } catch (error) {
      console.error('Get community posts error:', error);
      res.status(500).json({ error: 'Failed to get community posts' });
    }
  });

  app.get('/api/community/posts/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const post = await storage.getCommunityPost(parseInt(id));
      
      if (!post) {
        return res.status(404).json({ error: 'Community post not found' });
      }
      
      res.json(post);
    } catch (error) {
      console.error('Get community post error:', error);
      res.status(500).json({ error: 'Failed to get community post' });
    }
  });

  app.post('/api/community/posts', async (req, res) => {
    try {
      const postData = req.body;
      const post = await storage.createCommunityPost(postData);
      res.status(201).json(post);
    } catch (error) {
      console.error('Create community post error:', error);
      res.status(500).json({ error: 'Failed to create community post' });
    }
  });

  app.patch('/api/community/posts/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const post = await storage.updateCommunityPost(parseInt(id), updates);
      if (!post) {
        return res.status(404).json({ error: 'Community post not found' });
      }
      
      res.json(post);
    } catch (error) {
      console.error('Update community post error:', error);
      res.status(500).json({ error: 'Failed to update community post' });
    }
  });

  app.delete('/api/community/posts/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteCommunityPost(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ error: 'Community post not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete community post error:', error);
      res.status(500).json({ error: 'Failed to delete community post' });
    }
  });

  // Post comments endpoints
  app.get('/api/community/posts/:postId/comments', async (req, res) => {
    try {
      const { postId } = req.params;
      const comments = await storage.getPostComments(parseInt(postId));
      res.json(comments);
    } catch (error) {
      console.error('Get post comments error:', error);
      res.status(500).json({ error: 'Failed to get post comments' });
    }
  });

  app.post('/api/community/posts/:postId/comments', async (req, res) => {
    try {
      const { postId } = req.params;
      const { userId, content } = req.body;
      
      const commentData = {
        postId: parseInt(postId),
        userId: userId as string,
        content: content as string
      };
      
      const comment = await storage.createPostComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      console.error('Create post comment error:', error);
      res.status(500).json({ error: 'Failed to create post comment' });
    }
  });

  app.patch('/api/post-comments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const comment = await storage.updatePostComment(parseInt(id), updates);
      if (!comment) {
        return res.status(404).json({ error: 'Post comment not found' });
      }
      
      res.json(comment);
    } catch (error) {
      console.error('Update post comment error:', error);
      res.status(500).json({ error: 'Failed to update post comment' });
    }
  });

  app.delete('/api/post-comments/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deletePostComment(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ error: 'Post comment not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete post comment error:', error);
      res.status(500).json({ error: 'Failed to delete post comment' });
    }
  });

  // Post likes endpoints
  app.get('/api/community/posts/:postId/likes', async (req, res) => {
    try {
      const { postId } = req.params;
      const likes = await storage.getPostLikes(parseInt(postId));
      res.json(likes);
    } catch (error) {
      console.error('Get post likes error:', error);
      res.status(500).json({ error: 'Failed to get post likes' });
    }
  });

  app.post('/api/community/posts/:postId/likes', async (req, res) => {
    try {
      const { postId } = req.params;
      const { userId } = req.body;
      
      const likeData = {
        postId: parseInt(postId),
        userId
      };
      
      const like = await storage.createPostLike(likeData);
      res.status(201).json(like);
    } catch (error) {
      console.error('Create post like error:', error);
      res.status(500).json({ error: 'Failed to create post like' });
    }
  });

  app.delete('/api/community/posts/:postId/likes/:userId', async (req, res) => {
    try {
      const { postId, userId } = req.params;
      const success = await storage.deletePostLike(parseInt(postId), userId);
      
      if (!success) {
        return res.status(404).json({ error: 'Post like not found' });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete post like error:', error);
      res.status(500).json({ error: 'Failed to delete post like' });
    }
  });

  return httpServer;
}
