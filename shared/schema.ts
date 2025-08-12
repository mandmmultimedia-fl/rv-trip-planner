import { pgTable, text, serial, integer, boolean, timestamp, real, date, varchar, index, foreignKey } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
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
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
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
}, (table) => ({
  tripIdIdx: index("campgrounds_trip_id_idx").on(table.tripId),
  dateRangeIdx: index("campgrounds_date_range_idx").on(table.checkInDate, table.checkOutDate),
  statusIdx: index("campgrounds_status_idx").on(table.status),
}));

export const itineraryDays = pgTable("itinerary_days", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  dayNumber: integer("day_number").notNull(),
  date: date("date").notNull(),
  location: text("location").notNull(),
  description: text("description"),
  miles: integer("miles").default(0),
  driveTime: text("drive_time"),
  campgroundId: integer("campground_id").references(() => campgrounds.id),
}, (table) => ({
  tripIdIdx: index("itinerary_days_trip_id_idx").on(table.tripId),
  tripDayIdx: index("itinerary_days_trip_day_idx").on(table.tripId, table.dayNumber),
  dateIdx: index("itinerary_days_date_idx").on(table.date),
}));

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  dayId: integer("day_id").references(() => itineraryDays.id, { onDelete: 'set null' }),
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
}, (table) => ({
  tripIdIdx: index("activities_trip_id_idx").on(table.tripId),
  dayIdIdx: index("activities_day_id_idx").on(table.dayId),
  categoryIdx: index("activities_category_idx").on(table.category),
  tripCategoryIdx: index("activities_trip_category_idx").on(table.tripId, table.category),
}));

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  category: text("category").notNull(), // fuel, campgrounds, food, activities, emergency
  amount: real("amount").notNull(),
  description: text("description").notNull(),
  date: date("date").notNull(),
  location: text("location"),
}, (table) => ({
  tripIdIdx: index("expenses_trip_id_idx").on(table.tripId),
  categoryIdx: index("expenses_category_idx").on(table.category),
  dateIdx: index("expenses_date_idx").on(table.date),
  tripCategoryIdx: index("expenses_trip_category_idx").on(table.tripId, table.category),
}));

export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  type: text("type").notNull(), // tow-vehicle, class-a, class-b, class-c, travel-trailer, fifth-wheel
  length: integer("length").default(0),
  fuelTank: integer("fuel_tank").default(0),
  mpg: real("mpg").default(0),
}, (table) => ({
  tripIdIdx: index("vehicles_trip_id_idx").on(table.tripId),
  typeIdx: index("vehicles_type_idx").on(table.type),
}));

export const routes = pgTable("routes", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  fromLocation: text("from_location").notNull(),
  toLocation: text("to_location").notNull(),
  miles: integer("miles").default(0),
  driveTime: text("drive_time"),
  routeDescription: text("route_description"),
  dayNumber: integer("day_number"),
}, (table) => ({
  tripIdIdx: index("routes_trip_id_idx").on(table.tripId),
  dayNumberIdx: index("routes_day_number_idx").on(table.dayNumber),
  tripDayIdx: index("routes_trip_day_idx").on(table.tripId, table.dayNumber),
}));

export const maintenanceItems = pgTable("maintenance_items", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  vehicleId: integer("vehicle_id").notNull().references(() => vehicles.id, { onDelete: 'cascade' }),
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
  estimatedCost: real("estimated_cost"), // Changed from integer to real for consistency
  notes: text("notes"),
  isRecurring: boolean("is_recurring").notNull().default(true),
}, (table) => ({
  tripIdIdx: index("maintenance_items_trip_id_idx").on(table.tripId),
  vehicleIdIdx: index("maintenance_items_vehicle_id_idx").on(table.vehicleId),
  statusIdx: index("maintenance_items_status_idx").on(table.status),
  priorityIdx: index("maintenance_items_priority_idx").on(table.priority),
  categoryIdx: index("maintenance_items_category_idx").on(table.category),
  tripVehicleIdx: index("maintenance_items_trip_vehicle_idx").on(table.tripId, table.vehicleId),
  statusPriorityIdx: index("maintenance_items_status_priority_idx").on(table.status, table.priority),
}));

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

