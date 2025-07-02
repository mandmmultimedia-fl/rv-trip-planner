/**
 * Real-time campground availability service
 * Integrates with Recreation.gov API for live availability data
 */

export interface AvailabilitySearchParams {
  location: string;
  checkInDate: string;
  checkOutDate: string;
  rvLength?: number;
  amenities?: string[];
}

export interface AvailabilityResult {
  facilityId: string;
  name: string;
  location: string;
  availabilityStatus: 'available' | 'unavailable' | 'limited' | 'unknown';
  availableUnits: number;
  totalUnits: number;
  pricePerNight: number;
  amenities: string[];
  petFriendly: boolean;
  hasHookups: boolean;
  hasWifi: boolean;
  hasLaundry: boolean;
  minStayLength: number;
  maxStayLength: number;
  reservationUrl: string;
  lastChecked: string;
}

export interface CampgroundDetails {
  facilityId: string;
  name: string;
  description: string;
  location: string;
  latitude: number;
  longitude: number;
  amenities: string[];
  activities: string[];
  totalUnits: number;
  rvMaxLength: number;
  petFriendly: boolean;
  reservationUrl: string;
}

class AvailabilityService {
  private baseUrl = 'https://www.recreation.gov/api';
  
  /**
   * Search for campgrounds with real-time availability
   */
  async searchAvailability(params: AvailabilitySearchParams): Promise<AvailabilityResult[]> {
    try {
      // First, search for facilities near the location
      const facilities = await this.searchFacilities(params.location);
      
      // Then check availability for each facility
      const availabilityPromises = facilities.map(facility => 
        this.checkFacilityAvailability(facility.facilityId, params.checkInDate, params.checkOutDate)
      );
      
      const availabilityResults = await Promise.allSettled(availabilityPromises);
      
      const results: AvailabilityResult[] = [];
      
      for (let i = 0; i < facilities.length; i++) {
        const facility = facilities[i];
        const availabilityResult = availabilityResults[i];
        
        if (availabilityResult.status === 'fulfilled' && availabilityResult.value) {
          const availability = availabilityResult.value;
          
          results.push({
            facilityId: facility.facilityId,
            name: facility.name,
            location: facility.location,
            availabilityStatus: availability.availabilityStatus,
            availableUnits: availability.availableUnits,
            totalUnits: facility.totalUnits,
            pricePerNight: availability.pricePerNight || 0,
            amenities: facility.amenities,
            petFriendly: facility.petFriendly,
            hasHookups: facility.amenities.some(a => a.toLowerCase().includes('hookup')),
            hasWifi: facility.amenities.some(a => a.toLowerCase().includes('wifi') || a.toLowerCase().includes('internet')),
            hasLaundry: facility.amenities.some(a => a.toLowerCase().includes('laundry')),
            minStayLength: availability.minStayLength || 1,
            maxStayLength: availability.maxStayLength || 14,
            reservationUrl: facility.reservationUrl,
            lastChecked: new Date().toISOString()
          });
        }
      }
      
      return results;
    } catch (error) {
      console.error('Error searching availability:', error);
      return [];
    }
  }
  
  /**
   * Get detailed information about a specific campground
   */
  async getCampgroundDetails(facilityId: string): Promise<CampgroundDetails | null> {
    try {
      const response = await fetch(`${this.baseUrl}/camps/facilities/${facilityId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const facility = data.facility;
      
      return {
        facilityId: facility.facility_id,
        name: facility.facility_name,
        description: facility.facility_description || '',
        location: `${facility.facility_city}, ${facility.facility_state}`,
        latitude: facility.facility_latitude,
        longitude: facility.facility_longitude,
        amenities: facility.facility_amenities?.map((a: any) => a.amenity_name) || [],
        activities: facility.facility_activities?.map((a: any) => a.activity_name) || [],
        totalUnits: facility.facility_campsites?.length || 0,
        rvMaxLength: this.extractRvMaxLength(facility.facility_amenities || []),
        petFriendly: facility.facility_amenities?.some((a: any) => 
          a.amenity_name.toLowerCase().includes('pet')
        ) || false,
        reservationUrl: `https://www.recreation.gov/camping/campgrounds/${facilityId}`
      };
    } catch (error) {
      console.error('Error fetching campground details:', error);
      return null;
    }
  }
  
