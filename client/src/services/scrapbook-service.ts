import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

export interface ScrapbookMemory {
  id: string;
  tripId: string;
  title: string;
  description: string;
  location: string;
  date: string;
  photos: string[];
  category: 'campground' | 'activity' | 'route' | 'food' | 'wildlife' | 'scenic' | 'people' | 'other';
  rating: number;
  tags: string[];
  weather?: string;
  coordinates?: { lat: number; lng: number };
  timestamp: number;
}

export interface ScrapbookPage {
  id: string;
  tripId: string;
  title: string;
  subtitle: string;
  coverPhoto: string;
  memories: ScrapbookMemory[];
  layout: 'timeline' | 'grid' | 'story' | 'map';
  theme: 'adventure' | 'nature' | 'vintage' | 'modern' | 'rustic';
  dateRange: { start: string; end: string };
  stats: {
    totalMiles: number;
    totalDays: number;
    campgroundsVisited: number;
    activitiesCompleted: number;
    statesVisited: string[];
  };
  createdAt: number;
}

export interface ScrapbookTemplate {
  id: string;
  name: string;
  description: string;
  layout: 'timeline' | 'grid' | 'story' | 'map';
  theme: 'adventure' | 'nature' | 'vintage' | 'modern' | 'rustic';
  sections: string[];
  preview: string;
}

