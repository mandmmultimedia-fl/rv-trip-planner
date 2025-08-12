import OpenAI from 'openai';
import { aiAssistantService } from './ai-assistant';
import { routeAnalyzer } from './route-analysis';
import { autoBookingService } from './auto-booking';
import { soundtrackGeneratorService } from './soundtrack-generator';
import type { TripContext, ChatMessage } from './ai-assistant';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const DEFAULT_MODEL = "gpt-4o";

export interface AIOpportunity {
  type: 'fuel_savings' | 'weather_alert' | 'maintenance_due' | 'campground_availability' | 'route_hazard' | 'activity_suggestion';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  actionable: boolean;
  suggestedAction?: string;
  data?: any;
}

export interface EnhancedTripContext extends TripContext {
  currentWeather?: any;
  upcomingHazards?: any[];
  maintenanceAlerts?: any[];
  budgetStatus?: any;
  nearbyAttractions?: any[];
  fuelStops?: any[];
  lastAICheck?: number;
}

class EnhancedAIAssistantService {
  private lastProactiveCheck = new Map<string, number>();
  private readonly PROACTIVE_CHECK_INTERVAL = 15 * 60 * 1000; // 15 minutes

  /**
   * Enhanced AI message processing with service integration
   */
  async processEnhancedMessage(
    messages: ChatMessage[],
    tripContext?: EnhancedTripContext
  ): Promise<string> {
    try {
      // Get base AI response
      const baseResponse = await aiAssistantService.sendMessage(messages, tripContext);
      
      // Check if AI wants to perform advanced actions
      const enhancedResponse = await this.executeAdvancedActions(baseResponse, tripContext);
      
      return enhancedResponse;
    } catch (error) {
      console.error('Enhanced AI processing error:', error);
      return aiAssistantService.sendMessage(messages, tripContext);
    }
  }

  /**
   * Execute advanced AI actions by integrating with other services
   */
  private async executeAdvancedActions(
    aiResponse: string, 
    tripContext?: EnhancedTripContext
  ): Promise<string> {
    let enhancedResponse = aiResponse;

    try {
      // Route analysis integration
      if (aiResponse.includes('analyze route') || aiResponse.includes('route safety')) {
        const routeAnalysis = await this.performRouteAnalysis(tripContext);
        if (routeAnalysis) {
          enhancedResponse += `\n\n🛣️ **Route Analysis Update:**\n${routeAnalysis}`;
        }
      }

      // Campground booking integration
      if (aiResponse.includes('search campgrounds') || aiResponse.includes('check availability')) {
        const campgroundSuggestions = await this.searchCampgrounds(tripContext);
        if (campgroundSuggestions) {
          enhancedResponse += `\n\n🏕️ **Live Campground Options:**\n${campgroundSuggestions}`;
        }
      }

      // Soundtrack integration
      if (aiResponse.includes('create playlist') || aiResponse.includes('music for')) {
        const playlistSuggestion = await this.generateSoundtrack(tripContext);
        if (playlistSuggestion) {
          enhancedResponse += `\n\n🎵 **Perfect Soundtrack:**\n${playlistSuggestion}`;
        }
      }

      // Weather-based suggestions
      if (aiResponse.includes('weather') || aiResponse.includes('forecast')) {
        const weatherAdvice = await this.getWeatherBasedAdvice(tripContext);
        if (weatherAdvice) {
          enhancedResponse += `\n\n🌤️ **Weather-Smart Tips:**\n${weatherAdvice}`;
        }
      }

      return enhancedResponse;
    } catch (error) {
      console.error('Advanced action execution error:', error);
      return aiResponse; // Return original response if enhancement fails
    }
  }

  /**
   * Proactive opportunity detection
   */
  async checkForOpportunities(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const tripId = tripContext.tripId;
    const lastCheck = this.lastProactiveCheck.get(tripId) || 0;
    const now = Date.now();

    // Skip if checked recently
    if (now - lastCheck < this.PROACTIVE_CHECK_INTERVAL) {
      return [];
    }

    this.lastProactiveCheck.set(tripId, now);

    const opportunities: AIOpportunity[] = [];

    try {
      // Check for fuel savings opportunities
      const fuelOpportunities = await this.checkFuelSavings(tripContext);
      opportunities.push(...fuelOpportunities);

      // Check for weather alerts
      const weatherAlerts = await this.checkWeatherAlerts(tripContext);
      opportunities.push(...weatherAlerts);

      // Check for maintenance due
      const maintenanceAlerts = await this.checkMaintenanceDue(tripContext);
      opportunities.push(...maintenanceAlerts);

      // Check for campground availability issues
      const campgroundAlerts = await this.checkCampgroundAvailability(tripContext);
      opportunities.push(...campgroundAlerts);

      // Check for route hazards
      const routeHazards = await this.checkRouteHazards(tripContext);
      opportunities.push(...routeHazards);

      return opportunities.filter(opp => opp.priority !== 'low' || opportunities.length <= 3);
    } catch (error) {
      console.error('Error checking opportunities:', error);
      return [];
    }
  }

