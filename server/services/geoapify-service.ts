interface GeoapifyPlace {
  place_id: string;
  properties: {
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postcode?: string;
    formatted?: string;
    categories: string[];
    details?: string[];
    facilities?: string[];
    catering?: string[];
    wheelchair?: string;
    internet_access?: string;
    contact?: {
      phone?: string;
      website?: string;
      email?: string;
    };
    opening_hours?: string;
    place_id: string;
  };
  geometry: {
    coordinates: [number, number]; // [lng, lat]
  };
}

interface GeoapifySearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // meters
  categories?: string[];
  limit?: number;
  rvFriendly?: boolean;
}

class GeoapifyService {
  private readonly baseUrl = 'https://api.geoapify.com/v2/places';
  private readonly apiKey = process.env.GEOAPIFY_API_KEY;

  // Comprehensive category mapping for RV travelers
  private readonly categoryMappings = {
    restaurants: [
      'catering.restaurant',
      'catering.fast_food',
      'catering.cafe',
      'catering.pub',
      'catering.bar'
    ],
    attractions: [
      'tourism.attraction',
      'tourism.museum',
      'tourism.zoo',
      'entertainment.amusement_park',
      'tourism.theme_park',
      'heritage.monument',
      'leisure.park'
    ],
    shopping: [
      'commercial.shopping_mall',
      'commercial.supermarket',
      'commercial.outdoor_and_sport',
      'commercial.department_store'
    ],
    automotive: [
      'automotive.gas_station',
      'automotive.car_repair',
      'automotive.car_wash',
      'automotive.truck_stop'
    ],
    healthcare: [
      'healthcare.hospital',
      'healthcare.pharmacy',
      'healthcare.veterinary'
    ],
    accommodation: [
      'accommodation.hotel',
      'accommodation.motel',
      'accommodation.guest_house',
      'tourism.camp_site'
    ],
    entertainment: [
      'entertainment.cinema',
      'entertainment.bowling_alley',
      'entertainment.miniature_golf',
      'sport.golf'
    ]
  };

  async searchPlaces(params: GeoapifySearchParams): Promise<GeoapifyPlace[]> {
    if (!this.apiKey) {
      console.warn('Geoapify API key not configured, returning empty results');
      return [];
    }

    try {
      const { 
        latitude, 
        longitude, 
        radius = 10000, // 10km default
        categories = [], 
        limit = 20,
        rvFriendly = false
      } = params;

      const searchUrl = this.baseUrl;
      const filter = `circle:${longitude},${latitude},${radius}`;
      
      let categoriesStr = '';
      if (categories.length > 0) {
        categoriesStr = categories.join(',');
      } else {
        // Default to common RV travel categories
        categoriesStr = [
          ...this.categoryMappings.restaurants,
          ...this.categoryMappings.attractions,
          ...this.categoryMappings.automotive
        ].join(',');
      }

      const searchParams = new URLSearchParams({
        apiKey: this.apiKey,
        filter,
        categories: categoriesStr,
        limit: limit.toString(),
        format: 'json'
      });

      const response = await fetch(`${searchUrl}?${searchParams}`);
      
      if (!response.ok) {
        console.error('Geoapify API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      let places = data.features || [];

      // Apply RV-friendly filtering
      if (rvFriendly) {
        places = this.filterRVFriendlyPlaces(places);
      }

      return places;
    } catch (error) {
      console.error('Geoapify search error:', error);
      return [];
    }
  }

  async searchRestaurants(latitude: number, longitude: number, radius: number = 10000): Promise<GeoapifyPlace[]> {
    return this.searchPlaces({
      latitude,
      longitude,
      radius,
      categories: this.categoryMappings.restaurants,
      limit: 30,
      rvFriendly: true
    });
  }

  async searchAttractions(latitude: number, longitude: number, radius: number = 25000): Promise<GeoapifyPlace[]> {
    return this.searchPlaces({
      latitude,
      longitude,
      radius,
      categories: this.categoryMappings.attractions,
      limit: 25,
      rvFriendly: true
    });
  }

  async searchRVServices(latitude: number, longitude: number, radius: number = 50000): Promise<GeoapifyPlace[]> {
    const rvCategories = [
      ...this.categoryMappings.automotive,
      'commercial.supermarket',
      'accommodation.camp_site',
      'healthcare.pharmacy'
    ];

    return this.searchPlaces({
      latitude,
      longitude,
      radius,
      categories: rvCategories,
      limit: 30,
      rvFriendly: true
    });
  }

  async searchAlongRoute(routePoints: Array<{lat: number, lng: number}>, category: keyof typeof this.categoryMappings): Promise<GeoapifyPlace[]> {
    const allPlaces: GeoapifyPlace[] = [];
    const categories = this.categoryMappings[category];
    
    if (!categories) {
      console.warn(`Unknown category: ${category}`);
      return [];
    }

    for (const point of routePoints) {
      const places = await this.searchPlaces({
        latitude: point.lat,
        longitude: point.lng,
        radius: category === 'attractions' ? 25000 : 10000, // Larger radius for attractions
        categories,
        limit: 15,
        rvFriendly: true
      });
      
      // Add distance to route point
      const placesWithDistance = places.map(place => ({
        ...place,
        distanceToRoute: this.calculateDistance(
          point.lat, point.lng,
          place.geometry.coordinates[1], place.geometry.coordinates[0]
        )
      }));
      
      allPlaces.push(...placesWithDistance);
    }
    
    // Remove duplicates and sort by distance
    const uniquePlaces = this.removeDuplicates(allPlaces);
    return uniquePlaces
      .sort((a, b) => (a.distanceToRoute || 0) - (b.distanceToRoute || 0))
      .slice(0, 40);
  }

  private filterRVFriendlyPlaces(places: GeoapifyPlace[]): GeoapifyPlace[] {
    return places.filter(place => {
      const props = place.properties;
      
      // Check for RV-friendly indicators
      const hasParking = props.facilities?.some(f => 
        f.includes('parking') || f.includes('truck') || f.includes('large_vehicle')
      ) || false;
      
      const isAccessible = props.wheelchair === 'yes' || 
        props.details?.some(d => d.includes('accessible')) || false;
      
      const hasLargeSpaces = props.categories.some(cat => 
        cat.includes('truck_stop') || 
        cat.includes('gas_station') ||
        cat.includes('supermarket') ||
        cat.includes('shopping_mall')
      );
      
      // For restaurants, prefer chains and truck stops that typically accommodate RVs
      if (props.categories.some(cat => cat.includes('restaurant') || cat.includes('fast_food'))) {
        const name = props.name?.toLowerCase() || '';
        const isChain = ['mcdonald', 'burger', 'subway', 'taco', 'pizza', 'kfc', 'wendy']
          .some(chain => name.includes(chain));
        const isTruckStop = props.categories.some(cat => cat.includes('truck_stop'));
        
        return isChain || isTruckStop || hasParking || hasLargeSpaces;
      }
      
      // For other POIs, check general RV accessibility
      return hasParking || isAccessible || hasLargeSpaces;
    });
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private removeDuplicates(places: any[]): GeoapifyPlace[] {
    const seen = new Set();
    return places.filter(place => {
      const coords = place.geometry.coordinates;
      const name = place.properties.name || '';
      const key = `${coords[1].toFixed(4)},${coords[0].toFixed(4)},${name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

export const geoapifyService = new GeoapifyService();