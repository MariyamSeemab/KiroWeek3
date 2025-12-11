/**
 * DebugPanel - Simple debug information display
 */

import { useAppStore } from '../store/useAppStore';

export function DebugPanel() {
  const { aircraft, terminalAreas, ui, riskScores, avianData } = useAppStore();

  const nearestAirport = terminalAreas.length > 0 ? terminalAreas[0] : null;

  return (
    <div className="fixed top-4 left-4 bg-black/80 text-white p-4 rounded-lg text-xs z-50 max-w-xs">
      <h3 className="font-bold text-accent-blue mb-2">🔧 Location Debug</h3>
      
      <div className="space-y-1">
        <div>📍 Location: {ui.userLocation ? `${ui.userLocation[0].toFixed(2)}, ${ui.userLocation[1].toFixed(2)}` : 'Detecting...'}</div>
        <div>🏢 Nearby Airports: {terminalAreas.length}</div>
        {nearestAirport && (
          <div className="text-accent-green">🛬 Closest: {nearestAirport.icaoCode}</div>
        )}
        <div>✈️ Local Aircraft: {aircraft.length}</div>
        <div>🦅 Migration Points: {avianData?.features.length || 0}</div>
        <div>⚠️ Risk Calculations: {riskScores.length}</div>
        <div className="border-t border-gray-600 pt-1 mt-2">
          <div>🗺️ Heatmap: {ui.showHeatmap ? 'ON' : 'OFF'}</div>
          <div>🎯 Aircraft: {ui.showAircraft ? 'ON' : 'OFF'}</div>
          <div>⚡ Risk Zones: {ui.showRiskZones ? 'ON' : 'OFF'}</div>
        </div>
      </div>
    </div>
  );
}