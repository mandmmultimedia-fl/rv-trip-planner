import { apiRequest } from '@/lib/queryClient';

export interface MoodProfile {
  id: string;
  name: string;
  description: string;
  genres: string[];
  energy: number; // 0-100
  valence: number; // 0-100 (positivity)
  acousticness: number; // 0-100
  instrumentalness: number; // 0-100
  tags: string[];
}

export interface MusicPreferences {
  favoriteGenres: string[];
  favoriteArtists: string[];
  dislikedGenres: string[];
  energyLevel: number; // 0-100
  explicitContent: boolean;
  era: string; // '1950s', '1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s', 'all'
  tripMood: string; // 'adventure', 'relaxation', 'discovery', 'nostalgia', 'celebration'
}

export interface RoutePlaylist {
  id: string;
  tripId: number;
  routeSegment: string;
  startLocation: string;
  endLocation: string;
  duration: number; // minutes
  distance: number; // miles
  mood: string;
  tracks: Track[];
  createdAt: string;
  playlistUrl?: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  genre: string;
  energy: number;
  valence: number;
  preview_url?: string;
  external_url?: string;
  reasoning: string; // Why this track was selected
}

export interface ActivitySoundtrack {
  activity: string;
  location: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  duration: number;
  tracks: Track[];
  mood: string;
}

export interface WeatherAdaptivePlaylist {
  weatherCondition: string;
  temperature: number;
  season: string;
  tracks: Track[];
  mood: string;
  description: string;
}

// Pre-defined mood profiles for different RV travel scenarios
export const MOOD_PROFILES: MoodProfile[] = [
  {
    id: 'scenic_drive',
    name: 'Scenic Drive',
    description: 'Perfect for beautiful landscapes and winding roads',
    genres: ['folk', 'indie', 'acoustic', 'americana'],
    energy: 60,
    valence: 75,
    acousticness: 70,
    instrumentalness: 30,
    tags: ['peaceful', 'scenic', 'reflective']
  },
  {
    id: 'highway_cruising',
    name: 'Highway Cruising',
    description: 'High-energy music for long stretches of highway',
    genres: ['rock', 'country', 'pop', 'classic-rock'],
    energy: 80,
    valence: 80,
    acousticness: 30,
    instrumentalness: 20,
    tags: ['energetic', 'upbeat', 'driving']
  },
  {
    id: 'mountain_adventure',
    name: 'Mountain Adventure',
    description: 'Epic music for mountain roads and challenging terrain',
    genres: ['epic', 'orchestral', 'rock', 'progressive'],
    energy: 85,
    valence: 70,
    acousticness: 20,
    instrumentalness: 40,
    tags: ['epic', 'powerful', 'adventurous']
  },
  {
    id: 'desert_journey',
    name: 'Desert Journey',
    description: 'Atmospheric music for desert landscapes',
    genres: ['ambient', 'western', 'americana', 'psychedelic'],
    energy: 50,
    valence: 60,
    acousticness: 60,
    instrumentalness: 50,
    tags: ['atmospheric', 'spacious', 'mystical']
  },
  {
    id: 'coastal_relaxation',
    name: 'Coastal Relaxation',
    description: 'Chill vibes for coastal drives and beach camping',
    genres: ['reggae', 'surf-rock', 'tropical', 'chill'],
    energy: 55,
    valence: 85,
    acousticness: 50,
    instrumentalness: 25,
    tags: ['relaxed', 'tropical', 'carefree']
  },
  {
    id: 'city_exploration',
    name: 'City Exploration',
    description: 'Urban beats for exploring cities and towns',
    genres: ['hip-hop', 'electronic', 'funk', 'jazz'],
    energy: 75,
    valence: 70,
    acousticness: 25,
    instrumentalness: 30,
    tags: ['urban', 'groovy', 'sophisticated']
  },
  {
    id: 'campfire_evening',
    name: 'Campfire Evening',
    description: 'Acoustic and folk music for evening relaxation',
    genres: ['folk', 'acoustic', 'singer-songwriter', 'blues'],
    energy: 40,
    valence: 70,
    acousticness: 85,
    instrumentalness: 20,
    tags: ['intimate', 'acoustic', 'storytelling']
  },
  {
    id: 'sunrise_departure',
    name: 'Sunrise Departure',
    description: 'Uplifting music for early morning departures',
    genres: ['indie-pop', 'folk-pop', 'acoustic', 'ambient'],
    energy: 65,
    valence: 80,
    acousticness: 60,
    instrumentalness: 30,
    tags: ['uplifting', 'hopeful', 'fresh']
  }
];

