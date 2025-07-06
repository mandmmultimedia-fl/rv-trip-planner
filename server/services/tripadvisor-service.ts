interface TripAdvisorLocation {
  location_id: string;
  name: string;
  address_obj: {
    street1?: string;
    city?: string;
    state?: string;
    country?: string;
    postalcode?: string;
    address_string: string;
  };
  latitude: string;
  longitude: string;
  phone?: string;
  website?: string;
  rating?: string;
  rating_image_url?: string;
  num_reviews?: string;
  price_level?: string;
  category?: {
    key: string;
    name: string;
  };
  subcategory?: Array<{
    key: string;
    name: string;
  }>;
  photo?: {
    images: {
      small: { url: string };
      medium: { url: string };
      large: { url: string };
    };
  };
  cuisine?: Array<{
    key: string;
    name: string;
  }>;
  hours?: {
    periods: Array<{
      open: { day: number; time: string };
      close: { day: number; time: string };
    }>;
  };
}

interface TripAdvisorReview {
  id: string;
  title: string;
  text: string;
  rating: number;
  published_date: string;
  user: {
    username: string;
    location?: string;
  };
  helpful_votes: number;
}

interface POISearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // km
  category?: 'restaurants' | 'attractions' | 'hotels' | 'all';
  limit?: number;
}

class TripAdvisorService {
  private readonly baseUrl = 'https://api.content.tripadvisor.com/api/v1';
  private readonly apiKey = process.env.TRIPADVISOR_API_KEY;

  async searchPOIs(params: POISearchParams): Promise<TripAdvisorLocation[]> {
    if (!this.apiKey) {
      console.warn('TripAdvisor API key not configured, returning empty results');
      return [];
    }

    try {
      const { latitude, longitude, radius = 10, category = 'all', limit = 20 } = params;
      
      // TripAdvisor uses location search with lat/lng
      const searchUrl = `${this.baseUrl}/location/search`;
      const searchParams = new URLSearchParams({
        key: this.apiKey,
        searchQuery: `${latitude},${longitude}`,
        category: category === 'all' ? '' : category,
        radius: (radius * 1000).toString(), // Convert km to meters
        limit: limit.toString(),
        language: 'en'
      });

      const response = await fetch(`${searchUrl}?${searchParams}`);
      
      if (!response.ok) {
        console.error('TripAdvisor API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('TripAdvisor search error:', error);
      return [];
    }
  }

  async getLocationDetails(locationId: string): Promise<TripAdvisorLocation | null> {
    if (!this.apiKey) {
      console.warn('TripAdvisor API key not configured');
      return null;
    }

    try {
      const detailsUrl = `${this.baseUrl}/location/${locationId}/details`;
      const params = new URLSearchParams({
        key: this.apiKey,
        language: 'en'
      });

      const response = await fetch(`${detailsUrl}?${params}`);
      
      if (!response.ok) {
        console.error('TripAdvisor details API error:', response.status);
        return null;
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('TripAdvisor details error:', error);
      return null;
    }
  }

  async getLocationReviews(locationId: string, limit: number = 5): Promise<TripAdvisorReview[]> {
    if (!this.apiKey) {
      console.warn('TripAdvisor API key not configured');
      return [];
    }

    try {
      const reviewsUrl = `${this.baseUrl}/location/${locationId}/reviews`;
      const params = new URLSearchParams({
        key: this.apiKey,
        language: 'en',
        limit: limit.toString()
      });

      const response = await fetch(`${reviewsUrl}?${params}`);
      
      if (!response.ok) {
        console.error('TripAdvisor reviews API error:', response.status);
        return [];
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('TripAdvisor reviews error:', error);
      return [];
    }
  }

  async searchRestaurantsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusKm: number = 5): Promise<TripAdvisorLocation[]> {
    const allRestaurants: TripAdvisorLocation[] = [];
    
    for (const point of routePoints) {
      const restaurants = await this.searchPOIs({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusKm,
        category: 'restaurants',
        limit: 10
      });
      
      // Add distance to route point
      const restaurantsWithDistance = restaurants.map(restaurant => ({
        ...restaurant,
        distanceToRoute: this.calculateDistance(
          point.lat, point.lng,
          parseFloat(restaurant.latitude), parseFloat(restaurant.longitude)
        )
      }));
      
      allRestaurants.push(...restaurantsWithDistance);
    }
    
    // Remove duplicates and sort by rating
    const uniqueRestaurants = this.removeDuplicates(allRestaurants);
    return uniqueRestaurants
      .filter(r => r.rating && parseFloat(r.rating) >= 3.5) // Only good ratings
      .sort((a, b) => parseFloat(b.rating || '0') - parseFloat(a.rating || '0'))
      .slice(0, 30); // Limit results
  }

  async searchAttractionsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusKm: number = 15): Promise<TripAdvisorLocation[]> {
    const allAttractions: TripAdvisorLocation[] = [];
    
    for (const point of routePoints) {
      const attractions = await this.searchPOIs({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusKm,
        category: 'attractions',
        limit: 10
      });
      
      const attractionsWithDistance = attractions.map(attraction => ({
        ...attraction,
        distanceToRoute: this.calculateDistance(
          point.lat, point.lng,
          parseFloat(attraction.latitude), parseFloat(attraction.longitude)
        )
      }));
      
      allAttractions.push(...attractionsWithDistance);
    }
    
    const uniqueAttractions = this.removeDuplicates(allAttractions);
    return uniqueAttractions
      .filter(a => a.rating && parseFloat(a.rating) >= 4.0) // Higher standard for attractions
      .sort((a, b) => parseFloat(b.rating || '0') - parseFloat(a.rating || '0'))
      .slice(0, 25);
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

  private removeDuplicates(locations: any[]): TripAdvisorLocation[] {
    const seen = new Set();
    return locations.filter(location => {
      const key = `${location.latitude},${location.longitude},${location.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

export const tripAdvisorService = new TripAdvisorService();