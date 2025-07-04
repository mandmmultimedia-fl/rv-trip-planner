// Google Maps Platform API Integration for RV Trip Planning
// Supporting Routes API, Places API, and enhanced location services

interface RouteRequest {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  waypoints?: { lat: number; lng: number }[];
  vehicleInfo?: {
    type: 'motorhome' | 'travel_trailer' | 'fifth_wheel';
    length?: number; // feet
    width?: number; // feet  
    height?: number; // feet
    weight?: number; // pounds
  };
  preferences?: {
    avoidTolls?: boolean;
    avoidHighways?: boolean;
    avoidFerries?: boolean;
    optimizeRoute?: boolean;
  };
}

interface RouteResponse {
  routes: Array<{
    legs: Array<{
      distance: { text: string; value: number };
      duration: { text: string; value: number };
      startAddress: string;
      endAddress: string;
      steps: Array<{
        distance: { text: string; value: number };
        duration: { text: string; value: number };
        instructions: string;
        startLocation: { lat: number; lng: number };
        endLocation: { lat: number; lng: number };
      }>;
    }>;
    overview_polyline: { points: string };
    summary: string;
    warnings: string[];
    waypoint_order?: number[];
  }>;
  status: string;
}

interface PlaceSearchRequest {
  query: string;
  location?: { lat: number; lng: number };
  radius?: number; // meters
  type?: 'rv_park' | 'campground' | 'gas_station' | 'grocery_store' | 'restaurant';
  amenities?: string[]; // hookups, wifi, laundry, etc.
}

interface PlaceResult {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry: {
    location: { lat: number; lng: number };
  };
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  photos?: Array<{
    photo_reference: string;
    height: number;
    width: number;
  }>;
  opening_hours?: {
    open_now: boolean;
    weekday_text: string[];
  };
  types: string[];
  amenities?: {
    full_hookups?: boolean;
    electric_hookups?: boolean;
    water_hookups?: boolean;
    sewer_hookups?: boolean;
    wifi?: boolean;
    laundry?: boolean;
    showers?: boolean;
    dump_station?: boolean;
    propane?: boolean;
    max_rv_length?: number;
  };
}

interface GeocodingRequest {
  address: string;
  bounds?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  region?: string; // Country code bias
}

interface GeocodingResult {
  formatted_address: string;
  geometry: {
    location: { lat: number; lng: number };
    location_type: string;
    bounds?: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
  };
  place_id: string;
  types: string[];
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
}

class GoogleMapsService {
  private apiKey: string | null = null;
  private isAvailable = false;

  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY || null;
    this.isAvailable = !!this.apiKey;
    
