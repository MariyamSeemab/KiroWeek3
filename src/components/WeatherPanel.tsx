/**
 * Weather Panel - Display weather data and bird risk analysis
 */

import React, { useState, useEffect } from 'react';
import { WeatherService, WeatherData, WeatherAlert } from '../services/WeatherService';
import { useAppStore } from '../store/useAppStore';

export const WeatherPanel: React.FC = () => {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [weatherAlerts, setWeatherAlerts] = useState<WeatherAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const { ui } = useAppStore();

  // Fetch weather data when location changes
  useEffect(() => {
    if (ui.userLocation) {
      fetchWeatherData(ui.userLocation[0], ui.userLocation[1]);
    }
  }, [ui.userLocation]);

  // Auto-refresh weather data every 5 minutes
  useEffect(() => {
    if (!ui.userLocation) return;

    const interval = setInterval(() => {
      fetchWeatherData(ui.userLocation![0], ui.userLocation![1]);
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [ui.userLocation]);

  const fetchWeatherData = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);

    try {
      const data = await WeatherService.getWeatherData(lat, lon);
      setWeatherData(data);
      
      // Generate weather alerts
      const alerts = WeatherService.generateWeatherAlerts(data);
      setWeatherAlerts(alerts);
    } catch (err) {
      setError('Failed to fetch weather data');
      console.error('Weather fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Get weather icon
  const getWeatherIcon = (code: number): string => {
    if (code === 0) return '☀️';
    if (code <= 3) return '⛅';
    if (code >= 45 && code <= 48) return '🌫️';
    if (code >= 51 && code <= 67) return '🌧️';
    if (code >= 71 && code <= 77) return '❄️';
    if (code >= 80 && code <= 99) return '⛈️';
    return '🌤️';
  };

  // Get wind direction arrow
  const getWindDirection = (degrees: number): string => {
    const directions = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    const index = Math.round(degrees / 45) % 8;
    return directions[index];
  };

  // Get risk level color
  const getRiskColor = (level: number): string => {
    if (level >= 8) return 'text-red-400';
    if (level >= 6) return 'text-orange-400';
    if (level >= 4) return 'text-yellow-400';
    return 'text-green-400';
  };

  // Get alert severity color
  const getAlertColor = (severity: WeatherAlert['severity']): string => {
    switch (severity) {
      case 'critical': return 'bg-red-900/20 border-red-500 text-red-400';
      case 'high': return 'bg-orange-900/20 border-orange-500 text-orange-400';
      case 'medium': return 'bg-yellow-900/20 border-yellow-500 text-yellow-400';
      case 'low': return 'bg-blue-900/20 border-blue-500 text-blue-400';
    }
  };

  if (!ui.userLocation) {
    return (
      <div className="bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg p-4">
        <div className="text-center text-gray-400">
          <div className="text-2xl mb-2">🌤️</div>
          <div className="text-sm">Enable location for weather data</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg overflow-hidden">
      {/* Header */}
      <div 
        className="p-4 border-b border-gray-600 cursor-pointer hover:bg-navy-light dark:hover:bg-gray-700 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-white font-bold flex items-center gap-2">
            <span>🌤️</span>
            Weather Impact
          </h3>
          <div className="flex items-center gap-2">
            {loading && (
              <span className="animate-spin text-accent-blue">⟳</span>
            )}
            {weatherAlerts.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {weatherAlerts.length}
              </span>
            )}
            <span className="text-gray-400">
              {isExpanded ? '▼' : '▶'}
            </span>
          </div>
        </div>

        {/* Quick Summary */}
        {weatherData && !isExpanded && (
          <div className="mt-2 flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <span className="text-lg">{getWeatherIcon(weatherData.current.weatherCode)}</span>
              <span className="text-white">{weatherData.current.temperature.toFixed(1)}°C</span>
            </div>
            <div className="flex items-center gap-1">
              <span>{getWindDirection(weatherData.current.windDirection)}</span>
              <span className="text-gray-300">{weatherData.current.windSpeed.toFixed(0)} km/h</span>
            </div>
            <div className={`text-xs ${getRiskColor(weatherData.birdRiskFactors.overallWeatherRisk)}`}>
              Risk: {weatherData.birdRiskFactors.overallWeatherRisk.toFixed(1)}/10
            </div>
          </div>
        )}
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="p-4 space-y-4">
          {error && (
            <div className="bg-red-900/20 border border-red-500 text-red-400 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {weatherData && (
            <>
              {/* Current Conditions */}
              <div>
                <h4 className="text-sm font-bold text-white mb-2">Current Conditions</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getWeatherIcon(weatherData.current.weatherCode)}</span>
                    <div>
                      <div className="text-white">{weatherData.current.temperature.toFixed(1)}°C</div>
                      <div className="text-xs text-gray-400">{weatherData.current.weatherDescription}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getWindDirection(weatherData.current.windDirection)}</span>
                    <div>
                      <div className="text-white">{weatherData.current.windSpeed.toFixed(0)} km/h</div>
                      <div className="text-xs text-gray-400">Wind</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-lg">👁️</span>
                    <div>
                      <div className="text-white">{weatherData.current.visibility} km</div>
                      <div className="text-xs text-gray-400">Visibility</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-lg">💧</span>
                    <div>
                      <div className="text-white">{weatherData.current.humidity}%</div>
                      <div className="text-xs text-gray-400">Humidity</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bird Risk Factors */}
              <div>
                <h4 className="text-sm font-bold text-white mb-2">Bird Risk Analysis</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Migration Favorability</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-blue-400 h-2 rounded-full transition-all"
                          style={{ width: `${weatherData.birdRiskFactors.migrationFavorability * 10}%` }}
                        />
                      </div>
                      <span className={`text-xs ${getRiskColor(weatherData.birdRiskFactors.migrationFavorability)}`}>
                        {weatherData.birdRiskFactors.migrationFavorability.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Visibility Risk</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-orange-400 h-2 rounded-full transition-all"
                          style={{ width: `${weatherData.birdRiskFactors.visibilityRisk * 10}%` }}
                        />
                      </div>
                      <span className={`text-xs ${getRiskColor(weatherData.birdRiskFactors.visibilityRisk)}`}>
                        {weatherData.birdRiskFactors.visibilityRisk.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Thermal Activity</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-yellow-400 h-2 rounded-full transition-all"
                          style={{ width: `${weatherData.birdRiskFactors.thermalActivity * 10}%` }}
                        />
                      </div>
                      <span className={`text-xs ${getRiskColor(weatherData.birdRiskFactors.thermalActivity)}`}>
                        {weatherData.birdRiskFactors.thermalActivity.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-600">
                    <span className="text-sm font-medium text-white">Overall Weather Risk</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-gray-700 rounded-full h-3">
                        <div 
                          className="bg-red-400 h-3 rounded-full transition-all"
                          style={{ width: `${weatherData.birdRiskFactors.overallWeatherRisk * 10}%` }}
                        />
                      </div>
                      <span className={`text-sm font-bold ${getRiskColor(weatherData.birdRiskFactors.overallWeatherRisk)}`}>
                        {weatherData.birdRiskFactors.overallWeatherRisk.toFixed(1)}/10
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Weather Impact Analysis */}
              {(() => {
                const impact = WeatherService.getWeatherImpactAnalysis(weatherData);
                return (
                  <div>
                    <h4 className="text-sm font-bold text-white mb-2">Impact Analysis</h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-300">Risk Multiplier:</span>
                        <span className={`text-sm font-bold ${impact.riskMultiplier > 1.2 ? 'text-red-400' : impact.riskMultiplier > 1.0 ? 'text-yellow-400' : 'text-green-400'}`}>
                          {impact.riskMultiplier.toFixed(2)}x
                        </span>
                      </div>
                      
                      {impact.behaviorChanges.length > 0 && (
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Behavior Changes:</div>
                          {impact.behaviorChanges.map((change, index) => (
                            <div key={index} className="text-xs text-gray-300 ml-2">
                              • {change}
                            </div>
                          ))}
                        </div>
                      )}

                      {impact.recommendations.length > 0 && (
                        <div>
                          <div className="text-xs text-gray-400 mb-1">Recommendations:</div>
                          {impact.recommendations.map((rec, index) => (
                            <div key={index} className="text-xs text-blue-300 ml-2">
                              • {rec}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Weather Alerts */}
              {weatherAlerts.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-white mb-2">Active Alerts</h4>
                  <div className="space-y-2">
                    {weatherAlerts.map(alert => (
                      <div 
                        key={alert.id}
                        className={`p-2 rounded-lg border text-sm ${getAlertColor(alert.severity)}`}
                      >
                        <div className="font-medium">{alert.type.toUpperCase()}</div>
                        <div className="text-xs mt-1">{alert.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Last Updated */}
              <div className="text-xs text-gray-500 text-center pt-2 border-t border-gray-600">
                Last updated: {new Date(weatherData.timestamp).toLocaleTimeString()}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};