class SoundtrackService {
  // Generate route-specific playlist
  async generateRoutePlaylist(
    tripId: number,
    routeSegment: {
      startLocation: string;
      endLocation: string;
      duration: number;
      distance: number;
      scenery: string[];
      timeOfDay: string;
    },
    preferences: MusicPreferences
  ): Promise<RoutePlaylist> {
    try {
      const response = await apiRequest(`/api/soundtrack/route`, {
        method: 'POST',
        body: {
          tripId,
          routeSegment,
          preferences
        }
      });
      
      return response;
    } catch (error) {
      console.error('Failed to generate route playlist:', error);
      throw new Error('Unable to generate route playlist');
    }
  }

  // Generate activity-based soundtrack
  async generateActivitySoundtrack(
    activity: string,
    location: string,
    timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night',
    duration: number,
    preferences: MusicPreferences
  ): Promise<ActivitySoundtrack> {
    try {
      const response = await apiRequest(`/api/soundtrack/activity`, {
        method: 'POST',
        body: {
          activity,
          location,
          timeOfDay,
          duration,
          preferences
        }
      });
      
      return response;
    } catch (error) {
      console.error('Failed to generate activity soundtrack:', error);
      throw new Error('Unable to generate activity soundtrack');
    }
  }

  // Generate weather-adaptive playlist
  async generateWeatherPlaylist(
    weatherCondition: string,
    temperature: number,
    season: string,
    preferences: MusicPreferences
  ): Promise<WeatherAdaptivePlaylist> {
    try {
      const response = await apiRequest(`/api/soundtrack/weather`, {
        method: 'POST',
        body: {
          weatherCondition,
          temperature,
          season,
          preferences
        }
      });
      
      return response;
    } catch (error) {
      console.error('Failed to generate weather playlist:', error);
      throw new Error('Unable to generate weather playlist');
    }
  }

  // Get personalized mood profile based on preferences
  getMoodProfile(preferences: MusicPreferences, scenery: string[]): MoodProfile {
    // Analyze scenery and preferences to suggest best mood profile
    const sceneryKeywords = scenery.join(' ').toLowerCase();
    
    if (sceneryKeywords.includes('mountain') || sceneryKeywords.includes('peak')) {
      return MOOD_PROFILES.find(p => p.id === 'mountain_adventure') || MOOD_PROFILES[0];
    }
    
    if (sceneryKeywords.includes('desert') || sceneryKeywords.includes('canyon')) {
      return MOOD_PROFILES.find(p => p.id === 'desert_journey') || MOOD_PROFILES[0];
    }
    
    if (sceneryKeywords.includes('coast') || sceneryKeywords.includes('beach') || sceneryKeywords.includes('ocean')) {
      return MOOD_PROFILES.find(p => p.id === 'coastal_relaxation') || MOOD_PROFILES[0];
    }
    
    if (sceneryKeywords.includes('highway') || sceneryKeywords.includes('interstate')) {
      return MOOD_PROFILES.find(p => p.id === 'highway_cruising') || MOOD_PROFILES[0];
    }
    
    if (sceneryKeywords.includes('city') || sceneryKeywords.includes('urban')) {
      return MOOD_PROFILES.find(p => p.id === 'city_exploration') || MOOD_PROFILES[0];
    }
    
    // Default to scenic drive for general routes
    return MOOD_PROFILES.find(p => p.id === 'scenic_drive') || MOOD_PROFILES[0];
  }

