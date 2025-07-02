import { pgTable, text, serial, integer, boolean, timestamp, real, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const trips = pgTable("trips", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  totalMiles: integer("total_miles").default(0),
  estimatedBudget: real("estimated_budget").default(0),
});

export const campgrounds = pgTable("campgrounds", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  checkInDate: date("check_in_date").notNull(),
  checkOutDate: date("check_out_date").notNull(),
  siteNumber: text("site_number"),
  pricePerNight: real("price_per_night").default(0),
  status: text("status").notNull().default("pending"), // confirmed, pending, cancelled
  amenities: text("amenities").array().default([]),
  petFriendly: boolean("pet_friendly").default(false),
  hasHookups: boolean("has_hookups").default(false),
  hasWifi: boolean("has_wifi").default(false),
  hasLaundry: boolean("has_laundry").default(false),
  // Real-time availability fields
  externalId: text("external_id"), // Recreation.gov facility ID
  availabilityStatus: text("availability_status"), // 'available', 'unavailable', 'limited', 'unknown'
  lastChecked: text("last_checked"), // ISO timestamp
  availableUnits: integer("available_units"),
  totalUnits: integer("total_units"),
  minStayLength: integer("min_stay_length"),
  maxStayLength: integer("max_stay_length"),
  reservationUrl: text("reservation_url"),
});

export const itineraryDays = pgTable("itinerary_days", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  dayNumber: integer("day_number").notNull(),
  date: date("date").notNull(),
  location: text("location").notNull(),
  description: text("description"),
  miles: integer("miles").default(0),
  driveTime: text("drive_time"),
  campgroundId: integer("campground_id"),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  dayId: integer("day_id"),
  name: text("name").notNull(),
  location: text("location").notNull(),
  description: text("description"),
  category: text("category").notNull(), // hiking, museums, tours, food, shopping
  time: text("time"),
  duration: text("duration"),
  cost: real("cost").default(0),
  rating: real("rating"),
  petFriendly: boolean("pet_friendly").default(false),
  difficulty: text("difficulty"), // easy, moderate, strenuous
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  category: text("category").notNull(), // fuel, campgrounds, food, activities, emergency
  amount: real("amount").notNull(),
  description: text("description").notNull(),
  date: date("date").notNull(),
  location: text("location"),
});

export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  type: text("type").notNull(), // tow-vehicle, class-a, class-b, class-c, travel-trailer, fifth-wheel
  length: integer("length").default(0),
  fuelTank: integer("fuel_tank").default(0),
  mpg: real("mpg").default(0),
});

export const routes = pgTable("routes", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  fromLocation: text("from_location").notNull(),
  toLocation: text("to_location").notNull(),
  miles: integer("miles").default(0),
  driveTime: text("drive_time"),
  routeDescription: text("route_description"),
  dayNumber: integer("day_number"),
});

export const maintenanceItems = pgTable("maintenance_items", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull(),
  vehicleId: integer("vehicle_id").notNull(),
  type: text("type").notNull(), // 'oil_change', 'tire_rotation', 'brake_check', etc.
  name: text("name").notNull(),
  category: text("category").notNull(), // 'engine', 'tires', 'brakes', 'electrical', etc.
  intervalType: text("interval_type").notNull(), // 'mileage', 'time', 'both'
  intervalMiles: integer("interval_miles"), // miles between service
  intervalMonths: integer("interval_months"), // months between service
  lastServiceDate: text("last_service_date"),
  lastServiceMileage: integer("last_service_mileage"),
  nextServiceDate: text("next_service_date"),
  nextServiceMileage: integer("next_service_mileage"),
  status: text("status").notNull().default('upcoming'), // 'upcoming', 'due', 'overdue', 'completed'
  priority: text("priority").notNull().default('medium'), // 'low', 'medium', 'high', 'critical'
  estimatedCost: integer("estimated_cost"), // cents
  notes: text("notes"),
  isRecurring: boolean("is_recurring").notNull().default(true),
});

// Insert schemas
export const insertTripSchema = createInsertSchema(trips).omit({ id: true });
export const insertCampgroundSchema = createInsertSchema(campgrounds).omit({ id: true });
export const insertItineraryDaySchema = createInsertSchema(itineraryDays).omit({ id: true });
export const insertActivitySchema = createInsertSchema(activities).omit({ id: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true });
export const insertVehicleSchema = createInsertSchema(vehicles).omit({ id: true });
export const insertRouteSchema = createInsertSchema(routes).omit({ id: true });
export const insertMaintenanceItemSchema = createInsertSchema(maintenanceItems).omit({ id: true });

// Types
export type Trip = typeof trips.$inferSelect;
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type Campground = typeof campgrounds.$inferSelect;
export type InsertCampground = z.infer<typeof insertCampgroundSchema>;
export type ItineraryDay = typeof itineraryDays.$inferSelect;
export type InsertItineraryDay = z.infer<typeof insertItineraryDaySchema>;
export type Activity = typeof activities.$inferSelect;
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Route = typeof routes.$inferSelect;
export type InsertRoute = z.infer<typeof insertRouteSchema>;
export type MaintenanceItem = typeof maintenanceItems.$inferSelect;
export type InsertMaintenanceItem = z.infer<typeof insertMaintenanceItemSchema>;