class ScrapbookService {
  // Generate scrapbook automatically from trip data
  async generateScrapbook(tripId: string, photoMemories: ScrapbookMemory[] = []): Promise<ScrapbookPage> {
    try {
      console.log('Starting scrapbook generation for trip:', tripId);
      
      // Fetch trip data
      const [trip, campgrounds, activities, routes, expenses] = await Promise.all([
        fetch(`/api/trips/${tripId}`).then(res => res.json()),
        fetch(`/api/trips/${tripId}/campgrounds`).then(res => res.json()),
        fetch(`/api/trips/${tripId}/activities`).then(res => res.json()),
        fetch(`/api/trips/${tripId}/routes`).then(res => res.json()),
        fetch(`/api/trips/${tripId}/expenses`).then(res => res.json())
      ]);

      console.log('Fetched data:', { trip, campgrounds, activities, routes });

      if (!trip) {
        throw new Error('Trip data not found');
      }

      if (!Array.isArray(campgrounds)) {
        console.warn('Campgrounds is not an array:', campgrounds);
      }
      if (!Array.isArray(activities)) {
        console.warn('Activities is not an array:', activities);
      }
      if (!Array.isArray(routes)) {
        console.warn('Routes is not an array:', routes);
      }

      // Generate memories from trip data
      const memories: ScrapbookMemory[] = [];
      
      // Add campground memories
      if (Array.isArray(campgrounds)) {
        campgrounds.forEach((campground: any, index: number) => {
          memories.push({
            id: `memory_campground_${campground.id}`,
            tripId: tripId,
            title: `Stayed at ${campground.name}`,
            description: `${campground.amenities?.join(', ') || 'Great campground'} - ${campground.location}`,
            location: campground.location,
            date: campground.checkInDate,
            photos: [this.generateSceneryPhoto(campground.location, 'campground')],
            category: 'campground',
            rating: 4 + Math.random(), // Random rating between 4-5
            tags: ['camping', 'RV', ...(campground.amenities || [])],
            timestamp: Date.now() + index * 1000
          });
        });
      }

      // Add activity memories
      if (Array.isArray(activities)) {
        activities.forEach((activity: any, index: number) => {
          memories.push({
            id: `memory_activity_${activity.id}`,
            tripId: tripId,
            title: activity.name,
            description: activity.description || `Amazing ${activity.category} experience!`,
            location: activity.location,
            date: this.estimateActivityDate(activity, campgrounds),
            photos: [this.generateSceneryPhoto(activity.location, activity.category)],
            category: 'activity',
            rating: 4 + Math.random(),
            tags: [activity.category, 'adventure', 'RV trip'],
            timestamp: Date.now() + index * 1000
          });
        });
      }

      // Add route memories
      if (Array.isArray(routes)) {
        routes.forEach((route: any, index: number) => {
          memories.push({
            id: `memory_route_${route.id}`,
            tripId: tripId,
            title: `${route.fromLocation} to ${route.toLocation}`,
            description: route.routeDescription || `Beautiful ${route.miles} mile drive`,
            location: `${route.fromLocation} - ${route.toLocation}`,
            date: this.estimateRouteDate(route, campgrounds),
            photos: [this.generateSceneryPhoto(route.toLocation, 'scenic')],
            category: 'route',
            rating: 4 + Math.random(),
            tags: ['driving', 'scenic', 'RV travel'],
            timestamp: Date.now() + index * 1000
          });
        });
      }

      // Add personal photo memories
      if (photoMemories && photoMemories.length > 0) {
        photoMemories.forEach(photoMemory => {
          memories.push({
            ...photoMemory,
            tripId: tripId
          });
        });
      }

      // Sort memories by date
      memories.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Calculate stats
      const uniqueStates = new Set();
      const allItems = [
        ...(Array.isArray(campgrounds) ? campgrounds : []),
        ...(Array.isArray(activities) ? activities : []),
        ...(Array.isArray(routes) ? routes : [])
      ];
      allItems.forEach((item: any) => {
        if (item.location) {
          const state = this.extractState(item.location);
          if (state) uniqueStates.add(state);
        }
      });

      const stats = {
        totalMiles: Array.isArray(routes) ? routes.reduce((sum: number, route: any) => sum + (route.miles || 0), 0) : 0,
        totalDays: this.calculateTripDays(trip.startDate, trip.endDate),
        campgroundsVisited: Array.isArray(campgrounds) ? campgrounds.length : 0,
        activitiesCompleted: Array.isArray(activities) ? activities.length : 0,
        statesVisited: Array.from(uniqueStates) as string[]
      };

      // Create scrapbook page
      const scrapbook: ScrapbookPage = {
        id: `scrapbook_${tripId}_${Date.now()}`,
        tripId: tripId,
        title: trip.name || 'My RV Adventure',
        subtitle: `${stats.totalDays} days • ${stats.totalMiles} miles • ${stats.statesVisited.length} states`,
        coverPhoto: this.generateCoverPhoto(trip.name, stats.statesVisited),
        memories: memories,
        layout: 'timeline',
        theme: 'adventure',
        dateRange: { start: trip.startDate, end: trip.endDate },
        stats: stats,
        createdAt: Date.now()
      };

      // Save to localStorage
      this.saveScrapbook(scrapbook);

      console.log('Scrapbook generated successfully:', scrapbook);

      const personalPhotos = photoMemories ? photoMemories.length : 0;
      const autoGenerated = memories.length - personalPhotos;

      toast({
        title: 'Scrapbook Created!',
        description: `Generated ${autoGenerated} memories from trip data${personalPhotos > 0 ? ` + ${personalPhotos} personal photos` : ''} for your ${trip.name} trip`,
        duration: 6000,
      });

      return scrapbook;
    } catch (error) {
      console.error('Failed to generate scrapbook:', error);
      console.error('Error details:', error.message, error.stack);
      
      toast({
        title: 'Generation Failed',
        description: `Error: ${error.message || 'Unknown error occurred'}`,
        variant: 'destructive',
        duration: 6000,
      });
      
      throw error;
    }
  }

