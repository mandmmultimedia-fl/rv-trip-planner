import OpenAI from 'openai';
import type { 
  MusicPreferences, 
  RoutePlaylist, 
  Track, 
  ActivitySoundtrack, 
  WeatherAdaptivePlaylist,
  MoodProfile 
} from '../../client/src/services/soundtrack-service';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Music database with curated tracks for different scenarios
const MUSIC_DATABASE = {
  genres: {
    'scenic_drive': [
      { artist: 'Fleet Foxes', title: 'White Winter Hymnal', album: 'Fleet Foxes', genre: 'indie-folk', energy: 65, valence: 75, duration: 163 },
      { artist: 'Iron & Wine', title: 'Boy with a Coin', album: 'The Shepherd\'s Dog', genre: 'folk', energy: 60, valence: 70, duration: 240 },
      { artist: 'The Head and the Heart', title: 'Rivers and Roads', album: 'The Head and the Heart', genre: 'indie-folk', energy: 55, valence: 65, duration: 326 },
      { artist: 'Bon Iver', title: 'Holocene', album: 'Bon Iver, Bon Iver', genre: 'indie-folk', energy: 45, valence: 60, duration: 337 },
      { artist: 'Kings of Convenience', title: 'I\'d Rather Dance With You', album: 'Riot on an Empty Street', genre: 'indie-pop', energy: 70, valence: 80, duration: 208 }
    ],
    'highway_cruising': [
      { artist: 'Tom Petty', title: 'Free Fallin\'', album: 'Full Moon Fever', genre: 'rock', energy: 75, valence: 80, duration: 255 },
      { artist: 'Eagles', title: 'Take It Easy', album: 'Eagles', genre: 'classic-rock', energy: 80, valence: 85, duration: 211 },
      { artist: 'Fleetwood Mac', title: 'Go Your Own Way', album: 'Rumours', genre: 'rock', energy: 85, valence: 70, duration: 218 },
      { artist: 'John Denver', title: 'Country Roads', album: 'Poems, Prayers & Promises', genre: 'country', energy: 75, valence: 90, duration: 193 },
      { artist: 'Doobie Brothers', title: 'Long Train Runnin\'', album: 'The Captain and Me', genre: 'rock', energy: 85, valence: 80, duration: 198 }
    ],
    'mountain_adventure': [
      { artist: 'Led Zeppelin', title: 'Kashmir', album: 'Physical Graffiti', genre: 'rock', energy: 90, valence: 75, duration: 516 },
      { artist: 'Pink Floyd', title: 'Shine On You Crazy Diamond', album: 'Wish You Were Here', genre: 'progressive-rock', energy: 70, valence: 65, duration: 810 },
      { artist: 'Rush', title: 'Tom Sawyer', album: 'Moving Pictures', genre: 'progressive-rock', energy: 85, valence: 75, duration: 278 },
      { artist: 'Yes', title: 'Roundabout', album: 'Fragile', genre: 'progressive-rock', energy: 80, valence: 70, duration: 508 },
      { artist: 'Queen', title: 'We Will Rock You', album: 'News of the World', genre: 'rock', energy: 90, valence: 85, duration: 122 }
    ],
    'desert_journey': [
      { artist: 'Ennio Morricone', title: 'The Ecstasy of Gold', album: 'The Good, the Bad and the Ugly', genre: 'western', energy: 70, valence: 65, duration: 197 },
      { artist: 'Johnny Cash', title: 'Ghost Riders in the Sky', album: 'American IV: The Man Comes Around', genre: 'country', energy: 60, valence: 55, duration: 290 },
      { artist: 'Tame Impala', title: 'Elephant', album: 'Lonerism', genre: 'psychedelic', energy: 75, valence: 70, duration: 211 },
      { artist: 'Kyuss', title: 'Green Machine', album: 'Blues for the Red Sun', genre: 'stoner-rock', energy: 80, valence: 65, duration: 342 },
      { artist: 'America', title: 'A Horse with No Name', album: 'America', genre: 'folk-rock', energy: 50, valence: 60, duration: 252 }
    ],
    'coastal_relaxation': [
      { artist: 'Jack Johnson', title: 'Better Together', album: 'In Between Dreams', genre: 'acoustic', energy: 55, valence: 85, duration: 207 },
      { artist: 'Bob Marley', title: 'Three Little Birds', album: 'Exodus', genre: 'reggae', energy: 60, valence: 90, duration: 180 },
      { artist: 'The Beach Boys', title: 'Good Vibrations', album: 'Pet Sounds', genre: 'surf-rock', energy: 70, valence: 85, duration: 219 },
      { artist: 'Jimmy Buffett', title: 'Margaritaville', album: 'Changes in Latitudes, Changes in Attitudes', genre: 'tropical', energy: 65, valence: 80, duration: 264 },
      { artist: 'Sublime', title: 'Santeria', album: '40oz. to Freedom', genre: 'ska', energy: 70, valence: 75, duration: 183 }
    ],
    'city_exploration': [
      { artist: 'Miles Davis', title: 'Kind of Blue', album: 'Kind of Blue', genre: 'jazz', energy: 60, valence: 70, duration: 269 },
      { artist: 'Jamiroquai', title: 'Virtual Insanity', album: 'Travelling Without Moving', genre: 'funk', energy: 75, valence: 70, duration: 232 },
      { artist: 'Daft Punk', title: 'Get Lucky', album: 'Random Access Memories', genre: 'electronic', energy: 80, valence: 85, duration: 247 },
      { artist: 'OutKast', title: 'Hey Ya!', album: 'Speakerboxxx/The Love Below', genre: 'hip-hop', energy: 85, valence: 90, duration: 235 },
      { artist: 'Stevie Wonder', title: 'Superstition', album: 'Talking Book', genre: 'funk', energy: 80, valence: 80, duration: 245 }
    ],
    'campfire_evening': [
      { artist: 'Neil Young', title: 'Heart of Gold', album: 'Harvest', genre: 'folk', energy: 40, valence: 70, duration: 188 },
      { artist: 'James Taylor', title: 'Fire and Rain', album: 'Sweet Baby James', genre: 'singer-songwriter', energy: 35, valence: 60, duration: 200 },
      { artist: 'Simon & Garfunkel', title: 'The Sound of Silence', album: 'Sounds of Silence', genre: 'folk', energy: 30, valence: 50, duration: 200 },
      { artist: 'Cat Stevens', title: 'Wild World', album: 'Tea for the Tillerman', genre: 'folk', energy: 45, valence: 65, duration: 201 },
      { artist: 'Eric Clapton', title: 'Tears in Heaven', album: 'Unplugged', genre: 'acoustic', energy: 35, valence: 55, duration: 273 }
    ]
  },
  activities: {
    'hiking': ['folk', 'indie', 'acoustic', 'nature-sounds'],
    'fishing': ['country', 'blues', 'acoustic', 'peaceful'],
    'sightseeing': ['upbeat', 'feel-good', 'pop', 'classic-rock'],
    'photography': ['ambient', 'instrumental', 'peaceful', 'contemplative'],
    'national_parks': ['americana', 'folk', 'nature-inspired', 'epic'],
    'city_tours': ['jazz', 'funk', 'urban', 'world-music'],
    'beach_activities': ['reggae', 'surf-rock', 'tropical', 'chill'],
    'camping_setup': ['country', 'folk', 'practical', 'upbeat'],
    'evening_relaxation': ['acoustic', 'chill', 'ambient', 'soft-rock'],
    'morning_coffee': ['indie-pop', 'coffee-shop', 'acoustic', 'mellow']
  },
  weather: {
    'sunny': { energy: 80, valence: 85, genres: ['pop', 'reggae', 'feel-good', 'upbeat'] },
    'cloudy': { energy: 60, valence: 65, genres: ['indie', 'alternative', 'mellow', 'contemplative'] },
    'rainy': { energy: 45, valence: 55, genres: ['jazz', 'blues', 'acoustic', 'cozy'] },
    'stormy': { energy: 70, valence: 50, genres: ['rock', 'dramatic', 'powerful', 'intense'] },
    'snowy': { energy: 50, valence: 70, genres: ['ambient', 'winter', 'peaceful', 'cozy'] },
    'foggy': { energy: 40, valence: 60, genres: ['ambient', 'atmospheric', 'mysterious', 'contemplative'] }
  }
};

