interface FoursquareVenue {
  fsq_id: string;
  categories: Array<{
    id: number;
    name: string;
    short_name: string;
    plural_name: string;
    icon: {
      prefix: string;
      suffix: string;
    };
  }>;
  chains: Array<{
    id: string;
    name: string;
  }>;
  distance: number;
  geocodes: {
    main: {
      latitude: number;
      longitude: number;
    };
    roof?: {
      latitude: number;
      longitude: number;
    };
  };
  link: string;
  location: {
    address?: string;
    country: string;
    cross_street?: string;
    formatted_address: string;
    locality?: string;
    postcode?: string;
    region?: string;
  };
  name: string;
  related_places?: any;
  timezone: string;
}

interface FoursquareVenueDetails {
  fsq_id: string;
  name: string;
  categories: Array<{
    id: number;
    name: string;
    short_name: string;
    plural_name: string;
    icon: {
      prefix: string;
      suffix: string;
    };
  }>;
  geocodes: {
    main: {
      latitude: number;
      longitude: number;
    };
  };
  location: {
    address?: string;
    country: string;
    formatted_address: string;
    locality?: string;
    postcode?: string;
    region?: string;
  };
  hours?: {
    display: string;
    is_local_holiday: boolean;
    open_now: boolean;
    regular: Array<{
      close: string;
      day: number;
      open: string;
    }>;
  };
  price?: number; // 1-4 scale
  rating?: number; // 0-10 scale
  stats?: {
    total_photos: number;
    total_ratings: number;
    total_tips: number;
  };
  tel?: string;
  website?: string;
  features?: {
    payment: {
      credit_cards: {
        accepts_credit_cards: boolean;
      };
    };
    food_and_drink: {
      alcohol: {
        beer: boolean;
        wine: boolean;
        cocktails: boolean;
      };
    };
    services: {
      delivery: boolean;
      takeout: boolean;
      drive_through: boolean;
      dine_in: {
        reservations: boolean;
      };
    };
    amenities: {
      restroom: boolean;
      smoking: boolean;
      jukebox: boolean;
      music: boolean;
      live_music: boolean;
      private_room: boolean;
      outdoor_seating: boolean;
      wifi: string; // free, paid, no
      parking: {
        parking: boolean;
        street_parking: boolean;
        valet_parking: boolean;
        public_lot: boolean;
        private_lot: boolean;
      };
    };
  };
}

interface FoursquareTip {
  id: string;
  created_at: string;
  text: string;
  url: string;
  user: {
    first_name: string;
    last_name: string;
    photo: {
      prefix: string;
      suffix: string;
    };
  };
  agree_count: number;
  disagree_count: number;
}

interface FoursquareSearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // meters, max 100000
  categories?: string;
  limit?: number;
  rvFriendly?: boolean;
  chains?: string[];
  open_now?: boolean;
}

class FoursquareService {
  private readonly baseUrl = 'https://api.foursquare.com/v3/places';
  private readonly apiKey = process.env.FOURSQUARE_API_KEY;

  // Foursquare category IDs for RV travel
  private readonly categoryMappings = {
    restaurants: '13065', // Food and Drink
    bars: '13003,13004,13005', // Bar, Cocktail Bar, Beer Bar
    attractions: '12000,12100,12101,12104', // Arts & Entertainment
    shopping: '17000', // Retail
    gasStations: '19014', // Gas Station
    hotels: '19001', // Hotel
    parks: '16000', // Outdoors & Recreation
    automotive: '19006', // Automotive
    healthcare: '15000' // Health & Medicine
  };

  async searchPlaces(params: FoursquareSearchParams): Promise<FoursquareVenue[]> {
    if (!this.apiKey) {
      console.warn('Foursquare API key not configured, returning empty results');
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
        chains,
        open_now = false
      } = params;

      const searchUrl = `${this.baseUrl}/search`;
      const searchParams = new URLSearchParams({
        ll: `${latitude},${longitude}`,
        radius: Math.min(radius, 100000).toString(), // Foursquare max radius
        limit: Math.min(limit, 50).toString() // Foursquare max limit
      });

      if (categories) {
        searchParams.append('categories', categories);
      }
      
      if (chains && chains.length > 0) {
        searchParams.append('chains', chains.join(','));
      }
      
      if (open_now) {
        searchParams.append('open_now', 'true');
      }

      const response = await fetch(`${searchUrl}?${searchParams}`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Foursquare API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      let venues = data.results || [];

      // Apply RV-friendly filtering
      if (rvFriendly) {
        venues = this.filterRVFriendlyVenues(venues);
      }

      return venues;
    } catch (error) {
      console.error('Foursquare search error:', error);
      return [];
    }
  }

