/**
 * Mapbox3D - Professional 3D map using Mapbox GL JS
 */

import React, { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { useAppStore } from '../store/useAppStore';

// Import Mapbox CSS
import 'mapbox-gl/dist/mapbox-gl.css';

interface Mapbox3DProps {
  width?: number;
  height?: number;
}

export const Mapbox3D: React.FC<Mapbox3DProps> = ({ 
  width = 800, 
  height = 600 
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { aircraft, ui, terminalAreas, riskScores } = useAppStore();

  // Initialize Mapbox map
  useEffect(() => {
    if (!mapContainer.current) return;

    try {
      // Get Mapbox access token from environment variables
      const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
      
      if (!accessToken || accessToken === 'pk.your_actual_mapbox_token_here') {
        setError('Mapbox access token not configured. Using fallback 3D view.');
        return;
      }
      
      // Check WebGL support
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setError('WebGL not supported. 3D features require WebGL.');
        return;
      }
      
      mapboxgl.accessToken = accessToken;

      const mapInstance = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/dark-v11', // Use dark style instead of satellite
        center: ui.userLocation || [-74.5, 40], // Default to NYC area
        zoom: 8,
        pitch: 45, // Reduced pitch for better compatibility
        bearing: 0, // No initial rotation
        antialias: true,
        // Remove globe projection for better compatibility
        // projection: 'mercator' // Use standard mercator projection
      });

      map.current = mapInstance;

      // Add 3D features when map loads
      mapInstance.on('load', () => {
        console.log('Mapbox 3D map loaded');
        
        try {
          // Add 3D buildings (this should work with most Mapbox styles)
          if (mapInstance.getSource('composite')) {
            mapInstance.addLayer({
              id: '3d-buildings',
              source: 'composite',
              'source-layer': 'building',
              filter: ['==', 'extrude', 'true'],
              type: 'fill-extrusion',
              minzoom: 15,
              paint: {
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'height'],
                  0, '#666',
                  50, '#888',
                  100, '#aaa'
                ],
                'fill-extrusion-height': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  15, 0,
                  15.05, ['get', 'height']
                ],
                'fill-extrusion-base': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  15, 0,
                  15.05, ['get', 'min_height']
                ],
                'fill-extrusion-opacity': 0.8
              }
            });
          }

          setMapLoaded(true);
        } catch (buildingError) {
          console.warn('Could not add 3D buildings:', buildingError);
          setMapLoaded(true); // Still mark as loaded
        }
      });

      mapInstance.on('error', (e) => {
        console.error('Mapbox error:', e);
        setError('Failed to load Mapbox 3D map. Check your internet connection.');
      });

      // Add navigation controls
      mapInstance.addControl(new mapboxgl.NavigationControl(), 'top-left');
      
      // Add fullscreen control
      mapInstance.addControl(new mapboxgl.FullscreenControl(), 'top-left');

      // Add scale control
      mapInstance.addControl(new mapboxgl.ScaleControl(), 'bottom-left');

    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
      setError('Failed to initialize Mapbox 3D map. WebGL may not be supported.');
    }

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [ui.userLocation]);

  // Add aircraft markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Remove existing aircraft markers
    const existingMarkers = document.querySelectorAll('.aircraft-marker-3d');
    existingMarkers.forEach(marker => marker.remove());

    // Add new aircraft markers
    aircraft.forEach(ac => {
      // Create custom aircraft marker
      const el = document.createElement('div');
      el.className = 'aircraft-marker-3d';
      el.innerHTML = `
        <div style="
          width: 24px; 
          height: 24px; 
          background: #00d4ff; 
          border-radius: 50%; 
          border: 3px solid white;
          box-shadow: 0 0 15px rgba(0, 212, 255, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: white;
          transform: rotate(${ac.heading}deg);
          cursor: pointer;
        ">✈</div>
      `;

      // Create popup with aircraft info
      const popup = new mapboxgl.Popup({ 
        offset: 25,
        closeButton: true,
        closeOnClick: false
      }).setHTML(`
        <div style="padding: 8px; min-width: 200px;">
          <h3 style="margin: 0 0 8px 0; color: #00d4ff; font-weight: bold;">
            Aircraft ${ac.callsign}
          </h3>
          <div style="font-size: 12px; line-height: 1.4;">
            <div><strong>Altitude:</strong> ${ac.altitude.toLocaleString()} ft</div>
            <div><strong>Speed:</strong> ${ac.velocity} kts</div>
            <div><strong>Heading:</strong> ${ac.heading}°</div>
            <div><strong>Position:</strong> ${ac.latitude.toFixed(4)}, ${ac.longitude.toFixed(4)}</div>
          </div>
        </div>
      `);

      // Add marker to map
      new mapboxgl.Marker(el)
        .setLngLat([ac.longitude, ac.latitude])
        .setPopup(popup)
        .addTo(map.current!);
    });
  }, [aircraft, mapLoaded]);

  // Add terminal area markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Remove existing terminal markers
    const existingTerminals = document.querySelectorAll('.terminal-marker-3d');
    existingTerminals.forEach(marker => marker.remove());

    // Add new terminal markers
    terminalAreas.forEach(terminal => {
      const el = document.createElement('div');
      el.className = 'terminal-marker-3d';
      el.innerHTML = `
        <div style="
          background: rgba(255, 107, 53, 0.9);
          color: white;
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: bold;
          border: 2px solid white;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
          cursor: pointer;
        ">${terminal.icaoCode}</div>
      `;

      const popup = new mapboxgl.Popup({ 
        offset: 25,
        closeButton: true,
        closeOnClick: false
      }).setHTML(`
        <div style="padding: 8px; min-width: 180px;">
          <h3 style="margin: 0 0 8px 0; color: #ff6b35; font-weight: bold;">
            ${terminal.name}
          </h3>
          <div style="font-size: 12px; line-height: 1.4;">
            <div><strong>ICAO:</strong> ${terminal.icaoCode}</div>
            <div><strong>Position:</strong> ${terminal.latitude.toFixed(4)}, ${terminal.longitude.toFixed(4)}</div>
            <div><strong>Radius:</strong> ${(terminal.radius / 1000).toFixed(1)} km</div>
          </div>
        </div>
      `);

      new mapboxgl.Marker(el)
        .setLngLat([terminal.longitude, terminal.latitude])
        .setPopup(popup)
        .addTo(map.current!);
    });
  }, [terminalAreas, mapLoaded]);

  // Add risk zones as 3D layers
  useEffect(() => {
    if (!map.current || !mapLoaded || !riskScores.length) return;

    // Remove existing risk zone layers
    if (map.current.getLayer('risk-zones-3d')) {
      map.current.removeLayer('risk-zones-3d');
    }
    if (map.current.getSource('risk-zones')) {
      map.current.removeSource('risk-zones');
    }

    // Create GeoJSON for risk zones
    const riskZoneFeatures = riskScores.map(risk => {
      const center = [risk.terminalArea.longitude, risk.terminalArea.latitude];
      const radius = risk.terminalArea.radius / 1000; // Convert to km
      
      // Create circle polygon
      const points = 64;
      const coordinates = [];
      for (let i = 0; i < points; i++) {
        const angle = (i / points) * 2 * Math.PI;
        const dx = radius * Math.cos(angle) / 111; // Rough conversion to degrees
        const dy = radius * Math.sin(angle) / 111;
        coordinates.push([center[0] + dx, center[1] + dy]);
      }
      coordinates.push(coordinates[0]); // Close the polygon

      return {
        type: 'Feature' as const,
        properties: {
          riskScore: risk.riskScore,
          riskLevel: risk.riskScore > 7 ? 'high' : risk.riskScore > 4 ? 'medium' : 'low',
          terminalName: risk.terminalArea.name
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [coordinates]
        }
      };
    });

    // Add risk zones source
    map.current.addSource('risk-zones', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: riskZoneFeatures
      }
    });

    // Add 3D risk zones layer
    map.current.addLayer({
      id: 'risk-zones-3d',
      type: 'fill-extrusion',
      source: 'risk-zones',
      paint: {
        'fill-extrusion-color': [
          'case',
          ['==', ['get', 'riskLevel'], 'high'], '#ff4444',
          ['==', ['get', 'riskLevel'], 'medium'], '#ffaa00',
          '#44ff44'
        ],
        'fill-extrusion-height': [
          'interpolate',
          ['linear'],
          ['get', 'riskScore'],
          0, 100,
          10, 2000
        ],
        'fill-extrusion-opacity': 0.6
      }
    });

  }, [riskScores, mapLoaded]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-red-900/20 border border-red-500 rounded-lg p-8">
        <div className="text-center text-red-400 mb-6">
          <div className="text-lg mb-2">⚠️ Mapbox 3D Error</div>
          <div className="text-sm">{error}</div>
          <div className="text-xs mt-2 opacity-70">
            This might be due to:
            <br />• Missing or invalid Mapbox access token
            <br />• Network connectivity issues
            <br />• WebGL not supported in your browser
          </div>
        </div>
        
        <div className="bg-navy-dark p-4 rounded-lg border border-gray-600">
          <h3 className="text-white font-bold mb-2">🔧 How to fix:</h3>
          <div className="text-sm text-gray-300 space-y-1">
            <div>1. Get a free token from <a href="https://account.mapbox.com/" target="_blank" className="text-accent-blue underline">mapbox.com</a></div>
            <div>2. Add it to your .env file as VITE_MAPBOX_ACCESS_TOKEN</div>
            <div>3. Restart the development server</div>
          </div>
        </div>
        
        <button 
          onClick={() => window.location.reload()}
          className="mt-4 bg-accent-blue hover:bg-blue-600 text-white px-4 py-2 rounded transition-colors"
        >
          🔄 Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mapContainer} 
        className="w-full h-full rounded-lg overflow-hidden"
        style={{ width, height }}
      />
      
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-dark/90 rounded-lg">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue mx-auto mb-4"></div>
            <div className="text-lg font-semibold mb-2">Loading Mapbox 3D...</div>
            <div className="text-sm opacity-70">Initializing terrain and buildings</div>
          </div>
        </div>
      )}

      {mapLoaded && (
        <div className="absolute top-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            Mapbox 3D Active
          </div>
          <div className="text-xs opacity-70 mt-1">
            Drag to pan • Scroll to zoom • Ctrl+drag to rotate
          </div>
        </div>
      )}

      {mapLoaded && (
        <div className="absolute bottom-4 right-4 bg-black/70 text-white px-3 py-2 rounded-lg text-xs backdrop-blur-sm">
          <div>🛩️ {aircraft.length} Aircraft</div>
          <div>🏢 {terminalAreas.length} Terminals</div>
          <div>⚠️ {riskScores.length} Risk Zones</div>
        </div>
      )}
    </div>
  );
};