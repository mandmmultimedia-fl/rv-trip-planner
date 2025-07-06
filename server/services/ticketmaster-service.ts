interface TicketmasterEvent {
  name: string;
  type: string;
  id: string;
  test: boolean;
  url: string;
  locale: string;
  images: Array<{
    ratio: string;
    url: string;
    width: number;
    height: number;
    fallback: boolean;
  }>;
  sales: {
    public: {
      startDateTime?: string;
      startTBD: boolean;
      startTBA: boolean;
      endDateTime?: string;
    };
  };
  dates: {
    start: {
      localDate: string;
      localTime?: string;
      dateTime?: string;
      dateTBD: boolean;
      dateTBA: boolean;
      timeTBA: boolean;
      noSpecificTime: boolean;
    };
    end?: {
      localDate?: string;
      localTime?: string;
      dateTime?: string;
    };
    status: {
      code: string;
    };
    timezone?: string;
  };
  classifications: Array<{
    primary: boolean;
    segment: {
      id: string;
      name: string;
    };
    genre: {
      id: string;
      name: string;
    };
    subGenre: {
      id: string;
      name: string;
    };
    type?: {
      id: string;
      name: string;
    };
    subType?: {
      id: string;
      name: string;
    };
  }>;
  promoter?: {
    id: string;
    name: string;
  };
  promoters?: Array<{
    id: string;
    name: string;
  }>;
  info?: string;
  pleaseNote?: string;
  priceRanges?: Array<{
    type: string;
    currency: string;
    min: number;
    max: number;
  }>;
  seatmap?: {
    staticUrl: string;
  };
  accessibility?: {
    ticketLimit?: number;
  };
  ticketLimit?: {
    info: string;
  };
  ageRestrictions?: {
    legalAgeEnforced: boolean;
  };
  _embedded?: {
    venues: Array<{
      name: string;
      type: string;
      id: string;
      test: boolean;
      locale: string;
      images?: Array<{
        ratio: string;
        url: string;
        width: number;
        height: number;
        fallback: boolean;
      }>;
      distance?: number;
      units?: string;
      postalCode?: string;
      timezone?: string;
      city: {
        name: string;
      };
      state: {
        name: string;
        stateCode: string;
      };
      country: {
        name: string;
        countryCode: string;
      };
      address: {
        line1?: string;
        line2?: string;
      };
      location: {
        longitude: string;
        latitude: string;
      };
      markets?: Array<{
        name: string;
        id: string;
      }>;
      dmas?: Array<{
        id: number;
      }>;
      upcomingEvents?: {
        ticketmaster?: number;
        _total: number;
        _filtered: number;
      };
      generalInfo?: {
        generalRule?: string;
        childRule?: string;
      };
      accessibleSeatingDetail?: string;
      parkingDetail?: string;
    }>;
    attractions?: Array<{
      name: string;
      type: string;
      id: string;
      test: boolean;
      locale: string;
      images?: Array<{
        ratio: string;
        url: string;
        width: number;
        height: number;
        fallback: boolean;
      }>;
      classifications: Array<{
        primary: boolean;
        segment: {
          id: string;
          name: string;
        };
        genre: {
          id: string;
          name: string;
        };
        subGenre?: {
          id: string;
          name: string;
        };
        type?: {
          id: string;
          name: string;
        };
        subType?: {
          id: string;
          name: string;
        };
      }>;
      upcomingEvents?: {
        ticketmaster?: number;
        _total: number;
        _filtered: number;
      };
      externalLinks?: {
        youtube?: Array<{ url: string }>;
        twitter?: Array<{ url: string }>;
        itunes?: Array<{ url: string }>;
        lastfm?: Array<{ url: string }>;
        facebook?: Array<{ url: string }>;
        spotify?: Array<{ url: string }>;
        instagram?: Array<{ url: string }>;
        homepage?: Array<{ url: string }>;
      };
    }>;
  };
}

interface EventSearchParams {
  city?: string;
  stateCode?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  radius?: string; // in miles
  unit?: 'miles' | 'km';
  startDateTime?: string; // ISO 8601 format
  endDateTime?: string;
  classificationName?: string[];
  sort?: 'name,asc' | 'name,desc' | 'date,asc' | 'date,desc' | 'relevance,asc' | 'relevance,desc';
  size?: number;
}

