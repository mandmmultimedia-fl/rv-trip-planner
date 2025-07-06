import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send, User, Bot, MapPin, Calendar, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
}

interface EnhancedHarveyChatProps {
  tripId: number;
  context?: string;
  initialMessage?: string;
  onAddToTrip?: (item: any) => void;
}

export function EnhancedHarveyChat({ 
  tripId, 
  context = "general", 
  initialMessage,
  onAddToTrip 
}: EnhancedHarveyChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const chatMutation = useMutation({
    mutationFn: async (data: { message: string; conversationHistory: ChatMessage[] }) => {
      return apiRequest(`/api/trips/${tripId}/chat-with-harvey`, {
        method: 'POST',
        body: JSON.stringify({
          message: data.message,
          context,
          conversationHistory: data.conversationHistory
        })
      });
    },
    onSuccess: (data) => {
      const aiMessage: ChatMessage = {
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        suggestions: extractSuggestions(data.reply)
      };
      setMessages(prev => [...prev, aiMessage]);
      setIsLoading(false);
    },
    onError: (error) => {
      toast({
        title: "Chat Error",
        description: "RV Harvey is having trouble responding. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
    }
  });

  useEffect(() => {
    if (initialMessage) {
      const welcomeMessage: ChatMessage = {
        role: 'assistant',
        content: initialMessage,
        timestamp: new Date().toISOString()
      };
      setMessages([welcomeMessage]);
    }
  }, [initialMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const extractSuggestions = (content: string): string[] => {
    // Simple extraction of suggestions from AI response
    const suggestionPatterns = [
      /I recommend (.*?)(?:\.|,|!)/gi,
      /You should visit (.*?)(?:\.|,|!)/gi,
      /Consider staying at (.*?)(?:\.|,|!)/gi,
      /Try the (.*?)(?:\.|,|!)/gi
    ];
    
    const suggestions: string[] = [];
    suggestionPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const suggestion = match.replace(pattern, '$1').trim();
          if (suggestion.length > 5 && suggestion.length < 100) {
            suggestions.push(suggestion);
          }
        });
      }
    });
    
    return suggestions.slice(0, 3); // Limit to 3 suggestions
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    // Prepare conversation history for context
    const conversationHistory = [...messages, userMessage].map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    chatMutation.mutate({
      message: userMessage.content,
      conversationHistory
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const addSuggestionToTrip = (suggestion: string) => {
    if (onAddToTrip) {
      // Parse the suggestion to determine type and create appropriate trip item
      const item = {
        type: 'activity', // Default to activity
        name: suggestion,
        source: 'rv-harvey',
        addedAt: new Date().toISOString()
      };
      onAddToTrip(item);
      toast({
        title: "Added to Trip",
        description: `"${suggestion}" has been added to your itinerary.`
      });
    }
  };

  const quickPrompts = [
    "What are the best RV parks along this route?",
    "Suggest family-friendly activities for our trip",
    "Where should we stop for fuel?",
    "What's the weather like for our travel dates?",
    "Recommend local restaurants and dining",
    "Any hidden gems or roadside attractions?"
  ];

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-forest-600" />
          Chat with RV Harvey
          <Badge variant="outline" className="ml-auto">AI Assistant</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Messages */}
        <ScrollArea className="h-96 w-full border rounded-lg p-4">
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <Bot className="h-12 w-12 mx-auto mb-4 text-forest-600" />
                <p className="text-lg font-medium">Hey there, fellow road warriors!</p>
                <p className="text-sm">RV Harvey here, ready to plan your adventure of a lifetime! What can I help you with today?</p>
              </div>
            )}
            
            {messages.map((message, index) => (
              <div key={index} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex gap-3 max-w-[80%] ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    message.role === 'user' 
                      ? 'bg-blue-100 text-blue-600' 
                      : 'bg-forest-100 text-forest-600'
                  }`}>
                    {message.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </div>
                  <div className={`rounded-lg p-3 ${
                    message.role === 'user' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-900'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </p>
                    
                    {/* Suggestions */}
                    {message.suggestions && message.suggestions.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-medium opacity-80">Quick Actions:</p>
                        {message.suggestions.map((suggestion, idx) => (
                          <Button
                            key={idx}
                            variant="outline"
                            size="sm"
                            className="text-xs h-auto p-2 mr-2 mb-1"
                            onClick={() => addSuggestionToTrip(suggestion)}
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Add "{suggestion.slice(0, 30)}..."
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full bg-forest-100 text-forest-600 flex items-center justify-center">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Quick Prompts */}
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Quick Questions:</p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="text-xs h-auto p-2"
                  onClick={() => setInputMessage(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Message Input */}
        <div className="flex gap-2">
          <Input
            placeholder="Ask RV Harvey anything about your trip..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="flex-1"
          />
          <Button 
            onClick={sendMessage}
            disabled={isLoading || !inputMessage.trim()}
            className="px-3"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}