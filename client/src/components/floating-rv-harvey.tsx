import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Bot, 
  User, 
  Send, 
  X, 
  Minimize2,
  MessageSquare,
  Lightbulb,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Plus,
  Check,
  AlertCircle
} from 'lucide-react';
import { useAIAssistant } from '@/hooks/use-ai-assistant';
import { useSpeechRecognition } from '@/hooks/use-speech-recognition';
import { useTextToSpeech } from '@/hooks/use-text-to-speech';
import { useGoogleTTS } from '@/hooks/use-google-tts';
import { TripContext } from '../services/ai-assistant';
import { simpleActions, SimpleAction } from '../services/simple-actions';
import { useToast } from '@/hooks/use-toast';

interface FloatingRVHarveyProps {
  tripContext?: TripContext;
}

export function FloatingRVHarvey({ tripContext }: FloatingRVHarveyProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [quickSuggestions, setQuickSuggestions] = useState<string[]>([]);
  const [pendingActions, setPendingActions] = useState<SimpleAction[]>([]);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [lastClickTime, setLastClickTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const {
    currentConversation,
    isLoading,
    startConversation,
    sendMessage,
    getQuickSuggestions
  } = useAIAssistant(tripContext?.tripId);

  // Voice capabilities
  const {
    isListening,
    transcript,
    isSupported: speechSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useSpeechRecognition();

  const {
    isSpeaking,
    isSupported: ttsSupported,
    speak,
    speakAsRVHarvey,
    stop: stopSpeaking
  } = useTextToSpeech();

  const {
    synthesizeRVHarvey: googleSynthesizeRVHarvey,
    isSupported: googleTTSSupported,
    checkSupport: checkGoogleTTSSupport
  } = useGoogleTTS();

  // Auto-scroll to bottom
  useEffect(() => {
    if (isOpen && !isMinimized) {
      const timer = setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [currentConversation?.messages, isOpen, isMinimized]);

  // Load suggestions when opened
  useEffect(() => {
    if (isOpen && !currentConversation && tripContext) {
      loadQuickSuggestions();
    }
  }, [isOpen, currentConversation, tripContext]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && !isMinimized && currentConversation) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized, currentConversation]);

  // Handle speech recognition results
  useEffect(() => {
    if (transcript && !isListening) {
      setMessageInput(transcript);
      resetTranscript();
      inputRef.current?.focus();
    }
  }, [transcript, isListening, resetTranscript]);

  // Enhanced auto-speak using Google Cloud TTS with browser fallback
  useEffect(() => {
    if (autoSpeak && currentConversation && currentConversation.messages.length > 0) {
      const lastMessage = currentConversation.messages[currentConversation.messages.length - 1];
      if (lastMessage.role === 'assistant' && !isSpeaking) {
        handleRVHarveySpeech(lastMessage.content);
      }
    }
  }, [currentConversation?.messages, autoSpeak, isSpeaking]);

  // Enhanced speech function with Google Cloud TTS + browser fallback
  const handleRVHarveySpeech = async (text: string) => {
    try {
      // First, try Google Cloud TTS for superior quality
      if (googleTTSSupported !== false) {
        const audioUrl = await googleSynthesizeRVHarvey(text);
        if (audioUrl) {
          // Play the high-quality Google TTS audio
          const audio = new Audio(audioUrl);
          audio.play().catch(error => {
            console.warn('Failed to play Google TTS audio, falling back to browser TTS:', error);
            // Fallback to browser TTS
            if (speakAsRVHarvey) {
              speakAsRVHarvey(text);
            } else {
              speak(text);
            }
          });
          return;
        }
      }
      
      // Fallback to enhanced browser TTS
      if (speakAsRVHarvey) {
        speakAsRVHarvey(text);
      } else {
        speak(text);
      }
    } catch (error) {
      console.error('Speech synthesis error:', error);
      // Final fallback to basic browser TTS
      speak(text);
    }
  };

  // Initialize Google TTS support check
  useEffect(() => {
    if (googleTTSSupported === null) {
      checkGoogleTTSSupport();
    }
  }, [googleTTSSupported, checkGoogleTTSSupport]);

  const loadQuickSuggestions = async () => {
    if (!tripContext) return;
    
    try {
      const suggestions = await getQuickSuggestions(tripContext);
      setQuickSuggestions(suggestions.slice(0, 3)); // Show only 3 for compact view
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    setIsMinimized(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    setIsMinimized(false);
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const handleStartConversation = async (initialMessage?: string) => {
    try {
      // Start conversation with or without trip context
      await startConversation(initialMessage || "New Conversation", tripContext);
      inputRef.current?.focus();
    } catch (error) {
      toast({
        title: "Failed to Start Chat",
        description: "Could not connect to RV Harvey",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = async (e?: React.MouseEvent) => {
    // Prevent default and stop propagation
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Debounce rapid clicks (prevent clicks within 1 second)
    const now = Date.now();
    if (now - lastClickTime < 1000) {
      console.log('Preventing rapid click');
      return;
    }
    setLastClickTime(now);
    
    const messageToSend = messageInput.trim();
    if (!messageToSend || isLoading) return; // Prevent multiple submissions

    // Clear input immediately to prevent multiple submissions
    setMessageInput('');

    if (!currentConversation) {
      try {
        await handleStartConversation(messageToSend);
      } catch (error) {
        setMessageInput(messageToSend); // Restore on error
      }
      return;
    }

    try {
      await sendMessage(messageToSend, tripContext);
      inputRef.current?.focus();
    } catch (error) {
      // Restore message on error
      setMessageInput(messageToSend);
      toast({
        title: "Message Failed",
        description: "Could not send message",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (isLoading) return; // Prevent clicks during loading
    
    if (currentConversation) {
      setMessageInput(suggestion);
      inputRef.current?.focus();
    } else {
      handleStartConversation(suggestion);
    }
  };

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const toggleAutoSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
    }
    setAutoSpeak(!autoSpeak);
  };

  const executeAction = async (action: SimpleAction) => {
    try {
      // Execute action with optional trip context
      const result = await simpleActions.executeAction(action);
      
      if (result.success) {
        toast({
          title: "🚍 RV Harvey Added Something!",
          description: result.message,
          duration: 6000, // Show longer for navigation instructions
        });
        
        // Remove from pending actions
        setPendingActions(prev => prev.filter(a => a !== action));
      } else {
        toast({
          title: "Action Failed",
          description: result.message,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Action Error",
        description: "Failed to execute action",
        variant: "destructive"
      });
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!isOpen) {
    // Floating button
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={handleOpen}
          className="h-14 w-14 rounded-full bg-orange-500 hover:bg-orange-600 shadow-lg hover:shadow-xl transition-all duration-200 group"
          size="lg"
        >
          <Bot className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
        </Button>
        
        {/* Tooltip */}
        <div className="absolute bottom-16 right-0 bg-gray-900 text-white text-sm px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          Chat with RV Harvey
          <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Card className={`w-80 shadow-2xl transition-all duration-300 ${
        isMinimized ? 'h-16' : 'h-96'
      }`}>
        {/* Header */}
        <CardHeader className="p-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-white text-orange-500 font-bold text-sm">
                  <Bot className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-sm font-semibold">RV Harvey</CardTitle>
                <p className="text-xs opacity-90">Your AI Travel Assistant</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1">
              {currentConversation && (
                <Badge variant="secondary" className="text-xs h-5 bg-white/20 text-white border-white/30">
                  {currentConversation.messages.length}
                </Badge>
              )}
              
              {/* Voice Controls */}
              {ttsSupported && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleAutoSpeak}
                  className={`h-6 w-6 p-0 text-white hover:bg-white/20 ${autoSpeak ? 'bg-white/20' : ''}`}
                  title={autoSpeak ? 'Disable auto-speak' : 'Enable auto-speak'}
                >
                  {isSpeaking ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                </Button>
              )}
              
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMinimize}
                className="h-6 w-6 p-0 text-white hover:bg-white/20"
              >
                <Minimize2 className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClose}
                className="h-6 w-6 p-0 text-white hover:bg-white/20"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {!isMinimized && (
          <CardContent className="p-0 flex flex-col h-80">
            {currentConversation ? (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-3 bg-gray-50 space-y-3">
                  {currentConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                      <Avatar className="h-6 w-6 flex-shrink-0">
                        <AvatarFallback className={
                          message.role === 'user' 
                            ? 'bg-blue-500 text-white text-xs' 
                            : 'bg-orange-500 text-white text-xs'
                        }>
                          {message.role === 'user' ? (
                            <User className="h-3 w-3" />
                          ) : (
                            <Bot className="h-3 w-3" />
                          )}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className={`flex-1 max-w-[75%] ${message.role === 'user' ? 'text-right' : ''}`}>
                        <div className={`p-2 rounded-lg text-xs ${
                          message.role === 'user' 
                            ? 'bg-blue-500 text-white ml-2' 
                            : 'bg-white text-gray-900 mr-2 border'
                        }`}>
                          <p className="leading-relaxed whitespace-pre-wrap break-words">
                            {message.content}
                          </p>
                        </div>
                        <p className={`text-xs text-gray-500 mt-1 px-2 ${
                          message.role === 'user' ? 'text-right' : ''
                        }`}>
                          {formatTimestamp(message.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                  
                  {isLoading && (
                    <div className="flex gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="bg-orange-500 text-white text-xs">
                          <Bot className="h-3 w-3" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 max-w-[75%]">
                        <div className="p-2 rounded-lg bg-white border mr-2">
                          <div className="flex items-center gap-1">
                            <div className="flex space-x-1">
                              <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce" />
                              <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} />
                              <div className="w-1 h-1 bg-orange-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} />
                            </div>
                            <span className="text-xs text-gray-600">Thinking...</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-3 border-t bg-white">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        ref={inputRef}
                        value={messageInput || transcript}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={isListening ? "Listening..." : "Ask RV Harvey..."}
                        disabled={isLoading}
                        className={`text-xs h-8 pr-8 ${isListening ? 'border-orange-300 bg-orange-50' : ''}`}
                      />
                      {speechSupported && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleVoiceInput}
                          disabled={isLoading}
                          className={`absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0 ${
                            isListening ? 'text-orange-600 bg-orange-100' : 'text-gray-400 hover:text-orange-500'
                          }`}
                        >
                          {isListening ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
                        </Button>
                      )}
                    </div>
                    <Button
                      onClick={handleSendMessage}
                      disabled={isLoading || (!messageInput.trim() && !transcript.trim())}
                      size="sm"
                      className="h-8 w-8 p-0 bg-orange-500 hover:bg-orange-600 disabled:opacity-50"
                      type="button"
                    >
                      <Send className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              /* Welcome Screen */
              <div className="flex-1 flex flex-col items-center justify-center p-4 text-center bg-gray-50">
                <Avatar className="h-12 w-12 mb-2">
                  <AvatarFallback className="bg-orange-500 text-white">
                    <Bot className="h-6 w-6" />
                  </AvatarFallback>
                </Avatar>
                
                <h3 className="text-sm font-semibold text-gray-900 mb-1">
                  Hey there, RV adventurer!
                </h3>
                <p className="text-xs text-gray-600 mb-3 leading-relaxed">
                  I'm here to help with routes, campgrounds, and RV tips!
                </p>

                {/* Quick Suggestions */}
                {quickSuggestions.length > 0 && (
                  <div className="w-full space-y-2 mb-3">
                    {quickSuggestions.map((suggestion, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="w-full text-left justify-start p-2 h-auto text-xs border-orange-200 hover:border-orange-300 hover:bg-orange-50"
                      >
                        <MessageSquare className="h-3 w-3 mr-2 flex-shrink-0 text-orange-500" />
                        <span className="text-xs line-clamp-2">{suggestion}</span>
                      </Button>
                    ))}
                  </div>
                )}

                {/* Manual Input */}
                <div className="w-full">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        ref={inputRef}
                        value={messageInput || transcript}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={isListening ? "Listening..." : "Type your question..."}
                        className={`text-xs h-8 pr-8 ${isListening ? 'border-orange-300 bg-orange-50' : ''}`}
                      />
                      {speechSupported && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleVoiceInput}
                          className={`absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0 ${
                            isListening ? 'text-orange-600 bg-orange-100' : 'text-gray-400 hover:text-orange-500'
                          }`}
                        >
                          {isListening ? <Mic className="h-3 w-3" /> : <MicOff className="h-3 w-3" />}
                        </Button>
                      )}
                    </div>
                    <Button
                      onClick={() => (messageInput.trim() || transcript.trim()) && handleStartConversation(messageInput || transcript)}
                      disabled={isLoading || (!messageInput.trim() && !transcript.trim())}
                      size="sm"
                      className="h-8 w-8 p-0 bg-orange-500 hover:bg-orange-600"
                    >
                      <Send className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}