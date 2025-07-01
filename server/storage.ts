import { 
  trips, campgrounds, itineraryDays, activities, expenses, vehicles, routes,
  type Trip, type InsertTrip, 
  type Campground, type InsertCampground,
  type ItineraryDay, type InsertItineraryDay,
  type Activity, type InsertActivity,
  type Expense, type InsertExpense,
  type Vehicle, type InsertVehicle,
  type Route, type InsertRoute
} from "@shared/schema";

export interface IStorage {
  // Trips
  getTrip(id: number): Promise<Trip | undefined>;
  createTrip(trip: InsertTrip): Promise<Trip>;
  updateTrip(id: number, trip: Partial<InsertTrip>): Promise<Trip | undefined>;
  getAllTrips(): Promise<Trip[]>;

  // Campgrounds
  getCampground(id: number): Promise<Campground | undefined>;
  getCampgroundsByTrip(tripId: number): Promise<Campground[]>;
  createCampground(campground: InsertCampground): Promise<Campground>;
  updateCampground(id: number, campground: Partial<InsertCampground>): Promise<Campground | undefined>;
  deleteCampground(id: number): Promise<boolean>;

  // Itinerary Days
  getItineraryDay(id: number): Promise<ItineraryDay | undefined>;
  getItineraryDaysByTrip(tripId: number): Promise<ItineraryDay[]>;
  createItineraryDay(day: InsertItineraryDay): Promise<ItineraryDay>;
  updateItineraryDay(id: number, day: Partial<InsertItineraryDay>): Promise<ItineraryDay | undefined>;
  deleteItineraryDay(id: number): Promise<boolean>;

