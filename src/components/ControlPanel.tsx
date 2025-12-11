/**
 * ControlPanel - Fixed sidebar with controls and risk rankings
 */

import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { RiskRankingList } from './RiskRankingList';
import { LayerToggle } from './LayerToggle';
import { TemporalSlider } from './TemporalSlider';
import { GraphPanel } from './GraphPanel';
import { GraphDashboard } from './GraphDashboard';
import { SpeciesAirportPanel } from './SpeciesAirportPanel';
import { LocationStatus } from './LocationStatus';
import { ThemeToggle } from './ThemeToggle';
import { SearchBar } from './SearchBar';
import { BookmarkManager } from './BookmarkManager';
import { AnimationControls } from './AnimationControls';
import { CustomAlerts } from './CustomAlerts';
import { WeatherPanel } from './WeatherPanel';
import { ExportPanel } from './ExportPanel';
import { Map3DToggle } from './Map3DToggle';

export function ControlPanel() {
  const { ui, toggleHeatmap, toggleAircraft, toggleRiskZones, setUserLocation } = useAppStore();
  const [showGraphDashboard, setShowGraphDashboard] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  console.log('ControlPanel rendering...'); // Debug log

  const getUserLocation = async () => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported by this browser');
      return;
    }

    setIsGettingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([latitude, longitude]);
        console.log(`Location set to: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        setIsGettingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        setIsGettingLocation(false);
        // Fallback to a default location (e.g., NYC area)
        setUserLocation([40.7128, -74.0060]);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  };

  return (
    <div className={`fixed right-0 top-0 h-screen bg-navy-medium border-l-4 border-accent-blue shadow-2xl overflow-y-auto z-50 transition-all duration-300 ${
      isCollapsed ? 'w-12' : 'w-80'
    }`}>
      {/* Collapse/Expand Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -left-3 top-4 bg-accent-blue hover:bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs transition-colors z-10"
        title={isCollapsed ? 'Expand Dashboard' : 'Collapse Dashboard'}
      >
        {isCollapsed ? '→' : '←'}
      </button>

      {!isCollapsed && (
        <>
          {/* Header */}
          <div className="bg-navy-dark p-4 border-b-2 border-accent-blue">
            <h1 className="text-2xl font-bold text-accent-blue">🦅 Aero-Aviary</h1>
            <p className="text-sm text-gray-400 mt-1">Bird Strike Risk Dashboard</p>
            
            {/* Quick Actions */}
            <div className="mt-3 flex flex-wrap gap-2">
              <ThemeToggle />
              <Map3DToggle />
              <BookmarkManager />
              <CustomAlerts />
              <ExportPanel />
            </div>

            {/* Search Bar */}
            <div className="mt-3">
              <SearchBar />
            </div>
            
            {/* Location Controls */}
            <div className="mt-3 space-y-2">
              {ui.userLocation ? (
                <div className="text-xs text-accent-green flex items-center gap-1">
                  <span>📍</span>
                  <span>
                    Location: {ui.userLocation[0].toFixed(4)}, {ui.userLocation[1].toFixed(4)}
                  </span>
                </div>
              ) : (
                <button
                  onClick={getUserLocation}
                  disabled={isGettingLocation}
                  className="text-xs bg-accent-green hover:bg-green-600 disabled:bg-gray-500 text-white px-3 py-1 rounded transition-colors flex items-center gap-1"
                >
                  {isGettingLocation ? (
                    <>
                      <span className="animate-spin">⟳</span>
                      Getting Location...
                    </>
                  ) : (
                    <>
                      <span>📍</span>
                      Use My Location
                    </>
                  )}
                </button>
              )}
              
              {ui.userLocation && (
                <button
                  onClick={getUserLocation}
                  disabled={isGettingLocation}
                  className="text-xs bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded transition-colors ml-2"
                >
                  {isGettingLocation ? 'Updating...' : 'Update Location'}
                </button>
              )}
            </div>
          </div>

      {/* Location Status */}
      <div className="p-4">
        <LocationStatus />
      </div>

      {/* Top 5 Risks */}
      <div className="p-4">
        <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
          <span className="text-accent-red">⚠️</span>
          Top 5 Risk Areas
        </h2>
        <RiskRankingList />
      </div>

      {/* Layer Controls */}
      <div className="p-4 border-t border-navy-light">
        <h2 className="text-lg font-bold text-white mb-3">Map Layers</h2>
        <div className="space-y-2">
          <LayerToggle
            label="Avian Density Heatmap"
            checked={ui.showHeatmap}
            onChange={toggleHeatmap}
            icon="🗺️"
          />
          <LayerToggle
            label="Aircraft Tracking"
            checked={ui.showAircraft}
            onChange={toggleAircraft}
            icon="✈️"
          />
          <LayerToggle
            label="Risk Zones"
            checked={ui.showRiskZones}
            onChange={toggleRiskZones}
            icon="⚠️"
          />
        </div>
      </div>

      {/* Animation Controls */}
      <div className="p-4 border-t border-navy-light">
        <AnimationControls />
      </div>

      {/* Temporal Slider */}
      <TemporalSlider />

      {/* Analytics Graph */}
      <div className="p-4 border-t border-navy-light">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-white">Analytics</h2>
          <button
            onClick={() => setShowGraphDashboard(true)}
            className="text-xs bg-accent-blue hover:bg-blue-600 text-white px-2 py-1 rounded transition-colors"
          >
            Full Dashboard
          </button>
        </div>
        <GraphPanel />
      </div>

      {/* Graph Dashboard Modal */}
      <GraphDashboard 
        isOpen={showGraphDashboard}
        onClose={() => setShowGraphDashboard(false)}
      />

      {/* Weather Analysis */}
      <div className="p-4 border-t border-navy-light">
        <WeatherPanel />
      </div>

      {/* Species & Airport Database */}
      <div className="p-4 border-t border-navy-light">
        <SpeciesAirportPanel />
      </div>

          {/* Info Section */}
          <div className="p-4 border-t border-navy-light">
            <h2 className="text-lg font-bold text-white mb-2">About</h2>
            <p className="text-sm text-gray-400 leading-relaxed">
              Real-time bird strike risk analysis combining live ADS-B aircraft tracking with
              validated avian migration data.
            </p>
          </div>
        </>
      )}

      {/* Collapsed State - Mini Icons */}
      {isCollapsed && (
        <div className="p-2 space-y-4 mt-12">
          <button
            onClick={() => setIsCollapsed(false)}
            className="w-8 h-8 bg-accent-blue hover:bg-blue-600 text-white rounded flex items-center justify-center text-sm transition-colors"
            title="Expand Dashboard"
          >
            🦅
          </button>
          
          <button
            onClick={getUserLocation}
            disabled={isGettingLocation}
            className="w-8 h-8 bg-accent-green hover:bg-green-600 disabled:bg-gray-500 text-white rounded flex items-center justify-center text-sm transition-colors"
            title="Get My Location"
          >
            {isGettingLocation ? '⟳' : '📍'}
          </button>

          <button
            onClick={() => setShowGraphDashboard(true)}
            className="w-8 h-8 bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center justify-center text-sm transition-colors"
            title="Open Analytics"
          >
            📊
          </button>

          {ui.userLocation && (
            <div className="w-8 h-8 bg-accent-green rounded flex items-center justify-center text-xs text-white" title="Location Active">
              ✓
            </div>
          )}
        </div>
      )}
    </div>
  );
}
