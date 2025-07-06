interface YelpBusiness {
  id: string;
  alias: string;
  name: string;
  image_url: string;
  is_closed: boolean;
  url: string;
  review_count: number;
  categories: Array<{
    alias: string;
    title: string;
  }>;
  rating: number;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  transactions: string[];
  price?: string; // $, $$, $$$, $$$$
  location: {
    address1: string;
    address2?: string;
    address3?: string;
    city: string;
    zip_code: string;
    country: string;
    state: string;
    display_address: string[];
  };
  phone: string;
  display_phone: string;
  distance?: number; // meters
  attributes?: {
    business_temp_closed?: boolean;
    waitlist_reservation?: boolean;
    outdoor_seating?: boolean;
    liked_by_vegetarians?: boolean;
    liked_by_vegans?: boolean;
    hot_and_new?: boolean;
    wheelchair_accessible?: boolean;
    open_24_hours?: boolean;
    dogs_allowed?: boolean;
  };
  hours?: Array<{
    open: Array<{
      is_overnight: boolean;
      start: string;
      end: string;
      day: number;
    }>;
    hours_type: string;
    is_open_now: boolean;
  }>;
}

interface YelpReview {
  id: string;
  rating: number;
  user: {
    id: string;
    profile_url: string;
    image_url: string;
    name: string;
  };
  text: string;
  time_created: string;
  url: string;
}

interface YelpSearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // meters, max 40000
  categories?: string;
  limit?: number;
  rvFriendly?: boolean;
  price?: string; // 1,2,3,4
  open_now?: boolean;
}

class YelpService {
  private readonly baseUrl = 'https://api.yelp.com/v3';
  private readonly apiKey = process.env.YELP_API_KEY;

  // Yelp category aliases for RV travel
  private readonly categoryMappings = {
    restaurants: 'restaurants',
    bars: 'bars,nightlife',
    attractions: 'arts,entertainment,museums,amusementparks',
    shopping: 'shopping',
    automotive: 'automotive',
    healthcare: 'health',
    hotels: 'hotels',
    gasStations: 'servicestations',
    groceries: 'grocery'
  };

