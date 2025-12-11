/**
 * Weather Service - Integrates weather data for enhanced risk analysis
 */

export interface WeatherData {
  location: {
    latitude: number;
    longitude: number;
    name: string;
  };
  current: {
    temperature: number; // Celsius
    humidity: number; // Percentage
    windSpeed: number; // km/h
    windDirection: number; // Degrees
    visibility: number; // km
    pressure: number; // hPa
    cloudCover: number; // Percentage
    precipitation: number; // mm/h
    weatherCode: number;
    weatherDescription: string;
  };
  forecast: Array<{
    time: string;
    temperature: number;
    windSpeed: number;
    windDirection: number;
    precipitation: number;
    weatherCode: number;
  }>;
  birdRiskFactors: {
    migrationFavorability: number; // 0-10 scale
    visibilityRisk: number; // 0-10 scale
    thermalActivity: number; // 0-10 scale
    overallWeatherRisk: number; // 0-10 scale
  };
  timestamp: number;
}

export interface WeatherAlert {
  id: string;
  type: 'fog' | 'storm' | 'wind' | 'visibility' | 'migration';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  startTime: number;
  endTime?: number;
  affectedArea: {
    center: [number, number];
    radius: number; // km
  };
}

export class WeatherService {
  // private static readonly API_KEY = 'demo'; // In production, use real API key
  private static readonly BASE_URL = 'https://api.open-meteo.com/v1';
  private static cache = new Map<string, { data: WeatherData; expiry: number }>();
  
