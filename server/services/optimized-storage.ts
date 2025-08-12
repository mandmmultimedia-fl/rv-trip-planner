import { db } from '../db';
import { 
  trips, campgrounds, activities, expenses, vehicles, routes, maintenanceItems,
  type Trip, type Campground, type Activity, type Expense, type Vehicle, type Route, type MaintenanceItem 
} from '@shared/schema';
import { eq, sql, desc, and, or } from 'drizzle-orm';

/**
 * Optimized storage layer with batch queries and performance improvements
 * Addresses N+1 query problems and implements efficient data loading
 */

export interface TripDashboardData {
  trip: Trip;
  campgrounds: Campground[];
  activities: Activity[];
  expenses: Expense[];
  vehicles: Vehicle[];
  routes: Route[];
  maintenanceItems: MaintenanceItem[];
  stats: {
    totalMiles: number;
    totalCost: number;
    totalCampgrounds: number;
    totalActivities: number;
    upcomingMaintenance: number;
  };
}

export interface CachedResult<T> {
  data: T;
  cachedAt: number;
  ttl: number;
}

class OptimizedStorageService {
  private cache = new Map<string, CachedResult<any>>();
  
  // Cache configuration
  private readonly CACHE_TTL = {
    tripDashboard: 5 * 60 * 1000,      // 5 minutes
    weatherData: 10 * 60 * 1000,       // 10 minutes
    campgroundAvailability: 30 * 60 * 1000, // 30 minutes
    routeAnalysis: 60 * 60 * 1000      // 1 hour
  };

