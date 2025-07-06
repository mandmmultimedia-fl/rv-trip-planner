interface SeatGeekEvent {
  type: string;
  id: number;
  datetime_utc: string;
  datetime_local: string;
  datetime_tbd: boolean;
  date_tbd: boolean;
  time_tbd: boolean;
  conditional: boolean;
  performers: Array<{
    type: string;
    name: string;
    short_name: string;
    url: string;
    id: number;
    image?: string;
    images?: {
      huge?: string;
      large?: string;
      medium?: string;
      small?: string;
    };
    home_venue_id?: number;
    slug: string;
    score: number;
    location?: {
      lat: number;
      lon: number;
    };
    divisions?: Array<{
      taxonomy_id: number;
      short_name?: string;
      display_name: string;
      display_type: string;
      slug?: string;
    }>;
    taxonomies: Array<{
      id: number;
      name: string;
      parent_id?: number;
      document_source?: {
        source_type: string;
        generation_type: string;
      };
      rank: number;
    }>;
    has_upcoming_events: boolean;
    primary: boolean;
  }>;
  venue: {
    state: string;
    name_v2: string;
    postal_code: string;
    name: string;
    links: any[];
    timezone: string;
    url: string;
    score: number;
    location: {
      lat: number;
      lon: number;
    };
    address: string;
    country: string;
    has_upcoming_events: boolean;
    num_upcoming_events: number;
    city: string;
    slug: string;
    extended_address?: string;
    id: number;
    popularity: number;
    access_method?: {
      method: string;
      created_at: string;
      employee_only: boolean;
    };
    metro_code: number;
    capacity: number;
    display_location: string;
  };
  short_title: string;
  datetime_local_date: string;
  datetime_local_time: string;
  title: string;
  url: string;
  created_at: string;
  popularity: number;
  description?: string;
  status: string;
  access_method?: {
    method: string;
    created_at: string;
    employee_only: boolean;
  };
  event_promotion?: any;
  announcements?: any;
  conditional_text?: string;
  is_open: boolean;
  links: any[];
  domain_information?: any;
  enddatetime_utc?: string;
  visible_until_utc: string;
  time_changed: boolean;
  taxonomies: Array<{
    id: number;
    name: string;
    parent_id?: number;
    document_source?: {
      source_type: string;
      generation_type: string;
    };
    rank: number;
  }>;
  general_admission?: boolean;
  themes: any[];
  stats: {
    listing_count?: number;
    average_price?: number;
    lowest_price_good_deals?: number;
    lowest_price?: number;
    highest_price?: number;
    visible_listing_count?: number;
    dq_bucket_counts?: number[];
    median_price?: number;
    lowest_sg_base_price?: number;
    lowest_sg_base_price_good_deals?: number;
  };
  seats?: any;
  announce_date?: string;
  score: number;
  primary_performer?: {
    type: string;
    name: string;
    short_name: string;
    url: string;
    id: number;
    image?: string;
    images?: {
      huge?: string;
      large?: string;
      medium?: string;
      small?: string;
    };
    home_venue_id?: number;
    slug: string;
    score: number;
    location?: {
      lat: number;
      lon: number;
    };
    divisions?: any[];
    taxonomies: any[];
    has_upcoming_events: boolean;
    primary: boolean;
  };
}

interface SeatGeekSearchParams {
  lat?: number;
  lon?: number;
  range?: string; // in miles, e.g., "25mi"
  datetime_gte?: string; // ISO 8601 format
  datetime_lte?: string;
  taxonomies?: string; // comma-separated taxonomy IDs
  venue_city?: string;
  venue_state?: string;
  per_page?: number;
  sort?: 'score.desc' | 'datetime_local.asc' | 'datetime_local.desc';
}

class SeatGeekService {
  private readonly baseUrl = 'https://api.seatgeek.com/2';
  private readonly clientId = process.env.SEATGEEK_CLIENT_ID;