  // Generate scenery photo placeholder based on location and category
  private generateSceneryPhoto(location: string, category: string): string {
    const photoMap: { [key: string]: string } = {
      'Ocala, FL': 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800&h=600&fit=crop',
      'West Yellowstone, MT': 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&h=600&fit=crop',
      'Colter Bay, WY': 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop',
      'Newport, OR': 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=600&fit=crop',
      'Moab, UT': 'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=800&h=600&fit=crop',
      'Grand Teton': 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop',
      'Yellowstone': 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=800&h=600&fit=crop',
      'Arches National Park': 'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=800&h=600&fit=crop'
    };

    // Check for specific location matches
    for (const [key, url] of Object.entries(photoMap)) {
      if (location.includes(key)) {
        return url;
      }
    }

    // Fallback based on category
    const categoryPhotos: { [key: string]: string } = {
      'campground': 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?w=800&h=600&fit=crop',
      'sightseeing': 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop',
      'outdoor': 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&h=600&fit=crop',
      'scenic': 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=600&fit=crop',
      'route': 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&h=600&fit=crop'
    };

    return categoryPhotos[category] || 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?w=800&h=600&fit=crop';
  }

  // Generate cover photo
  private generateCoverPhoto(tripName: string, states: string[]): string {
    if (states.includes('MT') || states.includes('WY')) {
      return 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=800&fit=crop';
    }
    if (states.includes('UT')) {
      return 'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?w=1200&h=800&fit=crop';
    }
    if (states.includes('OR')) {
      return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=800&fit=crop';
    }
    return 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?w=1200&h=800&fit=crop';
  }

  // Estimate activity date based on campground dates
  private estimateActivityDate(activity: any, campgrounds: any[]): string {
    const activityLocation = activity.location;
    
    // Find matching campground
    const matchingCampground = campgrounds.find(cg => 
      activityLocation.includes(cg.location) || 
      cg.location.includes(activityLocation.split(',')[0])
    );

    if (matchingCampground) {
      return matchingCampground.checkInDate;
    }

    // Default to today's date
    return new Date().toISOString().split('T')[0];
  }

  // Estimate route date
  private estimateRouteDate(route: any, campgrounds: any[]): string {
    const toLocation = route.toLocation;
    
    // Find matching campground
    const matchingCampground = campgrounds.find(cg => 
      toLocation.includes(cg.location) || 
      cg.location.includes(toLocation.split(',')[0])
    );

    if (matchingCampground) {
      return matchingCampground.checkInDate;
    }

    return new Date().toISOString().split('T')[0];
  }

  // Extract state from location string
  private extractState(location: string): string | null {
    const stateMatch = location.match(/\b([A-Z]{2})\b/);
    return stateMatch ? stateMatch[1] : null;
  }