  /**
   * Get comprehensive trip data in a single optimized query
   * Replaces 6+ separate queries with one efficient batch query
   */
  async getTripDashboardData(tripId: number): Promise<TripDashboardData> {
    const cacheKey = `trip-dashboard-${tripId}`;
    const cached = this.getFromCache<TripDashboardData>(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      // Single optimized query using JSON aggregation
      const result = await db
        .select({
          // Trip data
          trip: {
            id: trips.id,
            name: trips.name,
            description: trips.description,
            startDate: trips.startDate,
            endDate: trips.endDate,
            totalMiles: trips.totalMiles,
            estimatedBudget: trips.estimatedBudget,
          },
          
          // Aggregated campgrounds
          campgrounds: sql<Campground[]>`
            COALESCE(
              json_agg(
                json_build_object(
                  'id', ${campgrounds.id},
                  'tripId', ${campgrounds.tripId},
                  'name', ${campgrounds.name},
                  'location', ${campgrounds.location},
                  'checkInDate', ${campgrounds.checkInDate},
                  'checkOutDate', ${campgrounds.checkOutDate},
                  'pricePerNight', ${campgrounds.pricePerNight},
                  'status', ${campgrounds.status},
                  'amenities', ${campgrounds.amenities},
                  'petFriendly', ${campgrounds.petFriendly},
                  'hasHookups', ${campgrounds.hasHookups}
                )
              ) FILTER (WHERE ${campgrounds.id} IS NOT NULL),
              '[]'::json
            )
          `,
          
          // Aggregated activities
          activities: sql<Activity[]>`
            COALESCE(
              json_agg(DISTINCT
                json_build_object(
                  'id', ${activities.id},
                  'tripId', ${activities.tripId},
                  'name', ${activities.name},
                  'description', ${activities.description},
                  'location', ${activities.location},
                  'category', ${activities.category},
                  'cost', ${activities.cost},
                  'duration', ${activities.duration}
                )
              ) FILTER (WHERE ${activities.id} IS NOT NULL),
              '[]'::json
            )
          `,
          
          // Aggregated expenses
          expenses: sql<Expense[]>`
            COALESCE(
              json_agg(DISTINCT
                json_build_object(
                  'id', ${expenses.id},
                  'tripId', ${expenses.tripId},
                  'category', ${expenses.category},
                  'amount', ${expenses.amount},
                  'description', ${expenses.description},
                  'date', ${expenses.date},
                  'location', ${expenses.location}
                )
              ) FILTER (WHERE ${expenses.id} IS NOT NULL),
              '[]'::json
            )
          `,
          
          // Aggregated vehicles
          vehicles: sql<Vehicle[]>`
            COALESCE(
              json_agg(DISTINCT
                json_build_object(
                  'id', ${vehicles.id},
                  'tripId', ${vehicles.tripId},
                  'type', ${vehicles.type},
                  'length', ${vehicles.length},
                  'fuelTank', ${vehicles.fuelTank},
                  'mpg', ${vehicles.mpg}
                )
              ) FILTER (WHERE ${vehicles.id} IS NOT NULL),
              '[]'::json
            )
          `,
          
          // Aggregated routes
          routes: sql<Route[]>`
            COALESCE(
              json_agg(DISTINCT
                json_build_object(
                  'id', ${routes.id},
                  'tripId', ${routes.tripId},
                  'fromLocation', ${routes.fromLocation},
                  'toLocation', ${routes.toLocation},
                  'miles', ${routes.miles},
                  'driveTime', ${routes.driveTime},
                  'routeDescription', ${routes.routeDescription},
                  'dayNumber', ${routes.dayNumber}
                )
                ORDER BY ${routes.dayNumber}
              ) FILTER (WHERE ${routes.id} IS NOT NULL),
              '[]'::json
            )
          `,
          
          // Calculated statistics
          totalMiles: sql<number>`COALESCE(SUM(${routes.miles}), 0)`,
          totalCost: sql<number>`COALESCE(SUM(${expenses.amount}), 0)`,
          totalCampgrounds: sql<number>`COUNT(DISTINCT ${campgrounds.id})`,
          totalActivities: sql<number>`COUNT(DISTINCT ${activities.id})`,
        })
        .from(trips)
        .leftJoin(campgrounds, eq(trips.id, campgrounds.tripId))
        .leftJoin(activities, eq(trips.id, activities.tripId))
        .leftJoin(expenses, eq(trips.id, expenses.tripId))
        .leftJoin(vehicles, eq(trips.id, vehicles.tripId))
        .leftJoin(routes, eq(trips.id, routes.tripId))
        .where(eq(trips.id, tripId))
        .groupBy(trips.id);

      if (!result[0]) {
        throw new Error(`Trip ${tripId} not found`);
      }

      const data = result[0];
      
      // Get maintenance items separately for now (could be added to main query)
      const maintenanceItems = await db
        .select()
        .from(maintenanceItems)
        .innerJoin(vehicles, eq(maintenanceItems.vehicleId, vehicles.id))
        .where(eq(vehicles.tripId, tripId));

      const dashboardData: TripDashboardData = {
        trip: data.trip as Trip,
        campgrounds: data.campgrounds || [],
        activities: data.activities || [],
        expenses: data.expenses || [],
        vehicles: data.vehicles || [],
        routes: data.routes || [],
        maintenanceItems: maintenanceItems.map(item => item.maintenance_items) || [],
        stats: {
          totalMiles: data.totalMiles || 0,
          totalCost: data.totalCost || 0,
          totalCampgrounds: data.totalCampgrounds || 0,
          totalActivities: data.totalActivities || 0,
          upcomingMaintenance: maintenanceItems.filter(item => 
            item.maintenance_items.status === 'due' || item.maintenance_items.status === 'overdue'
          ).length,
        }
      };

      // Cache the result
      this.setCache(cacheKey, dashboardData, this.CACHE_TTL.tripDashboard);
      
      return dashboardData;
      
    } catch (error) {
      console.error('Error fetching trip dashboard data:', error);
      throw error;
    }
  }

  /**
   * Get multiple trips with basic data efficiently
   */
  async getTripsWithBasicData(tripIds: number[]): Promise<(Trip & { 
    campgroundCount: number; 
    activityCount: number; 
    totalMiles: number; 
  })[]> {
    if (tripIds.length === 0) return [];

    try {
      const result = await db
        .select({
          id: trips.id,
          name: trips.name,
          description: trips.description,
          startDate: trips.startDate,
          endDate: trips.endDate,
          totalMiles: trips.totalMiles,
          estimatedBudget: trips.estimatedBudget,
          campgroundCount: sql<number>`COUNT(DISTINCT ${campgrounds.id})`,
          activityCount: sql<number>`COUNT(DISTINCT ${activities.id})`,
          calculatedMiles: sql<number>`COALESCE(SUM(DISTINCT ${routes.miles}), 0)`,
        })
        .from(trips)
        .leftJoin(campgrounds, eq(trips.id, campgrounds.tripId))
        .leftJoin(activities, eq(trips.id, activities.tripId))
        .leftJoin(routes, eq(trips.id, routes.tripId))
        .where(sql`${trips.id} = ANY(${tripIds})`)
        .groupBy(trips.id);

      return result.map(row => ({
        id: row.id,
        name: row.name,
        description: row.description,
        startDate: row.startDate,
        endDate: row.endDate,
        totalMiles: row.calculatedMiles || row.totalMiles || 0,
        estimatedBudget: row.estimatedBudget,
        campgroundCount: row.campgroundCount || 0,
        activityCount: row.activityCount || 0,
      }));
      
    } catch (error) {
      console.error('Error fetching trips with basic data:', error);
      throw error;
    }
  }