  // SeatGeek taxonomy IDs for different event types
  private readonly taxonomyMappings = {
    // Sports
    mlb: '1000000', // MLB
    nfl: '1010000', // NFL  
    nba: '1020000', // NBA
    nhl: '1030000', // NHL
    mls: '1040000', // MLS
    college_football: '1050000',
    college_basketball: '1060000',
    
    // Music
    concerts: '2000000', // Concert
    country: '2010000', // Country
    rock: '2020000', // Rock
    pop: '2030000', // Pop
    hip_hop: '2040000', // Hip-Hop
    jazz: '2050000', // Jazz
    classical: '2060000', // Classical
    
    // Theater & Comedy
    theater: '3000000', // Theater
    comedy: '3010000', // Comedy
    broadway: '3020000', // Broadway
    
    // Other
    family: '4000000', // Family
    conferences: '5000000' // Conference
  };

  async searchEvents(params: SeatGeekSearchParams): Promise<SeatGeekEvent[]> {
    if (!this.clientId) {
      console.warn('SeatGeek client ID not configured, returning empty results');
      return [];
    }

    try {
      const searchUrl = `${this.baseUrl}/events`;
      const searchParams = new URLSearchParams({
        client_id: this.clientId,
        per_page: (params.per_page || 25).toString(),
        sort: params.sort || 'datetime_local.asc'
      });

      if (params.lat && params.lon) {
        searchParams.append('lat', params.lat.toString());
        searchParams.append('lon', params.lon.toString());
      }
      if (params.range) searchParams.append('range', params.range);
      if (params.datetime_gte) searchParams.append('datetime_gte', params.datetime_gte);
      if (params.datetime_lte) searchParams.append('datetime_lte', params.datetime_lte);
      if (params.taxonomies) searchParams.append('taxonomies.id', params.taxonomies);
      if (params.venue_city) searchParams.append('venue.city', params.venue_city);
      if (params.venue_state) searchParams.append('venue.state', params.venue_state);

      const response = await fetch(`${searchUrl}?${searchParams}`);

      if (!response.ok) {
        console.error('SeatGeek API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      return data.events || [];
    } catch (error) {
      console.error('SeatGeek search error:', error);
      return [];
    }
  }

  async searchEventsForRouteStop(
    city: string, 
    state: string, 
    arrivalDate: string, 
    departureDate: string,
    radiusMiles: number = 25,
    latitude?: number,
    longitude?: number
  ): Promise<{
    sports: SeatGeekEvent[];
    concerts: SeatGeekEvent[];
    all: SeatGeekEvent[];
  }> {
    try {
      // Convert dates to ISO format
      const startDateTime = new Date(arrivalDate).toISOString();
      const endDateTime = new Date(departureDate).toISOString();

      const searchParams: SeatGeekSearchParams = {
        datetime_gte: startDateTime,
        datetime_lte: endDateTime,
        range: `${radiusMiles}mi`,
        per_page: 100,
        sort: 'datetime_local.asc'
      };

      // Use coordinates if available, otherwise use city/state
      if (latitude && longitude) {
        searchParams.lat = latitude;
        searchParams.lon = longitude;
      } else {
        searchParams.venue_city = city;
        searchParams.venue_state = state;
      }

      const allEvents = await this.searchEvents(searchParams);

      // Categorize events by taxonomy
      const sports = allEvents.filter(event => 
        event.taxonomies.some(t => t.id >= 1000000 && t.id < 2000000)
      );

      const concerts = allEvents.filter(event => 
        event.taxonomies.some(t => t.id >= 2000000 && t.id < 3000000)
      );

      return {
        sports: sports.slice(0, 15),
        concerts: concerts.slice(0, 15),
        all: allEvents.slice(0, 30)
      };
    } catch (error) {
      console.error('SeatGeek route events search error:', error);
      return { sports: [], concerts: [], all: [] };
    }
  }

  async searchMajorSportsForRoute(routeStops: Array<{
    city: string;
    state: string;
    arrivalDate: string;
    departureDate: string;
    latitude?: number;
    longitude?: number;
  }>): Promise<{
    [stopIndex: number]: {
      location: string;
      events: SeatGeekEvent[];
      majorLeagues: SeatGeekEvent[];
      priceRange: { min?: number; max?: number; avg?: number };
    };
  }> {
    const results: { [stopIndex: number]: any } = {};

    for (let i = 0; i < routeStops.length; i++) {
      const stop = routeStops[i];
      
      try {
        const events = await this.searchEventsForRouteStop(
          stop.city,
          stop.state,
          stop.arrivalDate,
          stop.departureDate,
          35, // 35-mile radius for sports
          stop.latitude,
          stop.longitude
        );

        // Filter for major league sports (MLB, NFL, NBA, NHL)
        const majorLeagues = events.sports.filter(event => {
          const hasMajorLeagueTaxonomy = event.taxonomies.some(t => 
            [this.taxonomyMappings.mlb, this.taxonomyMappings.nfl, this.taxonomyMappings.nba, this.taxonomyMappings.nhl]
              .map(id => parseInt(id)).includes(t.id)
          );
          
          const hasHighCapacityVenue = event.venue.capacity > 15000;
          const hasGoodScore = event.score > 0.7;
          
          return hasMajorLeagueTaxonomy || (hasHighCapacityVenue && hasGoodScore);
        });

        // Calculate price ranges
        const priceStats = this.calculatePriceStats(events.sports);

        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: events.sports,
          majorLeagues,
          priceRange: priceStats
        };
      } catch (error) {
        console.error(`Error searching SeatGeek events for ${stop.city}, ${stop.state}:`, error);
        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: [],
          majorLeagues: [],
          priceRange: { min: undefined, max: undefined, avg: undefined }
        };
      }
    }

    return results;
  }