// Social Features Tables
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  username: varchar("username", { length: 50 }).unique().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  bio: text("bio"),
  location: varchar("location"),
  rvType: varchar("rv_type"),
  experienceLevel: varchar("experience_level"), // beginner, intermediate, expert
  joinedDate: timestamp("joined_date").defaultNow(),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tripShares = pgTable("trip_shares", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id),
  shareCode: varchar("share_code", { length: 20 }).unique().notNull(),
  shareType: varchar("share_type", { length: 20 }).notNull().default("view"), // view, collaborate, fork
  isPublic: boolean("is_public").default(false),
  allowComments: boolean("allow_comments").default(true),
  allowSuggestions: boolean("allow_suggestions").default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: varchar("created_by").notNull().references(() => users.id),
});

export const tripComments = pgTable("trip_comments", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  parentId: integer("parent_id"),
  content: text("content").notNull(),
  commentType: varchar("comment_type", { length: 20 }).default("general"), // general, suggestion, question
  location: varchar("location"), // specific location/day the comment refers to
  isResolved: boolean("is_resolved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations for tripComments
export const tripCommentsRelations = relations(tripComments, ({ one, many }) => ({
  trip: one(trips, {
    fields: [tripComments.tripId],
    references: [trips.id],
  }),
  user: one(users, {
    fields: [tripComments.userId],
    references: [users.id],
  }),
  parent: one(tripComments, {
    fields: [tripComments.parentId],
    references: [tripComments.id],
    relationName: "parentComment"
  }),
  replies: many(tripComments, {
    relationName: "parentComment"
  }),
}));

export const tripLikes = pgTable("trip_likes", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userFollows = pgTable("user_follows", {
  id: serial("id").primaryKey(),
  followerId: varchar("follower_id").notNull().references(() => users.id),
  followingId: varchar("following_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tripCollaborators = pgTable("trip_collaborators", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: varchar("role", { length: 20 }).notNull().default("viewer"), // owner, editor, viewer
  invitedBy: varchar("invited_by").notNull().references(() => users.id),
  invitedAt: timestamp("invited_at").defaultNow(),
  acceptedAt: timestamp("accepted_at"),
  status: varchar("status", { length: 20 }).default("pending"), // pending, accepted, declined
});

export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  postType: varchar("post_type", { length: 20 }).notNull(), // trip_share, question, recommendation, experience
  tripId: integer("trip_id").references(() => trips.id),
  location: varchar("location"),
  tags: text("tags").array(),
  imageUrls: text("image_urls").array(),
  likesCount: integer("likes_count").default(0),
  commentsCount: integer("comments_count").default(0),
  sharesCount: integer("shares_count").default(0),
  isPublic: boolean("is_public").default(true),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const postComments = pgTable("post_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  parentId: integer("parent_id"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations for postComments
export const postCommentsRelations = relations(postComments, ({ one, many }) => ({
  post: one(communityPosts, {
    fields: [postComments.postId],
    references: [communityPosts.id],
  }),
  user: one(users, {
    fields: [postComments.userId],
    references: [users.id],
  }),
  parent: one(postComments, {
    fields: [postComments.parentId],
    references: [postComments.id],
    relationName: "parentComment"
  }),
  replies: many(postComments, {
    relationName: "parentComment"
  }),
}));

export const postLikes = pgTable("post_likes", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Social feature insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertTripShareSchema = createInsertSchema(tripShares).omit({ id: true });
export const insertTripCommentSchema = createInsertSchema(tripComments).omit({ id: true });
export const insertTripLikeSchema = createInsertSchema(tripLikes).omit({ id: true });
export const insertUserFollowSchema = createInsertSchema(userFollows).omit({ id: true });
export const insertTripCollaboratorSchema = createInsertSchema(tripCollaborators).omit({ id: true });
export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({ id: true });
export const insertPostCommentSchema = createInsertSchema(postComments).omit({ id: true });
export const insertPostLikeSchema = createInsertSchema(postLikes).omit({ id: true });

// Social feature types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type TripShare = typeof tripShares.$inferSelect;
export type InsertTripShare = z.infer<typeof insertTripShareSchema>;
export type TripComment = typeof tripComments.$inferSelect;
export type InsertTripComment = z.infer<typeof insertTripCommentSchema>;
export type TripLike = typeof tripLikes.$inferSelect;
export type InsertTripLike = z.infer<typeof insertTripLikeSchema>;
export type UserFollow = typeof userFollows.$inferSelect;
export type InsertUserFollow = z.infer<typeof insertUserFollowSchema>;
export type TripCollaborator = typeof tripCollaborators.$inferSelect;
export type InsertTripCollaborator = z.infer<typeof insertTripCollaboratorSchema>;
export type CommunityPost = typeof communityPosts.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type PostComment = typeof postComments.$inferSelect;
export type InsertPostComment = z.infer<typeof insertPostCommentSchema>;
export type PostLike = typeof postLikes.$inferSelect;
export type InsertPostLike = z.infer<typeof insertPostLikeSchema>;

// Saved Places and User Profile tables
export const savedPlaces = pgTable("saved_places", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  location: text("location").notNull(),
  category: varchar("category", { length: 50 }).notNull(), // campground, activity, restaurant, attraction, fuel-stop, service
  latitude: real("latitude"),
  longitude: real("longitude"),
  description: text("description"),
  website: text("website"),
  phoneNumber: text("phone_number"),
  rating: real("rating"), // 1-5 star rating
  priceLevel: integer("price_level"), // 1-4 price level
  tags: text("tags").array().default([]),
  notes: text("notes"), // Personal notes from user
  visitedDate: date("visited_date"), // When user visited (if they have)
  isWishlist: boolean("is_wishlist").default(false), // True if want to visit, false if already visited
  isPublic: boolean("is_public").default(false), // Can other users see this saved place
  externalId: text("external_id"), // ID from external APIs (Google Places, etc.)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("saved_places_user_id_idx").on(table.userId),
  categoryIdx: index("saved_places_category_idx").on(table.category),
  locationIdx: index("saved_places_location_idx").on(table.latitude, table.longitude),
  tagsIdx: index("saved_places_tags_idx").on(table.tags),
}));

export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  displayName: text("display_name"),
  bio: text("bio"),
  location: text("location"), // Home base location
  rvType: varchar("rv_type", { length: 50 }), // Preferred RV type
  rvLength: integer("rv_length"), // RV length in feet
  experienceLevel: varchar("experience_level", { length: 20 }).default("beginner"), // beginner, intermediate, expert
  preferredRegions: text("preferred_regions").array().default([]), // Favorite travel regions
  travelStyle: varchar("travel_style", { length: 30 }).default("moderate"), // budget, moderate, luxury
  petFriendly: boolean("pet_friendly").default(false),
  accessibilityNeeds: text("accessibility_needs").array().default([]),
  socialPreferences: varchar("social_preferences", { length: 20 }).default("mixed"), // social, private, mixed
  isProfilePublic: boolean("is_profile_public").default(true),
  allowMessages: boolean("allow_messages").default(true),
  allowTripSharing: boolean("allow_trip_sharing").default(true),
  newsletter: boolean("newsletter").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("user_profiles_user_id_idx").on(table.userId),
  locationIdx: index("user_profiles_location_idx").on(table.location),
  rvTypeIdx: index("user_profiles_rv_type_idx").on(table.rvType),
}));

export const tripList = pgTable("trip_list", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  role: varchar("role", { length: 20 }).notNull().default("owner"), // owner, collaborator, viewer
  isFavorite: boolean("is_favorite").default(false),
  lastAccessedAt: timestamp("last_accessed_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("trip_list_user_id_idx").on(table.userId),
  tripIdIdx: index("trip_list_trip_id_idx").on(table.tripId),
  roleIdx: index("trip_list_role_idx").on(table.role),
}));

