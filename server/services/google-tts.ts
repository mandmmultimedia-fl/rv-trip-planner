import { TextToSpeechClient } from '@google-cloud/text-to-speech';

// Initialize TTS client
let ttsClient: TextToSpeechClient | null = null;

function initializeTTS() {
  try {
    // Check if we have Google Cloud credentials
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_CLOUD_PROJECT) {
      ttsClient = new TextToSpeechClient();
      console.log('Google Cloud Text-to-Speech client initialized successfully');
    } else {
      console.log('Google Cloud credentials not found - TTS will use browser fallback');
    }
  } catch (error) {
    console.error('Failed to initialize Google Cloud TTS client:', error);
  }
}

// Initialize on module load
initializeTTS();

// Enhanced RV Harvey speech with Google Cloud TTS
export async function synthesizeRVHarveySpeech(text: string): Promise<Buffer | null> {
  if (!ttsClient) {
    console.log('Google TTS not available, using browser fallback');
    return null;
  }

  try {
    // Enhanced text processing for RV Harvey with SSML
    const enhancedText = `
      <speak>
        <prosody rate="1.2" pitch="-20%">
          <emphasis level="moderate">${text}</emphasis>
        </prosody>
        <break time="300ms"/>
      </speak>
    `;

    const request = {
      input: { ssml: enhancedText },
      voice: {
        languageCode: 'en-US',
        name: 'en-US-Neural2-D', // Best male voice for Clark Griswold
        ssmlGender: 'MALE' as const,
      },
      audioConfig: {
        audioEncoding: 'MP3' as const,
        speakingRate: 1.2, // Enthusiastic Clark Griswold pace
        pitch: -2.0, // Dad voice territory
        volumeGainDb: 2.0, // Slightly louder for presence
      },
    };

    const [response] = await ttsClient.synthesizeSpeech(request);
    console.log('Google TTS synthesis successful');
    return response.audioContent as Buffer;
  } catch (error) {
    console.error('Google TTS error:', error);
    return null;
  }
}

// Standard speech synthesis
export async function synthesizeSpeech(text: string, voiceOptions?: {
  name?: string;
  languageCode?: string;
  ssmlGender?: 'NEUTRAL' | 'FEMALE' | 'MALE';
  speakingRate?: number;
  pitch?: number;
}): Promise<Buffer | null> {
  if (!ttsClient) {
    return null;
  }

  try {
    const request = {
      input: { text },
      voice: {
        languageCode: voiceOptions?.languageCode || 'en-US',
        name: voiceOptions?.name || 'en-US-Neural2-D',
        ssmlGender: voiceOptions?.ssmlGender || 'MALE' as const,
      },
      audioConfig: {
        audioEncoding: 'MP3' as const,
        speakingRate: voiceOptions?.speakingRate || 1.15,
        pitch: voiceOptions?.pitch || -2.0,
      },
    };

    const [response] = await ttsClient.synthesizeSpeech(request);
    return response.audioContent as Buffer;
  } catch (error) {
    console.error('Google TTS error:', error);
    return null;
  }
}

// Get available voices
export async function getAvailableVoices() {
  if (!ttsClient) {
    return [];
  }

  try {
    const [result] = await ttsClient.listVoices({});
    return result.voices?.filter(voice => 
      voice.languageCodes?.includes('en-US') && 
      voice.ssmlGender === 'MALE'
    ) || [];
  } catch (error) {
    console.error('Error fetching available voices:', error);
    return [];
  }
}

// Check TTS availability
export function isTTSAvailable(): boolean {
  return !!ttsClient;
}

// Re-initialize if credentials change
export function reinitializeTTS() {
  ttsClient = null;
  initializeTTS();
}