  async searchConcertsForRoute(routeStops: Array<{
    city: string;
    state: string;
    arrivalDate: string;
    departureDate: string;
    latitude?: number;
    longitude?: number;
  }>): Promise<{
    [stopIndex: number]: {
      location: string;
      events: SeatGeekEvent[];
      majorVenues: SeatGeekEvent[];
      priceRange: { min?: number; max?: number; avg?: number };
    };
  }> {
    const results: { [stopIndex: number]: any } = {};

    for (let i = 0; i < routeStops.length; i++) {
      const stop = routeStops[i];
      
      try {
        const events = await this.searchEventsForRouteStop(
          stop.city,
          stop.state,
          stop.arrivalDate,
          stop.departureDate,
          45, // 45-mile radius for concerts
          stop.latitude,
          stop.longitude
        );

        // Filter for major venues and popular artists
        const majorVenues = events.concerts.filter(event => {
          const hasLargeVenue = event.venue.capacity > 5000;
          const hasHighPopularity = event.popularity > 0.8;
          const hasGoodScore = event.score > 0.6;
          const hasTickets = event.stats.listing_count && event.stats.listing_count > 10;
          
          return hasLargeVenue || hasHighPopularity || (hasGoodScore && hasTickets);
        });

        // Calculate price ranges
        const priceStats = this.calculatePriceStats(events.concerts);

        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: events.concerts,
          majorVenues,
          priceRange: priceStats
        };
      } catch (error) {
        console.error(`Error searching SeatGeek concerts for ${stop.city}, ${stop.state}:`, error);
        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: [],
          majorVenues: [],
          priceRange: { min: undefined, max: undefined, avg: undefined }
        };
      }
    }

    return results;
  }

  private calculatePriceStats(events: SeatGeekEvent[]): { min?: number; max?: number; avg?: number } {
    const prices = events
      .map(event => event.stats.average_price)
      .filter((price): price is number => price !== undefined && price > 0);

    if (prices.length === 0) {
      return { min: undefined, max: undefined, avg: undefined };
    }

    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length)
    };
  }

  formatEventForDisplay(event: SeatGeekEvent): {
    name: string;
    date: string;
    time: string;
    venue: string;
    city: string;
    priceRange?: string;
    ticketUrl: string;
    category: string;
    imageUrl?: string;
    performers: string[];
  } {
    const localDateTime = new Date(event.datetime_local);
    const primaryTaxonomy = event.taxonomies[0];
    
    return {
      name: event.title,
      date: localDateTime.toLocaleDateString(),
      time: localDateTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      venue: event.venue.name,
      city: `${event.venue.city}, ${event.venue.state}`,
      priceRange: event.stats.lowest_price && event.stats.highest_price 
        ? `$${event.stats.lowest_price} - $${event.stats.highest_price}`
        : event.stats.average_price 
          ? `~$${Math.round(event.stats.average_price)}`
          : undefined,
      ticketUrl: event.url,
      category: primaryTaxonomy?.name || 'Event',
      imageUrl: event.performers[0]?.images?.large || event.performers[0]?.image,
      performers: event.performers.map(p => p.name)
    };
  }
}

export const seatGeekService = new SeatGeekService();