  async searchBusinesses(params: YelpSearchParams): Promise<YelpBusiness[]> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured, returning empty results');
      return [];
    }

    try {
      const { 
        latitude, 
        longitude, 
        radius = 10000, 
        categories,
        limit = 20,
        rvFriendly = false,
        price,
        open_now = false
      } = params;

      const searchUrl = `${this.baseUrl}/businesses/search`;
      const searchParams = new URLSearchParams({
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        radius: Math.min(radius, 40000).toString(), // Yelp max radius
        limit: Math.min(limit, 50).toString() // Yelp max limit
      });

      if (categories) {
        searchParams.append('categories', categories);
      }
      
      if (price) {
        searchParams.append('price', price);
      }
      
      if (open_now) {
        searchParams.append('open_now', 'true');
      }

      const response = await fetch(`${searchUrl}?${searchParams}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Yelp API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      let businesses = data.businesses || [];

      // Apply RV-friendly filtering
      if (rvFriendly) {
        businesses = this.filterRVFriendlyBusinesses(businesses);
      }

      return businesses;
    } catch (error) {
      console.error('Yelp search error:', error);
      return [];
    }
  }

  async getBusinessDetails(businessId: string): Promise<YelpBusiness | null> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return null;
    }

    try {
      const detailsUrl = `${this.baseUrl}/businesses/${businessId}`;
      
      const response = await fetch(detailsUrl, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Yelp business details API error:', response.status);
        return null;
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Yelp business details error:', error);
      return null;
    }
  }

  async getBusinessReviews(businessId: string, limit: number = 3): Promise<YelpReview[]> {
    if (!this.apiKey) {
      console.warn('Yelp API key not configured');
      return [];
    }

    try {
      const reviewsUrl = `${this.baseUrl}/businesses/${businessId}/reviews`;
      const params = new URLSearchParams({
        limit: Math.min(limit, 3).toString() // Yelp max limit for reviews
      });

      const response = await fetch(`${reviewsUrl}?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Yelp reviews API error:', response.status);
        return [];
      }

      const data = await response.json();
      return data.reviews || [];
    } catch (error) {
      console.error('Yelp reviews error:', error);
      return [];
    }
  }

  async searchRestaurantsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 8000): Promise<YelpBusiness[]> {
    const allRestaurants: YelpBusiness[] = [];
    
    for (const point of routePoints) {
      const restaurants = await this.searchBusinesses({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusM,
        categories: this.categoryMappings.restaurants,
        limit: 15,
        rvFriendly: true
      });
      
      allRestaurants.push(...restaurants);
    }
    
    // Remove duplicates and sort by rating
    const uniqueRestaurants = this.removeDuplicates(allRestaurants);
    return uniqueRestaurants
      .filter(r => r.rating >= 3.5 && r.review_count >= 10) // Quality threshold
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 30);
  }

  async searchBarsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 10000): Promise<YelpBusiness[]> {
    const allBars: YelpBusiness[] = [];
    
    for (const point of routePoints) {
      const bars = await this.searchBusinesses({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusM,
        categories: this.categoryMappings.bars,
        limit: 12,
        rvFriendly: true
      });
      
      allBars.push(...bars);
    }
    
    const uniqueBars = this.removeDuplicates(allBars);
    return uniqueBars
      .filter(b => b.rating >= 3.0 && b.review_count >= 5)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 20);
  }

  async searchAttractionsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 20000): Promise<YelpBusiness[]> {
    const allAttractions: YelpBusiness[] = [];
    
    for (const point of routePoints) {
      const attractions = await this.searchBusinesses({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusM,
        categories: this.categoryMappings.attractions,
        limit: 10,
        rvFriendly: true
      });
      
      allAttractions.push(...attractions);
    }
    
    const uniqueAttractions = this.removeDuplicates(allAttractions);
    return uniqueAttractions
      .filter(a => a.rating >= 4.0 && a.review_count >= 20) // Higher standard for attractions
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 25);
  }

  private filterRVFriendlyBusinesses(businesses: YelpBusiness[]): YelpBusiness[] {
    return businesses.filter(business => {
      // Check for accessibility
      const isAccessible = business.attributes?.wheelchair_accessible;
      
      // Check for outdoor seating (often indicates space)
      const hasOutdoorSeating = business.attributes?.outdoor_seating;
      
      // Check for RV-friendly transaction types
      const hasDelivery = business.transactions.includes('delivery');
      const hasPickup = business.transactions.includes('pickup');
      
      // Check business name for RV-friendly indicators
      const name = business.name.toLowerCase();
      const location = business.location.display_address.join(' ').toLowerCase();
      const isRVFriendlyName = ['truck', 'travel', 'highway', 'plaza', 'center', 'mall']
        .some(term => name.includes(term) || location.includes(term));
      
      // Check for chain restaurants (typically RV-friendly)
      const chainKeywords = ['mcdonald', 'burger', 'subway', 'taco', 'pizza', 'kfc', 'wendy', 'cracker barrel', 'denny', 'ihop'];
      const isChain = chainKeywords.some(chain => name.includes(chain));
      
      // Gas stations are typically RV-friendly
      const isGasStation = business.categories.some(cat => 
        ['servicestations', 'gas_stations'].includes(cat.alias)
      );
      
      // Large shopping centers accommodate RVs
      const isLargeShopping = business.categories.some(cat => 
        ['shopping', 'departmentstores', 'grocery'].includes(cat.alias)
      );
      
      return isAccessible || hasOutdoorSeating || hasDelivery || hasPickup || 
             isRVFriendlyName || isChain || isGasStation || isLargeShopping;
    });
  }

  private removeDuplicates(businesses: YelpBusiness[]): YelpBusiness[] {
    const seen = new Set();
    return businesses.filter(business => {
      const coords = business.coordinates;
      const key = `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)},${business.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

export const yelpService = new YelpService();