  // Calculate trip days
  private calculateTripDays(startDate: string, endDate: string): number {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  // Save scrapbook to localStorage
  private saveScrapbook(scrapbook: ScrapbookPage): void {
    try {
      const saved = localStorage.getItem('rv_scrapbooks');
      const scrapbooks = saved ? JSON.parse(saved) : [];
      scrapbooks.push(scrapbook);
      localStorage.setItem('rv_scrapbooks', JSON.stringify(scrapbooks));
    } catch (error) {
      console.error('Failed to save scrapbook:', error);
    }
  }

  // Get all saved scrapbooks
  getSavedScrapbooks(): ScrapbookPage[] {
    try {
      const saved = localStorage.getItem('rv_scrapbooks');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Failed to load scrapbooks:', error);
      return [];
    }
  }

  // Get scrapbook by ID
  getScrapbookById(id: string): ScrapbookPage | null {
    const scrapbooks = this.getSavedScrapbooks();
    return scrapbooks.find(sb => sb.id === id) || null;
  }

  // Delete scrapbook
  deleteScrapbook(id: string): void {
    try {
      const scrapbooks = this.getSavedScrapbooks();
      const filtered = scrapbooks.filter(sb => sb.id !== id);
      localStorage.setItem('rv_scrapbooks', JSON.stringify(filtered));
      
      toast({
        title: 'Scrapbook Deleted',
        description: 'Your scrapbook has been deleted',
      });
    } catch (error) {
      console.error('Failed to delete scrapbook:', error);
    }
  }

  // Export scrapbook as PDF (placeholder)
  async exportToPDF(scrapbook: ScrapbookPage): Promise<void> {
    // In a real implementation, this would generate a PDF
    // For now, we'll create a downloadable HTML version
    const htmlContent = this.generateHTMLScrapbook(scrapbook);
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${scrapbook.title.replace(/[^a-zA-Z0-9]/g, '_')}_scrapbook.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({
      title: 'Scrapbook Exported',
      description: 'Your scrapbook has been downloaded as an HTML file',
    });
  }

  // Generate HTML version of scrapbook
  private generateHTMLScrapbook(scrapbook: ScrapbookPage): string {
    const memoriesHTML = scrapbook.memories.map(memory => `
      <div class="memory-card">
        <img src="${memory.photos[0]}" alt="${memory.title}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px;">
        <h3>${memory.title}</h3>
        <p class="location">${memory.location} • ${memory.date}</p>
        <p class="description">${memory.description}</p>
        <div class="rating">Rating: ${'⭐'.repeat(Math.round(memory.rating))}</div>
        <div class="tags">${memory.tags.join(', ')}</div>
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${scrapbook.title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
          .header { text-align: center; margin-bottom: 40px; }
          .cover { width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin-bottom: 20px; }
          .title { font-size: 2.5em; color: #2c3e50; margin-bottom: 10px; }
          .subtitle { font-size: 1.2em; color: #7f8c8d; margin-bottom: 20px; }
          .stats { display: flex; justify-content: center; gap: 30px; margin-bottom: 40px; }
          .stat { text-align: center; }
          .stat-value { font-size: 2em; font-weight: bold; color: #e74c3c; }
          .stat-label { color: #7f8c8d; }
          .memories { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
          .memory-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .memory-card h3 { color: #2c3e50; margin: 15px 0 10px 0; }
          .location { color: #e74c3c; font-weight: bold; margin-bottom: 10px; }
          .description { color: #34495e; line-height: 1.6; margin-bottom: 15px; }
          .rating { color: #f39c12; margin-bottom: 10px; }
          .tags { color: #95a5a6; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${scrapbook.coverPhoto}" alt="Cover" class="cover">
          <h1 class="title">${scrapbook.title}</h1>
          <p class="subtitle">${scrapbook.subtitle}</p>
          <div class="stats">
            <div class="stat">
              <div class="stat-value">${scrapbook.stats.totalMiles}</div>
              <div class="stat-label">Miles</div>
            </div>
            <div class="stat">
              <div class="stat-value">${scrapbook.stats.totalDays}</div>
              <div class="stat-label">Days</div>
            </div>
            <div class="stat">
              <div class="stat-value">${scrapbook.stats.campgroundsVisited}</div>
              <div class="stat-label">Campgrounds</div>
            </div>
            <div class="stat">
              <div class="stat-value">${scrapbook.stats.statesVisited.length}</div>
              <div class="stat-label">States</div>
            </div>
          </div>
        </div>
        <div class="memories">
          ${memoriesHTML}
        </div>
      </body>
      </html>
    `;
  }

  // Get predefined templates
  getTemplates(): ScrapbookTemplate[] {
    return [
      {
        id: 'adventure',
        name: 'Adventure Timeline',
        description: 'Chronological journey with photos and stories',
        layout: 'timeline',
        theme: 'adventure',
        sections: ['Cover', 'Stats', 'Timeline', 'Highlights'],
        preview: 'https://images.unsplash.com/photo-1504851149312-7a075b496cc7?w=300&h=200&fit=crop'
      },
      {
        id: 'nature',
        name: 'Nature Photo Grid',
        description: 'Beautiful grid layout showcasing scenic views',
        layout: 'grid',
        theme: 'nature',
        sections: ['Cover', 'Photo Grid', 'Locations', 'Wildlife'],
        preview: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300&h=200&fit=crop'
      },
      {
        id: 'vintage',
        name: 'Vintage Travel Log',
        description: 'Classic travel journal style with vintage feel',
        layout: 'story',
        theme: 'vintage',
        sections: ['Cover', 'Route Map', 'Stories', 'Memories'],
        preview: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=300&h=200&fit=crop'
      }
    ];
  }
}

export const scrapbookService = new ScrapbookService();