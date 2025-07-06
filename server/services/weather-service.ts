// National Weather Service API Integration
// Completely FREE government service - no API key required

interface WeatherForecast {
  location: string;
  current: {
    temperature: number;
    conditions: string;
    windSpeed: number;
    windDirection: string;
    humidity: number;
  };
  hourly: Array<{
    time: string;
    temperature: number;
    conditions: string;
    windSpeed: number;
    precipitationChance: number;
  }>;
  daily: Array<{
    date: string;
    high: number;
    low: number;
    conditions: string;
    precipitationChance: number;
    windSpeed: number;
  }>;
  alerts: Array<{
    type: 'warning' | 'watch' | 'advisory';
    title: string;
    description: string;
    severity: string;
  }>;
}

interface RVWeatherAlert {
  type: 'high_winds' | 'severe_weather' | 'extreme_temperatures' | 'road_conditions';
  severity: 'low' | 'moderate' | 'high' | 'extreme';
  message: string;
  recommendation: string;
}

class WeatherService {
  private readonly BASE_URL = 'https://api.weather.gov';

  async getForecast(lat: number, lng: number): Promise<WeatherForecast> {
    try {
      // Get grid point for coordinates
      const pointResponse = await fetch(`${this.BASE_URL}/points/${lat},${lng}`);
      if (!pointResponse.ok) {
        throw new Error('Failed to get weather grid point');
      }
      
      const pointData = await pointResponse.json();
      const properties = pointData.properties;

      // Get forecast and hourly data
      const [forecastResponse, hourlyResponse, alertsResponse] = await Promise.all([
        fetch(properties.forecast),
        fetch(properties.forecastHourly),
        fetch(`${this.BASE_URL}/alerts/active?point=${lat},${lng}`)
      ]);

      const [forecastData, hourlyData, alertsData] = await Promise.all([
        forecastResponse.json(),
        hourlyResponse.json(),
        alertsResponse.json()
      ]);

      // Get current conditions from first hourly period
      const currentHour = hourlyData.properties.periods[0];
      
      return {
        location: `${properties.relativeLocation.properties.city}, ${properties.relativeLocation.properties.state}`,
        current: {
          temperature: currentHour.temperature,
          conditions: currentHour.shortForecast,
          windSpeed: this.parseWindSpeed(currentHour.windSpeed),
          windDirection: currentHour.windDirection,
          humidity: 0 // NWS doesn't provide humidity in forecast
        },
        hourly: hourlyData.properties.periods.slice(0, 24).map((period: any) => ({
          time: period.startTime,
          temperature: period.temperature,
          conditions: period.shortForecast,
          windSpeed: this.parseWindSpeed(period.windSpeed),
          precipitationChance: period.probabilityOfPrecipitation?.value || 0
        })),
        daily: forecastData.properties.periods.map((period: any) => ({
          date: period.startTime.split('T')[0],
          high: period.temperature,
          low: 0, // NWS provides high/low in separate periods
          conditions: period.shortForecast,
          precipitationChance: period.probabilityOfPrecipitation?.value || 0,
          windSpeed: this.parseWindSpeed(period.windSpeed)
        })),
        alerts: alertsData.features.map((alert: any) => ({
          type: this.mapAlertType(alert.properties.event),
          title: alert.properties.headline,
          description: alert.properties.description,
          severity: alert.properties.severity
        }))
      };
    } catch (error) {
      console.error('Weather service error:', error);
      throw new Error('Failed to get weather forecast');
    }
  }

  async getRVWeatherAlerts(lat: number, lng: number): Promise<RVWeatherAlert[]> {
    try {
      const forecast = await this.getForecast(lat, lng);
      const alerts: RVWeatherAlert[] = [];

      // Check for high winds (dangerous for RVs)
      forecast.hourly.slice(0, 12).forEach(hour => {
        if (hour.windSpeed > 25) {
          alerts.push({
            type: 'high_winds',
            severity: hour.windSpeed > 35 ? 'extreme' : 'high',
            message: `High winds expected: ${hour.windSpeed} mph at ${new Date(hour.time).toLocaleTimeString()}`,
            recommendation: hour.windSpeed > 35 
              ? 'Consider delaying travel or finding shelter'
              : 'Drive with extreme caution, reduce speed'
          });
        }
      });

      // Check for extreme temperatures
      forecast.daily.slice(0, 3).forEach(day => {
        if (day.high > 100) {
          alerts.push({
            type: 'extreme_temperatures',
            severity: 'high',
            message: `Extreme heat expected: ${day.high}°F on ${day.date}`,
            recommendation: 'Monitor A/C system, ensure adequate water supply'
          });
        }
        if (day.low < 20) {
          alerts.push({
            type: 'extreme_temperatures',
            severity: 'high',
            message: `Freezing temperatures expected: ${day.low}°F on ${day.date}`,
            recommendation: 'Protect water pipes, consider heated areas'
          });
        }
      });

      // Check severe weather alerts
      forecast.alerts.forEach(alert => {
        if (alert.type === 'warning' && (
          alert.title.includes('Tornado') ||
          alert.title.includes('Severe Thunderstorm') ||
          alert.title.includes('Flash Flood')
        )) {
          alerts.push({
            type: 'severe_weather',
            severity: 'extreme',
            message: alert.title,
            recommendation: 'Seek immediate shelter, avoid travel'
          });
        }
      });

      return alerts;
    } catch (error) {
      console.error('RV weather alerts error:', error);
      return [];
    }
  }

  private parseWindSpeed(windSpeedStr: string): number {
    if (!windSpeedStr) return 0;
    const match = windSpeedStr.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  private mapAlertType(eventType: string): 'warning' | 'watch' | 'advisory' {
    if (eventType.includes('Warning')) return 'warning';
    if (eventType.includes('Watch')) return 'watch';
    return 'advisory';
  }
}

export const weatherService = new WeatherService();
export type { WeatherForecast, RVWeatherAlert };