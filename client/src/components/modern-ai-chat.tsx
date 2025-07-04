import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  Bot, 
  User, 
  Send, 
  Plus, 
  Trash2, 
  MessageSquare,
  Lightbulb,
  Clock,
  Maximize2,
  Minimize2,
  MoreVertical,
  Copy,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useAIAssistant } from '@/hooks/use-ai-assistant';
import { TripContext } from '../services/ai-assistant';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ModernAIChatProps {
  tripContext?: TripContext;
  className?: string;
}

export function ModernAIChat({ tripContext, className = "" }: ModernAIChatProps) {
  const [messageInput, setMessageInput] = useState('');
  const [quickSuggestions, setQuickSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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

  // Auto-scroll to bottom with improved timing
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 100);
    return () => clearTimeout(timer);
  }, [currentConversation?.messages]);

  // Load quick suggestions when trip context changes
  useEffect(() => {
    if (tripContext && !currentConversation) {
      loadQuickSuggestions();
    }
  }, [tripContext, currentConversation]);

  // Focus input when conversation starts
  useEffect(() => {
    if (currentConversation) {
      inputRef.current?.focus();
    }
  }, [currentConversation]);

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
    if (!tripContext) {
      toast({
        title: "No Trip Context",
        description: "Please select a trip to chat with RV Harvey",
        variant: "destructive"
      });
      return;
    }

    try {
      await startConversation(initialMessage || "New Conversation", tripContext);
      setShowSuggestions(false);
      inputRef.current?.focus();
    } catch (error) {
      toast({
        title: "Failed to Start",
        description: "Could not start conversation with RV Harvey",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = async () => {
    const messageToSend = messageInput.trim();
    if (!messageToSend) return;

    if (!currentConversation) {
      await handleStartConversation(messageToSend);
      setMessageInput('');
      return;
    }

    try {
      await sendMessage(messageToSend, tripContext);
      setMessageInput('');
      inputRef.current?.focus();
    } catch (error) {
      toast({
        title: "Message Failed",
        description: "Could not send message to RV Harvey",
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

  const handleSuggestionClick = (suggestion: string) => {
    if (currentConversation) {
      setMessageInput(suggestion);
      inputRef.current?.focus();
    } else {
      handleStartConversation(suggestion);
    }
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copied",
      description: "Message copied to clipboard"
    });
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className={`flex flex-col h-full bg-white dark:bg-gray-900 rounded-lg border shadow-sm ${className}`}>
      {/* Modern Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-orange-100 dark:from-gray-800 dark:to-gray-700 rounded-t-lg">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-orange-500 text-white font-bold">
              <Bot className="h-5 w-5" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">RV Harvey</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">Your AI Travel Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {conversations.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2"
          >
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Chat Area */}
      <div className={`flex-1 flex flex-col min-h-0 ${isExpanded ? 'h-[600px]' : 'h-[400px]'}`}>
        {currentConversation ? (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900">
              {currentConversation.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarFallback className={
                      message.role === 'user' 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-orange-500 text-white'
                    }>
                      {message.role === 'user' ? (
                        <User className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className={`flex-1 max-w-[80%] ${message.role === 'user' ? 'text-right' : ''}`}>
                    <div className="group relative">
                      <div className={`p-4 rounded-2xl shadow-sm ${
                        message.role === 'user' 
                          ? 'bg-blue-500 text-white ml-4' 
                          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white mr-4 border'
                      }`}>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                      </div>
                      
                      {/* Message Actions */}
                      <div className={`flex items-center gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity ${
                        message.role === 'user' ? 'justify-end mr-4' : 'ml-4'
                      }`}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyMessage(message.content)}
                          className="h-6 px-2 text-xs"
                        >
                          <Copy className="h-3 w-3 mr-1" />
                          Copy
                        </Button>
                        <span className="text-xs text-gray-500">
                          {formatTimestamp(message.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-orange-500 text-white">
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 max-w-[80%]">
                    <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border shadow-sm mr-4">
                      <div className="flex items-center gap-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" />
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                          <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">RV Harvey is thinking...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t bg-white dark:bg-gray-800">
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <div className="relative">
                    <Input
                      ref={inputRef}
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Ask RV Harvey about routes, campgrounds, activities..."
                      disabled={isLoading}
                      className="pr-12 py-3 text-sm rounded-xl border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={isLoading || !messageInput.trim()}
                      size="sm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 bg-orange-500 hover:bg-orange-600 rounded-lg"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* Welcome Screen */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-gray-50 dark:bg-gray-900">
            <Avatar className="h-20 w-20 mb-4">
              <AvatarFallback className="bg-orange-500 text-white text-2xl">
                <Bot className="h-10 w-10" />
              </AvatarFallback>
            </Avatar>
            
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Hey there, fellow RV adventurer!
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md leading-relaxed">
              I'm RV Harvey, your enthusiastic travel companion! Ready to make this trip absolutely WHEEL-Y amazing? 
              Ask me anything about routes, campgrounds, or RV tips!
            </p>

            {/* Quick Suggestions */}
            {showSuggestions && quickSuggestions.length > 0 && (
              <div className="w-full max-w-md space-y-3">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-orange-500" />
                  Get started with these suggestions:
                </p>
                <div className="space-y-2">
                  {quickSuggestions.map((suggestion, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left justify-start p-4 h-auto text-wrap border-orange-200 hover:border-orange-300 hover:bg-orange-50 dark:hover:bg-gray-800"
                    >
                      <MessageSquare className="h-4 w-4 mr-3 flex-shrink-0 text-orange-500" />
                      <span className="text-sm">{suggestion}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Manual Start */}
            <div className="mt-6 w-full max-w-md">
              <div className="relative">
                <Input
                  ref={inputRef}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your question here..."
                  className="pr-12 py-3 text-sm rounded-xl border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                />
                <Button
                  onClick={() => handleStartConversation(messageInput)}
                  disabled={isLoading || !messageInput.trim()}
                  size="sm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 bg-orange-500 hover:bg-orange-600 rounded-lg"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Conversation History Sidebar (when expanded) */}
      {isExpanded && conversations.length > 0 && (
        <div className="border-t bg-gray-50 dark:bg-gray-800 p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-sm text-gray-900 dark:text-white">Recent Conversations</h4>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStartConversation("New Conversation")}
              className="h-7 px-2 text-xs"
            >
              <Plus className="h-3 w-3 mr-1" />
              New
            </Button>
          </div>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {conversations.slice(0, 3).map((conv) => (
              <div
                key={conv.id}
                className={`p-2 rounded-lg border cursor-pointer transition-colors hover:bg-white dark:hover:bg-gray-700 ${
                  currentConversation?.id === conv.id ? 'bg-white dark:bg-gray-700 border-orange-200' : 'bg-gray-100 dark:bg-gray-900'
                }`}
                onClick={() => loadConversation(conv.id)}
              >
                <div className="flex justify-between items-start">
                  <h5 className="font-medium text-xs line-clamp-1 text-gray-900 dark:text-white">{conv.title}</h5>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-5 w-5 p-0">
                        <MoreVertical className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => deleteConversation(conv.id)}>
                        <Trash2 className="h-3 w-3 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs h-4">
                    {conv.messages.length}
                  </Badge>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTimestamp(conv.lastUpdated)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-4 border-t bg-red-50 dark:bg-red-900/20">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearError}
              className="ml-auto h-6 px-2 text-xs"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}