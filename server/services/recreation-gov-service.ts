// Recreation.gov API Integration
// FREE government API for federal recreation sites

interface RecreationSite {
  id: string;
  name: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
    city: string;
    state: string;
  };
  contact: {
    phone: string;
    email: string;
    website: string;
  };
  amenities: {
    rvAllowed: boolean;
    maxRVLength: number;
    hookups: string[];
    dumpStation: boolean;
    showers: boolean;
    restrooms: boolean;
    drinkingWater: boolean;
    firewood: boolean;
    picnicTables: boolean;
    wifi: boolean;
  };
  activities: string[];
  reservable: boolean;
  operatingHours: string;
  fees: {
    standard: number;
    senior: number;
    access: number;
  };
  imageUrl?: string;
}

interface RecreationAvailability {
  siteId: string;
  siteName: string;
  available: boolean;
  availableDates: string[];
  unavailableDates: string[];
  reservationUrl?: string;
}

class RecreationGovService {
  private readonly BASE_URL = 'https://ridb.recreation.gov/api/v1';
  private readonly API_KEY = process.env.RECREATION_GOV_API_KEY || 'your-api-key-here';

  async searchCampgrounds(
    latitude: number,
    longitude: number,
    radius: number = 25,
    rvFriendly: boolean = true
  ): Promise<RecreationSite[]> {
    try {
      const params = new URLSearchParams({
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        radius: radius.toString(),
        activity: 'CAMPING',
        limit: '50'
      });

      const response = await fetch(`${this.BASE_URL}/facilities?${params}`, {
        headers: {
          'apikey': this.API_KEY,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Recreation.gov API error: ${response.status}`);
      }

      const data = await response.json();
      const facilities = data.RECDATA || [];

      const sites = await Promise.all(
        facilities.map(async (facility: any) => {
          try {
            const detailResponse = await fetch(`${this.BASE_URL}/facilities/${facility.FacilityID}`, {
              headers: {
                'apikey': this.API_KEY,
                'Accept': 'application/json'
              }
            });

            const detailData = await detailResponse.json();
            const detail = detailData.RECDATA[0];

            // Get amenities
            const amenitiesResponse = await fetch(`${this.BASE_URL}/facilities/${facility.FacilityID}/attributes`, {
              headers: {
                'apikey': this.API_KEY,
                'Accept': 'application/json'
              }
            });

            const amenitiesData = await amenitiesResponse.json();
            const attributes = amenitiesData.RECDATA || [];

            return this.mapFacilityToSite(detail, attributes);
          } catch (error) {
            console.error(`Error fetching details for facility ${facility.FacilityID}:`, error);
            return this.mapFacilityToSite(facility, []);
          }
        })
      );

      // Filter for RV-friendly sites if requested
      if (rvFriendly) {
        return sites.filter(site => 
          site.amenities.rvAllowed && 
          site.amenities.maxRVLength >= 20
        );
      }

      return sites;
    } catch (error) {
      console.error('Recreation.gov search error:', error);
      return this.getFallbackCampgrounds(latitude, longitude);
    }
  }

  async getCampgroundAvailability(
    facilityId: string,
    startDate: string,
    endDate: string
  ): Promise<RecreationAvailability[]> {
    try {
      const params = new URLSearchParams({
        start_date: startDate,
        end_date: endDate
      });

      const response = await fetch(`${this.BASE_URL}/facilities/${facilityId}/campsites?${params}`, {
        headers: {
          'apikey': this.API_KEY,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Recreation.gov availability error: ${response.status}`);
      }

      const data = await response.json();
      const campsites = data.RECDATA || [];

      return campsites.map((campsite: any) => ({
        siteId: campsite.CampsiteID,
        siteName: campsite.CampsiteName,
        available: campsite.CampsiteAccessible === 'Y',
        availableDates: this.parseAvailableDates(campsite.AVAILABILITIES),
        unavailableDates: [],
        reservationUrl: `https://www.recreation.gov/camping/campsites/${campsite.CampsiteID}`
      }));
    } catch (error) {
      console.error('Recreation.gov availability error:', error);
      return [];
    }
  }

  async getNearbyActivities(latitude: number, longitude: number, radius: number = 25): Promise<any[]> {
    try {
      const params = new URLSearchParams({
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        radius: radius.toString(),
        activity: 'HIKING,FISHING,BOATING,WILDLIFE VIEWING',
        limit: '25'
      });

      const response = await fetch(`${this.BASE_URL}/recareas?${params}`, {
        headers: {
          'apikey': this.API_KEY,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Recreation.gov activities error: ${response.status}`);
      }

      const data = await response.json();
      return data.RECDATA || [];
    } catch (error) {
      console.error('Recreation.gov activities error:', error);
      return [];
    }
  }

  private mapFacilityToSite(facility: any, attributes: any[]): RecreationSite {
    const getAttributeValue = (name: string) => {
      const attr = attributes.find(a => a.AttributeName?.includes(name));
      return attr?.AttributeValue || '';
    };

    const rvLength = this.parseRVLength(getAttributeValue('RV'));
    const hookups = this.parseHookups(attributes);

    return {
      id: facility.FacilityID,
      name: facility.FacilityName,
      description: facility.FacilityDescription || '',
      location: {
        latitude: parseFloat(facility.FacilityLatitude) || 0,
        longitude: parseFloat(facility.FacilityLongitude) || 0,
        address: facility.FacilityStreetAddress1 || '',
        city: facility.AddressCity || '',
        state: facility.AddressStateCode || ''
      },
      contact: {
        phone: facility.FacilityPhone || '',
        email: facility.FacilityEmail || '',
        website: facility.FacilityMapURL || ''
      },
      amenities: {
        rvAllowed: rvLength > 0,
        maxRVLength: rvLength,
        hookups,
        dumpStation: getAttributeValue('Dump Station').toLowerCase().includes('yes'),
        showers: getAttributeValue('Shower').toLowerCase().includes('yes'),
        restrooms: getAttributeValue('Restroom').toLowerCase().includes('yes'),
        drinkingWater: getAttributeValue('Drinking Water').toLowerCase().includes('yes'),
        firewood: getAttributeValue('Firewood').toLowerCase().includes('yes'),
        picnicTables: getAttributeValue('Picnic Table').toLowerCase().includes('yes'),
        wifi: getAttributeValue('WiFi').toLowerCase().includes('yes')
      },
      activities: this.parseActivities(facility.ACTIVITY || []),
      reservable: facility.Reservable === 'Y',
      operatingHours: facility.FacilityOperatingHours || 'Check with facility',
      fees: {
        standard: this.parseFee(getAttributeValue('Fee')),
        senior: this.parseFee(getAttributeValue('Senior Fee')),
        access: this.parseFee(getAttributeValue('Access Fee'))
      },
      imageUrl: facility.MEDIA?.[0]?.URL
    };
  }

  private parseRVLength(rvInfo: string): number {
    if (!rvInfo) return 0;
    const match = rvInfo.match(/(\d+)/);
    return match ? parseInt(match[1]) : 30; // Default to 30ft if RV allowed but no length specified
  }

  private parseHookups(attributes: any[]): string[] {
    const hookups = [];
    const electricAttr = attributes.find(a => a.AttributeName?.includes('Electric'));
    const waterAttr = attributes.find(a => a.AttributeName?.includes('Water'));
    const sewerAttr = attributes.find(a => a.AttributeName?.includes('Sewer'));

    if (electricAttr?.AttributeValue?.toLowerCase().includes('yes')) hookups.push('electric');
    if (waterAttr?.AttributeValue?.toLowerCase().includes('yes')) hookups.push('water');
    if (sewerAttr?.AttributeValue?.toLowerCase().includes('yes')) hookups.push('sewer');

    return hookups;
  }

  private parseActivities(activities: any[]): string[] {
    return activities.map((activity: any) => activity.ActivityName).filter(Boolean);
  }

  private parseFee(feeStr: string): number {
    if (!feeStr) return 0;
    const match = feeStr.match(/\$?(\d+(?:\.\d{2})?)/);
    return match ? parseFloat(match[1]) : 0;
  }

  private parseAvailableDates(availabilities: any): string[] {
    if (!availabilities) return [];
    return Object.keys(availabilities).filter(date => availabilities[date] === 'Available');
  }

  private getFallbackCampgrounds(latitude: number, longitude: number): RecreationSite[] {
    // Return sample federal campgrounds as fallback
    return [
      {
        id: 'fallback_1',
        name: 'Federal Campground Near You',
        description: 'Recreation.gov API unavailable - showing sample federal campground',
        location: {
          latitude,
          longitude,
          address: 'National Forest Service Road',
          city: 'Example City',
          state: 'ST'
        },
        contact: {
          phone: '(555) 123-4567',
          email: 'info@fs.usda.gov',
          website: 'https://www.recreation.gov'
        },
        amenities: {
          rvAllowed: true,
          maxRVLength: 40,
          hookups: ['electric', 'water'],
          dumpStation: true,
          showers: true,
          restrooms: true,
          drinkingWater: true,
          firewood: true,
          picnicTables: true,
          wifi: false
        },
        activities: ['Hiking', 'Fishing', 'Wildlife Viewing'],
        reservable: true,
        operatingHours: 'Dawn to Dusk',
        fees: {
          standard: 25,
          senior: 12.50,
          access: 0
        }
      }
    ];
  }
}

export const recreationGovService = new RecreationGovService();
export type { RecreationSite, RecreationAvailability };