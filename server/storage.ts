import { 
  trips, campgrounds, itineraryDays, activities, expenses, vehicles, routes, maintenanceItems,
  savedPlaces, userProfiles, tripList, packingLists, packingItems, bookingPreferences, bookingQueue,
  soundtrackPreferences, routePlaylists, playlistTracks,
  users, tripShares, tripComments, tripLikes, userFollows, tripCollaborators, 
  communityPosts, postComments, postLikes,
  type Trip, type InsertTrip, 
  type Campground, type InsertCampground,
  type ItineraryDay, type InsertItineraryDay,
  type Activity, type InsertActivity,
  type Expense, type InsertExpense,
  type Vehicle, type InsertVehicle,
  type Route, type InsertRoute,
  type MaintenanceItem, type InsertMaintenanceItem,
  type SavedPlace, type InsertSavedPlace,
  type UserProfile, type InsertUserProfile,
  type TripListItem, type InsertTripListItem,
  type PackingList, type InsertPackingList,
  type PackingItem, type InsertPackingItem,
  type BookingPreferences, type InsertBookingPreferences,
  type BookingQueue, type InsertBookingQueue,
  type SoundtrackPreferences, type InsertSoundtrackPreferences,
  type RoutePlaylist, type InsertRoutePlaylist,
  type PlaylistTrack, type InsertPlaylistTrack,
  type User, type InsertUser,
  type TripShare, type InsertTripShare,
  type TripComment, type InsertTripComment,
  type TripLike, type InsertTripLike,
  type UserFollow, type InsertUserFollow,
  type TripCollaborator, type InsertTripCollaborator,
  type CommunityPost, type InsertCommunityPost,
  type PostComment, type InsertPostComment,
  type PostLike, type InsertPostLike
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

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

  // Maintenance Items
  getMaintenanceItem(id: number): Promise<MaintenanceItem | undefined>;
  getMaintenanceItemsByTrip(tripId: number): Promise<MaintenanceItem[]>;
  getMaintenanceItemsByVehicle(vehicleId: number): Promise<MaintenanceItem[]>;
  getDueMaintenanceItems(tripId: number): Promise<MaintenanceItem[]>;
  createMaintenanceItem(item: InsertMaintenanceItem): Promise<MaintenanceItem>;
  updateMaintenanceItem(id: number, item: Partial<InsertMaintenanceItem>): Promise<MaintenanceItem | undefined>;
  deleteMaintenanceItem(id: number): Promise<boolean>;

  // User Profiles
  getUserProfile(userId: string): Promise<UserProfile | undefined>;
  createUserProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;

  // Saved Places
  getSavedPlaces(userId: string, options?: { category?: string }): Promise<SavedPlace[]>;
  createSavedPlace(place: InsertSavedPlace): Promise<SavedPlace>;
  updateSavedPlace(id: number, place: Partial<InsertSavedPlace>): Promise<SavedPlace | undefined>;
  deleteSavedPlace(id: number): Promise<boolean>;

  // Trip Lists (User Trip Management)
  getUserTrips(userId: string): Promise<(TripListItem & { trip: Trip })[]>;
  addUserTrip(tripListData: InsertTripListItem): Promise<TripListItem>;
  updateUserTrip(id: number, updates: Partial<InsertTripListItem>): Promise<TripListItem | undefined>;
  removeUserTrip(id: number): Promise<boolean>;

  // Packing Lists
  getPackingLists(userId: string): Promise<(PackingList & { items: PackingItem[] })[]>;
  getPackingListsByTrip(tripId: number): Promise<PackingList[]>;
  getPackingListWithItems(id: number): Promise<PackingList & { items: PackingItem[] }>;
  createPackingList(list: InsertPackingList): Promise<PackingList>;
  updatePackingList(id: number, updates: Partial<InsertPackingList>): Promise<PackingList | undefined>;
  deletePackingList(id: number): Promise<boolean>;

  // Packing Items
  getPackingItems(packingListId: number): Promise<PackingItem[]>;
  addPackingItem(item: InsertPackingItem): Promise<PackingItem>;
  addPackingItems(items: InsertPackingItem[]): Promise<PackingItem[]>;
  updatePackingItem(id: number, updates: Partial<InsertPackingItem>): Promise<PackingItem | undefined>;
  deletePackingItem(id: number): Promise<boolean>;

  // Booking Preferences
  getBookingPreferences(userId: string): Promise<BookingPreferences[]>;
  getDefaultBookingPreferences(userId: string): Promise<BookingPreferences | undefined>;
  createBookingPreferences(preferences: InsertBookingPreferences): Promise<BookingPreferences>;
  updateBookingPreferences(id: number, updates: Partial<InsertBookingPreferences>): Promise<BookingPreferences | undefined>;
  deleteBookingPreferences(id: number): Promise<boolean>;

  // Booking Queue
  getBookingQueue(userId: string): Promise<BookingQueue[]>;
  getBookingQueueItem(id: number): Promise<BookingQueue | undefined>;
  addToBookingQueue(queueItem: InsertBookingQueue): Promise<BookingQueue>;
  updateBookingQueue(id: number, updates: Partial<InsertBookingQueue>): Promise<BookingQueue | undefined>;
  removeFromBookingQueue(id: number): Promise<boolean>;
  getActiveBookingQueue(): Promise<BookingQueue[]>; // All active bookings across users

  // Soundtrack System
  saveSoundtrackPreferences(tripId: number, preferences: any): Promise<SoundtrackPreferences>;
  getSoundtrackPreferences(tripId: number): Promise<SoundtrackPreferences | null>;
  getTripPlaylists(tripId: number): Promise<RoutePlaylist[]>;
  deletePlaylist(playlistId: string): Promise<boolean>;

  // Social Features - Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;
  searchUsers(query: string): Promise<User[]>;

  // Social Features - Trip Sharing
  createTripShare(share: InsertTripShare): Promise<TripShare>;
  getTripShareByCode(shareCode: string): Promise<TripShare | undefined>;
  getTripSharesByUser(userId: string): Promise<TripShare[]>;
  updateTripShare(id: number, updates: Partial<InsertTripShare>): Promise<TripShare | undefined>;
  deleteTripShare(id: number): Promise<boolean>;

  // Social Features - Comments
  getCommentsByTrip(tripId: number): Promise<TripComment[]>;
  createTripComment(comment: InsertTripComment): Promise<TripComment>;
  updateTripComment(id: number, updates: Partial<InsertTripComment>): Promise<TripComment | undefined>;
  deleteTripComment(id: number): Promise<boolean>;

  // Social Features - Likes
  getTripLikes(tripId: number): Promise<TripLike[]>;
  createTripLike(like: InsertTripLike): Promise<TripLike>;
  deleteTripLike(tripId: number, userId: string): Promise<boolean>;

  // Social Features - Followers
  getFollowers(userId: string): Promise<UserFollow[]>;
  getFollowing(userId: string): Promise<UserFollow[]>;
  createUserFollow(follow: InsertUserFollow): Promise<UserFollow>;
  deleteUserFollow(followerId: string, followingId: string): Promise<boolean>;

  // Social Features - Collaborators
  getTripCollaborators(tripId: number): Promise<TripCollaborator[]>;
  createTripCollaborator(collaborator: InsertTripCollaborator): Promise<TripCollaborator>;
  updateTripCollaborator(id: number, updates: Partial<InsertTripCollaborator>): Promise<TripCollaborator | undefined>;
  deleteTripCollaborator(id: number): Promise<boolean>;

  // Social Features - Community Posts
  getCommunityPosts(options?: { userId?: string; postType?: string; limit?: number }): Promise<CommunityPost[]>;
  getCommunityPost(id: number): Promise<CommunityPost | undefined>;
  createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost>;
  updateCommunityPost(id: number, updates: Partial<InsertCommunityPost>): Promise<CommunityPost | undefined>;
  deleteCommunityPost(id: number): Promise<boolean>;

  // Social Features - Post Comments
  getPostComments(postId: number): Promise<PostComment[]>;
  createPostComment(comment: InsertPostComment): Promise<PostComment>;
  updatePostComment(id: number, updates: Partial<InsertPostComment>): Promise<PostComment | undefined>;
  deletePostComment(id: number): Promise<boolean>;

  // Social Features - Post Likes
  getPostLikes(postId: number): Promise<PostLike[]>;
  createPostLike(like: InsertPostLike): Promise<PostLike>;
  deletePostLike(postId: number, userId: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private trips: Map<number, Trip>;
  private campgrounds: Map<number, Campground>;
  private itineraryDays: Map<number, ItineraryDay>;
  private activities: Map<number, Activity>;
  private expenses: Map<number, Expense>;
  private vehicles: Map<number, Vehicle>;
  private routes: Map<number, Route>;
  private maintenanceItems: Map<number, MaintenanceItem>;
  private savedPlaces: Map<number, SavedPlace>;
  private userProfiles: Map<number, UserProfile>;
  private tripList: Map<number, TripListItem>;
  private packingLists: Map<number, PackingList>;
  private packingItems: Map<number, PackingItem>;
  private bookingPreferences: Map<number, BookingPreferences>;
  private bookingQueue: Map<number, BookingQueue>;
  private soundtrackPreferences: Map<number, SoundtrackPreferences>;
  private routePlaylists: Map<string, RoutePlaylist>;
  private playlistTracks: Map<string, PlaylistTrack>;
  
  // Social Features Storage
  private users: Map<string, User>;
  private tripShares: Map<number, TripShare>;
  private tripComments: Map<number, TripComment>;
  private tripLikes: Map<number, TripLike>;
  private userFollows: Map<number, UserFollow>;
  private tripCollaborators: Map<number, TripCollaborator>;
  private communityPosts: Map<number, CommunityPost>;
  private postComments: Map<number, PostComment>;
  private postLikes: Map<number, PostLike>;
  
  private currentId: number;

  constructor() {
    this.trips = new Map();
    this.campgrounds = new Map();
    this.itineraryDays = new Map();
    this.activities = new Map();
    this.expenses = new Map();
    this.vehicles = new Map();
    this.routes = new Map();
    this.maintenanceItems = new Map();
    this.savedPlaces = new Map();
    this.userProfiles = new Map();
    this.tripList = new Map();
    this.packingLists = new Map();
    this.packingItems = new Map();
    this.bookingPreferences = new Map();
    this.bookingQueue = new Map();
    this.soundtrackPreferences = new Map();
    this.routePlaylists = new Map();
    this.playlistTracks = new Map();
    
    // Initialize social features storage
    this.users = new Map();
    this.tripShares = new Map();
    this.tripComments = new Map();
    this.tripLikes = new Map();
    this.userFollows = new Map();
    this.tripCollaborators = new Map();
    this.communityPosts = new Map();
    this.postComments = new Map();
    this.postLikes = new Map();
    
    this.currentId = 1;
    
    // Populate with sample data based on the Google Sheet fields
    this.populateSampleData();
    
    // Add comprehensive real data for testing
    this.populateRealTripData();
  }

  private populateSampleData() {
    // Create comprehensive trip based on real CSV data
    const sampleTrip: Trip = {
      id: 1,
      name: "2025 Cross-Country RV Adventure",
      description: "Epic 71-day journey from Florida to Pacific Northwest and back through 15+ states",
      startDate: "2025-08-28",
      endDate: "2025-11-06",
      totalMiles: 12500,
      estimatedBudget: 15000
    };
    this.trips.set(1, sampleTrip);

    // Create sample campgrounds
    const sampleCampgrounds: Campground[] = [
      {
        id: 1,
        tripId: 1,
        name: "Red Rock State Park",
        location: "Sedona, AZ",
        checkInDate: "2024-06-15",
        checkOutDate: "2024-06-17",
        siteNumber: "42",
        pricePerNight: 35,
        status: "confirmed",
        amenities: ["Full Hookups", "Wi-Fi", "Dump Station"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: true,
        hasLaundry: false
      },
      {
        id: 2,
        tripId: 1,
        name: "Mather Campground",
        location: "Grand Canyon National Park, AZ",
        checkInDate: "2024-06-17",
        checkOutDate: "2024-06-20",
        siteNumber: "87",
        pricePerNight: 18,
        status: "confirmed",
        amenities: ["No Hookups", "Restrooms", "Showers"],
        petFriendly: false,
        hasHookups: false,
        hasWifi: false,
        hasLaundry: true
      },
      {
        id: 3,
        tripId: 1,
        name: "Watchman Campground",
        location: "Zion National Park, UT",
        checkInDate: "2024-06-20",
        checkOutDate: "2024-06-23",
        siteNumber: "123",
        pricePerNight: 30,
        status: "pending",
        amenities: ["Electrical Hookups", "Water", "Restrooms"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: false,
        hasLaundry: false
      }
    ];
    sampleCampgrounds.forEach(campground => this.campgrounds.set(campground.id, campground));

    // Create sample itinerary days
    const sampleItineraryDays: ItineraryDay[] = [
      {
        id: 1,
        tripId: 1,
        dayNumber: 1,
        date: "2024-06-15",
        location: "Phoenix, AZ to Sedona, AZ",
        description: "Departure day - drive to Sedona and settle into Red Rock State Park",
        miles: 115,
        driveTime: "2h 30m",
        campgroundId: 1
      },
      {
        id: 2,
        tripId: 1,
        dayNumber: 2,
        date: "2024-06-16",
        location: "Sedona, AZ",
        description: "Explore red rock formations, Cathedral Rock Trail, and local attractions",
        miles: 25,
        driveTime: "1h 0m",
        campgroundId: 1
      },
      {
        id: 3,
        tripId: 1,
        dayNumber: 3,
        date: "2024-06-17",
        location: "Sedona, AZ to Grand Canyon, AZ",
        description: "Travel to Grand Canyon South Rim, setup at Mather Campground",
        miles: 95,
        driveTime: "2h 15m",
        campgroundId: 2
      },
      {
        id: 4,
        tripId: 1,
        dayNumber: 4,
        date: "2024-06-18",
        location: "Grand Canyon, AZ",
        description: "Full day exploring Grand Canyon - Bright Angel Trail and Rim Trail",
        miles: 15,
        driveTime: "0h 45m",
        campgroundId: 2
      },
      {
        id: 5,
        tripId: 1,
        dayNumber: 5,
        date: "2024-06-19",
        location: "Grand Canyon, AZ",
        description: "Visitor Center, IMAX theater, and sunset viewing at Hopi Point",
        miles: 20,
        driveTime: "1h 0m",
        campgroundId: 2
      }
    ];
    sampleItineraryDays.forEach(day => this.itineraryDays.set(day.id, day));

    // Create sample activities
    const sampleActivities: Activity[] = [
      {
        id: 1,
        tripId: 1,
        dayId: 2,
        name: "Cathedral Rock Trail",
        location: "Sedona, AZ",
        description: "Moderate 1.2 mile hike with stunning red rock views and vortex sites",
        category: "hiking",
        time: "9:00 AM",
        duration: "2-3 hours",
        cost: 5,
        rating: 4.6,
        petFriendly: true,
        difficulty: "moderate"
      },
      {
        id: 2,
        tripId: 1,
        dayId: 4,
        name: "Bright Angel Trail",
        location: "Grand Canyon, AZ",
        description: "1.5 mile rest house hike into the canyon with incredible views",
        category: "hiking",
        time: "7:00 AM",
        duration: "3-4 hours",
        cost: 0,
        rating: 4.8,
        petFriendly: false,
        difficulty: "strenuous"
      },
      {
        id: 3,
        tripId: 1,
        dayId: 5,
        name: "Grand Canyon Visitor Center",
        location: "Grand Canyon, AZ",
        description: "Educational exhibits, IMAX theater, and park information",
        category: "museums",
        time: "10:00 AM",
        duration: "1-2 hours",
        cost: 0,
        rating: 4.4,
        petFriendly: false,
        difficulty: "easy"
      },
      {
        id: 4,
        tripId: 1,
        dayId: 2,
        name: "Oak Creek Brewery",
        location: "Sedona, AZ",
        description: "Local craft brewery with red rock views and live music",
        category: "food",
        time: "5:00 PM",
        duration: "2 hours",
        cost: 25,
        rating: 4.3,
        petFriendly: false,
        difficulty: "easy"
      }
    ];
    sampleActivities.forEach(activity => this.activities.set(activity.id, activity));

    // Create sample expenses
    const sampleExpenses: Expense[] = [
      {
        id: 1,
        tripId: 1,
        category: "fuel",
        amount: 127.50,
        description: "Diesel fuel fill-up at Pilot Travel Center",
        date: "2024-06-15",
        location: "Phoenix, AZ"
      },
      {
        id: 2,
        tripId: 1,
        category: "campgrounds",
        amount: 70.00,
        description: "Red Rock State Park - 2 nights camping fees",
        date: "2024-06-15",
        location: "Sedona, AZ"
      },
      {
        id: 3,
        tripId: 1,
        category: "food",
        amount: 45.80,
        description: "Grocery shopping at Safeway for trip supplies",
        date: "2024-06-15",
        location: "Sedona, AZ"
      },
      {
        id: 4,
        tripId: 1,
        category: "activities",
        amount: 10.00,
        description: "Red Rock Pass for trail access",
        date: "2024-06-16",
        location: "Sedona, AZ"
      },
      {
        id: 5,
        tripId: 1,
        category: "fuel",
        amount: 89.25,
        description: "Fuel stop before Grand Canyon",
        date: "2024-06-17",
        location: "Flagstaff, AZ"
      }
    ];
    sampleExpenses.forEach(expense => this.expenses.set(expense.id, expense));

    // Create sample vehicles - tow vehicle and travel trailer
    const sampleVehicles: Vehicle[] = [
      {
        id: 1,
        tripId: 1,
        type: "tow-vehicle",
        length: null,
        fuelTank: 26,
        mpg: 12.5
      },
      {
        id: 2,
        tripId: 1,
        type: "travel-trailer",
        length: 28,
        fuelTank: null,
        mpg: null
      }
    ];
    sampleVehicles.forEach(vehicle => this.vehicles.set(vehicle.id, vehicle));

    // Create sample routes
    const sampleRoutes: Route[] = [
      {
        id: 1,
        tripId: 1,
        fromLocation: "Phoenix, AZ",
        toLocation: "Sedona, AZ",
        miles: 115,
        driveTime: "2h 30m",
        routeDescription: "Via I-17 N and AZ-179 N through scenic Oak Creek Canyon",
        dayNumber: 1
      },
      {
        id: 2,
        tripId: 1,
        fromLocation: "Sedona, AZ",
        toLocation: "Grand Canyon, AZ",
        miles: 95,
        driveTime: "2h 15m",
        routeDescription: "Via AZ-89A N and AZ-64 N with scenic viewpoints",
        dayNumber: 3
      },
      {
        id: 3,
        tripId: 1,
        fromLocation: "Grand Canyon, AZ",
        toLocation: "Zion, UT",
        miles: 158,
        driveTime: "3h 45m",
        routeDescription: "Via US-89 N and UT-9 E through Kanab",
        dayNumber: 6
      }
    ];
    sampleRoutes.forEach(route => this.routes.set(route.id, route));

    // Create sample maintenance items for both tow vehicle and travel trailer
    const sampleMaintenanceItems: MaintenanceItem[] = [
      // Tow Vehicle Maintenance (Vehicle ID 1)
      {
        id: 1,
        tripId: 1,
        vehicleId: 1,
        type: "oil_change",
        name: "Tow Vehicle - Engine Oil Change",
        category: "engine",
        intervalType: "both",
        intervalMiles: 5000,
        intervalMonths: 6,
        lastServiceDate: "2024-01-15",
        lastServiceMileage: 85000,
        nextServiceDate: "2024-07-15",
        nextServiceMileage: 90000,
        status: "due",
        priority: "high",
        estimatedCost: 8500, // $85
        notes: "Use full synthetic oil - heavy towing requires frequent changes",
        isRecurring: true
      },
      {
        id: 2,
        tripId: 1,
        vehicleId: 1,
        type: "tire_rotation",
        name: "Tow Vehicle - Tire Rotation & Inspection",
        category: "tires",
        intervalType: "mileage",
        intervalMiles: 6000,
        intervalMonths: null,
        lastServiceDate: "2024-03-01",
        lastServiceMileage: 87000,
        nextServiceDate: null,
        nextServiceMileage: 93000,
        status: "upcoming",
        priority: "medium",
        estimatedCost: 12000, // $120
        notes: "Check tire pressure and tread - towing puts extra stress on tires",
        isRecurring: true
      },
      {
        id: 3,
        tripId: 1,
        vehicleId: 1,
        type: "brake_inspection",
        name: "Tow Vehicle - Brake System Check",
        category: "brakes",
        intervalType: "both",
        intervalMiles: 15000,
        intervalMonths: 12,
        lastServiceDate: "2023-10-01",
        lastServiceMileage: 78000,
        nextServiceDate: "2024-10-01",
        nextServiceMileage: 93000,
        status: "overdue",
        priority: "critical",
        estimatedCost: 35000, // $350
        notes: "Critical for mountain towing - brake controller calibration needed",
        isRecurring: true
      },
      {
        id: 4,
        tripId: 1,
        vehicleId: 1,
        type: "transmission_service",
        name: "Tow Vehicle - Transmission Service",
        category: "drivetrain",
        intervalType: "both",
        intervalMiles: 30000,
        intervalMonths: 24,
        lastServiceDate: "2022-08-01",
        lastServiceMileage: 65000,
        nextServiceDate: "2024-08-01",
        nextServiceMileage: 95000,
        status: "upcoming",
        priority: "high",
        estimatedCost: 25000, // $250
        notes: "Heavy towing requires frequent transmission maintenance",
        isRecurring: true
      },
      
      // Travel Trailer Maintenance (Vehicle ID 2)
      {
        id: 5,
        tripId: 1,
        vehicleId: 2,
        type: "bearing_repack",
        name: "Travel Trailer - Wheel Bearing Repack",
        category: "chassis",
        intervalType: "both",
        intervalMiles: 12000,
        intervalMonths: 12,
        lastServiceDate: "2023-05-01",
        lastServiceMileage: 25000,
        nextServiceDate: "2024-05-01",
        nextServiceMileage: 37000,
        status: "overdue",
        priority: "critical",
        estimatedCost: 20000, // $200
        notes: "Critical safety item - bearing failure can cause wheel separation",
        isRecurring: true
      },
      {
        id: 6,
        tripId: 1,
        vehicleId: 2,
        type: "tire_inspection",
        name: "Travel Trailer - Tire Inspection & Rotation",
        category: "tires",
        intervalType: "time",
        intervalMiles: null,
        intervalMonths: 6,
        lastServiceDate: "2024-01-01",
        lastServiceMileage: 30000,
        nextServiceDate: "2024-07-01",
        nextServiceMileage: null,
        status: "due",
        priority: "high",
        estimatedCost: 8000, // $80
        notes: "Check for UV damage and proper inflation - trailer tires age quickly",
        isRecurring: true
      },
      {
        id: 7,
        tripId: 1,
        vehicleId: 2,
        type: "brake_adjustment",
        name: "Travel Trailer - Electric Brake Adjustment",
        category: "brakes",
        intervalType: "mileage",
        intervalMiles: 10000,
        intervalMonths: null,
        lastServiceDate: "2024-02-15",
        lastServiceMileage: 28000,
        nextServiceDate: null,
        nextServiceMileage: 38000,
        status: "upcoming",
        priority: "medium",
        estimatedCost: 15000, // $150
        notes: "Ensure proper brake controller synchronization with tow vehicle",
        isRecurring: true
      },
      {
        id: 8,
        tripId: 1,
        vehicleId: 2,
        type: "roof_inspection",
        name: "Travel Trailer - Roof & Seal Inspection",
        category: "structure",
        intervalType: "time",
        intervalMiles: null,
        intervalMonths: 6,
        lastServiceDate: "2023-11-01",
        lastServiceMileage: null,
        nextServiceDate: "2024-05-01",
        nextServiceMileage: null,
        status: "overdue",
        priority: "high",
        estimatedCost: 12000, // $120
        notes: "Check all seals and caulking - water damage prevention is critical",
        isRecurring: true
      },
      {
        id: 9,
        tripId: 1,
        vehicleId: 2,
        type: "awning_service",
        name: "Travel Trailer - Awning Inspection & Lubrication",
        category: "accessories",
        intervalType: "time",
        intervalMiles: null,
        intervalMonths: 12,
        lastServiceDate: "2023-04-01",
        lastServiceMileage: null,
        nextServiceDate: "2024-04-01",
        nextServiceMileage: null,
        status: "overdue",
        priority: "low",
        estimatedCost: 7500, // $75
        notes: "Lubricate arms and check fabric for tears or wear",
        isRecurring: true
      }
    ];
    sampleMaintenanceItems.forEach(item => this.maintenanceItems.set(item.id, item));

    // Update currentId to be higher than any sample data
    this.currentId = 100;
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

  // Maintenance Items
  async getMaintenanceItem(id: number): Promise<MaintenanceItem | undefined> {
    return this.maintenanceItems.get(id);
  }

  async getMaintenanceItemsByTrip(tripId: number): Promise<MaintenanceItem[]> {
    return Array.from(this.maintenanceItems.values()).filter(item => item.tripId === tripId);
  }

  async getMaintenanceItemsByVehicle(vehicleId: number): Promise<MaintenanceItem[]> {
    return Array.from(this.maintenanceItems.values()).filter(item => item.vehicleId === vehicleId);
  }

  async getDueMaintenanceItems(tripId: number): Promise<MaintenanceItem[]> {
    const today = new Date().toISOString().split('T')[0];
    return Array.from(this.maintenanceItems.values()).filter(item => 
      item.tripId === tripId && 
      (item.status === 'due' || item.status === 'overdue' || 
       (item.nextServiceDate && item.nextServiceDate <= today))
    );
  }

  async createMaintenanceItem(insertItem: InsertMaintenanceItem): Promise<MaintenanceItem> {
    const id = this.currentId++;
    const item: MaintenanceItem = { ...insertItem, id };
    this.maintenanceItems.set(id, item);
    return item;
  }

  async updateMaintenanceItem(id: number, updates: Partial<InsertMaintenanceItem>): Promise<MaintenanceItem | undefined> {
    const item = this.maintenanceItems.get(id);
    if (!item) return undefined;
    
    const updated = { ...item, ...updates };
    this.maintenanceItems.set(id, updated);
    return updated;
  }

  async deleteMaintenanceItem(id: number): Promise<boolean> {
    return this.maintenanceItems.delete(id);
  }

  // User Profile methods
  async getUserProfile(userId: string): Promise<UserProfile | undefined> {
    return Array.from(this.userProfiles.values()).find(profile => profile.userId === userId);
  }

  async createUserProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const id = Math.max(0, ...Array.from(this.userProfiles.keys())) + 1;
    const newProfile: UserProfile = {
      id,
      ...profile,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.userProfiles.set(id, newProfile);
    return newProfile;
  }

  async updateUserProfile(userId: string, profile: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const existing = await this.getUserProfile(userId);
    if (!existing) return undefined;
    
    const updated: UserProfile = {
      ...existing,
      ...profile,
      updatedAt: new Date()
    };
    this.userProfiles.set(existing.id, updated);
    return updated;
  }

  // Saved Places methods
  async getSavedPlaces(userId: string, options?: { category?: string }): Promise<SavedPlace[]> {
    const places = Array.from(this.savedPlaces.values()).filter(place => place.userId === userId);
    if (options?.category) {
      return places.filter(place => place.category === options.category);
    }
    return places;
  }

  async createSavedPlace(place: InsertSavedPlace): Promise<SavedPlace> {
    const id = Math.max(0, ...Array.from(this.savedPlaces.keys())) + 1;
    const newPlace: SavedPlace = {
      id,
      ...place,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.savedPlaces.set(id, newPlace);
    return newPlace;
  }

  async updateSavedPlace(id: number, place: Partial<InsertSavedPlace>): Promise<SavedPlace | undefined> {
    const existing = this.savedPlaces.get(id);
    if (!existing) return undefined;
    
    const updated: SavedPlace = {
      ...existing,
      ...place,
      updatedAt: new Date()
    };
    this.savedPlaces.set(id, updated);
    return updated;
  }

  async deleteSavedPlace(id: number): Promise<boolean> {
    return this.savedPlaces.delete(id);
  }

  // Trip List methods
  async getUserTrips(userId: string): Promise<(TripListItem & { trip: Trip })[]> {
    const tripListItems = Array.from(this.tripList.values()).filter(item => item.userId === userId);
    return tripListItems.map(item => ({
      ...item,
      trip: this.trips.get(item.tripId)!
    })).filter(item => item.trip); // Only return items with valid trips
  }

  async addUserTrip(tripListData: InsertTripListItem): Promise<TripListItem> {
    const id = Math.max(0, ...Array.from(this.tripList.keys())) + 1;
    const newTripListItem: TripListItem = {
      id,
      ...tripListData,
      createdAt: new Date()
    };
    this.tripList.set(id, newTripListItem);
    return newTripListItem;
  }

  async updateUserTrip(id: number, updates: Partial<InsertTripListItem>): Promise<TripListItem | undefined> {
    const existing = this.tripList.get(id);
    if (!existing) return undefined;
    
    const updated: TripListItem = {
      ...existing,
      ...updates
    };
    this.tripList.set(id, updated);
    return updated;
  }

  async removeUserTrip(id: number): Promise<boolean> {
    return this.tripList.delete(id);
  }

  // Packing Lists
  async getPackingLists(userId: string): Promise<(PackingList & { items: PackingItem[] })[]> {
    const lists = Array.from(this.packingLists.values()).filter(list => list.userId === userId);
    return lists.map(list => ({
      ...list,
      items: Array.from(this.packingItems.values()).filter(item => item.packingListId === list.id)
    }));
  }

  async getPackingListsByTrip(tripId: number): Promise<PackingList[]> {
    return Array.from(this.packingLists.values()).filter(list => list.tripId === tripId);
  }

  async getPackingListWithItems(id: number): Promise<PackingList & { items: PackingItem[] }> {
    const list = this.packingLists.get(id);
    if (!list) {
      throw new Error(`Packing list with id ${id} not found`);
    }
    
    const items = Array.from(this.packingItems.values()).filter(item => item.packingListId === id);
    return { ...list, items };
  }

  async createPackingList(insertList: InsertPackingList): Promise<PackingList> {
    const id = this.currentId++;
    const list: PackingList = {
      id,
      ...insertList,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.packingLists.set(id, list);
    return list;
  }

  async updatePackingList(id: number, updates: Partial<InsertPackingList>): Promise<PackingList | undefined> {
    const list = this.packingLists.get(id);
    if (!list) return undefined;
    
    const updated = { ...list, ...updates, updatedAt: new Date() };
    this.packingLists.set(id, updated);
    return updated;
  }

  async deletePackingList(id: number): Promise<boolean> {
    // Delete associated items first
    Array.from(this.packingItems.entries()).forEach(([itemId, item]) => {
      if (item.packingListId === id) {
        this.packingItems.delete(itemId);
      }
    });
    
    return this.packingLists.delete(id);
  }

  // Packing Items
  async getPackingItems(packingListId: number): Promise<PackingItem[]> {
    return Array.from(this.packingItems.values()).filter(item => item.packingListId === packingListId);
  }

  async addPackingItem(insertItem: InsertPackingItem): Promise<PackingItem> {
    const id = this.currentId++;
    const item: PackingItem = {
      id,
      ...insertItem,
      createdAt: new Date(),
    };
    this.packingItems.set(id, item);
    return item;
  }

  async addPackingItems(insertItems: InsertPackingItem[]): Promise<PackingItem[]> {
    const items: PackingItem[] = [];
    for (const insertItem of insertItems) {
      const item = await this.addPackingItem(insertItem);
      items.push(item);
    }
    return items;
  }

  async updatePackingItem(id: number, updates: Partial<InsertPackingItem>): Promise<PackingItem | undefined> {
    const item = this.packingItems.get(id);
    if (!item) return undefined;
    
    const updated = { ...item, ...updates };
    this.packingItems.set(id, updated);
    return updated;
  }

  async deletePackingItem(id: number): Promise<boolean> {
    return this.packingItems.delete(id);
  }

  // Booking Preferences
  async getBookingPreferences(userId: string): Promise<BookingPreferences[]> {
    return Array.from(this.bookingPreferences.values()).filter(pref => pref.userId === userId);
  }

  async getDefaultBookingPreferences(userId: string): Promise<BookingPreferences | undefined> {
    return Array.from(this.bookingPreferences.values()).find(pref => pref.userId === userId && pref.isDefault);
  }

  async createBookingPreferences(insertPrefs: InsertBookingPreferences): Promise<BookingPreferences> {
    const id = this.currentId++;
    const preferences: BookingPreferences = {
      id,
      ...insertPrefs,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.bookingPreferences.set(id, preferences);
    return preferences;
  }

  async updateBookingPreferences(id: number, updates: Partial<InsertBookingPreferences>): Promise<BookingPreferences | undefined> {
    const preferences = this.bookingPreferences.get(id);
    if (!preferences) return undefined;
    
    const updated = { ...preferences, ...updates, updatedAt: new Date() };
    this.bookingPreferences.set(id, updated);
    return updated;
  }

  async deleteBookingPreferences(id: number): Promise<boolean> {
    return this.bookingPreferences.delete(id);
  }

  // Booking Queue
  async getBookingQueue(userId: string): Promise<BookingQueue[]> {
    return Array.from(this.bookingQueue.values()).filter(item => item.userId === userId);
  }

  async getBookingQueueItem(id: number): Promise<BookingQueue | undefined> {
    return this.bookingQueue.get(id);
  }

  async addToBookingQueue(insertQueue: InsertBookingQueue): Promise<BookingQueue> {
    const id = this.currentId++;
    const queueItem: BookingQueue = {
      id,
      ...insertQueue,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.bookingQueue.set(id, queueItem);
    return queueItem;
  }

  async updateBookingQueue(id: number, updates: Partial<InsertBookingQueue>): Promise<BookingQueue | undefined> {
    const queueItem = this.bookingQueue.get(id);
    if (!queueItem) return undefined;
    
    const updated = { ...queueItem, ...updates, updatedAt: new Date() };
    this.bookingQueue.set(id, updated);
    return updated;
  }

  async removeFromBookingQueue(id: number): Promise<boolean> {
    return this.bookingQueue.delete(id);
  }

  async getActiveBookingQueue(): Promise<BookingQueue[]> {
    return Array.from(this.bookingQueue.values()).filter(item => 
      item.status === 'searching' || item.status === 'found'
    );
  }

  // Soundtrack System Implementation
  async saveSoundtrackPreferences(tripId: number, preferences: any): Promise<SoundtrackPreferences> {
    const existingId = Array.from(this.soundtrackPreferences.values()).find(p => p.tripId === tripId)?.id;
    
    const soundtrackPref: SoundtrackPreferences = {
      id: existingId || this.currentId++,
      tripId,
      favoriteGenres: preferences.favoriteGenres || [],
      favoriteArtists: preferences.favoriteArtists || [],
      dislikedGenres: preferences.dislikedGenres || [],
      energyLevel: preferences.energyLevel || 70,
      explicitContent: preferences.explicitContent || false,
      era: preferences.era || 'all',
      tripMood: preferences.tripMood || 'adventure',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.soundtrackPreferences.set(soundtrackPref.id, soundtrackPref);
    return soundtrackPref;
  }

  async getSoundtrackPreferences(tripId: number): Promise<SoundtrackPreferences | null> {
    const preferences = Array.from(this.soundtrackPreferences.values()).find(p => p.tripId === tripId);
    return preferences || null;
  }

  async getTripPlaylists(tripId: number): Promise<RoutePlaylist[]> {
    return Array.from(this.routePlaylists.values()).filter(p => p.tripId === tripId);
  }

  async deletePlaylist(playlistId: string): Promise<boolean> {
    return this.routePlaylists.delete(playlistId);
  }

  // Social Features Implementation
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user: User = {
      ...insertUser,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updated = { ...user, ...updates, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async searchUsers(query: string): Promise<User[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.users.values()).filter(user => 
      user.username.toLowerCase().includes(lowerQuery) ||
      user.firstName?.toLowerCase().includes(lowerQuery) ||
      user.lastName?.toLowerCase().includes(lowerQuery)
    );
  }

  // Trip Sharing
  async createTripShare(insertShare: InsertTripShare): Promise<TripShare> {
    const id = this.currentId++;
    const share: TripShare = {
      id,
      ...insertShare,
      createdAt: new Date()
    };
    this.tripShares.set(id, share);
    return share;
  }

  async getTripShareByCode(shareCode: string): Promise<TripShare | undefined> {
    return Array.from(this.tripShares.values()).find(share => share.shareCode === shareCode);
  }

  async getTripSharesByUser(userId: string): Promise<TripShare[]> {
    return Array.from(this.tripShares.values()).filter(share => share.createdBy === userId);
  }

  async updateTripShare(id: number, updates: Partial<InsertTripShare>): Promise<TripShare | undefined> {
    const share = this.tripShares.get(id);
    if (!share) return undefined;
    
    const updated = { ...share, ...updates };
    this.tripShares.set(id, updated);
    return updated;
  }

  async deleteTripShare(id: number): Promise<boolean> {
    return this.tripShares.delete(id);
  }

  // Trip Comments
  async getCommentsByTrip(tripId: number): Promise<TripComment[]> {
    return Array.from(this.tripComments.values()).filter(comment => comment.tripId === tripId);
  }

  async createTripComment(insertComment: InsertTripComment): Promise<TripComment> {
    const id = this.currentId++;
    const comment: TripComment = {
      id,
      ...insertComment,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.tripComments.set(id, comment);
    return comment;
  }

  async updateTripComment(id: number, updates: Partial<InsertTripComment>): Promise<TripComment | undefined> {
    const comment = this.tripComments.get(id);
    if (!comment) return undefined;
    
    const updated = { ...comment, ...updates, updatedAt: new Date() };
    this.tripComments.set(id, updated);
    return updated;
  }

  async deleteTripComment(id: number): Promise<boolean> {
    return this.tripComments.delete(id);
  }

  // Trip Likes
  async getTripLikes(tripId: number): Promise<TripLike[]> {
    return Array.from(this.tripLikes.values()).filter(like => like.tripId === tripId);
  }

  async createTripLike(insertLike: InsertTripLike): Promise<TripLike> {
    const id = this.currentId++;
    const like: TripLike = {
      id,
      ...insertLike,
      createdAt: new Date()
    };
    this.tripLikes.set(id, like);
    return like;
  }

  async deleteTripLike(tripId: number, userId: string): Promise<boolean> {
    const like = Array.from(this.tripLikes.values()).find(l => l.tripId === tripId && l.userId === userId);
    if (!like) return false;
    return this.tripLikes.delete(like.id);
  }

  // User Follows
  async getFollowers(userId: string): Promise<UserFollow[]> {
    return Array.from(this.userFollows.values()).filter(follow => follow.followingId === userId);
  }

  async getFollowing(userId: string): Promise<UserFollow[]> {
    return Array.from(this.userFollows.values()).filter(follow => follow.followerId === userId);
  }

  async createUserFollow(insertFollow: InsertUserFollow): Promise<UserFollow> {
    const id = this.currentId++;
    const follow: UserFollow = {
      id,
      ...insertFollow,
      createdAt: new Date()
    };
    this.userFollows.set(id, follow);
    return follow;
  }

  async deleteUserFollow(followerId: string, followingId: string): Promise<boolean> {
    const follow = Array.from(this.userFollows.values()).find(f => f.followerId === followerId && f.followingId === followingId);
    if (!follow) return false;
    return this.userFollows.delete(follow.id);
  }

  // Trip Collaborators
  async getTripCollaborators(tripId: number): Promise<TripCollaborator[]> {
    return Array.from(this.tripCollaborators.values()).filter(collab => collab.tripId === tripId);
  }

  async createTripCollaborator(insertCollaborator: InsertTripCollaborator): Promise<TripCollaborator> {
    const id = this.currentId++;
    const collaborator: TripCollaborator = {
      id,
      ...insertCollaborator,
      invitedAt: new Date()
    };
    this.tripCollaborators.set(id, collaborator);
    return collaborator;
  }

  async updateTripCollaborator(id: number, updates: Partial<InsertTripCollaborator>): Promise<TripCollaborator | undefined> {
    const collaborator = this.tripCollaborators.get(id);
    if (!collaborator) return undefined;
    
    const updated = { ...collaborator, ...updates };
    this.tripCollaborators.set(id, updated);
    return updated;
  }

  async deleteTripCollaborator(id: number): Promise<boolean> {
    return this.tripCollaborators.delete(id);
  }

  // Community Posts
  async getCommunityPosts(options?: { userId?: string; postType?: string; limit?: number }): Promise<CommunityPost[]> {
    let posts = Array.from(this.communityPosts.values());
    
    if (options?.userId) {
      posts = posts.filter(post => post.userId === options.userId);
    }
    
    if (options?.postType) {
      posts = posts.filter(post => post.postType === options.postType);
    }
    
    posts = posts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    if (options?.limit) {
      posts = posts.slice(0, options.limit);
    }
    
    return posts;
  }

  async getCommunityPost(id: number): Promise<CommunityPost | undefined> {
    return this.communityPosts.get(id);
  }

  async createCommunityPost(insertPost: InsertCommunityPost): Promise<CommunityPost> {
    const id = this.currentId++;
    const post: CommunityPost = {
      id,
      ...insertPost,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.communityPosts.set(id, post);
    return post;
  }

  async updateCommunityPost(id: number, updates: Partial<InsertCommunityPost>): Promise<CommunityPost | undefined> {
    const post = this.communityPosts.get(id);
    if (!post) return undefined;
    
    const updated = { ...post, ...updates, updatedAt: new Date() };
    this.communityPosts.set(id, updated);
    return updated;
  }

  async deleteCommunityPost(id: number): Promise<boolean> {
    return this.communityPosts.delete(id);
  }

  // Post Comments
  async getPostComments(postId: number): Promise<PostComment[]> {
    return Array.from(this.postComments.values()).filter(comment => comment.postId === postId);
  }

  async createPostComment(insertComment: InsertPostComment): Promise<PostComment> {
    const id = this.currentId++;
    const comment: PostComment = {
      id,
      ...insertComment,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.postComments.set(id, comment);
    return comment;
  }

  async updatePostComment(id: number, updates: Partial<InsertPostComment>): Promise<PostComment | undefined> {
    const comment = this.postComments.get(id);
    if (!comment) return undefined;
    
    const updated = { ...comment, ...updates, updatedAt: new Date() };
    this.postComments.set(id, updated);
    return updated;
  }

  async deletePostComment(id: number): Promise<boolean> {
    return this.postComments.delete(id);
  }

  // Post Likes
  async getPostLikes(postId: number): Promise<PostLike[]> {
    return Array.from(this.postLikes.values()).filter(like => like.postId === postId);
  }

  async createPostLike(insertLike: InsertPostLike): Promise<PostLike> {
    const id = this.currentId++;
    const like: PostLike = {
      id,
      ...insertLike,
      createdAt: new Date()
    };
    this.postLikes.set(id, like);
    return like;
  }

  async deletePostLike(postId: number, userId: string): Promise<boolean> {
    const like = Array.from(this.postLikes.values()).find(l => l.postId === postId && l.userId === userId);
    if (!like) return false;
    return this.postLikes.delete(like.id);
  }

  private populateRealTripData() {
    // Create comprehensive trip based on real CSV data
    const realTrip: Trip = {
      id: 2,
      name: "2025 Cross-Country RV Adventure",
      description: "Epic 71-day journey from Florida to Pacific Northwest and back through 15+ states including Yellowstone, Grand Teton, Oregon Coast, and southwestern national parks",
      startDate: "2025-08-28",
      endDate: "2025-11-06",
      totalMiles: 12500,
      estimatedBudget: 15000
    };
    this.trips.set(2, realTrip);

    // Add key campgrounds from CSV data
    const realCampgrounds: Campground[] = [
      {
        id: 20,
        tripId: 2,
        name: "Silver Springs State Park",
        location: "Ocala, FL",
        checkInDate: "2025-08-28",
        checkOutDate: "2025-08-29",
        siteNumber: "15",
        pricePerNight: 44.57,
        status: "confirmed",
        amenities: ["Full Hookups", "Pull Thru", "Laundry", "Shaded Trails"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: false,
        hasLaundry: true,
        externalId: null,
        availabilityStatus: "available",
        lastChecked: null,
        availableUnits: null,
        maxRvLength: null,
        contactInfo: null,
        description: null,
        reservationUrl: null
      },
      {
        id: 21,
        tripId: 2,
        name: "Rainbow Point Campground",
        location: "West Yellowstone, MT",
        checkInDate: "2025-09-12",
        checkOutDate: "2025-09-26",
        siteNumber: "89",
        pricePerNight: 53.00,
        status: "confirmed",
        amenities: ["Electric Only", "Yellowstone Gateway"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: false,
        hasLaundry: false,
        externalId: null,
        availabilityStatus: "available",
        lastChecked: null,
        availableUnits: null,
        maxRvLength: null,
        contactInfo: null,
        description: null,
        reservationUrl: null
      },
      {
        id: 22,
        tripId: 2,
        name: "Colter Bay RV Park",
        location: "Colter Bay, WY (Grand Teton)",
        checkInDate: "2025-09-26",
        checkOutDate: "2025-09-29",
        siteNumber: "67",
        pricePerNight: 87.00,
        status: "confirmed",
        amenities: ["Full Hookups", "Mountain Views", "Jackson Lake"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: true,
        hasLaundry: true,
        externalId: null,
        availabilityStatus: "available",
        lastChecked: null,
        availableUnits: null,
        maxRvLength: null,
        contactInfo: null,
        description: null,
        reservationUrl: null
      },
      {
        id: 23,
        tripId: 2,
        name: "Newport Marina RV Park",
        location: "Newport, OR",
        checkInDate: "2025-10-01",
        checkOutDate: "2025-10-04",
        siteNumber: "23",
        pricePerNight: 89.00,
        status: "confirmed",
        amenities: ["Full Hookups", "Ocean Views", "Whale Watching"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: true,
        hasLaundry: true,
        externalId: null,
        availabilityStatus: "available",
        lastChecked: null,
        availableUnits: null,
        maxRvLength: null,
        contactInfo: null,
        description: null,
        reservationUrl: null
      },
      {
        id: 24,
        tripId: 2,
        name: "Moab Valley RV Resort",
        location: "Moab, UT",
        checkInDate: "2025-10-19",
        checkOutDate: "2025-10-21",
        siteNumber: "45",
        pricePerNight: 75.00,
        status: "confirmed",
        amenities: ["Full Hookups", "Pool", "Red Rock Views"],
        petFriendly: true,
        hasHookups: true,
        hasWifi: true,
        hasLaundry: true,
        externalId: null,
        availabilityStatus: "available",
        lastChecked: null,
        availableUnits: null,
        maxRvLength: null,
        contactInfo: null,
        description: null,
        reservationUrl: null
      }
    ];
    realCampgrounds.forEach(campground => this.campgrounds.set(campground.id, campground));

    // Add real expenses from CSV data
    const realExpenses: Expense[] = [
      {
        id: 20,
        tripId: 2,
        category: "campgrounds",
        amount: 44.57,
        description: "Silver Springs State Park - Night 1",
        date: "2025-08-28",
        location: "Ocala, FL"
      },
      {
        id: 21,
        tripId: 2,
        category: "fuel",
        amount: 65.20,
        description: "Fuel for Fort Myers to Ocala drive (233 miles)",
        date: "2025-08-28",
        location: "Fort Myers, FL"
      },
      {
        id: 22,
        tripId: 2,
        category: "campgrounds",
        amount: 53.00,
        description: "Rainbow Point Campground - Yellowstone (per night)",
        date: "2025-09-12",
        location: "West Yellowstone, MT"
      },
      {
        id: 23,
        tripId: 2,
        category: "activities",
        amount: 35.00,
        description: "Yellowstone National Park Entry Fee (7 days)",
        date: "2025-09-12",
        location: "Yellowstone National Park, WY"
      },
      {
        id: 24,
        tripId: 2,
        category: "campgrounds",
        amount: 87.00,
        description: "Colter Bay RV Park - Grand Teton (per night)",
        date: "2025-09-26",
        location: "Colter Bay, WY"
      }
    ];
    realExpenses.forEach(expense => this.expenses.set(expense.id, expense));

    // Add real activities
    const realActivities: Activity[] = [
      {
        id: 20,
        tripId: 2,
        dayId: null,
        name: "Silver Springs Glass Bottom Boat Tour",
        description: "Explore the crystal clear springs on a famous glass bottom boat tour. See manatees, fish, and the underwater world of Florida's first-magnitude spring.",
        category: "sightseeing",
        cost: 25,
        duration: "1h 30m",
        location: "Silver Springs State Park, Ocala, FL",
        petFriendly: true,
        time: null,
        rating: null,
        difficulty: null
      },
      {
        id: 21,
        tripId: 2,
        dayId: null,
        name: "Old Faithful Geyser",
        description: "The most famous geyser in the world! Watch Old Faithful erupt approximately every 90 minutes, shooting water 130-185 feet high.",
        category: "sightseeing",
        cost: 35,
        duration: "2h 0m",
        location: "Yellowstone National Park, WY",
        petFriendly: true,
        time: null,
        rating: null,
        difficulty: null
      },
      {
        id: 22,
        tripId: 2,
        dayId: null,
        name: "Jackson Lake Scenic Cruise",
        description: "Scenic boat cruise on Jackson Lake with stunning Teton mountain views. Learn about the geology and wildlife of Grand Teton National Park.",
        category: "sightseeing",
        cost: 45,
        duration: "2h 30m",
        location: "Colter Bay, Grand Teton National Park, WY",
        petFriendly: false,
        time: null,
        rating: null,
        difficulty: null
      },
      {
        id: 23,
        tripId: 2,
        dayId: null,
        name: "Oregon Coast Whale Watching",
        description: "Watch gray whales migrate along the Oregon coast. Newport is one of the best whale watching locations on the West Coast.",
        category: "outdoor",
        cost: 35,
        duration: "2h 0m",
        location: "Newport, OR",
        petFriendly: false,
        time: null,
        rating: null,
        difficulty: null
      },
      {
        id: 24,
        tripId: 2,
        dayId: null,
        name: "Arches National Park - Delicate Arch",
        description: "Hike to Utah's most famous landmark, the Delicate Arch. Best at sunset for incredible photography opportunities.",
        category: "outdoor",
        cost: 30,
        duration: "3h 0m",
        location: "Arches National Park, Moab, UT",
        petFriendly: true,
        time: null,
        rating: null,
        difficulty: null
      }
    ];
    realActivities.forEach(activity => this.activities.set(activity.id, activity));

    // Add real routes from CSV data
    const realRoutes: Route[] = [
      {
        id: 20,
        tripId: 2,
        fromLocation: "Fort Myers, FL",
        toLocation: "Ocala, FL",
        miles: 233,
        driveTime: "4h 30m",
        routeDescription: "Departure day from home! I-75 North, watch for traffic around Tampa. Riley's first day of the big adventure.",
        dayNumber: 1
      },
      {
        id: 21,
        tripId: 2,
        fromLocation: "Billings, MT",
        toLocation: "West Yellowstone, MT",
        miles: 233,
        driveTime: "3h 38m",
        routeDescription: "The drive we've been waiting for! Entering Yellowstone country through beautiful Montana landscapes. Steep climbs expected.",
        dayNumber: 16
      },
      {
        id: 22,
        tripId: 2,
        fromLocation: "West Yellowstone, MT",
        toLocation: "Colter Bay, WY",
        miles: 89,
        driveTime: "2h 15m",
        routeDescription: "Scenic drive south through Grand Teton. Mountain views all the way. One of the most beautiful drives in America.",
        dayNumber: 31
      }
    ];
    realRoutes.forEach(route => this.routes.set(route.id, route));

    console.log("✅ Enhanced trip created (ID: 2) with comprehensive real data: 5 campgrounds, 5 activities, 5 expenses, 3 routes");
  }
}

// DatabaseStorage class to replace MemStorage
export class DatabaseStorage implements IStorage {
  // Trips
  async getTrip(id: number): Promise<Trip | undefined> {
    const [trip] = await db.select().from(trips).where(eq(trips.id, id));
    return trip || undefined;
  }

  async createTrip(insertTrip: InsertTrip): Promise<Trip> {
    const [trip] = await db
      .insert(trips)
      .values(insertTrip)
      .returning();
    return trip;
  }

  async updateTrip(id: number, updates: Partial<InsertTrip>): Promise<Trip | undefined> {
    const [trip] = await db
      .update(trips)
      .set(updates)
      .where(eq(trips.id, id))
      .returning();
    return trip || undefined;
  }

  async getAllTrips(): Promise<Trip[]> {
    return await db.select().from(trips);
  }

  // Campgrounds
  async getCampground(id: number): Promise<Campground | undefined> {
    const [campground] = await db.select().from(campgrounds).where(eq(campgrounds.id, id));
    return campground || undefined;
  }

  async getCampgroundsByTrip(tripId: number): Promise<Campground[]> {
    return await db.select().from(campgrounds).where(eq(campgrounds.tripId, tripId));
  }

  async createCampground(insertCampground: InsertCampground): Promise<Campground> {
    const [campground] = await db
      .insert(campgrounds)
      .values(insertCampground)
      .returning();
    return campground;
  }

  async updateCampground(id: number, updates: Partial<InsertCampground>): Promise<Campground | undefined> {
    const [campground] = await db
      .update(campgrounds)
      .set(updates)
      .where(eq(campgrounds.id, id))
      .returning();
    return campground || undefined;
  }

  async deleteCampground(id: number): Promise<boolean> {
    const result = await db.delete(campgrounds).where(eq(campgrounds.id, id));
    return result.rowCount > 0;
  }

  // Itinerary Days
  async getItineraryDay(id: number): Promise<ItineraryDay | undefined> {
    const [day] = await db.select().from(itineraryDays).where(eq(itineraryDays.id, id));
    return day || undefined;
  }

  async getItineraryDaysByTrip(tripId: number): Promise<ItineraryDay[]> {
    return await db.select().from(itineraryDays).where(eq(itineraryDays.tripId, tripId));
  }

  async createItineraryDay(insertDay: InsertItineraryDay): Promise<ItineraryDay> {
    const [day] = await db
      .insert(itineraryDays)
      .values(insertDay)
      .returning();
    return day;
  }

  async updateItineraryDay(id: number, updates: Partial<InsertItineraryDay>): Promise<ItineraryDay | undefined> {
    const [day] = await db
      .update(itineraryDays)
      .set(updates)
      .where(eq(itineraryDays.id, id))
      .returning();
    return day || undefined;
  }

  async deleteItineraryDay(id: number): Promise<boolean> {
    const result = await db.delete(itineraryDays).where(eq(itineraryDays.id, id));
    return result.rowCount > 0;
  }

  // Activities
  async getActivity(id: number): Promise<Activity | undefined> {
    const [activity] = await db.select().from(activities).where(eq(activities.id, id));
    return activity || undefined;
  }

  async getActivitiesByTrip(tripId: number): Promise<Activity[]> {
    return await db.select().from(activities).where(eq(activities.tripId, tripId));
  }

  async getActivitiesByDay(dayId: number): Promise<Activity[]> {
    return await db.select().from(activities).where(eq(activities.dayId, dayId));
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    const [activity] = await db
      .insert(activities)
      .values(insertActivity)
      .returning();
    return activity;
  }

  async updateActivity(id: number, updates: Partial<InsertActivity>): Promise<Activity | undefined> {
    const [activity] = await db
      .update(activities)
      .set(updates)
      .where(eq(activities.id, id))
      .returning();
    return activity || undefined;
  }

  async deleteActivity(id: number): Promise<boolean> {
    const result = await db.delete(activities).where(eq(activities.id, id));
    return result.rowCount > 0;
  }

  // Expenses
  async getExpense(id: number): Promise<Expense | undefined> {
    const [expense] = await db.select().from(expenses).where(eq(expenses.id, id));
    return expense || undefined;
  }

  async getExpensesByTrip(tripId: number): Promise<Expense[]> {
    return await db.select().from(expenses).where(eq(expenses.tripId, tripId));
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const [expense] = await db
      .insert(expenses)
      .values(insertExpense)
      .returning();
    return expense;
  }

  async updateExpense(id: number, updates: Partial<InsertExpense>): Promise<Expense | undefined> {
    const [expense] = await db
      .update(expenses)
      .set(updates)
      .where(eq(expenses.id, id))
      .returning();
    return expense || undefined;
  }

  async deleteExpense(id: number): Promise<boolean> {
    const result = await db.delete(expenses).where(eq(expenses.id, id));
    return result.rowCount > 0;
  }

  // Vehicles
  async getVehicle(id: number): Promise<Vehicle | undefined> {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return vehicle || undefined;
  }

  async getVehiclesByTrip(tripId: number): Promise<Vehicle[]> {
    return await db.select().from(vehicles).where(eq(vehicles.tripId, tripId));
  }

  async createVehicle(insertVehicle: InsertVehicle): Promise<Vehicle> {
    const [vehicle] = await db
      .insert(vehicles)
      .values(insertVehicle)
      .returning();
    return vehicle;
  }

  async updateVehicle(id: number, updates: Partial<InsertVehicle>): Promise<Vehicle | undefined> {
    const [vehicle] = await db
      .update(vehicles)
      .set(updates)
      .where(eq(vehicles.id, id))
      .returning();
    return vehicle || undefined;
  }

  // Routes
  async getRoute(id: number): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    return route || undefined;
  }

  async getRoutesByTrip(tripId: number): Promise<Route[]> {
    return await db.select().from(routes).where(eq(routes.tripId, tripId));
  }

  async createRoute(insertRoute: InsertRoute): Promise<Route> {
    const [route] = await db
      .insert(routes)
      .values(insertRoute)
      .returning();
    return route;
  }

  async updateRoute(id: number, updates: Partial<InsertRoute>): Promise<Route | undefined> {
    const [route] = await db
      .update(routes)
      .set(updates)
      .where(eq(routes.id, id))
      .returning();
    return route || undefined;
  }

  async deleteRoute(id: number): Promise<boolean> {
    const result = await db.delete(routes).where(eq(routes.id, id));
    return result.rowCount > 0;
  }

  // Maintenance Items
  async getMaintenanceItem(id: number): Promise<MaintenanceItem | undefined> {
    const [item] = await db.select().from(maintenanceItems).where(eq(maintenanceItems.id, id));
    return item || undefined;
  }

  async getMaintenanceItemsByTrip(tripId: number): Promise<MaintenanceItem[]> {
    return await db.select().from(maintenanceItems).where(eq(maintenanceItems.tripId, tripId));
  }

  async getMaintenanceItemsByVehicle(vehicleId: number): Promise<MaintenanceItem[]> {
    return await db.select().from(maintenanceItems).where(eq(maintenanceItems.vehicleId, vehicleId));
  }

  async getDueMaintenanceItems(tripId: number): Promise<MaintenanceItem[]> {
    return await db.select().from(maintenanceItems).where(eq(maintenanceItems.tripId, tripId));
  }

  async createMaintenanceItem(insertItem: InsertMaintenanceItem): Promise<MaintenanceItem> {
    const [item] = await db
      .insert(maintenanceItems)
      .values(insertItem)
      .returning();
    return item;
  }

  async updateMaintenanceItem(id: number, updates: Partial<InsertMaintenanceItem>): Promise<MaintenanceItem | undefined> {
    const [item] = await db
      .update(maintenanceItems)
      .set(updates)
      .where(eq(maintenanceItems.id, id))
      .returning();
    return item || undefined;
  }

  async deleteMaintenanceItem(id: number): Promise<boolean> {
    const result = await db.delete(maintenanceItems).where(eq(maintenanceItems.id, id));
    return result.rowCount > 0;
  }

  // Packing Lists
  async getPackingLists(userId: string): Promise<(PackingList & { items: PackingItem[] })[]> {
    const lists = await db.select().from(packingLists).where(eq(packingLists.userId, userId));
    console.log(`Found ${lists.length} lists for user ${userId}`);
    
    // For each list, get its items
    const listsWithItems = await Promise.all(
      lists.map(async (list) => {
        const items = await db.select().from(packingItems).where(eq(packingItems.packingListId, list.id));
        console.log(`List ${list.id} has ${items.length} items`);
        return { ...list, items };
      })
    );
    
    return listsWithItems;
  }

  async getPackingListsByTrip(tripId: number): Promise<PackingList[]> {
    return await db.select().from(packingLists).where(eq(packingLists.tripId, tripId));
  }

  async getPackingListWithItems(id: number): Promise<PackingList & { items: PackingItem[] }> {
    const [list] = await db.select().from(packingLists).where(eq(packingLists.id, id));
    if (!list) {
      throw new Error(`Packing list with id ${id} not found`);
    }
    
    const items = await db.select().from(packingItems).where(eq(packingItems.packingListId, id));
    return { ...list, items };
  }

  async createPackingList(insertList: InsertPackingList): Promise<PackingList> {
    const [list] = await db
      .insert(packingLists)
      .values(insertList)
      .returning();
    return list;
  }

  async updatePackingList(id: number, updates: Partial<InsertPackingList>): Promise<PackingList | undefined> {
    const [list] = await db
      .update(packingLists)
      .set(updates)
      .where(eq(packingLists.id, id))
      .returning();
    return list || undefined;
  }

  async deletePackingList(id: number): Promise<boolean> {
    const result = await db.delete(packingLists).where(eq(packingLists.id, id));
    return result.rowCount > 0;
  }

  // Packing Items
  async getPackingItems(packingListId: number): Promise<PackingItem[]> {
    return await db.select().from(packingItems).where(eq(packingItems.packingListId, packingListId));
  }

  async addPackingItem(insertItem: InsertPackingItem): Promise<PackingItem> {
    const [item] = await db
      .insert(packingItems)
      .values(insertItem)
      .returning();
    return item;
  }

  async addPackingItems(insertItems: InsertPackingItem[]): Promise<PackingItem[]> {
    const items = await db
      .insert(packingItems)
      .values(insertItems)
      .returning();
    return items;
  }

  async updatePackingItem(id: number, updates: Partial<InsertPackingItem>): Promise<PackingItem | undefined> {
    const [item] = await db
      .update(packingItems)
      .set(updates)
      .where(eq(packingItems.id, id))
      .returning();
    return item || undefined;
  }

  async deletePackingItem(id: number): Promise<boolean> {
    const result = await db.delete(packingItems).where(eq(packingItems.id, id));
    return result.rowCount > 0;
  }
}

export const storage = new MemStorage();
