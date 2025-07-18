import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';

export interface SimpleAction {
  type: 'add_route' | 'add_campground' | 'add_activity';
  data: any;
  tripId: string;
}

export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export class SimpleActionService {
  async executeAction(action: SimpleAction): Promise<ActionResult> {
    try {
      switch (action.type) {
        case 'add_route':
          return await this.addRoute(action.tripId, action.data);
        case 'add_campground':
          return await this.addCampground(action.tripId, action.data);
        case 'add_activity':
          return await this.addActivity(action.tripId, action.data);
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
      const route = {
        tripId: Number(tripId),
        fromLocation: routeData.fromLocation || routeData.from || 'Unknown',
        toLocation: routeData.toLocation || routeData.to || 'Unknown',
        miles: routeData.distance || routeData.miles || 0,
        driveTime: routeData.estimatedTime || routeData.duration || '0 hours',
        routeDescription: routeData.notes || routeData.description || 'Added by RV Harvey',
        dayNumber: routeData.dayNumber || null
      };

      const response = await apiRequest(`/api/trips/${tripId}/routes`, 'POST', route);

      // Invalidate routes cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/routes`] });

      return {
        success: true,
        message: `Route from ${route.fromLocation} to ${route.toLocation} added successfully! 📍 Find it in Plan > Routes tab.`,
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
      const campground = {
        tripId: Number(tripId),
        name: campgroundData.name || 'Recommended Campground',
        location: campgroundData.location || 'Unknown Location',
        checkInDate: campgroundData.checkIn || new Date().toISOString().split('T')[0],
        checkOutDate: campgroundData.checkOut || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        pricePerNight: campgroundData.cost || campgroundData.price || 0,
        amenities: campgroundData.amenities || []
      };

      const response = await apiRequest(`/api/trips/${tripId}/campgrounds`, 'POST', campground);

      // Invalidate campgrounds cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/campgrounds`] });

      return {
        success: true,
        message: `Campground ${campground.name} added successfully! 🏕️ Find it in Plan > Campgrounds tab.`,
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
      const activity = {
        tripId: Number(tripId),
        name: activityData.name || 'Recommended Activity',
        location: activityData.location || 'Unknown Location',
        category: activityData.category || 'sightseeing',
        description: activityData.description || 'Recommended by RV Harvey',
        cost: activityData.cost || 0
      };

      const response = await apiRequest(`/api/trips/${tripId}/activities`, 'POST', activity);

      // Invalidate activities cache
      queryClient.invalidateQueries({ queryKey: [`/api/trips/${tripId}/activities`] });

      return {
        success: true,
        message: `Activity ${activity.name} added successfully! 🎯 Find it in Explore > Activities tab.`,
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

  // Helper methods for parsing recommendations
  async addRecommendedRoute(tripId: string, recommendation: string): Promise<ActionResult> {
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

export const simpleActions = new SimpleActionService();