  /**
   * Route analysis integration
   */
  private async performRouteAnalysis(tripContext?: EnhancedTripContext): Promise<string | null> {
    if (!tripContext?.routes || tripContext.routes.length === 0) {
      return null;
    }

    try {
      // Mock RV specs from trip context
      const rvSpecs = {
        type: tripContext.rvType,
        length: 32,
        width: 8.5,
        height: 11.5,
        weight: 15000
      };

      // Convert routes to segments for analysis
      const routeSegments = tripContext.routes.map(route => ({
        from: route.fromLocation,
        to: route.toLocation,
        distance: route.miles || 0,
        estimatedTime: route.driveTime || '',
        roadType: 'highway' // Default
      }));

      const analysis = await routeAnalyzer.analyzeRoute(routeSegments, rvSpecs);
      
      if (analysis.hazards.length > 0) {
        const hazardSummary = analysis.hazards
          .filter(h => h.severity === 'high' || h.severity === 'critical')
          .map(h => `⚠️ ${h.type}: ${h.description}`)
          .join('\n');

        return hazardSummary || null;
      }

      return null;
    } catch (error) {
      console.error('Route analysis error:', error);
      return null;
    }
  }

  /**
   * Campground search integration
   */
  private async searchCampgrounds(tripContext?: EnhancedTripContext): Promise<string | null> {
    if (!tripContext?.destinations || tripContext.destinations.length === 0) {
      return null;
    }

    try {
      const searchLocation = tripContext.destinations[0];
      const checkIn = tripContext.startDate;
      const checkOut = tripContext.endDate;

      // Mock booking preferences
      const preferences = {
        maxBudgetPerNight: 100,
        preferFullHookups: true,
        preferNationalParks: true,
        preferStateParks: true,
        preferPrivateRVParks: false,
        petFriendly: false,
        wifiRequired: false,
        autoBookEnabled: false
      };

      const mockQueueItem = {
        id: 1,
        tripId: parseInt(tripContext.tripId),
        targetLocation: searchLocation,
        targetCheckIn: checkIn,
        targetCheckOut: checkOut,
        status: 'pending' as const,
        priority: 'medium' as const,
        createdAt: new Date(),
        lastAttempt: null,
        errorCount: null,
        errorMessage: null
      };

      const searchResult = await autoBookingService.processBookingQueue(mockQueueItem, preferences);
      
      if (searchResult.foundOptions && searchResult.foundOptions.length > 0) {
        const topOptions = searchResult.foundOptions.slice(0, 3);
        const optionsList = topOptions.map(option => 
          `🏕️ ${option.name} - $${option.pricePerNight}/night (${Math.round(option.score * 100)}% match)`
        ).join('\n');

        return optionsList;
      }

      return null;
    } catch (error) {
      console.error('Campground search error:', error);
      return null;
    }
  }

  /**
   * Soundtrack generation integration
   */
  private async generateSoundtrack(tripContext?: EnhancedTripContext): Promise<string | null> {
    if (!tripContext?.destinations || tripContext.destinations.length === 0) {
      return null;
    }

    try {
      // Mock soundtrack preferences based on trip context
      const preferences = {
        genres: ['classic-rock', 'country', 'indie-folk'],
        energy: 75,
        valence: 80,
        duration: 120 // 2 hours
      };

      const routeContext = {
        startLocation: tripContext.destinations[0],
        endLocation: tripContext.destinations[tripContext.destinations.length - 1],
        scenicLevel: 'high',
        weather: tripContext.currentWeather || { condition: 'sunny' }
      };

      const playlist = await soundtrackGeneratorService.generateRoutePlaylist(
        routeContext,
        preferences,
        parseInt(tripContext.tripId)
      );

      if (playlist && playlist.tracks && playlist.tracks.length > 0) {
        const trackList = playlist.tracks.slice(0, 5)
          .map(track => `🎵 ${track.artist} - ${track.title}`)
          .join('\n');

        return `Generated "${playlist.name}" playlist:\n${trackList}\n${playlist.tracks.length > 5 ? `...and ${playlist.tracks.length - 5} more tracks!` : ''}`;
      }

      return null;
    } catch (error) {
      console.error('Soundtrack generation error:', error);
      return null;
    }
  }

  /**
   * Weather-based advice
   */
  private async getWeatherBasedAdvice(tripContext?: EnhancedTripContext): Promise<string | null> {
    if (!tripContext?.currentWeather) {
      return null;
    }

    try {
      const weather = tripContext.currentWeather;
      const advice: string[] = [];

      if (weather.temperature < 32) {
        advice.push("🥶 Freezing temps ahead! Ensure water tanks are winterized and consider heated hoses.");
      }

      if (weather.windSpeed > 25) {
        advice.push("💨 High winds forecasted! Consider delaying travel or finding a more sheltered route.");
      }

      if (weather.condition === 'rain' || weather.condition === 'storm') {
        advice.push("🌧️ Stormy weather coming! Check campground drainage and secure all outdoor items.");
      }

      if (weather.temperature > 95) {
        advice.push("🔥 Extreme heat warning! Plan for increased AC usage and check cooling system.");
      }

      return advice.length > 0 ? advice.join('\n') : null;
    } catch (error) {
      console.error('Weather advice error:', error);
      return null;
    }
  }