  async getVenueDetails(venueId: string): Promise<FoursquareVenueDetails | null> {
    if (!this.apiKey) {
      console.warn('Foursquare API key not configured');
      return null;
    }

    try {
      const detailsUrl = `${this.baseUrl}/${venueId}`;
      const params = new URLSearchParams({
        fields: 'fsq_id,name,categories,geocodes,location,hours,price,rating,stats,tel,website,features'
      });

      const response = await fetch(`${detailsUrl}?${params}`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Foursquare venue details API error:', response.status);
        return null;
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Foursquare venue details error:', error);
      return null;
    }
  }

  async getVenueTips(venueId: string, limit: number = 5): Promise<FoursquareTip[]> {
    if (!this.apiKey) {
      console.warn('Foursquare API key not configured');
      return [];
    }

    try {
      const tipsUrl = `${this.baseUrl}/${venueId}/tips`;
      const params = new URLSearchParams({
        limit: Math.min(limit, 50).toString(),
        sort: 'POPULAR'
      });

      const response = await fetch(`${tipsUrl}?${params}`, {
        headers: {
          'Authorization': this.apiKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Foursquare tips API error:', response.status);
        return [];
      }

      const data = await response.json();
      return data || [];
    } catch (error) {
      console.error('Foursquare tips error:', error);
      return [];
    }
  }

  async searchRestaurantsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 8000): Promise<FoursquareVenue[]> {
    const allRestaurants: FoursquareVenue[] = [];
    
    // Popular RV-friendly restaurant chains
    const rvFriendlyChains = [
      'mcdonald-s', 'burger-king', 'subway', 'taco-bell', 'pizza-hut', 
      'kfc', 'wendy-s', 'cracker-barrel', 'denny-s', 'ihop'
    ];
    
    for (const point of routePoints) {
      const restaurants = await this.searchPlaces({
        latitude: point.lat,
        longitude: point.lng,
        radius: radiusM,
        categories: this.categoryMappings.restaurants,
        limit: 15,
        rvFriendly: true,
        chains: rvFriendlyChains
      });
      
      allRestaurants.push(...restaurants);
    }
    
    // Remove duplicates and sort by distance
    const uniqueRestaurants = this.removeDuplicates(allRestaurants);
    return uniqueRestaurants
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 30);
  }

  async searchBarsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 10000): Promise<FoursquareVenue[]> {
    const allBars: FoursquareVenue[] = [];
    
    for (const point of routePoints) {
      const bars = await this.searchPlaces({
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
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 20);
  }

  async searchAttractionsAlongRoute(routePoints: Array<{lat: number, lng: number}>, radiusM: number = 20000): Promise<FoursquareVenue[]> {
    const allAttractions: FoursquareVenue[] = [];
    
    for (const point of routePoints) {
      const attractions = await this.searchPlaces({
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
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 25);
  }

  private filterRVFriendlyVenues(venues: FoursquareVenue[]): FoursquareVenue[] {
    return venues.filter(venue => {
      // Check for chain restaurants (typically RV-friendly)
      const hasRVFriendlyChain = venue.chains && venue.chains.length > 0;
      
      // Check venue name for RV-friendly indicators
      const name = venue.name.toLowerCase();
      const location = venue.location.formatted_address.toLowerCase();
      const isRVFriendlyName = ['truck', 'travel', 'highway', 'plaza', 'center', 'mall', 'truck stop']
        .some(term => name.includes(term) || location.includes(term));
      
      // Check categories for RV-friendly types
      const hasRVFriendlyCategory = venue.categories.some(cat => {
        const categoryName = cat.name.toLowerCase();
        return ['gas station', 'truck stop', 'rest area', 'shopping center', 'supermarket']
          .some(type => categoryName.includes(type));
      });
      
      // Gas stations and automotive services are typically RV-friendly
      const isAutomotive = venue.categories.some(cat => 
        cat.name.toLowerCase().includes('gas') || 
        cat.name.toLowerCase().includes('fuel') ||
        cat.name.toLowerCase().includes('automotive')
      );
      
      return hasRVFriendlyChain || isRVFriendlyName || hasRVFriendlyCategory || isAutomotive;
    });
  }

  private removeDuplicates(venues: FoursquareVenue[]): FoursquareVenue[] {
    const seen = new Set();
    return venues.filter(venue => {
      const coords = venue.geocodes.main;
      const key = `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)},${venue.name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

export const foursquareService = new FoursquareService();