  // Activities
  getActivity(id: number): Promise<Activity | undefined>;
  getActivitiesByTrip(tripId: number): Promise<Activity[]>;
  getActivitiesByDay(dayId: number): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: number, activity: Partial<InsertActivity>): Promise<Activity | undefined>;
  deleteActivity(id: number): Promise<boolean>;

  // Expenses
  getExpense(id: number): Promise<Expense | undefined>;
  getExpensesByTrip(tripId: number): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense | undefined>;
  deleteExpense(id: number): Promise<boolean>;

  // Vehicles
  getVehicle(id: number): Promise<Vehicle | undefined>;
  getVehiclesByTrip(tripId: number): Promise<Vehicle[]>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: number, vehicle: Partial<InsertVehicle>): Promise<Vehicle | undefined>;

  // Routes
  getRoute(id: number): Promise<Route | undefined>;
  getRoutesByTrip(tripId: number): Promise<Route[]>;
  createRoute(route: InsertRoute): Promise<Route>;
  updateRoute(id: number, route: Partial<InsertRoute>): Promise<Route | undefined>;
  deleteRoute(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private trips: Map<number, Trip>;
  private campgrounds: Map<number, Campground>;
  private itineraryDays: Map<number, ItineraryDay>;
  private activities: Map<number, Activity>;
  private expenses: Map<number, Expense>;
  private vehicles: Map<number, Vehicle>;
  private routes: Map<number, Route>;
  private currentId: number;

  constructor() {
    this.trips = new Map();
    this.campgrounds = new Map();
    this.itineraryDays = new Map();
    this.activities = new Map();
    this.expenses = new Map();
    this.vehicles = new Map();
    this.routes = new Map();
    this.currentId = 1;
  }

  // Trips
  async getTrip(id: number): Promise<Trip | undefined> {
    return this.trips.get(id);
  }

  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const id = this.currentId++;
    const trip: Trip = { ...insertTrip, id };
    this.trips.set(id, trip);
    return trip;
  }

  async updateTrip(id: number, updates: Partial<InsertTrip>): Promise<Trip | undefined> {
    const trip = this.trips.get(id);
    if (!trip) return undefined;
    const updatedTrip = { ...trip, ...updates };
    this.trips.set(id, updatedTrip);
    return updatedTrip;
  }

  async getAllTrips(): Promise<Trip[]> {
    return Array.from(this.trips.values());
  }

  // Campgrounds
  async getCampground(id: number): Promise<Campground | undefined> {
    return this.campgrounds.get(id);
  }

  async getCampgroundsByTrip(tripId: number): Promise<Campground[]> {
    return Array.from(this.campgrounds.values()).filter(c => c.tripId === tripId);
  }

  async createCampground(insertCampground: InsertCampground): Promise<Campground> {
    const id = this.currentId++;
    const campground: Campground = { ...insertCampground, id };
    this.campgrounds.set(id, campground);
    return campground;
  }

  async updateCampground(id: number, updates: Partial<InsertCampground>): Promise<Campground | undefined> {
    const campground = this.campgrounds.get(id);
    if (!campground) return undefined;
    const updated = { ...campground, ...updates };
    this.campgrounds.set(id, updated);
    return updated;
  }

  async deleteCampground(id: number): Promise<boolean> {
    return this.campgrounds.delete(id);
  }

  // Itinerary Days
  async getItineraryDay(id: number): Promise<ItineraryDay | undefined> {
    return this.itineraryDays.get(id);
  }

  async getItineraryDaysByTrip(tripId: number): Promise<ItineraryDay[]> {
    return Array.from(this.itineraryDays.values())
      .filter(d => d.tripId === tripId)
      .sort((a, b) => a.dayNumber - b.dayNumber);
  }

  async createItineraryDay(insertDay: InsertItineraryDay): Promise<ItineraryDay> {
    const id = this.currentId++;
    const day: ItineraryDay = { ...insertDay, id };
    this.itineraryDays.set(id, day);
    return day;
  }

  async updateItineraryDay(id: number, updates: Partial<InsertItineraryDay>): Promise<ItineraryDay | undefined> {
    const day = this.itineraryDays.get(id);
    if (!day) return undefined;
    const updated = { ...day, ...updates };
    this.itineraryDays.set(id, updated);
    return updated;
  }

  async deleteItineraryDay(id: number): Promise<boolean> {
    return this.itineraryDays.delete(id);
  }

  // Activities
  async getActivity(id: number): Promise<Activity | undefined> {
    return this.activities.get(id);
  }

  async getActivitiesByTrip(tripId: number): Promise<Activity[]> {
    return Array.from(this.activities.values()).filter(a => a.tripId === tripId);
  }

  async getActivitiesByDay(dayId: number): Promise<Activity[]> {
    return Array.from(this.activities.values()).filter(a => a.dayId === dayId);
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    const id = this.currentId++;
    const activity: Activity = { ...insertActivity, id };
    this.activities.set(id, activity);
    return activity;
  }

  async updateActivity(id: number, updates: Partial<InsertActivity>): Promise<Activity | undefined> {
    const activity = this.activities.get(id);
    if (!activity) return undefined;
    const updated = { ...activity, ...updates };
    this.activities.set(id, updated);
    return updated;
  }

  async deleteActivity(id: number): Promise<boolean> {
    return this.activities.delete(id);
  }

  // Expenses
  async getExpense(id: number): Promise<Expense | undefined> {
    return this.expenses.get(id);
  }

  async getExpensesByTrip(tripId: number): Promise<Expense[]> {
    return Array.from(this.expenses.values())
      .filter(e => e.tripId === tripId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const id = this.currentId++;
    const expense: Expense = { ...insertExpense, id };
    this.expenses.set(id, expense);
    return expense;
  }

  async updateExpense(id: number, updates: Partial<InsertExpense>): Promise<Expense | undefined> {
    const expense = this.expenses.get(id);
    if (!expense) return undefined;
    const updated = { ...expense, ...updates };
    this.expenses.set(id, updated);
    return updated;
  }

  async deleteExpense(id: number): Promise<boolean> {
    return this.expenses.delete(id);
  }

  // Vehicles
  async getVehicle(id: number): Promise<Vehicle | undefined> {
    return this.vehicles.get(id);
  }

  async getVehiclesByTrip(tripId: number): Promise<Vehicle[]> {
    return Array.from(this.vehicles.values()).filter(v => v.tripId === tripId);
  }

  async createVehicle(insertVehicle: InsertVehicle): Promise<Vehicle> {
    const id = this.currentId++;
    const vehicle: Vehicle = { ...insertVehicle, id };
    this.vehicles.set(id, vehicle);
    return vehicle;
  }

  async updateVehicle(id: number, updates: Partial<InsertVehicle>): Promise<Vehicle | undefined> {
    const vehicle = this.vehicles.get(id);
    if (!vehicle) return undefined;
    const updated = { ...vehicle, ...updates };
    this.vehicles.set(id, updated);
    return updated;
  }

  // Routes
  async getRoute(id: number): Promise<Route | undefined> {
    return this.routes.get(id);
  }

  async getRoutesByTrip(tripId: number): Promise<Route[]> {
    return Array.from(this.routes.values())
      .filter(r => r.tripId === tripId)
      .sort((a, b) => (a.dayNumber || 0) - (b.dayNumber || 0));
  }

  async createRoute(insertRoute: InsertRoute): Promise<Route> {
    const id = this.currentId++;
    const route: Route = { ...insertRoute, id };
    this.routes.set(id, route);
    return route;
  }

  async updateRoute(id: number, updates: Partial<InsertRoute>): Promise<Route | undefined> {
    const route = this.routes.get(id);
    if (!route) return undefined;
    const updated = { ...route, ...updates };
    this.routes.set(id, updated);
    return updated;
  }

  async deleteRoute(id: number): Promise<boolean> {
    return this.routes.delete(id);
  }
}

export const storage = new MemStorage();
