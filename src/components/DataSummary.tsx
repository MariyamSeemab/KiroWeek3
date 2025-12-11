import { useState, useEffect } from 'react';
import { birdSpeciesService } from '../services/BirdSpeciesService';
import { airportService } from '../services/AirportService';

export const DataSummary: React.FC = () => {
  const [birdStats, setBirdStats] = useState<any>(null);
  const [airportStats, setAirportStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      await Promise.all([
        birdSpeciesService.loadSpecies(),
        airportService.loadAirports()
      ]);

      setBirdStats(birdSpeciesService.getSpeciesStatistics());
      setAirportStats(airportService.getAirportStatistics());
    } catch (error) {
      console.error('Failed to load statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center text-gray-500">Loading database statistics...</div>;
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border border-blue-200">
      <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
        📊 Comprehensive Database Summary
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bird Species Stats */}
        <div className="bg-white rounded-lg p-3 shadow-sm">
          <h4 className="font-semibold text-blue-800 mb-2 flex items-center gap-1">
            🐦 Bird Species Database
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Total Species:</span>
              <span className="font-medium">{birdStats?.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Bird Families:</span>
              <span className="font-medium">{birdStats?.families}</span>
            </div>
            <div className="flex justify-between">
              <span>High Risk Species:</span>
              <span className="font-medium text-red-600">
                {(birdStats?.byRisk?.high || 0) + (birdStats?.byRisk?.['very-high'] || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Large Birds:</span>
              <span className="font-medium text-orange-600">
                {(birdStats?.bySize?.large || 0) + (birdStats?.bySize?.['very-large'] || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Airport Stats */}
        <div className="bg-white rounded-lg p-3 shadow-sm">
          <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-1">
            ✈️ Airport Database
          </h4>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Total Airports:</span>
              <span className="font-medium">{airportStats?.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Countries:</span>
              <span className="font-medium">{airportStats?.countries}</span>
            </div>
            <div className="flex justify-between">
              <span>High Risk Airports:</span>
              <span className="font-medium text-red-600">{airportStats?.byRiskLevel?.high}</span>
            </div>
            <div className="flex justify-between">
              <span>Annual Operations:</span>
              <span className="font-medium text-blue-600">
                {(airportStats?.totalOperations / 1000000).toFixed(1)}M
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 text-xs text-gray-600 text-center">
        Real-time risk analysis powered by comprehensive species and airport databases
      </div>
    </div>
  );
};