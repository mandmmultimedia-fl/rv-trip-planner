import { availabilityService } from "./availability";
import type { BookingPreferences, BookingQueue, InsertBookingQueue } from "@shared/schema";

interface BookingResult {
  success: boolean;
  campgroundId?: string;
  reservationNumber?: string;
  reservationUrl?: string;
  error?: string;
  foundOptions?: CampgroundOption[];
}

interface CampgroundOption {
  externalId: string;
  name: string;
  location: string;
  pricePerNight: number;
  availableDates: string[];
  amenities: string[];
  siteTypes: string[];
  reservationUrl: string;
  score: number; // calculated match score based on preferences
}

interface SearchCriteria {
  location: string;
  checkIn: string;
  checkOut: string;
  preferences: BookingPreferences;
}

class AutoBookingService {
  
  /**
   * Main function to search and attempt automatic booking
   */
  async processBookingQueue(queueItem: BookingQueue, preferences: BookingPreferences): Promise<BookingResult> {
    try {
      console.log(`Processing booking queue item ${queueItem.id} for ${queueItem.targetLocation}`);
      
      // Search for available campgrounds
      const searchCriteria: SearchCriteria = {
        location: queueItem.targetLocation,
        checkIn: queueItem.targetCheckIn,
        checkOut: queueItem.targetCheckOut,
        preferences
      };
      
      const foundOptions = await this.searchAvailableCampgrounds(searchCriteria);
      
      if (foundOptions.length === 0) {
        return {
          success: false,
          error: "No available campgrounds found matching preferences",
          foundOptions: []
        };
      }
      
      // Score and sort options based on preferences
      const scoredOptions = this.scoreOptions(foundOptions, preferences);
      
      // If auto-booking is enabled and we have good options, attempt booking
      if (preferences.autoBookEnabled && scoredOptions.length > 0 && scoredOptions[0].score >= 0.7) {
        const bookingResult = await this.attemptAutomaticBooking(scoredOptions[0], preferences);
        return {
          ...bookingResult,
          foundOptions: scoredOptions
        };
      }
      
      // Return found options for manual review
      return {
        success: true,
        foundOptions: scoredOptions,
        error: preferences.autoBookEnabled ? 
          "Found options but none meet minimum score threshold (70%)" : 
          "Found options - manual review required"
      };
      
    } catch (error) {
      console.error("Error processing booking queue:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
        foundOptions: []
      };
    }
  }
  
  /**
   * Search for available campgrounds using multiple sources
   */
  private async searchAvailableCampgrounds(criteria: SearchCriteria): Promise<CampgroundOption[]> {
    const options: CampgroundOption[] = [];
    
    // Search Recreation.gov (National Parks, Forest Service, etc.)
    if (criteria.preferences.preferNationalParks || criteria.preferences.preferStateParks) {
      const recGovResults = await this.searchRecreationGov(criteria);
      options.push(...recGovResults);
    }
    
    // Search private RV parks (using Google Places API or specialized APIs)
    if (criteria.preferences.preferPrivateRVParks) {
      const privateResults = await this.searchPrivateRVParks(criteria);
      options.push(...privateResults);
    }
    
    // Search Corps of Engineers campgrounds
    if (criteria.preferences.preferCOE) {
      const coeResults = await this.searchCOECampgrounds(criteria);
      options.push(...coeResults);
    }
    
    // Filter by RV size compatibility
    return this.filterByRVCompatibility(options, criteria.preferences);
  }
  
  /**
   * Search Recreation.gov for federal campgrounds
   */
  private async searchRecreationGov(criteria: SearchCriteria): Promise<CampgroundOption[]> {
    try {
      // Use existing availability service
      const searchParams = {
        location: criteria.location,
        checkIn: criteria.checkIn,
        checkOut: criteria.checkOut,
        rvLength: criteria.preferences.rvLength,
        hookups: criteria.preferences.requireElectrical ? 'electric' : 'any',
        amenities: this.buildAmenitiesFilter(criteria.preferences)
      };
      
      const results = await availabilityService.searchCampgrounds(searchParams);
      
      return results.map(result => ({
        externalId: result.facilityId,
        name: result.name,
        location: result.location,
        pricePerNight: result.basePrice,
        availableDates: result.availableDates,
        amenities: result.amenities,
        siteTypes: result.siteTypes || [],
        reservationUrl: result.reservationUrl || `https://www.recreation.gov/camping/campgrounds/${result.facilityId}`,
        score: 0 // Will be calculated later
      }));
      
    } catch (error) {
      console.error("Error searching Recreation.gov:", error);
      return [];
    }
  }
  