  /**
   * Check for fuel savings opportunities
   */
  private async checkFuelSavings(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const opportunities: AIOpportunity[] = [];

    if (!tripContext.routes) return opportunities;

    const totalMiles = tripContext.routes.reduce((sum, route) => sum + (route.miles || 0), 0);
    const estimatedMPG = tripContext.rvType === 'motorhome' ? 8 : 10;
    const currentFuelPrice = 3.85;
    const estimatedFuelCost = (totalMiles / estimatedMPG) * currentFuelPrice;

    // Check if fuel costs are high
    if (estimatedFuelCost > 500) {
      opportunities.push({
        type: 'fuel_savings',
        priority: 'medium',
        title: 'High Fuel Costs Detected',
        description: `Your trip will cost approximately $${Math.round(estimatedFuelCost)} in fuel. I can help find fuel-efficient routes or cheaper gas stations.`,
        actionable: true,
        suggestedAction: 'Ask RV Harvey: "Help me optimize my route for fuel savings"'
      });
    }

    return opportunities;
  }

  /**
   * Check for weather alerts
   */
  private async checkWeatherAlerts(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const opportunities: AIOpportunity[] = [];

    if (tripContext.currentWeather) {
      const weather = tripContext.currentWeather;
      
      if (weather.condition === 'storm' || weather.windSpeed > 35) {
        opportunities.push({
          type: 'weather_alert',
          priority: 'high',
          title: 'Severe Weather Alert',
          description: 'High winds or storms detected in your travel area. RV travel may be dangerous.',
          actionable: true,
          suggestedAction: 'Ask RV Harvey: "Should I delay my travel due to weather?"'
        });
      }
    }

    return opportunities;
  }

  /**
   * Check for maintenance due
   */
  private async checkMaintenanceDue(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const opportunities: AIOpportunity[] = [];

    // Mock maintenance check - in reality would check against maintenance_items table
    const tripMiles = tripContext.routes?.reduce((sum, route) => sum + (route.miles || 0), 0) || 0;
    
    if (tripMiles > 3000) {
      opportunities.push({
        type: 'maintenance_due',
        priority: 'medium',
        title: 'Maintenance Check Recommended',
        description: 'Long trip detected. Consider checking oil, tire pressure, and brake fluid before departure.',
        actionable: true,
        suggestedAction: 'Ask RV Harvey: "What maintenance should I check for this trip?"'
      });
    }

    return opportunities;
  }

  /**
   * Check for campground availability
   */
  private async checkCampgroundAvailability(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const opportunities: AIOpportunity[] = [];

    if (!tripContext.campgrounds || tripContext.campgrounds.length === 0) {
      opportunities.push({
        type: 'campground_availability',
        priority: 'high',
        title: 'No Campgrounds Booked',
        description: 'Your trip has no campground reservations yet. Popular destinations book up quickly!',
        actionable: true,
        suggestedAction: 'Ask RV Harvey: "Help me find and book campgrounds for this trip"'
      });
    }

    return opportunities;
  }

  /**
   * Check for route hazards
   */
  private async checkRouteHazards(tripContext: EnhancedTripContext): Promise<AIOpportunity[]> {
    const opportunities: AIOpportunity[] = [];

    // Mock route hazard detection
    if (tripContext.routes) {
      for (const route of tripContext.routes) {
        // Check for mountain passes or difficult terrain
        if (route.routeDescription?.includes('mountain') || route.routeDescription?.includes('steep')) {
          opportunities.push({
            type: 'route_hazard',
            priority: 'medium',
            title: 'Challenging Terrain Detected',
            description: `Route to ${route.toLocation} may have steep grades or difficult terrain for RVs.`,
            actionable: true,
            suggestedAction: `Ask RV Harvey: "Is the route to ${route.toLocation} safe for my RV?"`
          });
        }
      }
    }

    return opportunities;
  }

  /**
   * Generate proactive AI suggestions based on opportunities
   */
  async generateProactiveSuggestions(opportunities: AIOpportunity[]): Promise<string[]> {
    if (opportunities.length === 0) return [];

    const suggestions: string[] = [];

    // Group opportunities by priority
    const highPriority = opportunities.filter(opp => opp.priority === 'high' || opp.priority === 'critical');
    const mediumPriority = opportunities.filter(opp => opp.priority === 'medium');

    // Generate contextual suggestions
    if (highPriority.length > 0) {
      suggestions.push(`🚨 Urgent: ${highPriority[0].title} - ${highPriority[0].description}`);
    }

    if (mediumPriority.length > 0) {
      suggestions.push(`💡 Suggestion: ${mediumPriority[0].title} - ${mediumPriority[0].description}`);
    }

    // Add actionable prompts
    opportunities.slice(0, 3).forEach(opp => {
      if (opp.actionable && opp.suggestedAction) {
        suggestions.push(opp.suggestedAction);
      }
    });

    return suggestions;
  }
}

export const enhancedAIService = new EnhancedAIAssistantService();