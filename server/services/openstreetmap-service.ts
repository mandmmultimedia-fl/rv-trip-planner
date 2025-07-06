interface OSMPlace {
  type: string;
  id: number;
  lat: number;
  lon: number;
  tags: {
    name?: string;
    amenity?: string;
    tourism?: string;
    leisure?: string;
    shop?: string;
    cuisine?: string;
    opening_hours?: string;
    phone?: string;
    website?: string;
    addr_street?: string;
    addr_city?: string;
    addr_state?: string;
    addr_postcode?: string;
    wheelchair?: string;
    parking?: string;
    capacity?: string;
    description?: string;
  };
}

interface OSMSearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // meters
  amenityTypes?: string[];
  rvFriendly?: boolean;
}

class OpenStreetMapService {
  private readonly overpassUrl = 'https://overpass-api.de/api/interpreter';

  async searchPlaces(params: OSMSearchParams): Promise<OSMPlace[]> {
    try {
      const { 
        latitude, 
        longitude, 
        radius = 10000, 
        amenityTypes = ['restaurant', 'cafe', 'attraction', 'museum'],
        rvFriendly = false
      } = params;

      // Build Overpass QL query
      const amenityQuery = amenityTypes.map(type => {
        if (['restaurant', 'cafe', 'fast_food', 'pub', 'bar'].includes(type)) {
          return `node["amenity"="${type}"]`;
        } else if (['attraction', 'museum', 'zoo', 'theme_park'].includes(type)) {
          return `node["tourism"="${type}"]`;
        } else if (['park', 'playground'].includes(type)) {
          return `node["leisure"="${type}"]`;
        } else {
          return `node["amenity"="${type}"]`;
        }
      }).join(';\n  ');

      const query = `
        [out:json][timeout:25];
        (
          ${amenityQuery};
        );
        out geom;
      `;

      const response = await fetch(this.overpassUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`
      });

      if (!response.ok) {
        console.error('OpenStreetMap API error:', response.status);
        return [];
      }

      const data = await response.json();
      let places = data.elements || [];

      // Filter by distance
      places = places.filter((place: OSMPlace) => {
        const distance = this.calculateDistance(latitude, longitude, place.lat, place.lon);
        return distance <= radius / 1000; // Convert meters to km
      });

      // Add distance property
      places = places.map((place: OSMPlace) => ({
        ...place,
        distance: this.calculateDistance(latitude, longitude, place.lat, place.lon)
      }));

      // Apply RV-friendly filtering if requested
      if (rvFriendly) {
        places = this.filterRVFriendlyPlaces(places);
      }

      return places.sort((a: any, b: any) => a.distance - b.distance);
    } catch (error) {
      console.error('OpenStreetMap search error:', error);
      return [];
    }
  }

  async searchRestaurants(latitude: number, longitude: number, radius: number = 10000): Promise<OSMPlace[]> {
    return this.searchPlaces({
      latitude,
      longitude,
      radius,
      amenityTypes: ['restaurant', 'cafe', 'fast_food', 'pub', 'bar'],
      rvFriendly: true
    });
  }

  async searchAttractions(latitude: number, longitude: number, radius: number = 25000): Promise<OSMPlace[]> {
    return this.searchPlaces({
      latitude,
      longitude,
      radius,
      amenityTypes: ['attraction', 'museum', 'zoo', 'theme_park', 'park'],
      rvFriendly: true
    });
  }

  async searchAmusementParks(latitude: number, longitude: number, radius: number = 50000): Promise<OSMPlace[]> {
    try {
      const query = `
        [out:json][timeout:25];
        (
          node["tourism"="theme_park"](around:${radius},${latitude},${longitude});
          way["tourism"="theme_park"](around:${radius},${latitude},${longitude});
          node["leisure"="amusement_arcade"](around:${radius},${latitude},${longitude});
          node["amenity"="amusement_park"](around:${radius},${latitude},${longitude});
        );
        out center geom;
      `;

      const response = await fetch(this.overpassUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`
      });

      if (!response.ok) {
        console.error('OpenStreetMap amusement parks API error:', response.status);
        return [];
      }

      const data = await response.json();
      let places = data.elements || [];

      // Process ways (areas) to get center points
      places = places.map((place: any) => {
        if (place.type === 'way' && place.center) {
          return {
            ...place,
            lat: place.center.lat,
            lon: place.center.lon
          };
        }
        return place;
      });

      // Add distance and filter
      places = places
        .map((place: OSMPlace) => ({
          ...place,
          distance: this.calculateDistance(latitude, longitude, place.lat, place.lon)
        }))
        .filter((place: any) => place.distance <= radius / 1000)
        .sort((a: any, b: any) => a.distance - b.distance);

      return places;
    } catch (error) {
      console.error('OpenStreetMap amusement parks search error:', error);
      return [];
    }
  }

  async searchAlongRoute(routePoints: Array<{lat: number, lng: number}>, amenityType: string): Promise<OSMPlace[]> {
    const allPlaces: OSMPlace[] = [];
    
    const amenityMap: { [key: string]: string[] } = {
      'restaurants': ['restaurant', 'cafe', 'fast_food'],
      'attractions': ['attraction', 'museum', 'zoo', 'theme_park'],
      'bars': ['pub', 'bar'],
      'parks': ['park', 'playground'],
      'shopping': ['supermarket', 'shopping_mall']
    };

    const amenityTypes = amenityMap[amenityType] || [amenityType];

    for (const point of routePoints) {
      const places = await this.searchPlaces({
        latitude: point.lat,
        longitude: point.lng,
        radius: amenityType === 'attractions' ? 25000 : 10000,
        amenityTypes,
        rvFriendly: true
      });
      
      allPlaces.push(...places);
    }
    
    // Remove duplicates
    const uniquePlaces = this.removeDuplicates(allPlaces);
    return uniquePlaces.slice(0, 50);
  }

  private filterRVFriendlyPlaces(places: OSMPlace[]): OSMPlace[] {
    return places.filter(place => {
      const tags = place.tags;
      
      // Check for explicit RV-friendly indicators
      const hasLargeParking = tags.parking === 'yes' || 
        tags.capacity && parseInt(tags.capacity) > 20;
      
      const isAccessible = tags.wheelchair === 'yes';
      
      // Check for chain restaurants that typically accommodate RVs
      const name = tags.name?.toLowerCase() || '';
      const isChain = ['mcdonald', 'burger', 'subway', 'taco', 'pizza', 'kfc', 'wendy', 'cracker barrel']
        .some(chain => name.includes(chain));
      
      // Gas stations and truck stops are usually RV-friendly
      const isGasStation = tags.amenity === 'fuel';
      
      // Large amenities typically have space for RVs
      const isLargeAmenity = ['supermarket', 'shopping_mall', 'department_store']
        .includes(tags.shop || tags.amenity || '');
      
      // Tourist attractions often accommodate RVs
      const isTouristAttraction = ['attraction', 'museum', 'zoo', 'theme_park']
        .includes(tags.tourism || '');
      
      return hasLargeParking || isAccessible || isChain || isGasStation || isLargeAmenity || isTouristAttraction;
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

  private removeDuplicates(places: OSMPlace[]): OSMPlace[] {
    const seen = new Set();
    return places.filter(place => {
      const key = `${place.lat.toFixed(4)},${place.lon.toFixed(4)},${place.tags.name || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}

export const openStreetMapService = new OpenStreetMapService();