  /**
   * Get budget analysis for a trip
   */
  async getBudgetAnalysis(tripId: number): Promise<{
    totalBudget: number;
    totalSpent: number;
    remainingBudget: number;
    categoryBreakdown: Record<string, number>;
    dailyAverageSpent: number;
  }> {
    const cacheKey = `budget-analysis-${tripId}`;
    const cached = this.getFromCache(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      const [budgetData] = await db
        .select({
          totalBudget: trips.estimatedBudget,
          totalSpent: sql<number>`COALESCE(SUM(${expenses.amount}), 0)`,
          categoryBreakdown: sql<Record<string, number>>`
            json_object_agg(
              ${expenses.category}, 
              COALESCE(SUM(${expenses.amount}), 0)
            )
          `,
          dayCount: sql<number>`
            EXTRACT(days FROM ${trips.endDate} - ${trips.startDate}) + 1
          `
        })
        .from(trips)
        .leftJoin(expenses, eq(trips.id, expenses.tripId))
        .where(eq(trips.id, tripId))
        .groupBy(trips.id, trips.estimatedBudget, trips.startDate, trips.endDate);

      const analysis = {
        totalBudget: budgetData?.totalBudget || 0,
        totalSpent: budgetData?.totalSpent || 0,
        remainingBudget: (budgetData?.totalBudget || 0) - (budgetData?.totalSpent || 0),
        categoryBreakdown: budgetData?.categoryBreakdown || {},
        dailyAverageSpent: (budgetData?.totalSpent || 0) / Math.max(budgetData?.dayCount || 1, 1),
      };

      this.setCache(cacheKey, analysis, this.CACHE_TTL.tripDashboard);
      return analysis;
      
    } catch (error) {
      console.error('Error getting budget analysis:', error);
      throw error;
    }
  }

  /**
   * Get route analysis data efficiently
   */
  async getRouteAnalysisData(tripId: number): Promise<{
    routes: Route[];
    totalMiles: number;
    estimatedDriveTime: number;
    fuelEstimate: number;
    potentialHazards: string[];
  }> {
    try {
      const routes = await db
        .select()
        .from(routes)
        .where(eq(routes.tripId, tripId))
        .orderBy(routes.dayNumber);

      const totalMiles = routes.reduce((sum, route) => sum + (route.miles || 0), 0);
      
      // Simple drive time calculation (could be enhanced)
      const estimatedDriveTime = routes.reduce((sum, route) => {
        const timeMatch = route.driveTime?.match(/(\d+)h\s*(\d+)?m?/);
        if (timeMatch) {
          const hours = parseInt(timeMatch[1]) || 0;
          const minutes = parseInt(timeMatch[2]) || 0;
          return sum + hours + (minutes / 60);
        }
        return sum + (route.miles || 0) / 55; // Assume 55 mph average
      }, 0);

      // Simple fuel estimate (8 MPG average for RV)
      const fuelEstimate = totalMiles / 8;

      // Detect potential hazards from route descriptions
      const potentialHazards = routes
        .filter(route => 
          route.routeDescription?.includes('mountain') ||
          route.routeDescription?.includes('steep') ||
          route.routeDescription?.includes('narrow') ||
          route.routeDescription?.includes('construction')
        )
        .map(route => `${route.fromLocation} to ${route.toLocation}: ${route.routeDescription}`);

      return {
        routes,
        totalMiles,
        estimatedDriveTime: Math.round(estimatedDriveTime * 10) / 10,
        fuelEstimate: Math.round(fuelEstimate * 10) / 10,
        potentialHazards,
      };
      
    } catch (error) {
      console.error('Error getting route analysis data:', error);
      throw error;
    }
  }

  /**
   * Cache management
   */
  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.cachedAt > cached.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  private setCache<T>(key: string, data: T, ttl: number): void {
    this.cache.set(key, {
      data,
      cachedAt: Date.now(),
      ttl,
    });
  }

  /**
   * Clear cache for specific patterns
   */
  clearCache(pattern?: string): void {
    if (!pattern) {
      this.cache.clear();
      return;
    }
    
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    totalEntries: number;
    hitRate: number;
    memoryUsage: number;
  } {
    return {
      totalEntries: this.cache.size,
      hitRate: 0, // Would need to track hits/misses
      memoryUsage: this.cache.size * 1000, // Rough estimate
    };
  }
}

export const optimizedStorage = new OptimizedStorageService();