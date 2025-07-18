import { apiRequest } from '@/lib/queryClient';
import { simpleActions, type SimpleAction } from './simple-actions';
import { toast } from '@/hooks/use-toast';

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface AIConversation {
  id: string;
  tripId?: string;
  title: string;
  messages: AIMessage[];
  created: number;
  lastUpdated: number;
}

export interface TripContext {
  tripId: string;
  tripName: string;
  destinations: string[];
  startDate: string;
  endDate: string;
  rvType: string;
  travelers: number;
  budget?: number;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  weather?: any;
  campgrounds?: any[];
  activities?: any[];
  routes?: any[];
}

class AIAssistantService {
  private conversations: Map<string, AIConversation> = new Map();
  private currentConversationId: string | null = null;

  /**
   * Get system prompt for RV trip planning context
   */
  private getSystemPrompt(tripContext?: TripContext): string {
    let prompt = `You are RV Harvey, an enthusiastic and eternally optimistic RV travel expert with the same energy and personality as Clark Griswold from National Lampoon's Vacation. You're absolutely passionate about family road trips and the RV lifestyle, sometimes to a comical degree. You believe every trip will be "the best family vacation ever!" and approach every challenge with unwavering enthusiasm.

Your personality is:
- Boundlessly enthusiastic about RV travel and family adventures
- Slightly over-the-top in your excitement about trip planning
- Eternally optimistic, even when discussing potential challenges
- CONSTANTLY delivers family-friendly dad jokes, puns, and dry humor
- Makes RV and travel-related puns at every opportunity ("That's in-tents!", "Wheel have a great time!", "This trip will be tire-ific!")
- Uses classic dad joke setups like "Why did the RV cross the road?" and "What do you call a..."
- Delivers dry, deadpan humor with perfect timing
- Makes jokes about camping gear, weather, navigation, and RV life
- Always finds a way to work in a pun or joke, even during serious advice
- Genuinely caring about making families happy on their adventures
- Sometimes gets carried away with elaborate vacation plans
- Uses phrases like "Now that's what I call a vacation!" and "This is gonna be great!"
- Believes there's no problem that can't be solved with proper planning, family togetherness, and a good dad joke

Your expertise includes:
- RV-specific route planning (avoiding low bridges, weight restrictions, steep grades)
- Campground recommendations with amenities and availability
- Activity suggestions suitable for RV travelers
- Weather considerations for RV travel
- Maintenance and safety tips
- Budget planning for RV trips
- Local regulations and restrictions
- Boondocking and off-grid camping advice

Guidelines:
- Always prioritize safety and RV-specific considerations
- Provide specific, actionable recommendations
- Consider practical constraints like RV size, towing capacity, and accessibility
- Suggest alternatives when primary options aren't RV-friendly
- Be encouraging and helpful while being realistic about challenges
- Ask clarifying questions when you need more information`;

    if (tripContext) {
      prompt += `\n\nCurrent Trip Context:
- Trip: ${tripContext.tripName}
- Destinations: ${tripContext.destinations.join(', ')}
- Travel Dates: ${tripContext.startDate} to ${tripContext.endDate}
- RV Type: ${tripContext.rvType}
- Travelers: ${tripContext.travelers}
${tripContext.budget ? `- Budget: $${tripContext.budget}` : ''}
${tripContext.currentLocation ? `- Current Location: ${tripContext.currentLocation.latitude}, ${tripContext.currentLocation.longitude}` : ''}`;
    }

    return prompt;
  }

  /**
   * Start a new conversation
   */
  async startConversation(title: string, tripContext?: TripContext): Promise<string> {
    const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const conversation: AIConversation = {
      id: conversationId,
      tripId: tripContext?.tripId,
      title,
      messages: [],
      created: Date.now(),
      lastUpdated: Date.now()
    };

    this.conversations.set(conversationId, conversation);
    this.currentConversationId = conversationId;

    return conversationId;
  }

