import { useState, useEffect, useRef, useCallback } from 'react';

interface UseTextToSpeechReturn {
  isSpeaking: boolean;
  isPaused: boolean;
  isSupported: boolean;
  speak: (text: string, options?: SpeechSynthesisUtterance) => void;
  speakAsRVHarvey: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  voices: SpeechSynthesisVoice[];
  setVoice: (voice: SpeechSynthesisVoice) => void;
  setRate: (rate: number) => void;
  setPitch: (pitch: number) => void;
  setVolume: (volume: number) => void;
}

export function useTextToSpeech(): UseTextToSpeechReturn {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRateState] = useState(1.1); // Slightly faster for enthusiasm
  const [pitch, setPitchState] = useState(0.9); // Slightly lower for more masculine voice
  const [volume, setVolumeState] = useState(0.9);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setIsSupported(true);
      
      const loadVoices = () => {
        const availableVoices = speechSynthesis.getVoices();
        setVoices(availableVoices);
        
        // Find a good default voice for RV Harvey (Clark Griswold-like)
        // Priority: US male voices that sound enthusiastic
        const defaultVoice = availableVoices.find(voice => 
          voice.lang.includes('en-US') && 
          (voice.name.toLowerCase().includes('male') || 
           voice.name.toLowerCase().includes('david') ||
           voice.name.toLowerCase().includes('alex') ||
           voice.name.toLowerCase().includes('tom') ||
           voice.name.toLowerCase().includes('fred'))
        ) || availableVoices.find(voice => 
          voice.lang.startsWith('en-US')
        ) || availableVoices.find(voice => 
          voice.lang.startsWith('en') && !voice.name.toLowerCase().includes('female')
        ) || availableVoices.find(voice => voice.lang.startsWith('en')) || availableVoices[0];
        
        if (defaultVoice) {
          setSelectedVoice(defaultVoice);
        }
      };

      loadVoices();
      speechSynthesis.onvoiceschanged = loadVoices;

      return () => {
        speechSynthesis.onvoiceschanged = null;
      };
    } else {
      setIsSupported(false);
    }
  }, []);

  const speak = useCallback((text: string, options?: Partial<SpeechSynthesisUtterance>) => {
    if (!isSupported) return;

    // Stop any current speech
    speechSynthesis.cancel();

    // Process text for better Clark Griswold delivery
    const processedText = text
      .replace(/!/g, '!') // Keep exclamation enthusiasm
      .replace(/\?/g, '?') // Keep question inflection
      .replace(/\.\.\./g, '... ') // Add pauses for dramatic effect
      .replace(/wheel-y/gi, 'really') // Fix pun pronunciation
      .replace(/rv/gi, 'R-V') // Spell out RV for better pronunciation
      .replace(/in-tents/gi, 'intense'); // Fix camping pun

    const utterance = new SpeechSynthesisUtterance(processedText);
    
    // Apply RV Harvey voice settings for Clark Griswold personality
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    // Clark Griswold voice characteristics
    utterance.rate = options?.rate ?? rate; // Enthusiastic but clear
    utterance.pitch = options?.pitch ?? pitch; // Slightly lower for dad voice
    utterance.volume = options?.volume ?? volume;
    
    // Enhanced emphasis for enthusiasm
    if (text.includes('!') || text.includes('amazing') || text.includes('best') || text.includes('vacation')) {
      utterance.rate = Math.min(utterance.rate * 1.1, 2); // Slightly faster for excitement
      utterance.pitch = Math.min(utterance.pitch + 0.1, 2); // Slightly higher for enthusiasm
    }

    // Apply any custom options
    if (options) {
      Object.assign(utterance, options);
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onpause = () => {
      setIsPaused(true);
    };

    utterance.onresume = () => {
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utteranceRef.current = utterance;
    speechSynthesis.speak(utterance);
  }, [isSupported, selectedVoice, rate, pitch, volume]);

  const pause = useCallback(() => {
    if (isSupported && isSpeaking) {
      speechSynthesis.pause();
    }
  }, [isSupported, isSpeaking]);

  const resume = useCallback(() => {
    if (isSupported && isPaused) {
      speechSynthesis.resume();
    }
  }, [isSupported, isPaused]);

  const stop = useCallback(() => {
    if (isSupported) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, [isSupported]);

  const setVoice = useCallback((voice: SpeechSynthesisVoice) => {
    setSelectedVoice(voice);
  }, []);

  const setRate = useCallback((newRate: number) => {
    setRateState(Math.max(0.1, Math.min(10, newRate)));
  }, []);

  const setPitch = useCallback((newPitch: number) => {
    setPitchState(Math.max(0, Math.min(2, newPitch)));
  }, []);

  const setVolume = useCallback((newVolume: number) => {
    setVolumeState(Math.max(0, Math.min(1, newVolume)));
  }, []);

  // Special method for RV Harvey with optimized Clark Griswold settings
  const speakAsRVHarvey = useCallback((text: string) => {
    if (!isSupported) return;

    // Enhanced voice selection specifically for RV Harvey
    const harveysVoice = voices.find(voice => 
      voice.lang.includes('en-US') && 
      (voice.name.toLowerCase().includes('david') ||
       voice.name.toLowerCase().includes('alex') ||
       voice.name.toLowerCase().includes('tom') ||
       voice.name.toLowerCase().includes('fred') ||
       voice.name.toLowerCase().includes('daniel') ||
       voice.name.toLowerCase().includes('male'))
    ) || selectedVoice;

    speak(text, {
      voice: harveysVoice,
      rate: 1.15, // Enthusiastic pace
      pitch: 0.85, // Dad voice territory
      volume: 0.95 // Clear and present
    });
  }, [isSupported, voices, selectedVoice, speak]);

  return {
    isSpeaking,
    isPaused,
    isSupported,
    speak,
    speakAsRVHarvey,
    pause,
    resume,
    stop,
    voices,
    setVoice,
    setRate,
    setPitch,
    setVolume
  };
}