  /**
   * Check availability for a specific facility
   */
  private async checkFacilityAvailability(facilityId: string, checkIn: string, checkOut: string) {
    try {
      const startDate = new Date(checkIn);
      const endDate = new Date(checkOut);
      const month = startDate.toISOString().slice(0, 7); // YYYY-MM format
      
      const response = await fetch(
        `${this.baseUrl}/camps/availability/campground/${facilityId}/month?start_date=${month}-01`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const campsites = data.campsites || {};
      
      let availableUnits = 0;
      let totalUnits = Object.keys(campsites).length;
      let minPrice = Infinity;
      let maxPrice = 0;
      
      // Check each campsite for availability during the requested dates
      for (const [siteId, siteData] of Object.entries(campsites)) {
        const site = siteData as any;
        let siteAvailable = true;
        
        // Check each day in the date range
        const currentDate = new Date(startDate);
        while (currentDate < endDate) {
          const dateStr = currentDate.toISOString().slice(0, 10);
          const availability = site.availabilities?.[dateStr];
          
          if (!availability || availability.status !== 'Available') {
            siteAvailable = false;
            break;
          }
          
          // Track pricing
          if (availability.pricing) {
            const price = parseFloat(availability.pricing) || 0;
            minPrice = Math.min(minPrice, price);
            maxPrice = Math.max(maxPrice, price);
          }
          
          currentDate.setDate(currentDate.getDate() + 1);
        }
        
        if (siteAvailable) {
          availableUnits++;
        }
      }
      
      const availabilityRatio = totalUnits > 0 ? availableUnits / totalUnits : 0;
      let status: 'available' | 'unavailable' | 'limited' | 'unknown' = 'unknown';
      
      if (availableUnits === 0) {
        status = 'unavailable';
      } else if (availabilityRatio >= 0.5) {
        status = 'available';
      } else {
        status = 'limited';
      }
      
      return {
        availabilityStatus: status,
        availableUnits,
        totalUnits,
        pricePerNight: minPrice === Infinity ? null : minPrice,
        minStayLength: 1,
        maxStayLength: 14
      };
    } catch (error) {
      console.error('Error checking facility availability:', error);
      return null;
    }
  }
  
  /**
   * Search for facilities by location
   */
  private async searchFacilities(location: string): Promise<CampgroundDetails[]> {
    try {
      // Use Recreation.gov search API
      const response = await fetch(
        `${this.baseUrl}/search?fq=entity_type:campground AND state_name:"${location}" OR city:"${location}" OR facility_name:"${location}"&size=20`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const results = data.results || [];
      
      return results.map((facility: any) => ({
        facilityId: facility.entity_id,
        name: facility.entity_name,
        description: facility.description || '',
        location: `${facility.city}, ${facility.state_name}`,
        latitude: facility.latitude,
        longitude: facility.longitude,
        amenities: facility.amenities || [],
        activities: facility.activities || [],
        totalUnits: facility.number_of_sites || 0,
        rvMaxLength: this.extractRvMaxLength(facility.amenities || []),
        petFriendly: facility.amenities?.some((a: string) => 
          a.toLowerCase().includes('pet')
        ) || false,
        reservationUrl: `https://www.recreation.gov/camping/campgrounds/${facility.entity_id}`
      }));
    } catch (error) {
      console.error('Error searching facilities:', error);
      // Return sample data for development/testing
      return this.getSampleCampgrounds(location);
    }
  }
  
  /**
   * Extract RV max length from amenities list
   */
  private extractRvMaxLength(amenities: string[]): number {
    for (const amenity of amenities) {
      const match = amenity.match(/(\d+)\s*ft/i);
      if (match) {
        return parseInt(match[1]);
      }
    }
    return 40; // Default RV length
  }
  
  /**
   * Sample campground data for development/testing
   */
  private getSampleCampgrounds(location: string): CampgroundDetails[] {
    const locationLower = location.toLowerCase();
    
    if (locationLower.includes('arizona') || locationLower.includes('sedona')) {
      return [
        {
          facilityId: 'sample-red-rock',
          name: 'Red Rock State Park',
          description: 'Beautiful red rock formations with full RV facilities',
          location: 'Sedona, AZ',
          latitude: 34.8697,
          longitude: -111.7610,
          amenities: ['Full Hookups', 'Wi-Fi', 'Dump Station', 'Restrooms', 'Showers'],
          activities: ['Hiking', 'Photography', 'Nature Walks'],
          totalUnits: 50,
          rvMaxLength: 40,
          petFriendly: true,
          reservationUrl: 'https://azstateparks.com/red-rock/'
        },
        {
          facilityId: 'sample-slide-rock',
          name: 'Slide Rock State Park',
          description: 'Natural water slides and swimming holes',
          location: 'Sedona, AZ',
          latitude: 34.9467,
          longitude: -111.7325,
          amenities: ['Electrical Hookups', 'Water', 'Restrooms'],
          activities: ['Swimming', 'Hiking', 'Picnicking'],
          totalUnits: 30,
          rvMaxLength: 35,
          petFriendly: false,
          reservationUrl: 'https://azstateparks.com/slide-rock/'
        }
      ];
    }
    
    if (locationLower.includes('utah') || locationLower.includes('zion')) {
      return [
        {
          facilityId: 'sample-watchman',
          name: 'Watchman Campground',
          description: 'Located in Zion National Park with shuttle access',
          location: 'Zion National Park, UT',
          latitude: 37.2050,
          longitude: -112.9813,
          amenities: ['Electrical Hookups', 'Water', 'Restrooms', 'Showers'],
          activities: ['Hiking', 'Rock Climbing', 'Photography'],
          totalUnits: 176,
          rvMaxLength: 40,
          petFriendly: true,
          reservationUrl: 'https://www.recreation.gov/camping/campgrounds/251889'
        }
      ];
    }
    
    return [];
  }
}

export const availabilityService = new AvailabilityService();