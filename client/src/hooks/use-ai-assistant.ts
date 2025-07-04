import { useState, useEffect } from 'react';
import { aiAssistant, AIMessage, AIConversation, TripContext } from '../services/ai-assistant';

export interface UseAIAssistantResult {
  conversations: AIConversation[];
  currentConversation: AIConversation | null;
  isLoading: boolean;
  error: string | null;
  startConversation: (title: string, tripContext?: TripContext) => Promise<string>;
  sendMessage: (message: string, tripContext?: TripContext) => Promise<void>;
  loadConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  clearError: () => void;
  getQuickSuggestions: (tripContext: TripContext) => Promise<string[]>;
  getLocationAdvice: (location: string, rvType: string) => Promise<string>;
}

export function useAIAssistant(tripId?: string): UseAIAssistantResult {
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<AIConversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, [tripId]);

  const loadConversations = () => {
    try {
      if (tripId) {
        const tripConversations = aiAssistant.getTripConversations(tripId);
        setConversations(tripConversations);
      } else {
        const allConversations = aiAssistant.getAllConversations();
        setConversations(allConversations);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations');
    }
  };

  const startConversation = async (title: string, tripContext?: TripContext): Promise<string> => {
    setIsLoading(true);
    setError(null);

    try {
      const conversationId = await aiAssistant.startConversation(title, tripContext);
      const newConversation = aiAssistant.getConversation(conversationId);
      
      if (newConversation) {
        setCurrentConversation(newConversation);
        setConversations(prev => [newConversation, ...prev]);
      }
      
      return conversationId;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start conversation';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async (message: string, tripContext?: TripContext): Promise<void> => {
    if (!currentConversation) {
      throw new Error('No active conversation');
    }

    setIsLoading(true);
    setError(null);

    try {
      const aiMessage = await aiAssistant.sendMessage(message, currentConversation.id, tripContext);
      
      // Update current conversation
      const updatedConversation = aiAssistant.getConversation(currentConversation.id);
      if (updatedConversation) {
        setCurrentConversation(updatedConversation);
        
        // Update conversations list
        setConversations(prev => 
          prev.map(conv => 
            conv.id === updatedConversation.id ? updatedConversation : conv
          )
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const loadConversation = (conversationId: string) => {
    try {
      const conversation = aiAssistant.getConversation(conversationId);
      if (conversation) {
        setCurrentConversation(conversation);
      } else {
        setError('Conversation not found');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversation');
    }
  };

  const deleteConversation = (conversationId: string) => {
    try {
      const success = aiAssistant.deleteConversation(conversationId);
      if (success) {
        // Remove from conversations list
        setConversations(prev => prev.filter(conv => conv.id !== conversationId));
        
        // Clear current conversation if it was deleted
        if (currentConversation?.id === conversationId) {
          setCurrentConversation(null);
        }
      } else {
        setError('Failed to delete conversation');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete conversation');
    }
  };

  const clearError = () => {
    setError(null);
  };

  const getQuickSuggestions = async (tripContext: TripContext): Promise<string[]> => {
    setError(null);
    
    try {
      return await aiAssistant.getQuickSuggestions(tripContext);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get suggestions';
      setError(errorMessage);
      return [];
    }
  };

  const getLocationAdvice = async (location: string, rvType: string): Promise<string> => {
    setError(null);
    
    try {
      return await aiAssistant.getLocationAdvice(location, rvType);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get location advice';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  return {
    conversations,
    currentConversation,
    isLoading,
    error,
    startConversation,
    sendMessage,
    loadConversation,
    deleteConversation,
    clearError,
    getQuickSuggestions,
    getLocationAdvice
  };
}