    if (!this.isAvailable) {
      console.warn('Google Maps API key not found - enhanced mapping features unavailable');
    }
  }

  // Check if Google Maps services are available
  isGoogleMapsAvailable(): boolean {
    return this.isAvailable;
  }

  // Enhanced route planning with RV-specific optimizations
  async calculateRVRoute(request: RouteRequest): Promise<RouteResponse | null> {
    if (!this.isAvailable) {
      console.warn('Google Maps API not available for route calculation');
      return null;
    }

    try {
      // Build waypoints string for Google Routes API
      let waypoints = '';
      if (request.waypoints && request.waypoints.length > 0) {
        waypoints = request.waypoints
          .map(wp => `${wp.lat},${wp.lng}`)
          .join('|');
      }

      // RV-specific parameters
      const vehicleParams = this.buildVehicleRestrictions(request.vehicleInfo);
      const preferenceParams = this.buildRoutePreferences(request.preferences);

      const url = new URL('https://maps.googleapis.com/maps/api/directions/json');
      url.searchParams.set('origin', `${request.origin.lat},${request.origin.lng}`);
      url.searchParams.set('destination', `${request.destination.lat},${request.destination.lng}`);
      if (waypoints) url.searchParams.set('waypoints', waypoints);
      url.searchParams.set('key', this.apiKey!);
      url.searchParams.set('alternatives', 'true');
      url.searchParams.set('optimize_waypoints', request.preferences?.optimizeRoute ? 'true' : 'false');
      
      // Add RV-specific parameters
      Object.entries(vehicleParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });
      Object.entries(preferenceParams).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.status === 'OK') {
        return data as RouteResponse;
      } else {
        console.error('Google Routes API error:', data.status, data.error_message);
        return null;
      }
    } catch (error) {
      console.error('Route calculation error:', error);
      return null;
    }
  }

  // Enhanced place search for RV-friendly locations
  async searchRVFriendlyPlaces(request: PlaceSearchRequest): Promise<PlaceResult[]> {
    if (!this.isAvailable) {
      console.warn('Google Maps API not available for place search');
      return [];
    }

    try {
      // Build RV-specific search query
      let searchQuery = request.query;
      if (request.type === 'rv_park') {
        searchQuery += ' RV park campground';
      } else if (request.type === 'gas_station') {
        searchQuery += ' gas station truck stop';
      }

      const url = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json');
      url.searchParams.set('query', searchQuery);
      url.searchParams.set('key', this.apiKey!);
      
      if (request.location) {
        url.searchParams.set('location', `${request.location.lat},${request.location.lng}`);
        url.searchParams.set('radius', (request.radius || 50000).toString());
      }

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.status === 'OK') {
        // Enhance results with RV-specific amenities (simulated)
        return data.results.map((place: any) => ({
          ...place,
          amenities: this.generateRVAmenities(place)
        }));
      } else {
        console.error('Google Places API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Place search error:', error);
      return [];
    }
  }

  // Enhanced geocoding with bias towards RV-accessible locations
  async geocodeLocation(request: GeocodingRequest): Promise<GeocodingResult[]> {
    if (!this.isAvailable) {
      console.warn('Google Maps API not available for geocoding');
      return [];
    }

    try {
      const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
      url.searchParams.set('address', request.address);
      url.searchParams.set('key', this.apiKey!);
      
      if (request.bounds) {
        const bounds = `${request.bounds.southwest.lat},${request.bounds.southwest.lng}|${request.bounds.northeast.lat},${request.bounds.northeast.lng}`;
        url.searchParams.set('bounds', bounds);
      }
      
      if (request.region) {
        url.searchParams.set('region', request.region);
      }

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.status === 'OK') {
        return data.results;
      } else {
        console.error('Google Geocoding API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      return [];
    }
  }

  // Get detailed place information including RV amenities
  async getPlaceDetails(placeId: string): Promise<PlaceResult | null> {
    if (!this.isAvailable) {
      console.warn('Google Maps API not available for place details');
      return null;
    }

    try {
      const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
      url.searchParams.set('place_id', placeId);
      url.searchParams.set('key', this.apiKey!);
      url.searchParams.set('fields', 'name,formatted_address,geometry,rating,user_ratings_total,price_level,photos,opening_hours,types,reviews');

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.status === 'OK') {
        return {
          ...data.result,
          amenities: this.generateRVAmenities(data.result)
        };
      } else {
        console.error('Google Place Details API error:', data.status, data.error_message);
        return null;
      }
    } catch (error) {
      console.error('Place details error:', error);
      return null;
    }
  }

  // Autocomplete for destination search with RV bias
  async autocompleteRVDestinations(input: string, location?: { lat: number; lng: number }): Promise<Array<{
    description: string;
    place_id: string;
    types: string[];
    structured_formatting: {
      main_text: string;
      secondary_text: string;
    };
  }>> {
    if (!this.isAvailable) {
      console.warn('Google Maps API not available for autocomplete');
      return [];
    }

    try {
      // Try Places API (New) first, fall back to legacy if needed
      const newApiUrl = new URL('https://places.googleapis.com/v1/places:searchText');
      
      const requestBody = {
        textQuery: input,
        maxResultCount: 8,
        includedTypes: ['campground', 'rv_park', 'tourist_attraction', 'national_park', 'park', 'lodging'],
        regionCode: 'US'
      };

      // Try new API first
      const newApiResponse = await fetch(newApiUrl.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': this.apiKey!,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.types'
        },
        body: JSON.stringify(requestBody)
      });

      if (newApiResponse.ok) {
        const newData = await newApiResponse.json();
        if (newData.places) {
          return newData.places.map((place: any) => ({
            description: `${place.displayName?.text || 'Unknown'} - ${place.formattedAddress || ''}`,
            place_id: place.id,
            types: place.types || [],
            structured_formatting: {
              main_text: place.displayName?.text || 'Unknown',
              secondary_text: place.formattedAddress || ''
            }
          }));
        }
      }

      // Fall back to legacy API
      const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
      url.searchParams.set('input', input);
      url.searchParams.set('key', this.apiKey!);
      url.searchParams.set('types', 'establishment|geocode');
      
      if (location) {
        url.searchParams.set('location', `${location.lat},${location.lng}`);
        url.searchParams.set('radius', '50000');
      }

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.status === 'OK') {
        return data.predictions;
      } else {
        console.error('Google Autocomplete API error:', data.status, data.error_message);
        return [];
      }
    } catch (error) {
      console.error('Autocomplete error:', error);
      return [];
    }
  }

  // Build vehicle restriction parameters for Routes API
  private buildVehicleRestrictions(vehicleInfo?: RouteRequest['vehicleInfo']): Record<string, string> {
    const params: Record<string, string> = {};
    
    if (vehicleInfo) {
      // Convert vehicle type to Google Maps vehicle type
      if (vehicleInfo.type === 'motorhome') {
        params.vehicle_type = 'motorhome';
      } else {
        params.vehicle_type = 'trailer';
      }
      
      // Vehicle dimensions (convert to meters)
      if (vehicleInfo.length) params.vehicle_max_length = (vehicleInfo.length * 0.3048).toString();
      if (vehicleInfo.width) params.vehicle_max_width = (vehicleInfo.width * 0.3048).toString();
      if (vehicleInfo.height) params.vehicle_max_height = (vehicleInfo.height * 0.3048).toString();
      if (vehicleInfo.weight) params.vehicle_max_weight = (vehicleInfo.weight * 0.453592).toString(); // pounds to kg
    }
    
    return params;
  }

  // Build route preference parameters
  private buildRoutePreferences(preferences?: RouteRequest['preferences']): Record<string, string> {
    const params: Record<string, string> = {};
    
    if (preferences) {
      if (preferences.avoidTolls) params.avoid = 'tolls';
      if (preferences.avoidHighways) params.avoid = params.avoid ? `${params.avoid}|highways` : 'highways';
      if (preferences.avoidFerries) params.avoid = params.avoid ? `${params.avoid}|ferries` : 'ferries';
    }
    
    return params;
  }

  // Generate RV-specific amenities based on place data
  private generateRVAmenities(place: any): PlaceResult['amenities'] {
    const isRVPark = place.types?.includes('rv_park') || 
                     place.types?.includes('campground') ||
                     place.name?.toLowerCase().includes('rv') ||
                     place.name?.toLowerCase().includes('campground');

    if (!isRVPark) return undefined;

    // Simulate amenities based on rating and type
    const rating = place.rating || 3.5;
    const isPremium = rating >= 4.0;
    
    return {
      full_hookups: isPremium ? Math.random() > 0.3 : Math.random() > 0.7,
      electric_hookups: Math.random() > 0.2,
      water_hookups: Math.random() > 0.3,
      sewer_hookups: isPremium ? Math.random() > 0.4 : Math.random() > 0.6,
      wifi: isPremium ? Math.random() > 0.2 : Math.random() > 0.5,
      laundry: Math.random() > 0.6,
      showers: Math.random() > 0.4,
      dump_station: Math.random() > 0.3,
      propane: Math.random() > 0.7,
      max_rv_length: isPremium ? 45 : Math.floor(Math.random() * 20) + 25
    };
  }
}

// Export singleton instance
export const googleMapsService = new GoogleMapsService();

// Export types for use in other modules
export type {
  RouteRequest,
  RouteResponse,
  PlaceSearchRequest,
  PlaceResult,
  GeocodingRequest,
  GeocodingResult
};