// Packing List Tables
export const packingLists = pgTable("packing_lists", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => trips.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name").notNull(),
  description: text("description"),
  duration: integer("duration"), // days
  destinations: text("destinations").array().default([]),
  season: varchar("season"), // spring, summer, fall, winter
  climate: varchar("climate"), // hot, mild, cold, mixed
  activities: text("activities").array().default([]),
  rvType: varchar("rv_type"), // motorhome, travel-trailer, fifth-wheel
  isGenerated: boolean("is_generated").default(false),
  isTemplate: boolean("is_template").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("packing_lists_user_id_idx").on(table.userId),
  tripIdIdx: index("packing_lists_trip_id_idx").on(table.tripId),
  seasonIdx: index("packing_lists_season_idx").on(table.season),
  climateIdx: index("packing_lists_climate_idx").on(table.climate),
}));

export const packingItems = pgTable("packing_items", {
  id: serial("id").primaryKey(),
  packingListId: integer("packing_list_id").references(() => packingLists.id, { onDelete: "cascade" }),
  category: varchar("category").notNull(), // clothing, electronics, kitchen, outdoor, personal, safety, tools
  item: varchar("item").notNull(),
  quantity: integer("quantity").default(1),
  packed: boolean("packed").default(false),
  essential: boolean("essential").default(false),
  weatherDependent: boolean("weather_dependent").default(false),
  activitySpecific: varchar("activity_specific"), // hiking, swimming, cooking, etc.
  notes: text("notes"),
  priority: integer("priority").default(2), // 1=high, 2=medium, 3=low
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  packingListIdIdx: index("packing_items_list_id_idx").on(table.packingListId),
  categoryIdx: index("packing_items_category_idx").on(table.category),
  packedIdx: index("packing_items_packed_idx").on(table.packed),
  essentialIdx: index("packing_items_essential_idx").on(table.essential),
}));

