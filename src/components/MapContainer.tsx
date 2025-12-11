/**
 * MapContainer - Free OpenStreetMap with Leaflet
 */

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useAppStore } from '../store/useAppStore';
import { RiskZoneService, RiskZoneLayer } from '../services/RiskZoneService';
import { RiskZoneLegend } from './RiskZoneLegend';
import { Enhanced3DMap } from './Enhanced3DMap';
import { SimpleTestMap } from './SimpleTestMap';

// Verify Leaflet is loaded
if (!L) {
  console.error('Leaflet library failed to load!');
}

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export function MapContainer() {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapLoadTimeout, setMapLoadTimeout] = useState(false);
  const [localUserLocation, setLocalUserLocation] = useState<[number, number] | null>(null);
  const [riskZones, setRiskZones] = useState<RiskZoneLayer[]>([]);
  const riskZoneLayersRef = useRef<L.Circle[]>([]);
  const { aircraft, terminalAreas, riskScores, ui, setSelectedAircraft, addError, setUserLocation } = useAppStore();

  // 3D mode now uses true 3D Globe component instead of CSS transforms

  // Get user's location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location: [number, number] = [latitude, longitude];
          setLocalUserLocation(location);
          setUserLocation(location);
          console.log('User location detected:', latitude, longitude);
        },
        (error) => {
          console.warn('Geolocation failed:', error.message);
          addError('Location access denied. Using default map center.', 'info');
          // Fallback to USA center
          const fallbackLocation: [number, number] = [39.8283, -98.5795];
          setLocalUserLocation(fallbackLocation);
          setUserLocation(fallbackLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes
        }
      );
    } else {
      console.warn('Geolocation not supported');
      addError('Geolocation not supported by your browser.', 'warning');
      const fallbackLocation: [number, number] = [39.8283, -98.5795];
      setLocalUserLocation(fallbackLocation);
      setUserLocation(fallbackLocation);
    }
  }, [addError]);

  // Initialize map immediately when component mounts
  useEffect(() => {
    const initializeMap = () => {
      if (map.current || !mapContainer.current) return;
      
      const initialLocation = localUserLocation || [39.8283, -98.5795];

      try {
        console.log('🗺️ Initializing map with Leaflet version:', L.version);
        console.log('📍 Initial location:', initialLocation);
        console.log('📦 Container dimensions:', mapContainer.current.offsetWidth, 'x', mapContainer.current.offsetHeight);

        // Initialize Leaflet map
        map.current = L.map(mapContainer.current, {
          center: initialLocation,
          zoom: initialLocation[0] === 39.8283 ? 4 : 10,
          zoomControl: false,
          attributionControl: true,
        });

        // Add tile layer (simple and reliable)
        const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 19,
        });

        tileLayer.addTo(map.current);

        // Add controls
        L.control.zoom({ position: 'topleft' }).addTo(map.current);
        L.control.scale({ position: 'bottomleft' }).addTo(map.current);

        console.log('✅ Map initialized successfully');
        setMapLoaded(true);

      } catch (error) {
        console.error('❌ Map initialization failed:', error);
        addError(`Map initialization failed: ${error}`, 'error');
      }
    };

    // Initialize immediately if container is ready
    if (mapContainer.current) {
      initializeMap();
    } else {
      // Wait a bit for container to be ready
      const timer = setTimeout(initializeMap, 100);
      return () => clearTimeout(timer);
    }

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
        setMapLoaded(false);
      }
    };
  }, []); // Initialize once on mount

  // Force map refresh and timeout detection
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!mapLoaded && map.current) {
        console.log('🔄 Force refreshing map after timeout');
        try {
          map.current.invalidateSize();
          setMapLoaded(true);
        } catch (error) {
          console.warn('Map refresh failed:', error);
          setMapLoadTimeout(true);
          addError('Map is taking longer than expected to load', 'warning');
        }
      } else if (!mapLoaded) {
        setMapLoadTimeout(true);
        addError('Map failed to initialize', 'error');
      }
    }, 5000); // 5 second timeout

    return () => clearTimeout(timeout);
  }, [mapLoaded, addError]);

  // Update map center when user location is detected
  useEffect(() => {
    if (!map.current || !localUserLocation) return;
    
    // Only update if we have a real user location (not fallback)
    if (localUserLocation[0] !== 39.8283) {
      map.current.setView(localUserLocation, 10, { animate: true, duration: 1.5 });
      
      // Add user location marker
      const userMarker = L.marker(localUserLocation, {
        icon: L.divIcon({
          className: 'user-location-marker',
          html: `<div style="
            width: 16px; 
            height: 16px; 
            background: #00ff88; 
            border-radius: 50%; 
            border: 3px solid white;
            box-shadow: 0 0 10px rgba(0, 255, 136, 0.6);
          "></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      });
      
      userMarker.bindPopup('📍 Your Location').addTo(map.current);
    }
  }, [localUserLocation]);

  // Add aircraft markers
  useEffect(() => {
    if (!map.current || !mapLoaded || !ui.showAircraft) return;

    // Clear existing aircraft markers
    map.current.eachLayer((layer) => {
      if (layer instanceof L.Marker && (layer as any).isAircraft) {
        map.current!.removeLayer(layer);
      }
    });

    // Add aircraft markers
    aircraft.forEach((ac) => {
      const marker = L.marker([ac.latitude, ac.longitude], {
        icon: L.divIcon({
          className: 'aircraft-marker',
          html: `<div style="
            width: 20px; 
            height: 20px; 
            background: #00d4ff; 
            border-radius: 50%; 
            border: 2px solid white;
            transform: rotate(${ac.heading}deg);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: white;
          ">✈</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        }),
      });

      (marker as any).isAircraft = true;
      
      marker.on('click', () => {
        setSelectedAircraft(ac);
      });

      marker.addTo(map.current!);
    });
  }, [aircraft, mapLoaded, ui.showAircraft, setSelectedAircraft]);

  // Add terminal area markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing terminal markers
    map.current.eachLayer((layer) => {
      if (layer instanceof L.Marker && (layer as any).isTerminal) {
        map.current!.removeLayer(layer);
      }
    });

    // Add terminal area markers
    terminalAreas.forEach((terminal) => {
      const marker = L.marker([terminal.latitude, terminal.longitude], {
        icon: L.divIcon({
          className: 'terminal-marker',
          html: `<div style="
            background: rgba(255, 255, 255, 0.9);
            color: #1a1a2e;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
            border: 1px solid #00d4ff;
          ">${terminal.icaoCode}</div>`,
          iconSize: [40, 20],
          iconAnchor: [20, 10],
        }),
      });

      (marker as any).isTerminal = true;
      marker.addTo(map.current!);
    });
  }, [terminalAreas, mapLoaded]);

  // Generate and update risk zones
  useEffect(() => {
    if (!mapLoaded || !riskScores.length) return;

    // Generate risk zones from current risk scores
    const terminalRiskZones = RiskZoneService.generateRiskZones(riskScores);
    
    // Generate migration risk zones if user location is available
    const migrationZones = localUserLocation ? 
      RiskZoneService.generateMigrationRiskZones(localUserLocation) : [];

    const allZones = [...terminalRiskZones, ...migrationZones];
    setRiskZones(allZones);
  }, [riskScores, localUserLocation, mapLoaded]);

  // Add risk zone overlays to map
  useEffect(() => {
    if (!map.current || !mapLoaded || !ui.showRiskZones) {
      // Remove existing risk zones if disabled
      riskZoneLayersRef.current.forEach(layer => {
        if (map.current) {
          map.current.removeLayer(layer);
        }
      });
      riskZoneLayersRef.current = [];
      return;
    }

    // Clear existing risk zone layers
    riskZoneLayersRef.current.forEach(layer => {
      map.current!.removeLayer(layer);
    });
    riskZoneLayersRef.current = [];

    // Add new risk zones
    riskZones.forEach(zone => {
      const circle = L.circle(zone.center, {
        radius: zone.radius,
        fillColor: zone.color,
        color: zone.color,
        weight: 2,
        opacity: 0.8,
        fillOpacity: zone.opacity,
        className: `risk-zone risk-zone-${zone.riskLevel}`,
      });

      // Add popup with risk information
      circle.bindPopup(`
        <div class="risk-zone-popup">
          <h3 style="margin: 0 0 8px 0; color: ${zone.color}; font-weight: bold;">
            ${zone.terminalArea.name}
          </h3>
          <div style="font-size: 12px; line-height: 1.4;">
            <div><strong>Risk Level:</strong> ${zone.riskLevel.toUpperCase()}</div>
            <div><strong>Risk Score:</strong> ${zone.riskScore.toFixed(1)}/10</div>
            <div><strong>Zone Radius:</strong> ${(zone.radius / 1000).toFixed(1)} km</div>
            <div style="margin-top: 8px; padding: 4px 8px; background: ${zone.color}20; border-radius: 4px; color: ${zone.color}; font-weight: bold;">
              ⚠️ Bird Strike Risk Zone
            </div>
          </div>
        </div>
      `);

      // Add pulsing animation for high-risk zones
      if (zone.riskLevel === 'critical' || zone.riskLevel === 'high') {
        const pulseClass = `pulse-${zone.riskLevel}`;
        circle.getElement()?.classList.add(pulseClass);
      }

      circle.addTo(map.current!);
      riskZoneLayersRef.current.push(circle);
    });

  }, [riskZones, mapLoaded, ui.showRiskZones]);

  return (
    <div className="absolute inset-0 right-80" style={{ backgroundColor: '#0a1929' }}>
      {ui.show3D ? (
        // Enhanced 3D View with CSS Transforms
        <Enhanced3DMap />
      ) : mapLoadTimeout && !mapLoaded ? (
        // Fallback test map if main map fails
        <SimpleTestMap />
      ) : (
        // 2D Leaflet Map View
        <div className="map-container w-full h-full" style={{ minHeight: '100vh', backgroundColor: '#1a1a2e' }} data-map-container="true">
          <div
            ref={mapContainer}
            className="w-full h-full leaflet-map-wrapper"
            style={{ 
              minHeight: '100vh', 
              backgroundColor: '#1a1a2e',
              border: '2px solid #00d4ff', // Visual debug border
              position: 'relative'
            }}
          />
          
          {/* Debug overlay to show container is working */}
          <div className="absolute top-2 left-2 bg-blue-600/80 text-white px-2 py-1 rounded text-xs z-50">
            Map Container Active - {mapContainer.current ? `${mapContainer.current.offsetWidth}x${mapContainer.current.offsetHeight}` : 'No Ref'}
          </div>
        
          {/* Loading overlay */}
          {!mapLoaded && (
            <div className="absolute inset-0 bg-navy-dark flex items-center justify-center z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue mx-auto mb-4"></div>
                <h2 className="text-xl font-semibold text-accent-blue mb-2">
                  Loading Map...
                </h2>
                <p className="text-gray-400">
                  Initializing Free OpenStreetMap
                </p>
                <div className="mt-4 text-xs text-gray-500 space-y-1">
                  <div>Map Container: {mapContainer.current ? 'Ready' : 'Not Ready'}</div>
                  <div>Leaflet: {typeof L !== 'undefined' ? `v${L.version}` : 'Not Loaded'}</div>
                  <div>Location: {localUserLocation ? `${localUserLocation[0].toFixed(2)}, ${localUserLocation[1].toFixed(2)}` : 'Detecting...'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Simple visual test - shows a colored rectangle if container is working */}
          {!mapLoaded && mapContainer.current && (
            <div className="absolute inset-4 bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-2 border-dashed border-blue-400/50 flex items-center justify-center z-5">
              <div className="text-center text-white">
                <div className="text-lg font-bold mb-2">🗺️ Map Container Test</div>
                <div className="text-sm opacity-80">Container is responsive and ready</div>
                <div className="text-xs mt-2">
                  Size: {mapContainer.current.offsetWidth} × {mapContainer.current.offsetHeight}px
                </div>
              </div>
            </div>
          )}

          {/* Map loaded indicator */}
          {mapLoaded && (
            <div className="absolute top-4 left-4 bg-green-600/80 text-white px-3 py-1 rounded text-sm z-10 flex items-center gap-2">
              ✅ 2D Map Loaded
              <button
                onClick={() => useAppStore.getState().toggle3D()}
                className="bg-blue-600 hover:bg-blue-500 px-2 py-1 rounded text-xs transition-colors"
              >
                Switch to 3D
              </button>
            </div>
          )}

          {/* Manual initialization and test buttons */}
          {!mapLoaded && (
            <div className="absolute top-16 left-4 bg-yellow-600/80 text-white px-3 py-1 rounded text-sm z-10 flex gap-2">
              <button
                onClick={() => {
                  console.log('🔧 Manual map initialization triggered');
                  if (mapContainer.current && !map.current) {
                    const initialLocation = localUserLocation || [39.8283, -98.5795];
                    try {
                      map.current = L.map(mapContainer.current, {
                        center: initialLocation,
                        zoom: 4,
                        zoomControl: false,
                      });
                      
                      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '© OpenStreetMap contributors',
                      }).addTo(map.current);
                      
                      setMapLoaded(true);
                      console.log('✅ Manual initialization successful');
                    } catch (error) {
                      console.error('❌ Manual initialization failed:', error);
                    }
                  }
                }}
                className="bg-yellow-600 hover:bg-yellow-500 px-2 py-1 rounded text-xs transition-colors"
              >
                🔧 Force Init
              </button>
              
              <button
                onClick={() => {
                  setMapLoadTimeout(true);
                  console.log('🧪 Switching to test map');
                }}
                className="bg-purple-600 hover:bg-purple-500 px-2 py-1 rounded text-xs transition-colors"
              >
                🧪 Test Map
              </button>
            </div>
          )}

          {/* Map error fallback */}
          {mapLoadTimeout && !mapLoaded && (
            <div className="absolute inset-0 bg-yellow-900/20 border-2 border-yellow-500/50 flex items-center justify-center z-20">
              <div className="text-center text-white bg-yellow-900/80 p-6 rounded-lg">
                <h3 className="text-lg font-bold mb-2">⚠️ Map Loading Timeout</h3>
                <p className="text-sm mb-4">The map is taking longer than expected to load.</p>
                <div className="flex gap-2 justify-center">
                  <button
                    onClick={() => {
                      setMapLoadTimeout(false);
                      setMapLoaded(false);
                      // Force re-initialization
                      if (map.current) {
                        map.current.remove();
                        map.current = null;
                      }
                    }}
                    className="bg-yellow-600 hover:bg-yellow-500 px-4 py-2 rounded text-sm transition-colors"
                  >
                    🔄 Retry
                  </button>
                  <button
                    onClick={() => window.location.reload()}
                    className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded text-sm transition-colors"
                  >
                    🔄 Reload Page
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Map attribution */}
          <div className="absolute bottom-0 right-0 bg-black/50 text-white text-xs p-1 rounded-tl">
            © OpenStreetMap © CartoDB
          </div>
        </div>
      )}

      {/* Risk Zone Legend - only show in 2D mode */}
      {!ui.show3D && <RiskZoneLegend />}
      
      {/* Risk Zone Styles */}
      <style>{`
        .risk-zone {
          transition: all 0.3s ease;
        }
        
        .risk-zone:hover {
          opacity: 0.9 !important;
          stroke-width: 3px !important;
        }
        
        .pulse-critical {
          animation: pulse-critical 1.5s ease-in-out infinite;
        }
        
        .pulse-high {
          animation: pulse-high 2s ease-in-out infinite;
        }
        
        @keyframes pulse-critical {
          0%, 100% { 
            opacity: 0.7;
            transform: scale(1);
          }
          50% { 
            opacity: 0.9;
            transform: scale(1.05);
          }
        }
        
        @keyframes pulse-high {
          0%, 100% { 
            opacity: 0.6;
            transform: scale(1);
          }
          50% { 
            opacity: 0.8;
            transform: scale(1.03);
          }
        }
        
        .risk-zone-popup {
          min-width: 200px;
          font-family: system-ui, -apple-system, sans-serif;
        }
        
        /* 3D Map Styles */
        .map-container {
          position: relative;
          overflow: visible;
        }
        
        .map-container.map-3d-active {
          background: radial-gradient(ellipse at center, rgba(0, 212, 255, 0.03) 0%, rgba(26, 26, 46, 0.1) 70%);
        }
        
        .map-container.map-3d-active::after {
          content: '3D VIEW';
          position: absolute;
          top: 10px;
          right: 10px;
          background: rgba(0, 212, 255, 0.9);
          color: white;
          padding: 4px 8px;
          border-radius: 12px;
          font-size: 10px;
          font-weight: bold;
          z-index: 1001;
          animation: pulse-3d 2s ease-in-out infinite;
        }
        
        @keyframes pulse-3d {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 1; }
        }
        
        /* Leaflet container 3D effects */
        .leaflet-container {
          transition: all 0.6s ease-out !important;
        }
        
        /* Enhanced 3D effects for map elements */
        .map-3d-active .leaflet-marker-icon {
          filter: drop-shadow(1px 1px 3px rgba(0, 0, 0, 0.4));
        }
        
        .map-3d-active .leaflet-popup {
          filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.2));
        }
        
        .map-3d-active .risk-zone {
          filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.2));
        }
      `}</style>
    </div>
  );
}