  /**
   * Search private RV parks and campgrounds
   */
  private async searchPrivateRVParks(criteria: SearchCriteria): Promise<CampgroundOption[]> {
    // This would integrate with RV park APIs or scraping services
    // For now, return simulated results with realistic data
    
    const privateParks: CampgroundOption[] = [
      {
        externalId: "koa-" + Date.now(),
        name: "KOA Holiday - " + criteria.location,
        location: criteria.location,
        pricePerNight: 65,
        availableDates: [criteria.checkIn, criteria.checkOut],
        amenities: ["Full Hookups", "WiFi", "Pool", "Laundry", "Pet Friendly"],
        siteTypes: ["Pull-Through", "Back-In"],
        reservationUrl: "https://koa.com",
        score: 0
      },
      {
        externalId: "gv-" + Date.now(),
        name: "Good Sam RV Park - " + criteria.location,
        location: criteria.location,
        pricePerNight: 45,
        availableDates: [criteria.checkIn, criteria.checkOut],
        amenities: ["Electric/Water", "WiFi", "Laundry"],
        siteTypes: ["Back-In"],
        reservationUrl: "https://goodsam.com",
        score: 0
      }
    ];
    
    // Filter based on date availability
    const checkInDate = new Date(criteria.checkIn);
    const checkOutDate = new Date(criteria.checkOut);
    
    return privateParks.filter(park => {
      // Simulate availability check
      return Math.random() > 0.3; // 70% chance of availability
    });
  }
  
  /**
   * Search Corps of Engineers campgrounds
   */
  private async searchCOECampgrounds(criteria: SearchCriteria): Promise<CampgroundOption[]> {
    // COE campgrounds are often available through Recreation.gov
    // This could be a specialized search or subset of Recreation.gov results
    return [];
  }
  
  /**
   * Filter campgrounds by RV size and requirement compatibility
   */
  private filterByRVCompatibility(options: CampgroundOption[], preferences: BookingPreferences): CampgroundOption[] {
    return options.filter(option => {
      // Check RV length compatibility (assuming 10-foot buffer for maneuvering)
      const maxRVLength = 45; // Most campgrounds can accommodate up to 45'
      if (preferences.rvLength > maxRVLength) {
        return false;
      }
      
      // Check required amenities
      const amenityNames = option.amenities.map(a => a.toLowerCase());
      
      if (preferences.requireElectrical && !amenityNames.some(a => a.includes('electric') || a.includes('hookup'))) {
        return false;
      }
      
      if (preferences.requireWater && !amenityNames.some(a => a.includes('water') || a.includes('hookup'))) {
        return false;
      }
      
      if (preferences.requireSewer && !amenityNames.some(a => a.includes('sewer') || a.includes('full'))) {
        return false;
      }
      
      if (preferences.require50amp && !amenityNames.some(a => a.includes('50') || a.includes('amp'))) {
        return false;
      }
      
      if (preferences.requireWifi && !amenityNames.some(a => a.includes('wifi') || a.includes('internet'))) {
        return false;
      }
      
      if (preferences.requireLaundry && !amenityNames.some(a => a.includes('laundry'))) {
        return false;
      }
      
      if (preferences.requirePetFriendly && !amenityNames.some(a => a.includes('pet'))) {
        return false;
      }
      
      return true;
    });
  }
  
  /**
   * Score options based on user preferences
   */
  private scoreOptions(options: CampgroundOption[], preferences: BookingPreferences): CampgroundOption[] {
    const scoredOptions = options.map(option => {
      let score = 0.5; // Base score
      
      // Price preference (lower price = higher score, up to max price)
      if (option.pricePerNight <= preferences.maxPricePerNight) {
        const priceScore = 1 - (option.pricePerNight / preferences.maxPricePerNight);
        score += priceScore * 0.3; // 30% weight for price
      } else {
        score -= 0.2; // Penalty for exceeding max price
      }
      
      // Amenity preferences
      const amenityNames = option.amenities.map(a => a.toLowerCase());
      let amenityScore = 0;
      let amenityCount = 0;
      
      // Bonus for preferred amenities
      if (amenityNames.some(a => a.includes('wifi'))) { amenityScore += 0.1; amenityCount++; }
      if (amenityNames.some(a => a.includes('laundry'))) { amenityScore += 0.1; amenityCount++; }
      if (amenityNames.some(a => a.includes('full'))) { amenityScore += 0.15; amenityCount++; }
      if (amenityNames.some(a => a.includes('50') && a.includes('amp'))) { amenityScore += 0.1; amenityCount++; }
      if (amenityNames.some(a => a.includes('pull') && a.includes('through'))) { amenityScore += 0.1; amenityCount++; }
      
      score += amenityScore;
      
      // Campground type preferences
      if (option.externalId.includes('nps') && preferences.preferNationalParks) {
        score += 0.2;
      }
      if (option.externalId.includes('state') && preferences.preferStateParks) {
        score += 0.15;
      }
      if (option.externalId.includes('koa') && preferences.preferPrivateRVParks) {
        score += 0.1;
      }
      
      return { ...option, score: Math.min(1, score) };
    });
    
    // Sort by score descending
    return scoredOptions.sort((a, b) => b.score - a.score);
  }
  