// Booking Preferences System
export const bookingPreferences = pgTable("booking_preferences", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  isDefault: boolean("is_default").default(false),
  name: text("name").notNull(), // "Favorite Settings", "National Parks Only", etc.
  
  // RV Specifications
  rvType: text("rv_type").notNull(), // motorhome, travel-trailer, fifth-wheel
  rvLength: integer("rv_length").notNull(),
  rvWidth: integer("rv_width").default(8), // feet
  rvHeight: integer("rv_height").default(12), // feet
  
  // Site Requirements
  requireElectrical: boolean("require_electrical").default(true),
  requireWater: boolean("require_water").default(true),
  requireSewer: boolean("require_sewer").default(false),
  require50amp: boolean("require_50amp").default(false),
  requireWifi: boolean("require_wifi").default(false),
  requireLaundry: boolean("require_laundry").default(false),
  requirePetFriendly: boolean("require_pet_friendly").default(false),
  
  // Campground Types (preferences)
  preferStateParks: boolean("prefer_state_parks").default(true),
  preferNationalParks: boolean("prefer_national_parks").default(true),
  preferPrivateRVParks: boolean("prefer_private_rv_parks").default(true),
  preferCOE: boolean("prefer_coe").default(true), // Corps of Engineers
  preferBoondocking: boolean("prefer_boondocking").default(false),
  
  // Booking Behavior
  autoBookEnabled: boolean("auto_book_enabled").default(false),
  maxPricePerNight: real("max_price_per_night").default(100),
  advanceBookingDays: integer("advance_booking_days").default(14), // how far ahead to book
  minStayLength: integer("min_stay_length").default(1),
  maxStayLength: integer("max_stay_length").default(14),
  
  // Notification Preferences
  notifyAvailabilityFound: boolean("notify_availability_found").default(true),
  notifyBookingSuccess: boolean("notify_booking_success").default(true),
  notifyPriceDrops: boolean("notify_price_drops").default(false),
  notifyCancellations: boolean("notify_cancellations").default(true),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("booking_preferences_user_id_idx").on(table.userId),
  defaultIdx: index("booking_preferences_default_idx").on(table.isDefault),
}));

// Automatic Booking Queue
export const bookingQueue = pgTable("booking_queue", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: 'cascade' }),
  userId: text("user_id").notNull(),
  preferencesId: integer("preferences_id").notNull().references(() => bookingPreferences.id, { onDelete: 'cascade' }),
  
  // Target booking details
  targetLocation: text("target_location").notNull(),
  targetCheckIn: date("target_check_in").notNull(),
  targetCheckOut: date("target_check_out").notNull(),
  priority: integer("priority").default(5), // 1-10, higher = more important
  
  // Status tracking
  status: text("status").notNull().default("searching"), // searching, found, booking, booked, failed, cancelled
  lastSearched: timestamp("last_searched"),
  searchAttempts: integer("search_attempts").default(0),
  maxSearchAttempts: integer("max_search_attempts").default(50),
  
  // Found options
  foundCampgrounds: text("found_campgrounds").array().default([]), // JSON strings of found options
  selectedCampgroundId: text("selected_campground_id"),
  reservationNumber: text("reservation_number"),
  bookingUrl: text("booking_url"),
  
  // Error tracking
  lastError: text("last_error"),
  errorCount: integer("error_count").default(0),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  tripIdIdx: index("booking_queue_trip_id_idx").on(table.tripId),
  statusIdx: index("booking_queue_status_idx").on(table.status),
  targetDateIdx: index("booking_queue_target_date_idx").on(table.targetCheckIn),
  priorityIdx: index("booking_queue_priority_idx").on(table.priority),
}));

