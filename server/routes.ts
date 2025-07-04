import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertTripSchema, insertCampgroundSchema, insertItineraryDaySchema,
  insertActivitySchema, insertExpenseSchema, insertVehicleSchema, 
  insertRouteSchema, insertMaintenanceItemSchema
} from "@shared/schema";
import { availabilityService, type AvailabilitySearchParams } from "./services/availability";
import { discoveryService, type DiscoverySearchParams } from "./services/discovery";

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

  // Itinerary routes
  app.get("/api/trips/:tripId/itinerary", async (req, res) => {
    try {
      const days = await storage.getItineraryDaysByTrip(parseInt(req.params.tripId));
      res.json(days);
    } catch (error) {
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

  const httpServer = createServer(app);
  return httpServer;
}
