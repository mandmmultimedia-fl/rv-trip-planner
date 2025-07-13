import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Bot, 
  User, 
  Send, 
  Plus, 
  Trash2, 
  MessageSquare,
  Lightbulb,
  MapPin,
  Clock,
  AlertCircle
} from 'lucide-react';
import { useAIAssistant } from '@/hooks/use-ai-assistant';
import { TripContext } from '../services/ai-assistant';
import { useToast } from '@/hooks/use-toast';

interface AIAssistantChatProps {
  tripContext?: TripContext;
  className?: string;
}

export function AIAssistantChat({ tripContext, className = "" }: AIAssistantChatProps) {
  const [messageInput, setMessageInput] = useState('');
  const [quickSuggestions, setQuickSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const {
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
  } = useAIAssistant(tripContext?.tripId);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    return () => clearTimeout(timer);
  }, [currentConversation?.messages]);

  // Load quick suggestions when trip context changes
  useEffect(() => {
    if (tripContext && !currentConversation) {
      loadQuickSuggestions();
    }
  }, [tripContext, currentConversation]);

  const loadQuickSuggestions = async () => {
    if (!tripContext) return;
    
    try {
      const suggestions = await getQuickSuggestions(tripContext);
      setQuickSuggestions(suggestions);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const handleStartConversation = async (initialMessage?: string) => {
    try {
      const title = initialMessage?.slice(0, 50) + (initialMessage && initialMessage.length > 50 ? '...' : '') || 
                   `RV Trip Assistant - ${new Date().toLocaleDateString()}`;
      
      const conversationId = await startConversation(title, tripContext);
      
      if (initialMessage) {
        await handleSendMessage(initialMessage);
      }
      
      setShowSuggestions(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start conversation",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = async (message?: string) => {
    const messageToSend = message || messageInput.trim();
    if (!messageToSend) return;

    if (!currentConversation) {
      await handleStartConversation(messageToSend);
      setMessageInput('');
      return;
    }

    try {
      console.log('Sending message with tripContext:', tripContext);
      await sendMessage(messageToSend, currentConversation.id, tripContext);
      setMessageInput('');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleDeleteConversation = (conversationId: string) => {
    deleteConversation(conversationId);
    toast({
      title: "Conversation Deleted",
      description: "The conversation has been removed"
    });
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className={`flex flex-col h-full min-h-[400px] max-h-[600px] overflow-hidden ${className}`}>
      {/* Header */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" style={{ color: '#cc5500' }} />
            RV Harvey
          </CardTitle>
          <CardDescription>
            Your friendly RV travel expert and adventure planning companion
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error}
            <Button variant="link" size="sm" onClick={clearError} className="ml-2 p-0 h-auto">
              Dismiss
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-1 gap-4 min-h-0 flex-col md:flex-row">
        {/* Conversation List */}
        <Card className="w-full md:w-1/3 flex flex-col max-h-48 md:max-h-none">
          <CardHeader className="pb-3 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Conversations</h3>
              <Button size="sm" variant="outline" onClick={() => handleStartConversation()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 min-h-0">
            <ScrollArea className="h-full px-3 pb-3">
              {conversations.length === 0 ? (
                <div className="text-center text-muted-foreground text-sm py-4">
                  <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-50" />
                  <p className="text-xs">No conversations yet</p>
                  <p className="text-xs">Start chatting to get RV advice</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors hover:bg-muted ${
                        currentConversation?.id === conv.id ? 'bg-muted border-blue-200' : ''
                      }`}
                      onClick={() => loadConversation(conv.id)}
                    >
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium text-sm line-clamp-2">{conv.title}</h4>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteConversation(conv.id);
                          }}
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {conv.messages.length} messages
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(conv.lastUpdated)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Chat Area */}
        <Card className="flex-1 flex flex-col min-h-0">
          {currentConversation ? (
            <>
              {/* Messages */}
              <CardContent className="flex-1 p-0 min-h-0 overflow-hidden">
                <div className="h-[300px] md:h-[400px] p-4 overflow-y-auto">
                  <div className="space-y-4">
                    {currentConversation.messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          message.role === 'user' ? 'bg-blue-100' : 'bg-gray-100'
                        }`}>
                          {message.role === 'user' ? (
                            <User className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Bot className="h-4 w-4 text-gray-600" />
                          )}
                        </div>
                        <div className={`flex-1 max-w-[85%] md:max-w-[80%] ${message.role === 'user' ? 'text-right' : ''}`}>
                          <div className={`p-3 rounded-lg break-words ${
                            message.role === 'user' 
                              ? 'bg-blue-500 text-white ml-2 md:ml-4' 
                              : 'bg-gray-100 text-gray-900 mr-2 md:mr-4'
                          }`}>
                            <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 px-3">
                            {formatTimestamp(message.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))}
                    
                    {isLoading && (
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                          <Bot className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="flex-1 max-w-[80%]">
                          <div className="p-3 rounded-lg bg-gray-100 mr-4">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div ref={messagesEndRef} />
                </div>
              </CardContent>

              <Separator />

              {/* Input Area */}
              <CardContent className="p-4">
                <div className="flex gap-2">
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask about RV travel, routes, campgrounds, activities..."
                    disabled={isLoading}
                    className="flex-1"
                  />
                  <Button 
                    onClick={() => handleSendMessage()} 
                    disabled={isLoading || !messageInput.trim()}
                    size="sm"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            /* Welcome Screen */
            <div className="flex-1 flex flex-col min-h-0">
              {/* Welcome Content - Scrollable */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6">
                <div className="flex flex-col items-center text-center max-w-md mx-auto space-y-4">
                  <Bot className="h-12 w-12 md:h-16 md:w-16" style={{ color: '#cc5500' }} />
                  <h3 className="text-lg md:text-xl font-semibold">Hey there, fellow RV adventurers! I'm RV Harvey!</h3>
                  
                  <div className="text-muted-foreground text-sm md:text-base space-y-3">
                    <p>
                      Boy oh boy, do I LOVE talking about RV trips! I've been planning the most incredible family 
                      road trip adventures for years, and let me tell you - this is gonna be WHEEL-Y amazing!
                    </p>
                    <p>
                      I'm here to help with routes, campgrounds, and making in-tents memories on the road! 
                      Why did the RV go to therapy? Because it had too much emotional baggage! 😄
                    </p>
                  </div>

                  {/* Quick Suggestions */}
                  {showSuggestions && quickSuggestions.length > 0 && (
                    <div className="w-full space-y-3 mt-6">
                      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Lightbulb className="h-4 w-4" />
                        Quick Suggestions
                      </div>
                      <div className="space-y-2">
                        {quickSuggestions.map((suggestion, index) => (
                          <Button
                            key={index}
                            variant="outline"
                            className="w-full text-left justify-start h-auto p-3 whitespace-normal text-wrap break-words"
                            onClick={() => handleStartConversation(suggestion)}
                          >
                            <MessageSquare className="h-4 w-4 mr-2 flex-shrink-0" />
                            <span className="text-sm break-words">{suggestion}</span>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Input Area - Fixed at Bottom */}
              <div className="flex-shrink-0 p-4 border-t">
                <div className="flex gap-2 max-w-md mx-auto">
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Start a conversation..."
                    className="flex-1 text-sm"
                  />
                  <Button 
                    onClick={() => handleSendMessage()} 
                    disabled={!messageInput.trim()}
                    size="sm"
                    className="flex-shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}