// Soundtrack and Music Tables
export const soundtrackPreferences = pgTable("soundtrack_preferences", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => trips.id, { onDelete: "cascade" }).unique(),
  favoriteGenres: text("favorite_genres").array().default([]),
  favoriteArtists: text("favorite_artists").array().default([]),
  dislikedGenres: text("disliked_genres").array().default([]),
  energyLevel: integer("energy_level").default(70),
  explicitContent: boolean("explicit_content").default(false),
  era: varchar("era", { length: 20 }).default("all"),
  tripMood: varchar("trip_mood", { length: 50 }).default("adventure"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  tripIdIdx: index("soundtrack_preferences_trip_id_idx").on(table.tripId),
}));

export const routePlaylists = pgTable("route_playlists", {
  id: varchar("id").primaryKey(),
  tripId: integer("trip_id").references(() => trips.id, { onDelete: "cascade" }),
  routeSegment: varchar("route_segment", { length: 255 }),
  startLocation: varchar("start_location", { length: 255 }),
  endLocation: varchar("end_location", { length: 255 }),
  duration: integer("duration"), // minutes
  distance: integer("distance"), // miles
  mood: varchar("mood", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
  playlistUrl: varchar("playlist_url", { length: 500 }),
}, (table) => ({
  tripIdIdx: index("route_playlists_trip_id_idx").on(table.tripId),
  moodIdx: index("route_playlists_mood_idx").on(table.mood),
}));

export const playlistTracks = pgTable("playlist_tracks", {
  id: varchar("id").primaryKey(),
  playlistId: varchar("playlist_id").references(() => routePlaylists.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  artist: varchar("artist", { length: 255 }).notNull(),
  album: varchar("album", { length: 255 }),
  duration: integer("duration"), // seconds
  genre: varchar("genre", { length: 100 }),
  energy: integer("energy"), // 0-100
  valence: integer("valence"), // 0-100
  reasoning: text("reasoning"),
  trackOrder: integer("track_order"),
  previewUrl: varchar("preview_url", { length: 500 }),
  externalUrl: varchar("external_url", { length: 500 }),
}, (table) => ({
  playlistIdIdx: index("playlist_tracks_playlist_id_idx").on(table.playlistId),
  genreIdx: index("playlist_tracks_genre_idx").on(table.genre),
  orderIdx: index("playlist_tracks_order_idx").on(table.trackOrder),
}));

// Schema validation for saved places and profiles
export const insertSavedPlaceSchema = createInsertSchema(savedPlaces).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTripListSchema = createInsertSchema(tripList).omit({ id: true, createdAt: true });
export const insertPackingListSchema = createInsertSchema(packingLists).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPackingItemSchema = createInsertSchema(packingItems).omit({ id: true, createdAt: true });
export const insertBookingPreferencesSchema = createInsertSchema(bookingPreferences).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBookingQueueSchema = createInsertSchema(bookingQueue).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSoundtrackPreferencesSchema = createInsertSchema(soundtrackPreferences).omit({ id: true, createdAt: true, updatedAt: true });
export const insertRoutePlaylistSchema = createInsertSchema(routePlaylists).omit({ createdAt: true });
export const insertPlaylistTrackSchema = createInsertSchema(playlistTracks);

// Types for saved places and profiles
export type SavedPlace = typeof savedPlaces.$inferSelect;
export type InsertSavedPlace = z.infer<typeof insertSavedPlaceSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type TripListItem = typeof tripList.$inferSelect;
export type InsertTripListItem = z.infer<typeof insertTripListSchema>;
export type PackingList = typeof packingLists.$inferSelect;
export type InsertPackingList = z.infer<typeof insertPackingListSchema>;
export type PackingItem = typeof packingItems.$inferSelect;
export type InsertPackingItem = z.infer<typeof insertPackingItemSchema>;
export type BookingPreferences = typeof bookingPreferences.$inferSelect;
export type InsertBookingPreferences = z.infer<typeof insertBookingPreferencesSchema>;
export type BookingQueue = typeof bookingQueue.$inferSelect;
export type InsertBookingQueue = z.infer<typeof insertBookingQueueSchema>;

// Types for soundtrack system
export type SoundtrackPreferences = typeof soundtrackPreferences.$inferSelect;
export type InsertSoundtrackPreferences = z.infer<typeof insertSoundtrackPreferencesSchema>;
export type RoutePlaylist = typeof routePlaylists.$inferSelect;
export type InsertRoutePlaylist = z.infer<typeof insertRoutePlaylistSchema>;
export type PlaylistTrack = typeof playlistTracks.$inferSelect;
export type InsertPlaylistTrack = z.infer<typeof insertPlaylistTrackSchema>;
