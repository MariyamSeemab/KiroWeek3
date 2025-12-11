import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { airportService } from '../services/AirportService';

export const LocationStatus: React.FC = () => {
  const { ui } = useAppStore();
  const [nearbyAirports, setNearbyAirports] = useState<number>(0);
  const [locationName, setLocationName] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ui.userLocation) {
      updateLocationInfo();
    }
  }, [ui.userLocation]);

  const updateLocationInfo = async () => {
    if (!ui.userLocation) return;
    
    setLoading(true);
    try {
      // Load airports if not already loaded
      await airportService.loadAirports();
      
      // Get nearby airports count
      const nearby = airportService.getNearbyAirports(ui.userLocation[0], ui.userLocation[1], 100);
      setNearbyAirports(nearby.length);

      // Try to get location name using reverse geocoding (simplified)
      try {
        const response = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${ui.userLocation[0]}&longitude=${ui.userLocation[1]}&localityLanguage=en`
        );
        const data = await response.json();
        setLocationName(data.city || data.locality || data.principalSubdivision || 'Unknown Location');
      } catch (error) {
        console.log('Could not get location name:', error);
        setLocationName('Your Location');
      }
    } catch (error) {
      console.error('Error updating location info:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!ui.userLocation) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
        <div className="flex items-center gap-2 text-yellow-800">
          <span>📍</span>
          <span className="text-sm font-medium">Location not set</span>
        </div>
        <p className="text-xs text-yellow-700 mt-1">
          Enable location for personalized risk analysis
        </p>
      </div>
    );
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
      <div className="flex items-center gap-2 text-green-800">
        <span>📍</span>
        <span className="text-sm font-medium">
          {loading ? 'Loading location info...' : locationName}
        </span>
      </div>
      <div className="text-xs text-green-700 mt-1 space-y-1">
        <div>
          Coordinates: {ui.userLocation[0].toFixed(4)}, {ui.userLocation[1].toFixed(4)}
        </div>
        <div>
          {nearbyAirports} airports within 100km
        </div>
        <div className="text-green-600">
          ✓ Location-based risk analysis active
        </div>
      </div>
    </div>
  );
};