  /**
   * Attempt to automatically book the best option
   */
  private async attemptAutomaticBooking(option: CampgroundOption, preferences: BookingPreferences): Promise<BookingResult> {
    try {
      // For Recreation.gov bookings
      if (option.externalId.includes('rec-') || option.reservationUrl.includes('recreation.gov')) {
        return await this.bookRecreationGov(option, preferences);
      }
      
      // For private RV parks, we'd need to integrate with their booking APIs
      // Many don't have APIs, so this might require web scraping or manual processes
      
      return {
        success: false,
        error: "Automatic booking not yet available for this campground type. Manual booking required.",
        campgroundId: option.externalId,
        reservationUrl: option.reservationUrl
      };
      
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Booking attempt failed",
        campgroundId: option.externalId
      };
    }
  }
  
  /**
   * Book a Recreation.gov campground
   */
  private async bookRecreationGov(option: CampgroundOption, preferences: BookingPreferences): Promise<BookingResult> {
    // Recreation.gov booking would require:
    // 1. Valid Recreation.gov account credentials
    // 2. API access or web automation
    // 3. Payment processing
    
    // For now, simulate the booking process
    console.log(`Simulating Recreation.gov booking for ${option.name}`);
    
    // Simulate booking delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate 80% success rate
    if (Math.random() > 0.2) {
      const reservationNumber = `RG${Date.now()}${Math.floor(Math.random() * 1000)}`;
      return {
        success: true,
        campgroundId: option.externalId,
        reservationNumber,
        reservationUrl: `${option.reservationUrl}?confirmation=${reservationNumber}`
      };
    } else {
      return {
        success: false,
        error: "Recreation.gov booking failed - site may have been taken by another user",
        campgroundId: option.externalId
      };
    }
  }
  
  /**
   * Build amenities filter for search
   */
  private buildAmenitiesFilter(preferences: BookingPreferences): string[] {
    const amenities: string[] = [];
    
    if (preferences.requireElectrical) amenities.push('electrical');
    if (preferences.requireWater) amenities.push('water');
    if (preferences.requireSewer) amenities.push('sewer');
    if (preferences.require50amp) amenities.push('50amp');
    if (preferences.requireWifi) amenities.push('wifi');
    if (preferences.requireLaundry) amenities.push('laundry');
    if (preferences.requirePetFriendly) amenities.push('pets');
    
    return amenities;
  }
  
  /**
   * Calculate booking priority based on various factors
   */
  calculateBookingPriority(queueItem: BookingQueue, preferences: BookingPreferences): number {
    let priority = queueItem.priority || 5;
    
    // Increase priority for near-term trips
    const checkInDate = new Date(queueItem.targetCheckIn);
    const now = new Date();
    const daysUntilTrip = Math.ceil((checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysUntilTrip <= 7) priority += 3;
    else if (daysUntilTrip <= 14) priority += 2;
    else if (daysUntilTrip <= 30) priority += 1;
    
    // Increase priority for high-demand locations
    const highDemandLocations = ['yellowstone', 'yosemite', 'grand canyon', 'zion'];
    if (highDemandLocations.some(loc => queueItem.targetLocation.toLowerCase().includes(loc))) {
      priority += 2;
    }
    
    // Increase priority based on search attempts (desperation factor)
    if (queueItem.searchAttempts > 20) priority += 2;
    else if (queueItem.searchAttempts > 10) priority += 1;
    
    return Math.min(10, priority);
  }
  
  /**
   * Check if booking preferences are complete and valid
   */
  validateBookingPreferences(preferences: BookingPreferences): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!preferences.rvType) {
      errors.push("RV type is required");
    }
    
    if (!preferences.rvLength || preferences.rvLength < 10 || preferences.rvLength > 60) {
      errors.push("RV length must be between 10 and 60 feet");
    }
    
    if (preferences.maxPricePerNight < 0) {
      errors.push("Maximum price per night must be positive");
    }
    
    if (preferences.advanceBookingDays < 1 || preferences.advanceBookingDays > 365) {
      errors.push("Advance booking days must be between 1 and 365");
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export const autoBookingService = new AutoBookingService();
export type { BookingResult, CampgroundOption, SearchCriteria };