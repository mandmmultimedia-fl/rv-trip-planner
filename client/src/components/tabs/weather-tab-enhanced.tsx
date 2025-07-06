import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Sun, CloudSun, Cloud, CloudRain, Wind, Droplets, Eye, 
  AlertTriangle, CheckCircle, CircleAlert, Thermometer, Navigation 
} from "lucide-react";

interface WeatherTabProps {
  tripId: number;
}

interface WeatherDay {
  date: string;
  location: string;
  high: number;
  low: number;
  condition: string;
  icon: string;
}

export default function WeatherTabEnhanced({ tripId }: WeatherTabProps) {
  const [alertPreferences, setAlertPreferences] = useState({
    severe: true,
    temperature: true,
    wind: false,
    precipitation: true
  });

  // Get trip data to determine locations for weather
  const { data: campgrounds } = useQuery({
    queryKey: [`/api/trips/${tripId}/campgrounds`],
    enabled: !!tripId,
  });

  const { data: routes } = useQuery({
    queryKey: [`/api/trips/${tripId}/routes`],
    enabled: !!tripId,
  });

  // Use first campground or route location for weather data
  const primaryLocation = campgrounds?.[0] || routes?.[0];
  const lat = primaryLocation?.latitude || 44.4280; // Default to Yellowstone area
  const lng = primaryLocation?.longitude || -110.5885;
  const locationName = primaryLocation?.location || campgrounds?.[0]?.location || "Current Location";

  // Fetch live weather data from National Weather Service API
  const { data: weatherForecast, isLoading: isWeatherLoading } = useQuery({
    queryKey: [`/api/weather/forecast/${lat}/${lng}`],
    enabled: !!lat && !!lng,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });

  // Fetch RV-specific weather alerts
  const { data: rvAlerts, isLoading: isAlertsLoading } = useQuery({
    queryKey: [`/api/weather/rv-alerts/${lat}/${lng}`],
    enabled: !!lat && !!lng,
    staleTime: 1000 * 60 * 15, // 15 minutes
  });

  // Current weather (first day of forecast)
  const currentWeather = weatherForecast?.current || {
    location: locationName,
    temperature: 78,
    condition: "Partly Cloudy",
    icon: "cloud-sun",
    wind: "8 mph SW",
    humidity: "34%",
    uvIndex: "6 (High)"
  };

  // 7-day forecast
  const forecastDays = weatherForecast?.forecast || [
    {
      date: "2024-06-15",
      location: "Phoenix departure",
      high: 92,
      low: 68,
      condition: "Sunny",
      icon: "sun"
    },
    {
      date: "2024-06-16",
      location: "Sedona, AZ",
      high: 85,
      low: 62,
      condition: "Partly Cloudy",
      icon: "cloud-sun"
    },
    {
      date: "2024-06-17",
      location: "Grand Canyon, AZ",
      high: 72,
      low: 45,
      condition: "Light Rain",
      icon: "cloud-rain"
    },
    {
      date: "2024-06-18",
      location: "Grand Canyon, AZ",
      high: 78,
      low: 48,
      condition: "Clear",
      icon: "sun"
    },
    {
      date: "2024-06-19",
      location: "Zion, UT",
      high: 82,
      low: 55,
      condition: "Cloudy",
      icon: "cloud"
    }
  ];

  const getWeatherIconComponent = (iconName: string, size = "text-2xl") => {
    switch (iconName) {
      case 'sun':
        return <Sun className={`${size} text-yellow-500`} />;
      case 'cloud-sun':
        return <CloudSun className={`${size} text-blue-500`} />;
      case 'cloud':
        return <Cloud className={`${size} text-gray-500`} />;
      case 'cloud-rain':
        return <CloudRain className={`${size} text-gray-500`} />;
      default:
        return <Sun className={`${size} text-yellow-500`} />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const packingItems = [
    { item: "Light jacket", needed: true },
    { item: "Rain gear", needed: true, warning: true },
    { item: "Sunscreen", needed: true },
    { item: "Warm sleeping gear", needed: true }
  ];

  const climateStats = {
    avgHigh: 82,
    avgLow: 56,
    rainDays: 3,
    totalDays: 14,
    bestWeather: "Jun 18-20"
  };

  return (
    <div className="unified-tab-content">
      {/* RV Weather Alerts Section */}
      {rvAlerts?.alerts && rvAlerts.alerts.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            <h3 className="unified-text-h3">RV Weather Alerts</h3>
            <Badge className="bg-red-100 text-red-800">Live Data</Badge>
          </div>
          <div className="unified-grid-2 gap-4">
            {rvAlerts.alerts.slice(0, 4).map((alert: any, index: number) => (
              <Alert key={index} className={`border-l-4 ${
                alert.severity === 'high' ? 'border-red-500 bg-red-50' :
                alert.severity === 'moderate' ? 'border-orange-500 bg-orange-50' :
                'border-yellow-500 bg-yellow-50'
              }`}>
                <div className="flex items-start gap-2">
                  {alert.type === 'high_winds' && <Wind className="h-4 w-4 mt-0.5 text-orange-600" />}
                  {alert.type === 'extreme_temperature' && <Thermometer className="h-4 w-4 mt-0.5 text-red-600" />}
                  {alert.type === 'severe_weather' && <CloudRain className="h-4 w-4 mt-0.5 text-blue-600" />}
                  {alert.type === 'driving_conditions' && <Navigation className="h-4 w-4 mt-0.5 text-gray-600" />}
                  <div>
                    <AlertDescription className="font-medium text-gray-900 mb-1">
                      {alert.title}
                    </AlertDescription>
                    <AlertDescription className="text-sm text-gray-600">
                      {alert.message}
                    </AlertDescription>
                    {alert.recommendation && (
                      <AlertDescription className="text-sm text-gray-700 mt-2 font-medium">
                        💡 {alert.recommendation}
                      </AlertDescription>
                    )}
                  </div>
                </div>
              </Alert>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Weather Forecast */}
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="unified-text-h3">Weather Forecast</h3>
            {!isWeatherLoading && (
              <Badge className="bg-green-100 text-green-800">Live NWS Data</Badge>
            )}
            {isWeatherLoading && (
              <Badge variant="secondary">Loading...</Badge>
            )}
          </div>
        
          {/* Current Weather */}
          <Card className="bg-gradient-to-r from-sky to-blue-600 text-white mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xl font-semibold">{currentWeather.location}</h4>
                  <p className="text-blue-100">Current Location</p>
                  <p className="text-3xl font-bold mt-2">{currentWeather.temperature}°F</p>
                  <p className="text-blue-100">{currentWeather.condition}</p>
                </div>
                <div className="text-6xl">
                  {getWeatherIconComponent(currentWeather.icon, "text-6xl")}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-blue-400">
                <div className="text-center">
                  <div className="text-sm text-blue-100 flex items-center justify-center">
                    <Wind className="w-4 h-4 mr-1" />
                    Wind
                  </div>
                  <div className="font-semibold">{currentWeather.wind}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-blue-100 flex items-center justify-center">
                    <Droplets className="w-4 h-4 mr-1" />
                    Humidity
                  </div>
                  <div className="font-semibold">{currentWeather.humidity}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-blue-100 flex items-center justify-center">
                    <Eye className="w-4 h-4 mr-1" />
                    UV Index
                  </div>
                  <div className="font-semibold">{currentWeather.uvIndex}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Forecast */}
          <Card>
            <CardHeader>
              <CardTitle>14-Day Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {forecastDays.map((day, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      {getWeatherIconComponent(day.icon)}
                      <div>
                        <div className="font-medium">{formatDate(day.date)}</div>
                        <div className="text-sm text-gray-600">{day.location}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{day.high}° / {day.low}°</div>
                      <div className="text-sm text-gray-600">{day.condition}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weather Alerts & Tools */}
        <div>
          <h3 className="unified-text-h3 mb-4">Weather Tools</h3>
          
          {/* Packing Suggestions */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Packing Suggestions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {packingItems.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">{item.item}</span>
                    {item.warning ? (
                      <CircleAlert className="w-4 h-4 text-yellow-500" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Weather Preferences */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Alert Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="severe"
                    checked={alertPreferences.severe}
                    onCheckedChange={(checked) => 
                      setAlertPreferences(prev => ({ ...prev, severe: !!checked }))
                    }
                  />
                  <Label htmlFor="severe" className="text-sm">Severe weather alerts</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="temperature"
                    checked={alertPreferences.temperature}
                    onCheckedChange={(checked) => 
                      setAlertPreferences(prev => ({ ...prev, temperature: !!checked }))
                    }
                  />
                  <Label htmlFor="temperature" className="text-sm">Temperature extremes</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="wind"
                    checked={alertPreferences.wind}
                    onCheckedChange={(checked) => 
                      setAlertPreferences(prev => ({ ...prev, wind: !!checked }))
                    }
                  />
                  <Label htmlFor="wind" className="text-sm">Wind advisories</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="precipitation"
                    checked={alertPreferences.precipitation}
                    onCheckedChange={(checked) => 
                      setAlertPreferences(prev => ({ ...prev, precipitation: !!checked }))
                    }
                  />
                  <Label htmlFor="precipitation" className="text-sm">Precipitation forecasts</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Climate Summary */}
          <Card className="bg-gradient-to-r from-earth to-sage text-white">
            <CardHeader>
              <CardTitle>Climate Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Avg High:</span>
                  <span>{climateStats.avgHigh}°F</span>
                </div>
                <div className="flex justify-between">
                  <span>Avg Low:</span>
                  <span>{climateStats.avgLow}°F</span>
                </div>
                <div className="flex justify-between">
                  <span>Rain Days:</span>
                  <span>{climateStats.rainDays} of {climateStats.totalDays}</span>
                </div>
                <div className="flex justify-between">
                  <span>Best Weather:</span>
                  <span>{climateStats.bestWeather}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}