  /**
   * Get current weather data for a location
   */
  static async getWeatherData(latitude: number, longitude: number): Promise<WeatherData> {
    const cacheKey = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    const cached = this.cache.get(cacheKey);
    
    // Return cached data if still valid (5 minutes)
    if (cached && Date.now() < cached.expiry) {
      return cached.data;
    }

    try {
      // Use Open-Meteo API (free, no API key required)
      const response = await fetch(
        `${this.BASE_URL}/forecast?` +
        `latitude=${latitude}&longitude=${longitude}&` +
        `current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,` +
        `weather_code,cloud_cover,surface_pressure,precipitation&` +
        `hourly=temperature_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code&` +
        `forecast_days=1&timezone=auto`
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      const weatherData = this.parseWeatherResponse(data, latitude, longitude);
      
      // Cache for 5 minutes
      this.cache.set(cacheKey, {
        data: weatherData,
        expiry: Date.now() + 5 * 60 * 1000
      });

      return weatherData;
    } catch (error) {
      console.warn('Weather API failed, using mock data:', error);
      return this.getMockWeatherData(latitude, longitude);
    }
  }

  /**
   * Parse Open-Meteo API response
   */
  private static parseWeatherResponse(data: any, latitude: number, longitude: number): WeatherData {
    const current = data.current;
    const hourly = data.hourly;
    
    // Calculate visibility from weather code and cloud cover
    const visibility = this.calculateVisibility(current.weather_code, current.cloud_cover);
    
    // Generate forecast for next 6 hours
    const forecast = [];
    for (let i = 1; i <= 6; i++) {
      if (hourly.time[i]) {
        forecast.push({
          time: hourly.time[i],
          temperature: hourly.temperature_2m[i],
          windSpeed: hourly.wind_speed_10m[i],
          windDirection: hourly.wind_direction_10m[i],
          precipitation: hourly.precipitation[i] || 0,
          weatherCode: hourly.weather_code[i],
        });
      }
    }

    const weatherData: WeatherData = {
      location: {
        latitude,
        longitude,
        name: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
      },
      current: {
        temperature: current.temperature_2m,
        humidity: current.relative_humidity_2m,
        windSpeed: current.wind_speed_10m,
        windDirection: current.wind_direction_10m,
        visibility,
        pressure: current.surface_pressure,
        cloudCover: current.cloud_cover,
        precipitation: current.precipitation || 0,
        weatherCode: current.weather_code,
        weatherDescription: this.getWeatherDescription(current.weather_code),
      },
      forecast,
      birdRiskFactors: this.calculateBirdRiskFactors(current, forecast),
      timestamp: Date.now(),
    };

    return weatherData;
  }

  /**
   * Calculate bird-related risk factors from weather
   */
  private static calculateBirdRiskFactors(current: any, _forecast: any[]): WeatherData['birdRiskFactors'] {
    // Migration favorability (good weather = more birds)
    let migrationFavorability = 5; // Base level
    
    // Temperature factor (15-25°C is optimal for many birds)
    const temp = current.temperature_2m;
    if (temp >= 15 && temp <= 25) {
      migrationFavorability += 2;
    } else if (temp < 5 || temp > 35) {
      migrationFavorability -= 2;
    }
    
    // Wind factor (tailwinds help migration)
    const windSpeed = current.wind_speed_10m;
    if (windSpeed >= 10 && windSpeed <= 30) {
      migrationFavorability += 1;
    } else if (windSpeed > 50) {
      migrationFavorability -= 3;
    }
    
    // Precipitation factor (rain reduces bird activity)
    if (current.precipitation > 5) {
      migrationFavorability -= 2;
    }

    // Visibility risk (low visibility = higher collision risk)
    let visibilityRisk = 2; // Base risk
    if (current.cloud_cover > 80) visibilityRisk += 2;
    if (current.precipitation > 1) visibilityRisk += 2;
    if (this.calculateVisibility(current.weather_code, current.cloud_cover) < 5) {
      visibilityRisk += 3;
    }

    // Thermal activity (affects soaring birds)
    let thermalActivity = 3;
    if (temp > 20 && current.cloud_cover < 50 && windSpeed < 20) {
      thermalActivity += 3; // Good thermal conditions
    }

    // Overall weather risk
    const overallWeatherRisk = Math.min(10, 
      (visibilityRisk * 0.4) + 
      (migrationFavorability * 0.3) + 
      (thermalActivity * 0.3)
    );

    return {
      migrationFavorability: Math.max(0, Math.min(10, migrationFavorability)),
      visibilityRisk: Math.max(0, Math.min(10, visibilityRisk)),
      thermalActivity: Math.max(0, Math.min(10, thermalActivity)),
      overallWeatherRisk: Math.max(0, Math.min(10, overallWeatherRisk)),
    };
  }

  /**
   * Calculate visibility from weather conditions
   */
  private static calculateVisibility(weatherCode: number, cloudCover: number): number {
    // Weather codes: 0=clear, 1-3=partly cloudy, 45-48=fog, 51-67=rain, 71-77=snow, 80-99=storms
    if (weatherCode >= 45 && weatherCode <= 48) return 0.5; // Fog
    if (weatherCode >= 80 && weatherCode <= 99) return 2; // Storms
    if (weatherCode >= 51 && weatherCode <= 67) return 5; // Rain
    if (weatherCode >= 71 && weatherCode <= 77) return 3; // Snow
    
    // Clear to cloudy conditions
    if (cloudCover > 80) return 8;
    if (cloudCover > 50) return 12;
    return 15; // Clear conditions
  }

  /**
   * Get weather description from code
   */
  private static getWeatherDescription(code: number): string {
    const descriptions: { [key: number]: string } = {
      0: 'Clear sky',
      1: 'Mainly clear',
      2: 'Partly cloudy',
      3: 'Overcast',
      45: 'Fog',
      48: 'Depositing rime fog',
      51: 'Light drizzle',
      53: 'Moderate drizzle',
      55: 'Dense drizzle',
      61: 'Slight rain',
      63: 'Moderate rain',
      65: 'Heavy rain',
      71: 'Slight snow',
      73: 'Moderate snow',
      75: 'Heavy snow',
      80: 'Slight rain showers',
      81: 'Moderate rain showers',
      82: 'Violent rain showers',
      95: 'Thunderstorm',
      96: 'Thunderstorm with hail',
    };
    
    return descriptions[code] || 'Unknown';
  }

  /**
   * Generate weather alerts based on conditions
   */
  static generateWeatherAlerts(weatherData: WeatherData): WeatherAlert[] {
    const alerts: WeatherAlert[] = [];
    const { current, birdRiskFactors } = weatherData;

    // Fog alert
    if (current.visibility < 2) {
      alerts.push({
        id: `fog-${Date.now()}`,
        type: 'fog',
        severity: current.visibility < 0.5 ? 'critical' : 'high',
        message: `Dense fog reducing visibility to ${current.visibility}km`,
        startTime: Date.now(),
        affectedArea: {
          center: [weatherData.location.latitude, weatherData.location.longitude],
          radius: 50,
        },
      });
    }

    // High wind alert
    if (current.windSpeed > 50) {
      alerts.push({
        id: `wind-${Date.now()}`,
        type: 'wind',
        severity: current.windSpeed > 80 ? 'critical' : 'high',
        message: `Strong winds ${current.windSpeed}km/h affecting bird flight patterns`,
        startTime: Date.now(),
        affectedArea: {
          center: [weatherData.location.latitude, weatherData.location.longitude],
          radius: 100,
        },
      });
    }

    // Storm alert
    if (current.weatherCode >= 95) {
      alerts.push({
        id: `storm-${Date.now()}`,
        type: 'storm',
        severity: 'critical',
        message: 'Thunderstorm activity - birds seeking shelter, increased ground activity',
        startTime: Date.now(),
        affectedArea: {
          center: [weatherData.location.latitude, weatherData.location.longitude],
          radius: 75,
        },
      });
    }

    // Migration alert
    if (birdRiskFactors.migrationFavorability > 8) {
      alerts.push({
        id: `migration-${Date.now()}`,
        type: 'migration',
        severity: 'medium',
        message: 'Optimal migration conditions - increased bird activity expected',
        startTime: Date.now(),
        affectedArea: {
          center: [weatherData.location.latitude, weatherData.location.longitude],
          radius: 200,
        },
      });
    }

    return alerts;
  }

  /**
   * Get mock weather data for testing/fallback
   */
  private static getMockWeatherData(latitude: number, longitude: number): WeatherData {
    const temp = 18 + Math.sin(Date.now() / 3600000) * 5; // Varies between 13-23°C
    const windSpeed = 15 + Math.random() * 10; // 15-25 km/h
    
    return {
      location: {
        latitude,
        longitude,
        name: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
      },
      current: {
        temperature: temp,
        humidity: 65,
        windSpeed,
        windDirection: 180,
        visibility: 12,
        pressure: 1013,
        cloudCover: 30,
        precipitation: 0,
        weatherCode: 1,
        weatherDescription: 'Mainly clear',
      },
      forecast: Array.from({ length: 6 }, (_, i) => ({
        time: new Date(Date.now() + (i + 1) * 3600000).toISOString(),
        temperature: temp + Math.random() * 4 - 2,
        windSpeed: windSpeed + Math.random() * 6 - 3,
        windDirection: 180 + Math.random() * 60 - 30,
        precipitation: Math.random() * 2,
        weatherCode: Math.random() > 0.8 ? 61 : 1,
      })),
      birdRiskFactors: {
        migrationFavorability: 6,
        visibilityRisk: 3,
        thermalActivity: 5,
        overallWeatherRisk: 4.5,
      },
      timestamp: Date.now(),
    };
  }

  /**
   * Get weather impact on bird behavior
   */
  static getWeatherImpactAnalysis(weatherData: WeatherData): {
    riskMultiplier: number;
    behaviorChanges: string[];
    recommendations: string[];
  } {
    const { current, birdRiskFactors } = weatherData;
    const behaviorChanges: string[] = [];
    const recommendations: string[] = [];
    let riskMultiplier = 1.0;

    // Analyze weather impacts
    if (current.visibility < 5) {
      riskMultiplier += 0.3;
      behaviorChanges.push('Reduced visibility increases collision risk');
      recommendations.push('Increase vigilance during approach and departure');
    }

    if (current.windSpeed > 30) {
      riskMultiplier += 0.2;
      behaviorChanges.push('Strong winds may push birds off normal flight paths');
      recommendations.push('Monitor for birds blown into flight corridors');
    }

    if (birdRiskFactors.migrationFavorability > 7) {
      riskMultiplier += 0.4;
      behaviorChanges.push('Optimal migration conditions increase bird numbers');
      recommendations.push('Expect higher bird activity, especially dawn/dusk');
    }

    if (current.precipitation > 2) {
      riskMultiplier -= 0.1; // Rain reduces bird activity
      behaviorChanges.push('Precipitation reduces overall bird activity');
      recommendations.push('Lower bird strike risk during heavy rain');
    }

    if (birdRiskFactors.thermalActivity > 7) {
      riskMultiplier += 0.2;
      behaviorChanges.push('Strong thermals increase soaring bird activity');
      recommendations.push('Watch for raptors and large birds at higher altitudes');
    }

    return {
      riskMultiplier: Math.max(0.5, Math.min(2.0, riskMultiplier)),
      behaviorChanges,
      recommendations,
    };
  }
}