export class SoundtrackGenerator {
  // Generate route-specific playlist using AI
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
      // Use AI to analyze the route and generate music recommendations
      const prompt = this.buildRoutePrompt(routeSegment, preferences);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a music curator specializing in road trip soundtracks. Create personalized playlists based on route characteristics, user preferences, and travel mood. Focus on creating cohesive listening experiences that enhance the journey."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" }
      });

      const aiRecommendations = JSON.parse(response.choices[0].message.content || '{}');
      
      // Combine AI recommendations with our curated database
      const tracks = this.selectTracksFromDatabase(aiRecommendations, preferences, routeSegment);
      
      const playlist: RoutePlaylist = {
        id: `playlist_${Date.now()}`,
        tripId,
        routeSegment: `${routeSegment.startLocation} → ${routeSegment.endLocation}`,
        startLocation: routeSegment.startLocation,
        endLocation: routeSegment.endLocation,
        duration: routeSegment.duration,
        distance: routeSegment.distance,
        mood: aiRecommendations.mood || 'scenic_drive',
        tracks,
        createdAt: new Date().toISOString()
      };

      return playlist;
    } catch (error) {
      console.error('AI playlist generation failed, using fallback:', error);
      return this.generateFallbackPlaylist(tripId, routeSegment, preferences);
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
      const prompt = this.buildActivityPrompt(activity, location, timeOfDay, duration, preferences);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a music curator specializing in activity-based soundtracks for outdoor adventures and travel experiences. Create playlists that enhance specific activities and complement the environment."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" }
      });

      const aiRecommendations = JSON.parse(response.choices[0].message.content || '{}');
      const tracks = this.selectActivityTracks(activity, aiRecommendations, preferences, duration);
      
      return {
        activity,
        location,
        timeOfDay,
        duration,
        tracks,
        mood: aiRecommendations.mood || this.getActivityMood(activity)
      };
    } catch (error) {
      console.error('Activity soundtrack generation failed:', error);
      return this.generateFallbackActivitySoundtrack(activity, location, timeOfDay, duration, preferences);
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
      const prompt = this.buildWeatherPrompt(weatherCondition, temperature, season, preferences);
      
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: "You are a music curator specializing in weather-responsive playlists. Create soundtracks that complement different weather conditions and enhance the atmospheric experience of travel."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: { type: "json_object" }
      });

      const aiRecommendations = JSON.parse(response.choices[0].message.content || '{}');
      const tracks = this.selectWeatherTracks(weatherCondition, aiRecommendations, preferences);
      
      return {
        weatherCondition,
        temperature,
        season,
        tracks,
        mood: aiRecommendations.mood || weatherCondition,
        description: aiRecommendations.description || `Music for ${weatherCondition} weather`
      };
    } catch (error) {
      console.error('Weather playlist generation failed:', error);
      return this.generateFallbackWeatherPlaylist(weatherCondition, temperature, season, preferences);
    }
  }

  // Build prompts for AI
  private buildRoutePrompt(routeSegment: any, preferences: MusicPreferences): string {
    return `Create a road trip playlist for this route:

Route: ${routeSegment.startLocation} to ${routeSegment.endLocation}
Duration: ${routeSegment.duration} minutes
Distance: ${routeSegment.distance} miles  
Scenery: ${routeSegment.scenery.join(', ')}
Time of Day: ${routeSegment.timeOfDay}

User Preferences:
- Favorite Genres: ${preferences.favoriteGenres.join(', ')}
- Favorite Artists: ${preferences.favoriteArtists.join(', ')}
- Energy Level: ${preferences.energyLevel}/100
- Trip Mood: ${preferences.tripMood}
- Era Preference: ${preferences.era}
- Explicit Content: ${preferences.explicitContent ? 'Allowed' : 'Not Allowed'}

Provide recommendations in JSON format with:
{
  "mood": "overall playlist mood",
  "energy": 0-100,
  "valence": 0-100,
  "recommended_genres": ["genre1", "genre2"],
  "reasoning": "explanation of choices",
  "track_count": number_of_tracks_needed,
  "themes": ["theme1", "theme2"]
}`;
  }

  private buildActivityPrompt(activity: string, location: string, timeOfDay: string, duration: number, preferences: MusicPreferences): string {
    return `Create a soundtrack for this activity:

Activity: ${activity}
Location: ${location}
Time of Day: ${timeOfDay}
Duration: ${duration} minutes

User Preferences:
- Favorite Genres: ${preferences.favoriteGenres.join(', ')}
- Energy Level: ${preferences.energyLevel}/100
- Trip Mood: ${preferences.tripMood}

Provide recommendations in JSON format with mood, energy level, and suitable genres.`;
  }

  private buildWeatherPrompt(weatherCondition: string, temperature: number, season: string, preferences: MusicPreferences): string {
    return `Create a weather-appropriate playlist:

Weather: ${weatherCondition}
Temperature: ${temperature}°F
Season: ${season}

User Preferences:
- Favorite Genres: ${preferences.favoriteGenres.join(', ')}
- Energy Level: ${preferences.energyLevel}/100

Provide recommendations that complement the weather and atmosphere.`;
  }

  // Select tracks from our curated database
  private selectTracksFromDatabase(aiRecommendations: any, preferences: MusicPreferences, routeSegment: any): Track[] {
    const tracks: Track[] = [];
    const targetDuration = routeSegment.duration * 60; // Convert to seconds
    let currentDuration = 0;
    
    // Determine primary genre category based on scenery and recommendations
    const primaryCategory = this.determinePrimaryCategory(routeSegment.scenery, aiRecommendations);
    const availableTracks = MUSIC_DATABASE.genres[primaryCategory] || MUSIC_DATABASE.genres['scenic_drive'];
    
    // Filter tracks based on preferences
    const filteredTracks = this.filterTracksByPreferences(availableTracks, preferences);
    
    // Select tracks to fill the duration
    const shuffled = [...filteredTracks].sort(() => Math.random() - 0.5);
    
    for (const track of shuffled) {
      if (currentDuration >= targetDuration) break;
      
      tracks.push({
        id: `track_${Date.now()}_${Math.random()}`,
        title: track.title,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        genre: track.genre,
        energy: track.energy,
        valence: track.valence,
        reasoning: `Selected for ${primaryCategory} mood matching your ${routeSegment.scenery.join(', ')} scenery`
      });
      
      currentDuration += track.duration;
    }
    
    return tracks;
  }

  private selectActivityTracks(activity: string, aiRecommendations: any, preferences: MusicPreferences, duration: number): Track[] {
    const tracks: Track[] = [];
    const targetDuration = duration * 60;
    let currentDuration = 0;
    
    // Get suitable genre category for the activity
    const category = this.getActivityCategory(activity);
    const availableTracks = MUSIC_DATABASE.genres[category] || MUSIC_DATABASE.genres['scenic_drive'];
    
    const filteredTracks = this.filterTracksByPreferences(availableTracks, preferences);
    const shuffled = [...filteredTracks].sort(() => Math.random() - 0.5);
    
    for (const track of shuffled) {
      if (currentDuration >= targetDuration) break;
      
      tracks.push({
        id: `track_${Date.now()}_${Math.random()}`,
        title: track.title,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        genre: track.genre,
        energy: track.energy,
        valence: track.valence,
        reasoning: `Perfect for ${activity} activities`
      });
      
      currentDuration += track.duration;
    }
    
    return tracks;
  }

  private selectWeatherTracks(weatherCondition: string, aiRecommendations: any, preferences: MusicPreferences): Track[] {
    const tracks: Track[] = [];
    const weatherInfo = MUSIC_DATABASE.weather[weatherCondition.toLowerCase()] || MUSIC_DATABASE.weather['sunny'];
    
    // Select category based on weather energy
    let category = 'scenic_drive';
    if (weatherInfo.energy > 75) category = 'highway_cruising';
    if (weatherInfo.energy < 50) category = 'campfire_evening';
    
    const availableTracks = MUSIC_DATABASE.genres[category];
    const filteredTracks = this.filterTracksByPreferences(availableTracks, preferences);
    
    // Select 8-12 tracks for weather playlists
    const shuffled = [...filteredTracks].sort(() => Math.random() - 0.5).slice(0, 10);
    
    shuffled.forEach(track => {
      tracks.push({
        id: `track_${Date.now()}_${Math.random()}`,
        title: track.title,
        artist: track.artist,
        album: track.album,
        duration: track.duration,
        genre: track.genre,
        energy: track.energy,
        valence: track.valence,
        reasoning: `Matches the ${weatherCondition} atmosphere`
      });
    });
    
    return tracks;
  }

  // Utility methods
  private determinePrimaryCategory(scenery: string[], aiRecommendations: any): string {
    const sceneryText = scenery.join(' ').toLowerCase();
    
    if (sceneryText.includes('mountain')) return 'mountain_adventure';
    if (sceneryText.includes('desert')) return 'desert_journey';
    if (sceneryText.includes('coast') || sceneryText.includes('beach')) return 'coastal_relaxation';
    if (sceneryText.includes('highway') || sceneryText.includes('interstate')) return 'highway_cruising';
    if (sceneryText.includes('city')) return 'city_exploration';
    
    return 'scenic_drive';
  }

  private getActivityCategory(activity: string): string {
    const activityLower = activity.toLowerCase();
    
    if (activityLower.includes('hike') || activityLower.includes('trail')) return 'scenic_drive';
    if (activityLower.includes('camp') || activityLower.includes('evening')) return 'campfire_evening';
    if (activityLower.includes('city') || activityLower.includes('tour')) return 'city_exploration';
    if (activityLower.includes('beach') || activityLower.includes('water')) return 'coastal_relaxation';
    if (activityLower.includes('drive') || activityLower.includes('highway')) return 'highway_cruising';
    
    return 'scenic_drive';
  }

  private getActivityMood(activity: string): string {
    const activityLower = activity.toLowerCase();
    
    if (activityLower.includes('adventure') || activityLower.includes('hike')) return 'adventurous';
    if (activityLower.includes('relax') || activityLower.includes('camp')) return 'relaxed';
    if (activityLower.includes('explore') || activityLower.includes('sightsee')) return 'curious';
    if (activityLower.includes('drive')) return 'energetic';
    
    return 'peaceful';
  }

  private filterTracksByPreferences(tracks: any[], preferences: MusicPreferences): any[] {
    return tracks.filter(track => {
      // Filter by era if specified
      if (preferences.era !== 'all') {
        // This would need more sophisticated era detection in a real implementation
      }
      
      // Filter by energy level
      const energyDiff = Math.abs(track.energy - preferences.energyLevel);
      if (energyDiff > 30) return false;
      
      return true;
    });
  }

  // Fallback methods when AI fails
  private generateFallbackPlaylist(tripId: number, routeSegment: any, preferences: MusicPreferences): RoutePlaylist {
    const tracks = MUSIC_DATABASE.genres['scenic_drive'].slice(0, 5).map(track => ({
      id: `track_${Date.now()}_${Math.random()}`,
      title: track.title,
      artist: track.artist,
      album: track.album,
      duration: track.duration,
      genre: track.genre,
      energy: track.energy,
      valence: track.valence,
      reasoning: 'Curated selection for scenic driving'
    }));

    return {
      id: `playlist_${Date.now()}`,
      tripId,
      routeSegment: `${routeSegment.startLocation} → ${routeSegment.endLocation}`,
      startLocation: routeSegment.startLocation,
      endLocation: routeSegment.endLocation,
      duration: routeSegment.duration,
      distance: routeSegment.distance,
      mood: 'scenic_drive',
      tracks,
      createdAt: new Date().toISOString()
    };
  }

  private generateFallbackActivitySoundtrack(activity: string, location: string, timeOfDay: string, duration: number, preferences: MusicPreferences): ActivitySoundtrack {
    const tracks = MUSIC_DATABASE.genres['scenic_drive'].slice(0, 3).map(track => ({
      id: `track_${Date.now()}_${Math.random()}`,
      title: track.title,
      artist: track.artist,
      album: track.album,
      duration: track.duration,
      genre: track.genre,
      energy: track.energy,
      valence: track.valence,
      reasoning: `Suitable for ${activity}`
    }));

    return {
      activity,
      location,
      timeOfDay: timeOfDay as any,
      duration,
      tracks,
      mood: 'peaceful'
    };
  }

  private generateFallbackWeatherPlaylist(weatherCondition: string, temperature: number, season: string, preferences: MusicPreferences): WeatherAdaptivePlaylist {
    const tracks = MUSIC_DATABASE.genres['scenic_drive'].slice(0, 4).map(track => ({
      id: `track_${Date.now()}_${Math.random()}`,
      title: track.title,
      artist: track.artist,
      album: track.album,
      duration: track.duration,
      genre: track.genre,
      energy: track.energy,
      valence: track.valence,
      reasoning: `Weather-appropriate selection`
    }));

    return {
      weatherCondition,
      temperature,
      season,
      tracks,
      mood: weatherCondition,
      description: `Curated music for ${weatherCondition} weather`
    };
  }
}

export const soundtrackGenerator = new SoundtrackGenerator();