class TicketmasterService {
  private readonly baseUrl = 'https://app.ticketmaster.com/discovery/v2';
  private readonly apiKey = process.env.TICKETMASTER_API_KEY;

  // Event classification mappings
  private readonly eventCategories = {
    sports: ['Sports'],
    concerts: ['Music'],
    theater: ['Arts & Theatre'],
    family: ['Family'],
    comedy: ['Comedy'],
    miscellaneous: ['Miscellaneous']
  };

  async searchEvents(params: EventSearchParams): Promise<TicketmasterEvent[]> {
    if (!this.apiKey) {
      console.warn('Ticketmaster API key not configured, returning empty results');
      return [];
    }

    try {
      const searchUrl = `${this.baseUrl}/events.json`;
      const searchParams = new URLSearchParams({
        apikey: this.apiKey,
        size: (params.size || 20).toString(),
        sort: params.sort || 'date,asc',
        unit: params.unit || 'miles'
      });

      if (params.city) searchParams.append('city', params.city);
      if (params.stateCode) searchParams.append('stateCode', params.stateCode);
      if (params.postalCode) searchParams.append('postalCode', params.postalCode);
      if (params.latitude && params.longitude) {
        searchParams.append('latlong', `${params.latitude},${params.longitude}`);
      }
      if (params.radius) searchParams.append('radius', params.radius);
      if (params.startDateTime) searchParams.append('startDateTime', params.startDateTime);
      if (params.endDateTime) searchParams.append('endDateTime', params.endDateTime);
      if (params.classificationName && params.classificationName.length > 0) {
        searchParams.append('classificationName', params.classificationName.join(','));
      }

      const response = await fetch(`${searchUrl}?${searchParams}`);

      if (!response.ok) {
        console.error('Ticketmaster API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      return data._embedded?.events || [];
    } catch (error) {
      console.error('Ticketmaster search error:', error);
      return [];
    }
  }

  async searchEventsForRouteStop(
    city: string, 
    stateCode: string, 
    arrivalDate: string, 
    departureDate: string,
    radiusMiles: number = 25
  ): Promise<{
    sports: TicketmasterEvent[];
    concerts: TicketmasterEvent[];
    all: TicketmasterEvent[];
  }> {
    try {
      // Convert dates to ISO format
      const startDateTime = new Date(arrivalDate).toISOString();
      const endDateTime = new Date(departureDate).toISOString();

      // Search for all events during the stay
      const allEvents = await this.searchEvents({
        city,
        stateCode,
        radius: radiusMiles.toString(),
        startDateTime,
        endDateTime,
        size: 100,
        sort: 'date,asc'
      });

      // Categorize events
      const sports = allEvents.filter(event => 
        event.classifications.some(c => c.segment.name === 'Sports')
      );

      const concerts = allEvents.filter(event => 
        event.classifications.some(c => c.segment.name === 'Music')
      );

      return {
        sports: sports.slice(0, 10),
        concerts: concerts.slice(0, 10),
        all: allEvents.slice(0, 20)
      };
    } catch (error) {
      console.error('Ticketmaster route events search error:', error);
      return { sports: [], concerts: [], all: [] };
    }
  }

  async searchSportsEventsForRoute(routeStops: Array<{
    city: string;
    state: string;
    arrivalDate: string;
    departureDate: string;
    latitude?: number;
    longitude?: number;
  }>): Promise<{
    [stopIndex: number]: {
      location: string;
      events: TicketmasterEvent[];
      majorLeagues: TicketmasterEvent[];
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
          30 // 30-mile radius for sports events
        );

        // Filter for major league sports
        const majorLeagues = events.sports.filter(event => {
          const eventName = event.name.toLowerCase();
          const majorLeagueTeams = [
            // MLB teams
            'cardinals', 'cubs', 'white sox', 'brewers', 'reds', 'pirates', 'tigers', 'indians', 'royals',
            'twins', 'yankees', 'red sox', 'orioles', 'blue jays', 'rays', 'astros', 'angels', 'athletics',
            'mariners', 'rangers', 'braves', 'marlins', 'mets', 'phillies', 'nationals', 'diamondbacks',
            'rockies', 'dodgers', 'padres', 'giants', 'dodgers',
            // NFL teams
            'rams', 'chargers', '49ers', 'raiders', 'seahawks', 'broncos', 'chiefs', 'cowboys', 'texans',
            'colts', 'titans', 'jaguars', 'dolphins', 'jets', 'bills', 'patriots', 'steelers', 'ravens',
            'browns', 'bengals', 'packers', 'bears', 'lions', 'vikings', 'saints', 'falcons', 'panthers',
            'buccaneers', 'eagles', 'giants', 'commanders', 'cardinals',
            // NBA teams
            'lakers', 'clippers', 'warriors', 'kings', 'suns', 'nuggets', 'jazz', 'blazers', 'thunder',
            'mavericks', 'spurs', 'rockets', 'grizzlies', 'pelicans', 'timberwolves', 'bulls', 'cavaliers',
            'pistons', 'pacers', 'bucks', 'hawks', 'hornets', 'heat', 'magic', 'wizards', 'knicks', 'nets',
            'celtics', '76ers', 'raptors',
            // NHL teams
            'ducks', 'coyotes', 'flames', 'oilers', 'kings', 'sharks', 'canucks', 'golden knights', 'avalanche',
            'stars', 'wild', 'blues', 'predators', 'blackhawks', 'red wings', 'blue jackets', 'lightning',
            'panthers', 'hurricanes', 'capitals', 'penguins', 'flyers', 'devils', 'islanders', 'rangers',
            'bruins', 'sabres', 'maple leafs', 'senators', 'canadiens'
          ];

          return majorLeagueTeams.some(team => eventName.includes(team));
        });

        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: events.sports,
          majorLeagues
        };
      } catch (error) {
        console.error(`Error searching events for ${stop.city}, ${stop.state}:`, error);
        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: [],
          majorLeagues: []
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
      events: TicketmasterEvent[];
      majorVenues: TicketmasterEvent[];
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
          40 // 40-mile radius for concerts
        );

        // Filter for major venues and well-known artists
        const majorVenues = events.concerts.filter(event => {
          const venueName = event._embedded?.venues?.[0]?.name?.toLowerCase() || '';
          const artistName = event.name.toLowerCase();
          
          const majorVenueKeywords = [
            'arena', 'stadium', 'amphitheater', 'center', 'hall', 'theater', 'theatre',
            'pavilion', 'dome', 'garden', 'field', 'park', 'coliseum'
          ];

          const hasMajorVenue = majorVenueKeywords.some(keyword => venueName.includes(keyword));
          const hasHighTicketSales = event.sales?.public?.startDateTime; // Has ticket sales info
          
          return hasMajorVenue || hasHighTicketSales;
        });

        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: events.concerts,
          majorVenues
        };
      } catch (error) {
        console.error(`Error searching concerts for ${stop.city}, ${stop.state}:`, error);
        results[i] = {
          location: `${stop.city}, ${stop.state}`,
          events: [],
          majorVenues: []
        };
      }
    }

    return results;
  }

  formatEventForDisplay(event: TicketmasterEvent): {
    name: string;
    date: string;
    time?: string;
    venue: string;
    city: string;
    priceRange?: string;
    ticketUrl: string;
    category: string;
    imageUrl?: string;
  } {
    const venue = event._embedded?.venues?.[0];
    const priceRange = event.priceRanges?.[0];
    const classification = event.classifications[0];
    
    return {
      name: event.name,
      date: event.dates.start.localDate,
      time: event.dates.start.localTime,
      venue: venue?.name || 'TBD',
      city: venue ? `${venue.city.name}, ${venue.state.stateCode}` : 'TBD',
      priceRange: priceRange ? `$${priceRange.min} - $${priceRange.max}` : undefined,
      ticketUrl: event.url,
      category: `${classification.segment.name} - ${classification.genre.name}`,
      imageUrl: event.images?.[0]?.url
    };
  }
}

export const ticketmasterService = new TicketmasterService();