  // Save user preferences
  async savePreferences(tripId: number, preferences: MusicPreferences): Promise<void> {
    try {
      await apiRequest(`/api/soundtrack/preferences/${tripId}`, {
        method: 'PUT',
        body: preferences
      });
    } catch (error) {
      console.error('Failed to save music preferences:', error);
      throw new Error('Unable to save music preferences');
    }
  }

  // Load user preferences
  async loadPreferences(tripId: number): Promise<MusicPreferences | null> {
    try {
      const response = await apiRequest(`/api/soundtrack/preferences/${tripId}`);
      return response;
    } catch (error) {
      console.error('Failed to load music preferences:', error);
      return null;
    }
  }

  // Get all playlists for a trip
  async getTripPlaylists(tripId: number): Promise<RoutePlaylist[]> {
    try {
      const response = await apiRequest(`/api/soundtrack/playlists/${tripId}`);
      return response;
    } catch (error) {
      console.error('Failed to load trip playlists:', error);
      return [];
    }
  }

  // Delete a playlist
  async deletePlaylist(playlistId: string): Promise<void> {
    try {
      await apiRequest(`/api/soundtrack/playlists/${playlistId}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error('Failed to delete playlist:', error);
      throw new Error('Unable to delete playlist');
    }
  }

  // Export playlist to external service (Spotify, Apple Music, etc.)
  async exportPlaylist(playlistId: string, service: 'spotify' | 'apple' | 'youtube'): Promise<string> {
    try {
      const response = await apiRequest(`/api/soundtrack/export/${playlistId}`, {
        method: 'POST',
        body: { service }
      });
      
      return response.exportUrl;
    } catch (error) {
      console.error('Failed to export playlist:', error);
      throw new Error('Unable to export playlist');
    }
  }

  // Get recommended genres based on location and time
  getRecommendedGenres(location: string, timeOfDay: string, season: string): string[] {
    const recommendations: string[] = [];
    
    // Location-based recommendations
    if (location.toLowerCase().includes('beach') || location.toLowerCase().includes('coast')) {
      recommendations.push('reggae', 'surf-rock', 'tropical-house');
    }
    
    if (location.toLowerCase().includes('mountain') || location.toLowerCase().includes('forest')) {
      recommendations.push('folk', 'bluegrass', 'indie-folk');
    }
    
    if (location.toLowerCase().includes('city') || location.toLowerCase().includes('urban')) {
      recommendations.push('jazz', 'hip-hop', 'electronic');
    }
    
    if (location.toLowerCase().includes('desert')) {
      recommendations.push('americana', 'western', 'psychedelic');
    }
    
    // Time-based recommendations
    if (timeOfDay === 'morning') {
      recommendations.push('indie-pop', 'acoustic', 'coffee-shop');
    }
    
    if (timeOfDay === 'evening') {
      recommendations.push('chill', 'ambient', 'singer-songwriter');
    }
    
    // Season-based recommendations
    if (season === 'summer') {
      recommendations.push('pop', 'reggae', 'feel-good');
    }
    
    if (season === 'winter') {
      recommendations.push('indie', 'alternative', 'cozy');
    }
    
    return [...new Set(recommendations)]; // Remove duplicates
  }

  // Calculate playlist duration based on route info
  calculatePlaylistDuration(routeDuration: number, bufferPercentage: number = 20): number {
    return Math.round(routeDuration * (1 + bufferPercentage / 100));
  }

  // Generate local file playlist (for offline use)
  generateOfflinePlaylist(tracks: Track[]): string {
    const m3uContent = tracks.map(track => 
      `#EXTINF:${track.duration},${track.artist} - ${track.title}\n${track.external_url || ''}`
    ).join('\n');
    
    return `#EXTM3U\n${m3uContent}`;
  }
}

export const soundtrackService = new SoundtrackService();