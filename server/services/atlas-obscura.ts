import { atlasobscura } from 'atlas-obscura-api';

export interface AtlasObscuraPlace {
  id: string;
  name: string;
  location: string;
  description: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  image?: string;
  url?: string;
  type: 'unusual' | 'food' | 'historical' | 'natural';
  rvFriendly: boolean;
  rating?: number;
  distance?: number;
}

export interface AtlasObscuraSearchParams {
  lat: number;
  lng: number;
  radius?: number; // in miles
  limit?: number;
  includeFood?: boolean;
  rvAccessible?: boolean;
}

export class AtlasObscuraService {
  private readonly maxRadius = 50; // miles
  private readonly defaultLimit = 20;

  /**
   * Search for Atlas Obscura places near coordinates
   */
  async searchNearLocation(params: AtlasObscuraSearchParams): Promise<AtlasObscuraPlace[]> {
    try {
      const { lat, lng, radius = 25, limit = this.defaultLimit, includeFood = true, rvAccessible = true } = params;
      
      console.log(`🗺️ Searching Atlas Obscura near ${lat}, ${lng} within ${radius} miles...`);
      
      // Get all places (the API doesn't support geographic filtering directly)
      const allPlaces = await atlasobscura.placesAll();
      
      if (!allPlaces || !Array.isArray(allPlaces)) {
        console.log('⚠️ No places returned from Atlas Obscura API');
        return [];
      }

      // Filter places by distance and RV accessibility
      const nearbyPlaces = this.filterPlacesByDistance(allPlaces, lat, lng, radius)
        .filter(place => !rvAccessible || this.isRVAccessible(place))
        .slice(0, limit);

      console.log(`✅ Found ${nearbyPlaces.length} Atlas Obscura places within ${radius} miles`);
      
      // Get food places if requested
      let foodPlaces: any[] = [];
      if (includeFood) {
        try {
          foodPlaces = await this.searchFoodPlaces(lat, lng, radius);
        } catch (error) {
          console.log('⚠️ Could not fetch food places:', error);
        }
      }

      // Combine and format results
      const formattedPlaces = [
        ...nearbyPlaces.map(place => this.formatPlace(place, 'unusual')),
        ...foodPlaces.map(place => this.formatPlace(place, 'food'))
      ];

      // Sort by distance and return
      return this.sortByDistance(formattedPlaces, lat, lng);

    } catch (error) {
      console.error('❌ Atlas Obscura API error:', error);
      return [];
    }
  }

  /**
   * Search for places along a route
   */
  async searchAlongRoute(
    startLat: number, 
    startLng: number, 
    endLat: number, 
    endLng: number, 
    corridorWidth: number = 25
  ): Promise<AtlasObscuraPlace[]> {
    try {
      console.log(`🛣️ Searching Atlas Obscura along route from ${startLat},${startLng} to ${endLat},${endLng}`);
      
      // Calculate midpoint and search radius
      const midLat = (startLat + endLat) / 2;
      const midLng = (startLng + endLng) / 2;
      const routeDistance = this.calculateDistance(startLat, startLng, endLat, endLng);
      const searchRadius = Math.min(routeDistance / 2 + corridorWidth, this.maxRadius);

      const places = await this.searchNearLocation({
        lat: midLat,
        lng: midLng,
        radius: searchRadius,
        limit: 15,
        includeFood: true,
        rvAccessible: true
      });

      // Filter places that are actually along the route corridor
      return places.filter(place => 
        this.isPlaceAlongRoute(place, startLat, startLng, endLat, endLng, corridorWidth)
      );

    } catch (error) {
      console.error('❌ Route search error:', error);
      return [];
    }
  }

