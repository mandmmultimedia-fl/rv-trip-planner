import { useState, useCallback } from 'react';

interface GoogleTTSOptions {
  voice?: string;
  languageCode?: string;
  speakingRate?: number;
  pitch?: number;
}

export function useGoogleTTS() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);

  const checkSupport = useCallback(async () => {
    try {
      const response = await fetch('/api/tts/status');
      const data = await response.json();
      setIsSupported(data.available);
      return data.available;
    } catch (error) {
      console.error('Failed to check TTS support:', error);
      setIsSupported(false);
      return false;
    }
  }, []);

  const synthesizeRVHarvey = useCallback(async (text: string): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/tts/rv-harvey', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (response.ok) {
        // Get audio blob and create URL
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        return audioUrl;
      } else if (response.status === 503) {
        // Google TTS not available, use browser fallback
        const data = await response.json();
        if (data.fallback === 'browser') {
          return null; // Indicates browser fallback should be used
        }
      }
      
      throw new Error('Failed to synthesize speech');
    } catch (error) {
      console.error('Google TTS error:', error);
      setError(error instanceof Error ? error.message : 'TTS failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const synthesize = useCallback(async (text: string, options?: GoogleTTSOptions): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/tts/synthesize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, voiceOptions: options }),
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        return audioUrl;
      } else if (response.status === 503) {
        return null; // Browser fallback
      }
      
      throw new Error('Failed to synthesize speech');
    } catch (error) {
      console.error('Google TTS error:', error);
      setError(error instanceof Error ? error.message : 'TTS failed');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getVoices = useCallback(async () => {
    try {
      const response = await fetch('/api/tts/voices');
      const data = await response.json();
      return data.voices || [];
    } catch (error) {
      console.error('Failed to fetch voices:', error);
      return [];
    }
  }, []);

  return {
    isLoading,
    error,
    isSupported,
    checkSupport,
    synthesizeRVHarvey,
    synthesize,
    getVoices,
  };
}