/**
 * DiagnosticPanel - Debug information for troubleshooting
 */

import React from 'react';
import { useAppStore } from '../store/useAppStore';

export const DiagnosticPanel: React.FC = () => {
  const { 
    aircraft, 
    terminalAreas, 
    riskScores, 
    avianData, 
    ui, 
    errors 
  } = useAppStore();

  return (
    <div className="fixed bottom-4 left-4 bg-black/90 text-white p-4 rounded-lg text-xs max-w-sm z-50">
      <h3 className="font-bold mb-2 text-accent-blue">🔧 System Diagnostics</h3>
      
      <div className="space-y-1">
        <div className="flex justify-between">
          <span>Aircraft:</span>
          <span className={aircraft.length > 0 ? 'text-green-400' : 'text-red-400'}>
            {aircraft.length}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span>Terminals:</span>
          <span className={terminalAreas.length > 0 ? 'text-green-400' : 'text-red-400'}>
            {terminalAreas.length}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span>Risk Scores:</span>
          <span className={riskScores.length > 0 ? 'text-green-400' : 'text-red-400'}>
            {riskScores.length}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span>Avian Data:</span>
          <span className={avianData ? 'text-green-400' : 'text-red-400'}>
            {avianData ? `${avianData.features.length} features` : 'None'}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span>3D Mode:</span>
          <span className={ui.show3D ? 'text-blue-400' : 'text-gray-400'}>
            {ui.show3D ? 'Active' : 'Inactive'}
          </span>
        </div>
        
        <div className="flex justify-between">
          <span>User Location:</span>
          <span className={ui.userLocation ? 'text-green-400' : 'text-yellow-400'}>
            {ui.userLocation ? 'Detected' : 'Default'}
          </span>
        </div>
        
        {errors.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-600">
            <div className="text-red-400 font-bold">Errors ({errors.length}):</div>
            {errors.slice(-3).map((error, index) => (
              <div key={index} className="text-red-300 text-xs truncate">
                {error.message}
              </div>
            ))}
          </div>
        )}
        
        <div className="mt-2 pt-2 border-t border-gray-600">
          <button
            onClick={async () => {
              const { SystemHealth } = await import('../utils/systemHealth');
              SystemHealth.performHealthCheck();
            }}
            className="w-full bg-accent-blue hover:bg-blue-600 text-white px-2 py-1 rounded text-xs transition-colors"
          >
            🔧 Run Health Check
          </button>
        </div>
        
        <div className="mt-2 text-gray-400 text-xs">
          Last Update: {new Date().toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
};