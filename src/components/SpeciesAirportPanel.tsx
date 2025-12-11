import { useState, useEffect } from 'react';
import { birdSpeciesService, BirdSpecies, BirdRiskAnalysis } from '../services/BirdSpeciesService';
import { airportService, Airport, AirportRiskFactors } from '../services/AirportService';
import { realAirportService, RealAirport } from '../services/RealAirportService';
import { useAppStore } from '../store/useAppStore';

type TabType = 'bird-species' | 'airports' | 'risk-analysis';

interface SpeciesAirportPanelProps {
  className?: string;
}

export const SpeciesAirportPanel: React.FC<SpeciesAirportPanelProps> = ({ className = '' }) => {
  const { ui } = useAppStore();
  const [activeTab, setActiveTab] = useState<TabType>('bird-species');
  const [birdSpecies, setBirdSpecies] = useState<BirdSpecies[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [nearbyAirports, setNearbyAirports] = useState<Airport[]>([]);
  const [realNearbyAirports, setRealNearbyAirports] = useState<RealAirport[]>([]);
  const [loadingRealAirports, setLoadingRealAirports] = useState(false);
  const [riskAnalysis, setRiskAnalysis] = useState<BirdRiskAnalysis[]>([]);
  const [airportRisks, setAirportRisks] = useState<AirportRiskFactors[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // Update location-based data when user location changes
    if (ui.userLocation) {
      updateLocationBasedData();
    }
  }, [ui.userLocation]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      await Promise.all([
        birdSpeciesService.loadSpecies(),
        airportService.loadAirports()
      ]);

      const allSpecies = birdSpeciesService.getAllSpecies();
      const allAirports = airportService.getAllAirports();
      
      console.log('Loaded species:', allSpecies.length);
      console.log('Loaded airports:', allAirports.length);
      
      setBirdSpecies(allSpecies);
      setAirports(allAirports);
      
      // Initial data load
      updateLocationBasedData();

    } catch (err) {
      console.error('Failed to load data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const updateLocationBasedData = async () => {
    const userLocation = ui.userLocation;
    const lat = userLocation ? userLocation[0] : 40.7; // Default to NYC
    const lon = userLocation ? userLocation[1] : -74.0;
    
    // Get current season
    const now = new Date();
    const month = now.getMonth();
    const season = month >= 2 && month <= 4 ? 'spring' :
                  month >= 5 && month <= 7 ? 'summer' :
                  month >= 8 && month <= 10 ? 'fall' : 'winter';

    // Generate risk analysis for current location
    const analysis = birdSpeciesService.getTopRiskSpeciesForLocation(lat, lon, season, 1000);
    setRiskAnalysis(analysis);

    // Get nearby airports if user location is available
    if (userLocation) {
      // Get airports from our static database
      const nearby = airportService.getNearbyAirports(lat, lon, 200); // 200km radius
      setNearbyAirports(nearby);
      
      // Fetch real nearby airports from API
      setLoadingRealAirports(true);
      try {
        const realAirports = await realAirportService.getNearbyAirports(lat, lon, 100);
        setRealNearbyAirports(realAirports);
        console.log(`Found ${realAirports.length} real nearby airports`);
      } catch (error) {
        console.error('Failed to fetch real airports:', error);
        setRealNearbyAirports([]);
      } finally {
        setLoadingRealAirports(false);
      }
      
      // Generate risk factors for nearby airports
      const risks = nearby.slice(0, 10).map(airport => airportService.generateRiskFactors(airport));
      setAirportRisks(risks);
    } else {
      // Fallback to high-risk airports globally
      const highRiskAirports = airportService.getHighestRiskAirports(10);
      const risks = highRiskAirports.map(airport => airportService.generateRiskFactors(airport));
      setAirportRisks(risks);
      setRealNearbyAirports([]);
    }
  };

  const filteredBirdSpecies = birdSpecies.filter(species => {
    const matchesSearch = species.commonName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         species.scientificName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         species.family.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRisk = selectedRiskLevel === 'all' || species.strikeRisk === selectedRiskLevel;
    
    return matchesSearch && matchesRisk;
  });

  // Combine real and static airports, prioritizing real ones
  const combinedAirports = ui.userLocation ? [
    ...realNearbyAirports.map(airport => ({
      id: airport.id,
      name: airport.name,
      icaoCode: airport.icaoCode,
      iataCode: airport.iataCode,
      city: airport.city,
      country: airport.country,
      latitude: airport.latitude,
      longitude: airport.longitude,
      elevation: airport.elevation,
      radius: 25,
      runways: airport.runways || 2,
      annualOperations: 50000, // Estimated
      riskLevel: 'medium' as const,
      distance: airport.distance
    })),
    ...nearbyAirports
  ] : airports;

  // Show combined airports if user location is available, otherwise show all airports
  const airportsToShow = combinedAirports;
  
  const filteredAirports = airportsToShow.filter(airport => {
    const matchesSearch = airport.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         airport.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         airport.country.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         airport.icaoCode.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRisk = selectedRiskLevel === 'all' || airport.riskLevel === selectedRiskLevel;
    
    return matchesSearch && matchesRisk;
  });

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'very-high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSizeIcon = (size: string) => {
    switch (size) {
      case 'small': return '🐦';
      case 'medium': return '🦅';
      case 'large': return '🦢';
      case 'very-large': return '🦆';
      default: return '🐦';
    }
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-lg p-4 ${className}`}>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading species and airport data...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-lg p-4 ${className}`}>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-600 mb-2">Error: {error}</div>
            <button 
              onClick={loadData}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-lg overflow-hidden ${className}`}>
      {/* Header with Tabs */}
      <div className="border-b border-gray-200 overflow-hidden">
        <div className="flex space-x-2 sm:space-x-8 px-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('bird-species')}
            className={`py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
              activeTab === 'bird-species'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            🐦 Species ({birdSpecies.length})
          </button>
          <button
            onClick={() => setActiveTab('airports')}
            className={`py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
              activeTab === 'airports'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            ✈️ Airports ({ui.userLocation ? `${realNearbyAirports.length + nearbyAirports.length}` : `${airports.length}`})
          </button>
          <button
            onClick={() => setActiveTab('risk-analysis')}
            className={`py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap flex-shrink-0 ${
              activeTab === 'risk-analysis'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            ⚠️ Risk Analysis
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0"
          />
          <select
            value={selectedRiskLevel}
            onChange={(e) => setSelectedRiskLevel(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-shrink-0"
          >
            <option value="all">All Risk Levels</option>
            <option value="low">Low Risk</option>
            <option value="medium">Medium Risk</option>
            <option value="high">High Risk</option>
            <option value="very-high">Very High Risk</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 max-h-96 overflow-y-auto overflow-x-hidden">
        {activeTab === 'bird-species' && (
          <div className="space-y-3">
            {filteredBirdSpecies.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                {birdSpecies.length === 0 ? 'No bird species loaded' : 'No species match your search criteria'}
              </div>
            ) : (
              filteredBirdSpecies.map((species) => (
                <div key={species.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 w-full">
                  <div className="w-full">
                    <div className="flex items-start gap-2 mb-2 flex-wrap">
                      <span className="text-lg flex-shrink-0">{getSizeIcon(species.size)}</span>
                      <h4 className="font-semibold text-gray-900 flex-1 min-w-0 break-words">{species.commonName}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${getRiskColor(species.strikeRisk)}`}>
                        {species.strikeRisk.replace('-', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 italic mb-2 break-words">{species.scientificName}</p>
                    <div className="flex flex-wrap gap-1 text-xs">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded flex-shrink-0">
                        {species.family}
                      </span>
                      <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded flex-shrink-0">
                        {species.weight}kg, {species.wingspan}m wingspan
                      </span>
                      <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded flex-shrink-0">
                        {species.flightAltitude.typical}ft typical
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'airports' && (
          <div className="space-y-3">
            {loadingRealAirports && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                <div className="text-blue-600 text-sm">🔍 Searching for nearby airports...</div>
              </div>
            )}
            
            {ui.userLocation && realNearbyAirports.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-2 text-center">
                <div className="text-green-700 text-xs">
                  ✅ Found {realNearbyAirports.length} real airports near your location
                </div>
              </div>
            )}

            {filteredAirports.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                {airportsToShow.length === 0 ? 'No airports loaded' : 'No airports match your search criteria'}
              </div>
            ) : (
              filteredAirports.map((airport) => {
                const isRealAirport = realNearbyAirports.some(real => real.id === airport.id);
                return (
                  <div key={airport.id} className={`border rounded-lg p-3 hover:bg-gray-50 w-full ${
                    isRealAirport ? 'border-green-300 bg-green-50' : 'border-gray-200'
                  }`}>
                    <div className="w-full">
                      <div className="flex items-start gap-2 mb-2 flex-wrap">
                        {isRealAirport && <span className="text-green-600 text-xs flex-shrink-0">🌐</span>}
                        <h4 className="font-semibold text-gray-900 flex-1 min-w-0 break-words">{airport.name}</h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${getRiskColor(airport.riskLevel)}`}>
                          {airport.riskLevel} risk
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2 break-words">{airport.city}, {airport.country}</p>
                      <div className="flex flex-wrap gap-1 text-xs">
                        {isRealAirport && (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded flex-shrink-0">
                            Live Data
                          </span>
                        )}
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded flex-shrink-0">
                          {airport.icaoCode} / {airport.iataCode}
                        </span>
                        <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded flex-shrink-0">
                          {airport.runways} runways
                        </span>
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded flex-shrink-0">
                          {airport.annualOperations?.toLocaleString()} ops/year
                        </span>
                        <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded flex-shrink-0">
                          {airport.elevation}ft elevation
                        </span>
                        {(airport as any).distance && (
                          <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded flex-shrink-0">
                            {(airport as any).distance.toFixed(1)}km away
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'risk-analysis' && (
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                Top Risk Bird Species {ui.userLocation && '(Near You)'}
              </h4>
              <div className="space-y-2">
                {riskAnalysis.slice(0, 5).map((analysis, index) => (
                  <div key={analysis.species.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
                      <span>{getSizeIcon(analysis.species.size)}</span>
                      <span className="font-medium">{analysis.species.commonName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">{Math.round(analysis.currentRisk)}% risk</span>
                      <div className="w-16 h-2 bg-gray-200 rounded-full">
                        <div 
                          className="h-2 bg-red-500 rounded-full" 
                          style={{ width: `${analysis.currentRisk}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                {ui.userLocation ? 'Nearby High-Risk Airports' : 'Global High-Risk Airports'}
              </h4>
              <div className="space-y-2">
                {airportRisks.slice(0, 5).map((risk) => (
                  <div key={risk.airport.id} className="p-2 bg-gray-50 rounded">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium">{risk.airport.name}</span>
                      <span className="text-sm text-gray-600">{risk.birdStrikeHistory} strikes/year</span>
                    </div>
                    <div className="flex gap-2 text-xs">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        Wetlands: {risk.proximityToWetlands}%
                      </span>
                      <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                        Urban: {risk.urbanDensity}%
                      </span>
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                        {risk.migrationRoutes} migration routes
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Stats */}
      <div className="border-t border-gray-200 px-4 py-2 bg-gray-50 text-xs text-gray-600 overflow-hidden">
        <div className="truncate">
          {activeTab === 'bird-species' && `Showing ${filteredBirdSpecies.length} of ${birdSpecies.length} species`}
          {activeTab === 'airports' && `Showing ${filteredAirports.length} of ${airportsToShow.length} airports ${ui.userLocation ? '(nearby)' : '(global)'}`}
          {activeTab === 'risk-analysis' && `Analysis based on ${ui.userLocation ? 'your location and ' : ''}current season`}
        </div>
      </div>
    </div>
  );
};