  /**
   * Get places by specific region/state for your trip destinations
   */
  async getPlacesByRegion(states: string[]): Promise<AtlasObscuraPlace[]> {
    try {
      const allPlaces = await atlasobscura.placesAll();
      
      if (!allPlaces || !Array.isArray(allPlaces)) {
        return [];
      }

      // Filter places by state/region
      const filteredPlaces = allPlaces.filter(place => {
        if (!place.location) return false;
        return states.some(state => 
          place.location.toLowerCase().includes(state.toLowerCase())
        );
      });

      console.log(`📍 Found ${filteredPlaces.length} Atlas Obscura places in ${states.join(', ')}`);
      
      return filteredPlaces
        .filter(place => this.isRVAccessible(place))
        .map(place => this.formatPlace(place, this.determineType(place)))
        .slice(0, 50);

    } catch (error) {
      console.error('❌ Regional search error:', error);
      return [];
    }
  }

  private async searchFoodPlaces(lat: number, lng: number, radius: number): Promise<any[]> {
    try {
      // Try to get food places (Gastro Obscura)
      const foodPlaces = await atlasobscura.gastroAll?.() || [];
      return this.filterPlacesByDistance(foodPlaces, lat, lng, radius);
    } catch (error) {
      console.log('⚠️ Food places not available');
      return [];
    }
  }

  private filterPlacesByDistance(places: any[], lat: number, lng: number, maxDistance: number): any[] {
    return places.filter(place => {
      if (!place.coordinates || !Array.isArray(place.coordinates) || place.coordinates.length < 2) {
        return false;
      }
      
      const [placeLat, placeLng] = place.coordinates;
      const distance = this.calculateDistance(lat, lng, placeLat, placeLng);
      return distance <= maxDistance;
    });
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private isPlaceAlongRoute(
    place: AtlasObscuraPlace, 
    startLat: number, 
    startLng: number, 
    endLat: number, 
    endLng: number, 
    corridorWidth: number
  ): boolean {
    // Calculate perpendicular distance from place to route line
    const A = endLat - startLat;
    const B = startLng - endLng;
    const C = endLng * startLat - startLng * endLat;
    
    const distance = Math.abs(A * place.coordinates.lng + B * place.coordinates.lat + C) / 
                    Math.sqrt(A * A + B * B);
    
    return distance <= (corridorWidth / 69); // Convert miles to degrees (approximate)
  }

  private isRVAccessible(place: any): boolean {
    if (!place.description && !place.name) return true; // Default to accessible
    
    const text = `${place.name || ''} ${place.description || ''}`.toLowerCase();
    
    // Exclude places likely inaccessible to RVs
    const excludeKeywords = [
      'underground', 'cave', 'subway', 'elevator', 'stairs', 'hike', 'hiking',
      'narrow', 'steep', 'climbing', 'rooftop', 'basement', 'tunnel'
    ];
    
    return !excludeKeywords.some(keyword => text.includes(keyword));
  }

  private formatPlace(place: any, type: AtlasObscuraPlace['type']): AtlasObscuraPlace {
    const [lat, lng] = place.coordinates || [0, 0];
    
    return {
      id: place.id || `atlas_${Date.now()}_${Math.random()}`,
      name: place.name || 'Unknown Place',
      location: place.location || '',
      description: place.description || place.subtitle || '',
      coordinates: { lat, lng },
      image: place.img || place.image,
      url: place.path ? `https://www.atlasobscura.com${place.path}` : undefined,
      type,
      rvFriendly: this.isRVAccessible(place),
      rating: place.rating || undefined
    };
  }

  private determineType(place: any): AtlasObscuraPlace['type'] {
    const text = `${place.name || ''} ${place.description || ''}`.toLowerCase();
    
    if (text.includes('food') || text.includes('restaurant') || text.includes('bar')) {
      return 'food';
    }
    if (text.includes('historic') || text.includes('museum') || text.includes('monument')) {
      return 'historical';
    }
    if (text.includes('park') || text.includes('natural') || text.includes('spring')) {
      return 'natural';
    }
    return 'unusual';
  }

  private sortByDistance(places: AtlasObscuraPlace[], lat: number, lng: number): AtlasObscuraPlace[] {
    return places.map(place => ({
      ...place,
      distance: this.calculateDistance(lat, lng, place.coordinates.lat, place.coordinates.lng)
    })).sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }
}

export const atlasObscuraService = new AtlasObscuraService();