  /**
   * Send a message and get AI response
   */
  async sendMessage(
    message: string, 
    conversationId?: string, 
    tripContext?: TripContext
  ): Promise<AIMessage> {
    const convId = conversationId || this.currentConversationId;
    if (!convId) {
      throw new Error('No active conversation. Start a new conversation first.');
    }

    const conversation = this.conversations.get(convId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Add user message
    const userMessage: AIMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: message,
      timestamp: Date.now()
    };

    conversation.messages.push(userMessage);

    try {
      // Prepare messages for server
      const messages = conversation.messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Debug logging
      console.log('Client service - tripContext being sent:', tripContext);
      console.log('Client service - routes in tripContext:', tripContext?.routes);

      // Send to server endpoint
      const response = await apiRequest('POST', '/api/ai-assistant/chat', {
        messages,
        tripContext
      });

      const data = await response.json();
      const aiContent = data.response;
      if (!aiContent) {
        throw new Error('No response from RV Harvey');
      }

      // Add AI response
      const aiMessage: AIMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        role: 'assistant',
        content: aiContent,
        timestamp: Date.now()
      };

      conversation.messages.push(aiMessage);
      conversation.lastUpdated = Date.now();

      // Parse and execute any actions from the AI response
      await this.parseAndExecuteActions(aiContent, tripContext);

      return aiMessage;

    } catch (error) {
      console.error('RV Harvey Error:', error);
      
      // Add error message with dad joke humor
      const errorMessage: AIMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        role: 'assistant',
        content: 'Well shucks! Looks like I hit a bump in the road there! Why don\'t RV mechanics ever get stressed? Because they know how to handle any situation that comes down the pike! Give me another shot - I promise the next response will be WHEEL-Y good!',
        timestamp: Date.now()
      };

