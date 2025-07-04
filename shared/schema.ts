import { pgTable, text, serial, integer, boolean, timestamp, real, date, varchar } from "drizzle-orm/pg-core";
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
  parentId: integer("parent_id").references(() => tripComments.id),
  content: text("content").notNull(),
  commentType: varchar("comment_type", { length: 20 }).default("general"), // general, suggestion, question
  location: varchar("location"), // specific location/day the comment refers to
  isResolved: boolean("is_resolved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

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
  parentId: integer("parent_id").references(() => postComments.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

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
