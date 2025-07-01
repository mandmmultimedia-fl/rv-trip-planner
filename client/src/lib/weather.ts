import { Sun, CloudSun, Cloud, CloudRain, CloudSnow, Wind, Zap } from "lucide-react";

export interface WeatherCondition {
  icon: string;
  description: string;
  color: string;
}

export const getWeatherIcon = (condition: string): string => {
  const normalizedCondition = condition.toLowerCase();
  
  if (normalizedCondition.includes('sun') || normalizedCondition.includes('clear')) {
    return 'sun';
  } else if (normalizedCondition.includes('partly') || normalizedCondition.includes('partial')) {
    return 'cloud-sun';
  } else if (normalizedCondition.includes('rain') || normalizedCondition.includes('shower')) {
    return 'cloud-rain';
  } else if (normalizedCondition.includes('snow') || normalizedCondition.includes('blizzard')) {
    return 'cloud-snow';
  } else if (normalizedCondition.includes('storm') || normalizedCondition.includes('thunder')) {
    return 'zap';
  } else if (normalizedCondition.includes('wind')) {
    return 'wind';
  } else if (normalizedCondition.includes('cloud') || normalizedCondition.includes('overcast')) {
    return 'cloud';
  }
  
  return 'sun'; // Default fallback
};

export const getWeatherCondition = (condition: string): WeatherCondition => {
  const icon = getWeatherIcon(condition);
  
  const conditions: { [key: string]: WeatherCondition } = {
    'sun': {
      icon: 'sun',
      description: 'Sunny',
      color: 'text-yellow-500'
    },
    'cloud-sun': {
      icon: 'cloud-sun',
      description: 'Partly Cloudy',
      color: 'text-blue-500'
    },
    'cloud': {
      icon: 'cloud',
      description: 'Cloudy',
      color: 'text-gray-500'
    },
    'cloud-rain': {
      icon: 'cloud-rain',
      description: 'Rainy',
      color: 'text-blue-600'
    },
    'cloud-snow': {
      icon: 'cloud-snow',
      description: 'Snowy',
      color: 'text-blue-200'
    },
    'zap': {
      icon: 'zap',
      description: 'Stormy',
      color: 'text-purple-600'
    },
    'wind': {
      icon: 'wind',
      description: 'Windy',
      color: 'text-gray-600'
    }
  };
  
  return conditions[icon] || conditions['sun'];
};

export const formatTemperature = (temp: number, unit: 'F' | 'C' = 'F'): string => {
  return `${Math.round(temp)}°${unit}`;
};

export const formatWindSpeed = (speed: number, direction?: string): string => {
  let windString = `${Math.round(speed)} mph`;
  if (direction) {
    windString += ` ${direction}`;
  }
  return windString;
};

export const getUVIndexLevel = (uvIndex: number): { level: string; color: string } => {
  if (uvIndex <= 2) {
    return { level: 'Low', color: 'text-green-600' };
  } else if (uvIndex <= 5) {
    return { level: 'Moderate', color: 'text-yellow-600' };
  } else if (uvIndex <= 7) {
    return { level: 'High', color: 'text-orange-600' };
  } else if (uvIndex <= 10) {
    return { level: 'Very High', color: 'text-red-600' };
  } else {
    return { level: 'Extreme', color: 'text-purple-600' };
  }
};

export const getHumidityLevel = (humidity: number): { level: string; color: string } => {
  if (humidity < 30) {
    return { level: 'Low', color: 'text-orange-600' };
  } else if (humidity < 60) {
    return { level: 'Comfortable', color: 'text-green-600' };
  } else if (humidity < 80) {
    return { level: 'High', color: 'text-blue-600' };
  } else {
    return { level: 'Very High', color: 'text-purple-600' };
  }
};

export const getFeelsLikeTemperature = (
  temperature: number, 
  humidity: number, 
  windSpeed?: number
): number => {
  // Simplified heat index calculation for temperatures above 80°F
  if (temperature >= 80) {
    const T = temperature;
    const H = humidity;
    
    const heatIndex = -42.379 + 
      2.04901523 * T + 
      10.14333127 * H - 
      0.22475541 * T * H - 
      6.83783e-3 * T * T - 
      5.481717e-2 * H * H + 
      1.22874e-3 * T * T * H + 
      8.5282e-4 * T * H * H - 
      1.99e-6 * T * T * H * H;
    
    return Math.round(heatIndex);
  }
  
  // Wind chill calculation for temperatures below 50°F
  if (temperature <= 50 && windSpeed && windSpeed > 3) {
    const windChill = 35.74 + 
      0.6215 * temperature - 
      35.75 * Math.pow(windSpeed, 0.16) + 
      0.4275 * temperature * Math.pow(windSpeed, 0.16);
    
    return Math.round(windChill);
  }
  
  return temperature;
};

export const getWeatherAlert = (condition: string, temperature: number): string | null => {
  const normalizedCondition = condition.toLowerCase();
  
  if (normalizedCondition.includes('storm') || normalizedCondition.includes('thunder')) {
    return 'Severe weather warning - consider indoor activities';
  }
  
  if (normalizedCondition.includes('rain') || normalizedCondition.includes('shower')) {
    return 'Rain expected - pack waterproof gear';
  }
  
  if (temperature > 95) {
    return 'Extreme heat warning - stay hydrated and seek shade';
  }
  
  if (temperature < 32) {
    return 'Freezing temperatures - protect water lines and equipment';
  }
  
  return null;
};

export const formatWeatherDate = (dateString: string): string => {
  return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
};