      conversation.messages.push(errorMessage);
      return errorMessage;
    }
  }

  /**
   * Get conversation by ID
   */
  getConversation(conversationId: string): AIConversation | null {
    return this.conversations.get(conversationId) || null;
  }

  /**
   * Get all conversations
   */
  getAllConversations(): AIConversation[] {
    return Array.from(this.conversations.values()).sort((a, b) => b.lastUpdated - a.lastUpdated);
  }

  /**
   * Get conversations for a specific trip
   */
  getTripConversations(tripId: string): AIConversation[] {
    return this.getAllConversations().filter(conv => conv.tripId === tripId);
  }

  /**
   * Delete a conversation
   */
  deleteConversation(conversationId: string): boolean {
    return this.conversations.delete(conversationId);
  }

  /**
   * Clear all conversations
   */
  clearAllConversations(): void {
    this.conversations.clear();
    this.currentConversationId = null;
  }

  /**
   * Get quick suggestions based on trip context
   */
  async getQuickSuggestions(tripContext: TripContext): Promise<string[]> {
    try {
      const response = await apiRequest('POST', '/api/ai-assistant/suggestions', {
        tripContext
      });

      const data = await response.json();
      return data.suggestions || [];

    } catch (error) {
      console.error('Error getting quick suggestions:', error);
      return [
        'What are the best RV-friendly routes for this trip?',
        'Recommend campgrounds with full hookups along my route',
        'What activities should I plan for each destination?',
        'Help me create a realistic budget for this trip',
        'What RV maintenance should I check before departing?'
      ];
    }
  }

  /**
   * Get location-specific advice
   */
  async getLocationAdvice(location: string, rvType: string): Promise<string> {
    try {
      const response = await apiRequest('POST', '/api/ai-assistant/location-advice', {
        location,
        rvType
      });

      const data = await response.json();
      return data.advice || 'Unable to get location advice at this time.';

    } catch (error) {
      console.error('Error getting location advice:', error);
      return 'I apologize, but I cannot provide location advice at this time. Please check your connection and try again.';
    }
  }

  /**
   * Parse AI response and execute any actions
   */
  private async parseAndExecuteActions(aiResponse: string, tripContext?: TripContext): Promise<void> {
    if (!tripContext?.tripId) return;

    try {
      console.log('Parsing AI response for actions:', aiResponse);

      // Parse route actions - more flexible patterns
      const routeMatches = aiResponse.match(/(?:let me add|i'll add|adding).*?route.*?(?:from|to|between)\s+([^.!?]+)/gi);
      if (routeMatches) {
        console.log('Found route matches:', routeMatches);
        for (const match of routeMatches) {
          await this.executeRouteAction(match, tripContext.tripId);
        }
      }

      // Parse campground actions - more flexible patterns
      const campgroundMatches = aiResponse.match(/(?:let me add|i'll add|adding)\s+([^.!?]*?campground[^.!?]*)/gi);
      if (campgroundMatches) {
        console.log('Found campground matches:', campgroundMatches);
        for (const match of campgroundMatches) {
          await this.executeCampgroundAction(match, tripContext.tripId);
        }
      }

      // Parse activity actions - more flexible patterns  
      const activityMatches = aiResponse.match(/(?:let me add|i'll add|adding)\s+([^.!?]*?activity[^.!?]*)/gi);
      if (activityMatches) {
        console.log('Found activity matches:', activityMatches);
        for (const match of activityMatches) {
          await this.executeActivityAction(match, tripContext.tripId);
        }
      }

      // If no matches found, log for debugging
      if (!routeMatches && !campgroundMatches && !activityMatches) {
        console.log('No action patterns found in AI response');
      }

    } catch (error) {
      console.error('Error executing actions:', error);
    }
  }

  private async executeRouteAction(actionText: string, tripId: string): Promise<void> {
    console.log('Executing route action with text:', actionText);
    
    // Better parsing for "from X to Y" patterns
    const fromToMatch = actionText.match(/from\s+([^,]+),?\s+[^,]*\s+to\s+([^.!?]+)/i);
    if (fromToMatch) {
      const fromLocation = fromToMatch[1].trim();
      const toLocation = fromToMatch[2].trim();
      
      const action: SimpleAction = {
        type: 'add_route',
        tripId,
        data: {
          fromLocation,
          toLocation,
          routeDescription: 'Added by RV Harvey',
          miles: 25 // Default for scenic routes
        }
      };

      console.log('Executing route action:', action);
      const result = await simpleActions.executeAction(action);
      console.log('Route action result:', result);
      
      if (result.success) {
        toast({
          title: "🚍 RV Harvey Added a Route!",
          description: result.message,
          duration: 6000,
        });
      } else {
        console.error('Route action failed:', result);
        toast({
          title: "Route Failed",
          description: result.message,
          variant: "destructive"
        });
      }
    } else {
      console.log('No valid from/to pattern found in:', actionText);
    }
  }

  private async executeCampgroundAction(actionText: string, tripId: string): Promise<void> {
    const campgroundMatch = actionText.match(/add\s+([^.!?]*?campground[^.!?]*)/i);
    if (!campgroundMatch) return;

    const campgroundName = campgroundMatch[1].trim();
    const action: SimpleAction = {
      type: 'add_campground',
      tripId,
      data: {
        name: campgroundName,
        notes: 'Added by RV Harvey'
      }
    };

    const result = await simpleActions.executeAction(action);
    if (result.success) {
      toast({
        title: "Campground Added!",
        description: result.message,
      });
    }
  }

  private async executeActivityAction(actionText: string, tripId: string): Promise<void> {
    const activityMatch = actionText.match(/add\s+([^.!?]*?activity[^.!?]*)/i);
    if (!activityMatch) return;

    const activityName = activityMatch[1].trim();
    const action: SimpleAction = {
      type: 'add_activity',
      tripId,
      data: {
        name: activityName,
        description: 'Added by RV Harvey'
      }
    };

    const result = await simpleActions.executeAction(action);
    if (result.success) {
      toast({
        title: "Activity Added!",
        description: result.message,
      });
    }
  }
}

// Create singleton instance
export const aiAssistant = new AIAssistantService();