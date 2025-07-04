import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { 
  InsertCampground, 
  InsertActivity, 
  InsertRoute, 
  InsertExpense,
  InsertItineraryDay,
  InsertMaintenanceItem 
} from '@shared/schema';

export interface RVHarveyAction {
  type: 'add_route' | 'add_campground' | 'add_activity' | 'add_expense' | 'add_itinerary_day' | 'add_maintenance';
  data: any;
  tripId: string;
  confirmation?: boolean;
}

export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export class RVHarveyActionService {
  async executeAction(action: RVHarveyAction): Promise<ActionResult> {
    try {
      switch (action.type) {
        case 'add_route':
          return await this.addRoute(action.tripId, action.data);
        case 'add_campground':
          return await this.addCampground(action.tripId, action.data);
        case 'add_activity':
          return await this.addActivity(action.tripId, action.data);
        case 'add_expense':
          return await this.addExpense(action.tripId, action.data);
        case 'add_itinerary_day':
          return await this.addItineraryDay(action.tripId, action.data);
        case 'add_maintenance':
          return await this.addMaintenance(action.tripId, action.data);
        default:
          return {
            success: false,
            message: 'Unknown action type',
            error: 'UNKNOWN_ACTION'
          };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Action failed to execute',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addRoute(tripId: string, routeData: any): Promise<ActionResult> {
    try {
      const route: InsertRoute = {
        tripId: Number(tripId),
        fromLocation: routeData.fromLocation || routeData.from,
        toLocation: routeData.toLocation || routeData.to,
        miles: routeData.distance || routeData.miles || 0,
        driveTime: routeData.estimatedTime || routeData.duration || '0 hours',
        routeDescription: routeData.notes || routeData.description || ''
      };

      const response = await apiRequest(`/api/trips/${tripId}/routes`, {
        method: 'POST',
        body: JSON.stringify(route)
      });

      // Invalidate routes cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });

      return {
        success: true,
        message: `Route from ${route.fromLocation} to ${route.toLocation} added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add route',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addCampground(tripId: string, campgroundData: any): Promise<ActionResult> {
    try {
      const campground: InsertCampground = {
        tripId: Number(tripId),
        name: campgroundData.name,
        location: campgroundData.location,
        checkInDate: campgroundData.arrivalDate || campgroundData.checkIn || new Date().toISOString().split('T')[0],
        checkOutDate: campgroundData.departureDate || campgroundData.checkOut || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        siteNumber: campgroundData.siteNumber || null,
        pricePerNight: campgroundData.cost || 0,
        amenities: campgroundData.amenities || []
      };

      const response = await apiRequest(`/api/trips/${tripId}/campgrounds`, {
        method: 'POST',
        body: JSON.stringify(campground)
      });

      // Invalidate campgrounds cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/campgrounds`] });

      return {
        success: true,
        message: `Campground ${campground.name} added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add campground',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addActivity(tripId: string, activityData: any): Promise<ActionResult> {
    try {
      const activity: InsertActivity = {
        tripId: Number(tripId),
        dayId: activityData.dayId || null,
        name: activityData.name,
        description: activityData.description || '',
        location: activityData.location || '',
        startTime: activityData.startTime || null,
        endTime: activityData.endTime || null,
        cost: activityData.cost || 0,
        category: activityData.category || 'other',
        notes: activityData.notes || ''
      };

      const response = await apiRequest(`/api/trips/${tripId}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });

      // Invalidate activities cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/activities`] });

      return {
        success: true,
        message: `Activity ${activity.name} added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add activity',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addExpense(tripId: string, expenseData: any): Promise<ActionResult> {
    try {
      const expense: InsertExpense = {
        tripId: Number(tripId),
        category: expenseData.category || 'other',
        description: expenseData.description || expenseData.name,
        amount: expenseData.amount || expenseData.cost || 0,
        date: expenseData.date || new Date().toISOString().split('T')[0],
        location: expenseData.location || '',
        notes: expenseData.notes || ''
      };

      const response = await apiRequest(`/api/trips/${tripId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expense)
      });

      // Invalidate expenses cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/expenses`] });

      return {
        success: true,
        message: `Expense ${expense.description} ($${expense.amount}) added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add expense',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addItineraryDay(tripId: string, dayData: any): Promise<ActionResult> {
    try {
      const day: InsertItineraryDay = {
        tripId: Number(tripId),
        date: dayData.date,
        location: dayData.location || '',
        description: dayData.description || '',
        notes: dayData.notes || ''
      };

      const response = await apiRequest(`/api/trips/${tripId}/itinerary-days`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(day)
      });

      // Invalidate itinerary days cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/itinerary-days`] });

      return {
        success: true,
        message: `Itinerary day for ${day.date} added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add itinerary day',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async addMaintenance(tripId: string, maintenanceData: any): Promise<ActionResult> {
    try {
      const maintenance: InsertMaintenanceItem = {
        tripId: Number(tripId),
        vehicleId: maintenanceData.vehicleId || 1,
        type: maintenanceData.type || 'routine',
        description: maintenanceData.description || maintenanceData.name,
        dueDate: maintenanceData.dueDate || new Date().toISOString().split('T')[0],
        estimatedCost: maintenanceData.estimatedCost || maintenanceData.cost || 0,
        priority: maintenanceData.priority || 'medium',
        notes: maintenanceData.notes || ''
      };

      const response = await apiRequest(`/api/trips/${tripId}/maintenance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(maintenance)
      });

      // Invalidate maintenance cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/maintenance`] });

      return {
        success: true,
        message: `Maintenance item ${maintenance.description} added successfully!`,
        data: response
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to add maintenance item',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Helper methods for common action patterns
  async addRecommendedRoute(tripId: string, recommendation: string): Promise<ActionResult> {
    // Parse recommendation text to extract route details
    const routeMatch = recommendation.match(/from\s+(.+?)\s+to\s+(.+?)(?:\s|$|,)/i);
    if (!routeMatch) {
      return {
        success: false,
        message: 'Could not parse route from recommendation',
        error: 'PARSE_ERROR'
      };
    }

    const [, fromLocation, toLocation] = routeMatch;
    const routeData = {
      fromLocation: fromLocation.trim(),
      toLocation: toLocation.trim(),
      notes: `Recommended by RV Harvey: ${recommendation}`
    };

    return await this.addRoute(tripId, routeData);
  }

  async addRecommendedCampground(tripId: string, recommendation: string): Promise<ActionResult> {
    // Parse recommendation text to extract campground details
    const nameMatch = recommendation.match(/([^,]+(?:campground|rv park|resort|camp))/i);
    const locationMatch = recommendation.match(/(?:in|at|near)\s+([^,]+)/i);
    
    if (!nameMatch) {
      return {
        success: false,
        message: 'Could not parse campground name from recommendation',
        error: 'PARSE_ERROR'
      };
    }

    const campgroundData = {
      name: nameMatch[1].trim(),
      location: locationMatch ? locationMatch[1].trim() : '',
      notes: `Recommended by RV Harvey: ${recommendation}`
    };

    return await this.addCampground(tripId, campgroundData);
  }

  async addRecommendedActivity(tripId: string, recommendation: string): Promise<ActionResult> {
    // Parse recommendation text to extract activity details
    const activityMatch = recommendation.match(/^([^,]+)/);
    const locationMatch = recommendation.match(/(?:in|at|near)\s+([^,]+)/i);
    
    if (!activityMatch) {
      return {
        success: false,
        message: 'Could not parse activity from recommendation',
        error: 'PARSE_ERROR'
      };
    }

    const activityData = {
      name: activityMatch[1].trim(),
      location: locationMatch ? locationMatch[1].trim() : '',
      description: `Recommended by RV Harvey: ${recommendation}`
    };

    return await this.addActivity(tripId, activityData);
  }
}

export const rvHarveyActions = new RVHarveyActionService();