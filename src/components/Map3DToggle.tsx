/**
 * Map3DToggle - Switch between 2D and 3D map views
 */

import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';



export const Map3DToggle: React.FC = () => {
  const { ui, toggle3D, update3DSettings } = useAppStore();
  const [showControls, setShowControls] = useState(false);
  
  const { show3D, map3DSettings } = ui;

  // Keyboard shortcut for 3D toggle (Ctrl/Cmd + 3)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === '3') {
        event.preventDefault();
        toggle3D();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggle3D]);

  // 3D transforms are now handled in MapContainer component

  // Update 3D parameters
  const updateParameter = (param: keyof typeof map3DSettings, value: number) => {
    update3DSettings({ [param]: value });
  };

  // Preset 3D views (more subtle angles)
  const presetViews = [
    { name: 'Overhead', tilt: 0, bearing: 0, pitch: 0 },
    { name: 'Isometric', tilt: 8, bearing: 12, pitch: 15 },
    { name: 'Side View', tilt: 5, bearing: 20, pitch: 20 },
    { name: 'Bird\'s Eye', tilt: 3, bearing: 0, pitch: 10 },
  ];

  const applyPreset = (preset: typeof presetViews[0]) => {
    update3DSettings({
      tilt: preset.tilt,
      bearing: preset.bearing,
      pitch: preset.pitch,
    });
  };

  return (
    <div className="relative">
      {/* 3D Toggle Button */}
      <button
        onClick={toggle3D}
        className={`map-3d-toggle flex items-center gap-2 p-2 rounded-lg transition-colors ${
          show3D 
            ? 'bg-accent-blue text-white' 
            : 'bg-navy-light hover:bg-navy-medium dark:bg-gray-700 dark:hover:bg-gray-600 text-white'
        }`}
        title={show3D ? 'Switch to 2D Map (Ctrl+3)' : 'Switch to 3D Globe (Ctrl+3)'}
      >
        <span className="text-lg">{show3D ? '🗺️' : '🌍'}</span>
        <span className="text-sm">{show3D ? '2D Map' : '3D Globe'}</span>
        {show3D && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowControls(!showControls);
            }}
            className="text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded transition-colors"
          >
            ⚙️
          </button>
        )}
      </button>

      {/* 3D Controls Panel */}
      {show3D && showControls && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-white font-bold text-sm">3D View Controls</h3>
            <button
              onClick={() => setShowControls(false)}
              className="text-gray-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* View Presets */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-300 mb-2">Quick Views</label>
            <div className="grid grid-cols-2 gap-1">
              {presetViews.map(preset => (
                <button
                  key={preset.name}
                  onClick={() => applyPreset(preset)}
                  className="text-xs bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded transition-colors"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Manual Controls */}
          <div className="space-y-3">
            {/* Pitch Control */}
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Pitch: {map3DSettings.pitch}°
              </label>
              <input
                type="range"
                min="0"
                max="25"
                value={map3DSettings.pitch}
                onChange={(e) => updateParameter('pitch', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Bearing Control */}
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Bearing: {map3DSettings.bearing}°
              </label>
              <input
                type="range"
                min="-30"
                max="30"
                value={map3DSettings.bearing}
                onChange={(e) => updateParameter('bearing', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Tilt Control */}
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Tilt: {map3DSettings.tilt}°
              </label>
              <input
                type="range"
                min="-15"
                max="15"
                value={map3DSettings.tilt}
                onChange={(e) => updateParameter('tilt', parseInt(e.target.value))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Reset Button */}
          <button
            onClick={() => applyPreset(presetViews[0])}
            className="w-full mt-3 bg-gray-600 hover:bg-gray-500 text-white px-3 py-2 rounded text-xs transition-colors"
          >
            Reset to Overhead
          </button>

          {/* Test Button */}
          <button
            onClick={() => {
              const leaflet = document.querySelector('.leaflet-container') as HTMLElement;
              if (leaflet) {
                leaflet.style.transform = 'rotateX(30deg) rotateY(20deg) rotateZ(5deg) scale(0.8) translateZ(50px)';
                leaflet.style.transformOrigin = 'center center';
                leaflet.style.borderRadius = '12px';
                leaflet.style.boxShadow = '0 40px 80px rgba(0,0,0,0.5)';
                leaflet.style.border = '3px solid #00d4ff';
                leaflet.style.filter = 'drop-shadow(0 0 30px rgba(0, 212, 255, 0.5))';
                console.log('Dramatic 3D test applied');
              }
            }}
            className="w-full mt-2 bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded text-xs transition-colors"
          >
            🚀 Dramatic 3D Test
          </button>

          {/* Info */}
          <div className="mt-3 text-xs text-gray-400 text-center">
            🌍 True 3D Globe with WebGL rendering
            <br />
            Mouse to rotate • Real Earth visualization
          </div>
        </div>
      )}

      {/* 3D Mode Indicator */}
      {show3D && (
        <div className="absolute -top-2 -right-2 bg-accent-blue text-white text-xs px-1.5 py-0.5 rounded-full animate-pulse">
          3D
        </div>
      )}

      {/* Debug Info (only in development) */}
      {show3D && process.env.NODE_ENV === 'development' && (
        <div className="absolute top-full right-0 mt-1 bg-black/80 text-white text-xs p-2 rounded max-w-xs">
          <div>Pitch: {map3DSettings.pitch}°</div>
          <div>Bearing: {map3DSettings.bearing}°</div>
          <div>Tilt: {map3DSettings.tilt}°</div>
          <button 
            onClick={() => {
              const leaflet = document.querySelector('.leaflet-container');
              console.log('Leaflet container:', leaflet);
              console.log('Current transform:', (leaflet as HTMLElement)?.style?.transform);
            }}
            className="mt-1 bg-blue-600 px-2 py-1 rounded text-xs"
          >
            Debug
          </button>
        </div>
      )}

      {/* CSS for 3D controls */}
      <style>{`
        /* Slider styling */
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: 2px solid #1e40af;
        }
        
        input[type="range"]::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: 2px solid #1e40af;
        }
        
        /* 3D Toggle Animation */
        .map-3d-toggle {
          transition: all 0.3s ease;
        }
        
        .map-3d-toggle:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 212, 255, 0.3);
        }
      `}</style>
    </div>
  );
};