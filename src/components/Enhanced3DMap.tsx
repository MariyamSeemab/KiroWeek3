/**
 * Enhanced3DMap - CSS-based 3D map using Leaflet with advanced transforms
 */

import React, { useRef, useEffect, useState } from 'react';
import L from 'leaflet';
import { useAppStore } from '../store/useAppStore';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export const Enhanced3DMap: React.FC = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [nearbyLocations, setNearbyLocations] = useState<any[]>([]);
  const { aircraft, terminalAreas, ui, setUserLocation: setStoreUserLocation, addError } = useAppStore();

  // Get user's location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const location: [number, number] = [latitude, longitude];
          setUserLocation(location);
          setStoreUserLocation(location);
          console.log('User location detected for 3D map:', latitude, longitude);
        },
        (error) => {
          console.warn('Geolocation failed in 3D map:', error.message);
          addError('Location access denied. Using default map center.', 'info');
          // Fallback to NYC
          const fallbackLocation: [number, number] = [40.7128, -74.0060];
          setUserLocation(fallbackLocation);
          setStoreUserLocation(fallbackLocation);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes
        }
      );
    } else {
      console.warn('Geolocation not supported in 3D map');
      addError('Geolocation not supported by your browser.', 'warning');
      const fallbackLocation: [number, number] = [40.7128, -74.0060];
      setUserLocation(fallbackLocation);
      setStoreUserLocation(fallbackLocation);
    }
  }, [addError, setStoreUserLocation]);

  // Initialize enhanced 3D Leaflet map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;
    
    // Use fallback location if user location not available yet
    const initialLocation = userLocation || [40.7128, -74.0060];

    try {
      // Initialize Leaflet map centered on initial location
      const mapInstance = L.map(mapContainer.current, {
        center: initialLocation,
        zoom: initialLocation[0] === 40.7128 ? 8 : 12, // Zoom closer if we have real user location
        zoomControl: false,
        attributionControl: false,
      });

      // Add multiple tile layers for 3D effect
      const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri',
        maxZoom: 19,
      });

      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
        opacity: 0.3, // Semi-transparent overlay
      });

      // Add both layers
      satelliteLayer.addTo(mapInstance);
      streetLayer.addTo(mapInstance);

      // Add custom controls
      L.control.zoom({ position: 'topleft' }).addTo(mapInstance);
      L.control.scale({ position: 'bottomleft' }).addTo(mapInstance);

      map.current = mapInstance;
      setMapLoaded(true);

      console.log('Enhanced 3D map loaded at location:', initialLocation);

    } catch (error) {
      console.error('Failed to initialize enhanced 3D map:', error);
      addError(`3D Map initialization failed: ${error}`, 'error');
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []); // Remove userLocation dependency to initialize immediately

  // Apply 3D transforms
  useEffect(() => {
    if (!mapContainer.current || !mapLoaded) return;

    const container = mapContainer.current;
    const leafletContainer = container.querySelector('.leaflet-container') as HTMLElement;

    if (!leafletContainer) return;

    if (ui.show3D) {
      // Apply dramatic 3D transforms
      const { pitch, bearing, tilt } = ui.map3DSettings;
      
      // Set up 3D context
      container.style.perspective = '1000px';
      container.style.perspectiveOrigin = 'center center';
      container.style.transformStyle = 'preserve-3d';
      
      // Apply 3D transform
      leafletContainer.style.transformStyle = 'preserve-3d';
      leafletContainer.style.transformOrigin = 'center center';
      leafletContainer.style.transform = `
        rotateX(${pitch}deg) 
        rotateY(${bearing}deg) 
        rotateZ(${tilt}deg)
        scale3d(0.85, 0.85, 1)
        translateZ(30px)
      `;
      leafletContainer.style.transition = 'transform 1s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
      
      // Add 3D styling
      leafletContainer.style.borderRadius = '15px';
      leafletContainer.style.boxShadow = `
        0 40px 80px rgba(0, 0, 0, 0.4),
        0 0 0 3px rgba(0, 212, 255, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.1)
      `;
      leafletContainer.style.border = '2px solid rgba(0, 212, 255, 0.5)';
      leafletContainer.style.overflow = 'hidden';
      
      // Add glow effect
      leafletContainer.style.filter = 'drop-shadow(0 0 30px rgba(0, 212, 255, 0.4))';
      
      container.classList.add('enhanced-3d-active');
      
    } else {
      // Reset to 2D
      container.style.perspective = '';
      container.style.perspectiveOrigin = '';
      container.style.transformStyle = '';
      
      leafletContainer.style.transformStyle = '';
      leafletContainer.style.transformOrigin = '';
      leafletContainer.style.transform = '';
      leafletContainer.style.transition = 'transform 1s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
      leafletContainer.style.borderRadius = '';
      leafletContainer.style.boxShadow = '';
      leafletContainer.style.border = '';
      leafletContainer.style.overflow = '';
      leafletContainer.style.filter = '';
      
      container.classList.remove('enhanced-3d-active');
    }
  }, [ui.show3D, ui.map3DSettings, mapLoaded]);

  // Add aircraft markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing aircraft markers
    map.current.eachLayer((layer) => {
      if ((layer as any).isAircraft) {
        map.current!.removeLayer(layer);
      }
    });

    // Add aircraft markers with 3D effects
    aircraft.forEach((ac) => {
      const marker = L.marker([ac.latitude, ac.longitude], {
        icon: L.divIcon({
          className: 'aircraft-marker-enhanced',
          html: `
            <div style="
              width: 28px; 
              height: 28px; 
              background: linear-gradient(45deg, #00d4ff, #0099cc); 
              border-radius: 50%; 
              border: 3px solid white;
              box-shadow: 
                0 0 20px rgba(0, 212, 255, 0.8),
                0 4px 8px rgba(0, 0, 0, 0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              color: white;
              transform: rotate(${ac.heading}deg);
              cursor: pointer;
              transition: all 0.3s ease;
            " 
            onmouseover="this.style.transform='rotate(${ac.heading}deg) scale(1.2)'"
            onmouseout="this.style.transform='rotate(${ac.heading}deg) scale(1)'"
            >✈</div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      });

      (marker as any).isAircraft = true;
      
      marker.bindPopup(`
        <div style="padding: 12px; min-width: 220px; font-family: system-ui;">
          <h3 style="margin: 0 0 10px 0; color: #00d4ff; font-weight: bold; font-size: 16px;">
            ✈️ Aircraft ${ac.callsign}
          </h3>
          <div style="font-size: 13px; line-height: 1.6; color: #333;">
            <div><strong>Altitude:</strong> ${ac.altitude.toLocaleString()} ft</div>
            <div><strong>Speed:</strong> ${ac.velocity} kts</div>
            <div><strong>Heading:</strong> ${ac.heading}°</div>
            <div><strong>Position:</strong> ${ac.latitude.toFixed(4)}, ${ac.longitude.toFixed(4)}</div>
          </div>
        </div>
      `);

      marker.addTo(map.current!);
    });
  }, [aircraft, mapLoaded]);

  // Add terminal markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing terminal markers
    map.current.eachLayer((layer) => {
      if ((layer as any).isTerminal) {
        map.current!.removeLayer(layer);
      }
    });

    // Add terminal markers
    terminalAreas.forEach((terminal) => {
      const marker = L.marker([terminal.latitude, terminal.longitude], {
        icon: L.divIcon({
          className: 'terminal-marker-enhanced',
          html: `
            <div style="
              background: linear-gradient(45deg, #ff6b35, #cc5529);
              color: white;
              padding: 6px 10px;
              border-radius: 8px;
              font-size: 12px;
              font-weight: bold;
              border: 2px solid white;
              box-shadow: 
                0 4px 12px rgba(0, 0, 0, 0.3),
                0 0 15px rgba(255, 107, 53, 0.5);
              cursor: pointer;
              transition: all 0.3s ease;
            "
            onmouseover="this.style.transform='scale(1.1)'"
            onmouseout="this.style.transform='scale(1)'"
            >${terminal.icaoCode}</div>
          `,
          iconSize: [60, 30],
          iconAnchor: [30, 15],
        }),
      });

      (marker as any).isTerminal = true;
      
      marker.bindPopup(`
        <div style="padding: 12px; min-width: 200px; font-family: system-ui;">
          <h3 style="margin: 0 0 10px 0; color: #ff6b35; font-weight: bold; font-size: 16px;">
            🏢 ${terminal.name}
          </h3>
          <div style="font-size: 13px; line-height: 1.6; color: #333;">
            <div><strong>ICAO Code:</strong> ${terminal.icaoCode}</div>
            <div><strong>Position:</strong> ${terminal.latitude.toFixed(4)}, ${terminal.longitude.toFixed(4)}</div>
            <div><strong>Coverage:</strong> ${(terminal.radius / 1000).toFixed(1)} km radius</div>
          </div>
        </div>
      `);

      marker.addTo(map.current!);
    });
  }, [terminalAreas, mapLoaded]);

  // Add user location marker
  useEffect(() => {
    if (!map.current || !mapLoaded || !userLocation) return;

    // Clear existing user location marker
    map.current.eachLayer((layer) => {
      if ((layer as any).isUserLocation) {
        map.current!.removeLayer(layer);
      }
    });

    // Only add user location marker if it's not the fallback NYC location
    if (userLocation[0] !== 40.7128 || userLocation[1] !== -74.0060) {
      const userMarker = L.marker(userLocation, {
        icon: L.divIcon({
          className: 'user-location-marker-3d',
          html: `
            <div style="
              width: 32px; 
              height: 32px; 
              background: linear-gradient(45deg, #00ff88, #00cc66); 
              border-radius: 50%; 
              border: 4px solid white;
              box-shadow: 
                0 0 25px rgba(0, 255, 136, 0.9),
                0 0 50px rgba(0, 255, 136, 0.6),
                0 6px 12px rgba(0, 0, 0, 0.3);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 16px;
              color: white;
              cursor: pointer;
              animation: user-location-pulse 2s ease-in-out infinite;
              position: relative;
            ">
              📍
              <div style="
                position: absolute;
                width: 60px;
                height: 60px;
                border: 2px solid rgba(0, 255, 136, 0.4);
                border-radius: 50%;
                animation: user-location-ripple 2s ease-out infinite;
              "></div>
            </div>
          `,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        }),
      });

      (userMarker as any).isUserLocation = true;
      
      userMarker.bindPopup(`
        <div style="padding: 12px; min-width: 200px; font-family: system-ui;">
          <h3 style="margin: 0 0 10px 0; color: #00ff88; font-weight: bold; font-size: 16px;">
            📍 Your Location
          </h3>
          <div style="font-size: 13px; line-height: 1.6; color: #333;">
            <div><strong>Latitude:</strong> ${userLocation[0].toFixed(6)}°</div>
            <div><strong>Longitude:</strong> ${userLocation[1].toFixed(6)}°</div>
            <div style="margin-top: 8px; padding: 6px; background: rgba(0, 255, 136, 0.1); border-radius: 4px; color: #00aa55; font-size: 12px;">
              🛰️ GPS Location Detected
            </div>
          </div>
        </div>
      `);

      userMarker.addTo(map.current!);

      // Add accuracy circle if available
      const accuracyCircle = L.circle(userLocation, {
        radius: 100, // Approximate GPS accuracy
        fillColor: '#00ff88',
        color: '#00ff88',
        weight: 2,
        opacity: 0.3,
        fillOpacity: 0.1,
        className: 'user-location-accuracy'
      });

      (accuracyCircle as any).isUserLocation = true;
      accuracyCircle.addTo(map.current!);

      // Add distance rings around user location
      const distanceRings = [
        { radius: 5000, color: '#00ff88', opacity: 0.2, label: '5km' },
        { radius: 10000, color: '#ffaa00', opacity: 0.15, label: '10km' },
        { radius: 25000, color: '#ff6b35', opacity: 0.1, label: '25km' },
        { radius: 50000, color: '#ff4444', opacity: 0.08, label: '50km' },
      ];

      distanceRings.forEach((ring, index) => {
        const circle = L.circle(userLocation, {
          radius: ring.radius,
          fillColor: ring.color,
          color: ring.color,
          weight: 1,
          opacity: ring.opacity,
          fillOpacity: ring.opacity / 2,
          className: `distance-ring-${index}`
        });

        (circle as any).isUserLocation = true;
        circle.addTo(map.current!);

        // Add distance label
        if (index < 2) { // Only show labels for closer rings to avoid clutter
          const labelMarker = L.marker([
            userLocation[0] + (ring.radius / 111000), // Approximate degree conversion
            userLocation[1]
          ], {
            icon: L.divIcon({
              className: 'distance-label',
              html: `
                <div style="
                  background: ${ring.color}cc;
                  color: white;
                  padding: 2px 6px;
                  border-radius: 10px;
                  font-size: 10px;
                  font-weight: bold;
                  border: 1px solid white;
                  box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                ">${ring.label}</div>
              `,
              iconSize: [30, 16],
              iconAnchor: [15, 8],
            }),
          });

          (labelMarker as any).isUserLocation = true;
          labelMarker.addTo(map.current!);
        }
      });
    }
  }, [userLocation, mapLoaded]);

  // Generate nearby locations and points of interest
  useEffect(() => {
    if (!userLocation) return;

    // Generate interesting locations around user position
    const locations = [
      // Major cities (if user is near them)
      { name: 'New York City', coords: [40.7128, -74.0060], type: 'city', icon: '🏙️' },
      { name: 'Los Angeles', coords: [34.0522, -118.2437], type: 'city', icon: '🌴' },
      { name: 'Chicago', coords: [41.8781, -87.6298], type: 'city', icon: '🏢' },
      { name: 'Houston', coords: [29.7604, -95.3698], type: 'city', icon: '🚀' },
      { name: 'Phoenix', coords: [33.4484, -112.0740], type: 'city', icon: '🌵' },
      { name: 'Philadelphia', coords: [39.9526, -75.1652], type: 'city', icon: '🔔' },
      { name: 'San Antonio', coords: [29.4241, -98.4936], type: 'city', icon: '🤠' },
      { name: 'San Diego', coords: [32.7157, -117.1611], type: 'city', icon: '🏖️' },
      { name: 'Dallas', coords: [32.7767, -96.7970], type: 'city', icon: '🏟️' },
      { name: 'San Jose', coords: [37.3382, -121.8863], type: 'city', icon: '💻' },
      
      // International cities
      { name: 'London', coords: [51.5074, -0.1278], type: 'city', icon: '🇬🇧' },
      { name: 'Paris', coords: [48.8566, 2.3522], type: 'city', icon: '🇫🇷' },
      { name: 'Tokyo', coords: [35.6762, 139.6503], type: 'city', icon: '🇯🇵' },
      { name: 'Sydney', coords: [-33.8688, 151.2093], type: 'city', icon: '🇦🇺' },
      { name: 'Mumbai', coords: [19.0760, 72.8777], type: 'city', icon: '🇮🇳' },
      
      // Landmarks and geographic features
      { name: 'Grand Canyon', coords: [36.1069, -112.1129], type: 'landmark', icon: '🏔️' },
      { name: 'Yellowstone', coords: [44.4280, -110.5885], type: 'landmark', icon: '🌋' },
      { name: 'Niagara Falls', coords: [43.0962, -79.0377], type: 'landmark', icon: '💧' },
      { name: 'Mount Rushmore', coords: [43.8791, -103.4591], type: 'landmark', icon: '🗿' },
      { name: 'Golden Gate Bridge', coords: [37.8199, -122.4783], type: 'landmark', icon: '🌉' },
      { name: 'Statue of Liberty', coords: [40.6892, -74.0445], type: 'landmark', icon: '🗽' },
      
      // Natural features
      { name: 'Lake Tahoe', coords: [39.0968, -120.0324], type: 'nature', icon: '🏔️' },
      { name: 'Yosemite', coords: [37.8651, -119.5383], type: 'nature', icon: '🌲' },
      { name: 'Death Valley', coords: [36.5054, -117.0794], type: 'nature', icon: '🏜️' },
      { name: 'Everglades', coords: [25.2866, -80.8987], type: 'nature', icon: '🐊' },
    ];

    // Filter locations within reasonable distance (500km)
    const nearby = locations.filter(location => {
      const distance = calculateDistance(
        userLocation[0], userLocation[1],
        location.coords[0], location.coords[1]
      );
      return distance <= 500; // 500km radius
    }).map(location => ({
      ...location,
      distance: calculateDistance(
        userLocation[0], userLocation[1],
        location.coords[0], location.coords[1]
      )
    })).sort((a, b) => a.distance - b.distance).slice(0, 10); // Show top 10 closest

    setNearbyLocations(nearby);
  }, [userLocation]);

  // Helper function to calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Add nearby location markers
  useEffect(() => {
    if (!map.current || !mapLoaded || !nearbyLocations.length) return;

    // Clear existing nearby location markers
    map.current.eachLayer((layer) => {
      if ((layer as any).isNearbyLocation) {
        map.current!.removeLayer(layer);
      }
    });

    // Add nearby location markers
    nearbyLocations.forEach((location) => {
      const marker = L.marker(location.coords as [number, number], {
        icon: L.divIcon({
          className: `nearby-location-marker ${location.type}`,
          html: `
            <div style="
              width: 24px; 
              height: 24px; 
              background: ${getLocationColor(location.type)}; 
              border-radius: 50%; 
              border: 2px solid white;
              box-shadow: 0 0 15px ${getLocationColor(location.type)}80;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 12px;
              cursor: pointer;
              transition: all 0.3s ease;
            " 
            onmouseover="this.style.transform='scale(1.3)'"
            onmouseout="this.style.transform='scale(1)'"
            >${location.icon}</div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      });

      (marker as any).isNearbyLocation = true;
      
      marker.bindPopup(`
        <div style="padding: 10px; min-width: 180px; font-family: system-ui;">
          <h3 style="margin: 0 0 8px 0; color: ${getLocationColor(location.type)}; font-weight: bold; font-size: 15px;">
            ${location.icon} ${location.name}
          </h3>
          <div style="font-size: 12px; line-height: 1.5; color: #333;">
            <div><strong>Type:</strong> ${location.type.charAt(0).toUpperCase() + location.type.slice(1)}</div>
            <div><strong>Distance:</strong> ${location.distance.toFixed(1)} km away</div>
            <div><strong>Coordinates:</strong> ${location.coords[0].toFixed(4)}, ${location.coords[1].toFixed(4)}</div>
            <button 
              onclick="window.focusLocation(${location.coords[0]}, ${location.coords[1]})"
              style="
                margin-top: 8px; 
                background: ${getLocationColor(location.type)}; 
                color: white; 
                border: none; 
                padding: 4px 8px; 
                border-radius: 4px; 
                cursor: pointer;
                font-size: 11px;
              "
            >
              📍 Go Here
            </button>
          </div>
        </div>
      `);

      marker.addTo(map.current!);
    });

    // Add global function for popup buttons
    (window as any).focusLocation = (lat: number, lon: number) => {
      if (map.current) {
        map.current.setView([lat, lon], 12, { animate: true, duration: 1.5 });
      }
    };

  }, [nearbyLocations, mapLoaded]);

  // Helper function to get color based on location type
  const getLocationColor = (type: string): string => {
    switch (type) {
      case 'city': return '#ff6b35';
      case 'landmark': return '#8a2be2';
      case 'nature': return '#32cd32';
      default: return '#00d4ff';
    }
  };

  return (
    <div className="relative w-full h-full">
      <div 
        ref={mapContainer} 
        className="w-full h-full"
      />
      
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-dark/90">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue mx-auto mb-4"></div>
            <div className="text-lg font-semibold mb-2">Loading Enhanced 3D Map...</div>
            <div className="text-sm opacity-70">Initializing satellite imagery</div>
            <div className="mt-4 text-xs text-gray-500">
              Container: {mapContainer.current ? 'Ready' : 'Not Ready'}
            </div>
          </div>
        </div>
      )}

      {mapLoaded && (
        <div className="absolute top-4 left-4 bg-green-600/80 text-white px-3 py-1 rounded text-sm z-10 flex items-center gap-2">
          ✅ 3D Map Loaded
          <button
            onClick={() => useAppStore.getState().toggle3D()}
            className="bg-blue-600 hover:bg-blue-500 px-2 py-1 rounded text-xs transition-colors"
          >
            Switch to 2D
          </button>
        </div>
      )}

      {mapLoaded && ui.show3D && (
        <div className="absolute top-4 left-4 bg-black/80 text-white px-4 py-3 rounded-lg text-sm backdrop-blur-sm border border-accent-blue/30">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 bg-accent-blue rounded-full animate-pulse"></span>
            <span className="font-bold">Enhanced 3D Mode</span>
          </div>
          <div className="text-xs opacity-80">
            CSS 3D Transforms • Satellite Imagery
          </div>
          {userLocation && (
            <button
              onClick={() => {
                if (map.current) {
                  map.current.setView(userLocation, 14, { animate: true, duration: 1 });
                }
              }}
              className="mt-2 flex items-center gap-1 bg-green-600 hover:bg-green-500 px-2 py-1 rounded text-xs transition-colors"
            >
              📍 Go to My Location
            </button>
          )}
        </div>
      )}

      {/* Location Legend */}
      {mapLoaded && nearbyLocations.length > 0 && (
        <div className="absolute top-4 right-4 bg-black/80 text-white px-3 py-2 rounded-lg text-xs backdrop-blur-sm">
          <div className="font-bold mb-2">📍 Location Types</div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-500"></div>
              <span>🏙️ Cities</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500"></div>
              <span>🗿 Landmarks</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>🌲 Nature</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
              <span>📍 Your Location</span>
            </div>
          </div>
        </div>
      )}

      {mapLoaded && (
        <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-2 rounded-lg text-xs backdrop-blur-sm">
          <div>✈️ {aircraft.length} Aircraft</div>
          <div>🏢 {terminalAreas.length} Terminals</div>
          {userLocation && (
            <div className="mt-1 pt-1 border-t border-gray-600">
              <div className="flex items-center gap-1">
                <span className="text-green-400">📍</span>
                <span>Location: {userLocation[0].toFixed(3)}, {userLocation[1].toFixed(3)}</span>
              </div>
              {nearbyLocations.length > 0 && (
                <div className="text-xs opacity-80 mt-1">
                  🏙️ {nearbyLocations.length} nearby locations
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Enhanced 3D Styles */}
      <style>{`
        .enhanced-3d-active {
          background: radial-gradient(ellipse at center, rgba(0, 212, 255, 0.1) 0%, rgba(26, 26, 46, 0.8) 70%);
        }
        
        .enhanced-3d-active::before {
          content: '';
          position: absolute;
          top: -20px;
          left: -20px;
          right: -20px;
          bottom: -20px;
          background: linear-gradient(
            45deg,
            rgba(0, 212, 255, 0.1) 0%,
            rgba(138, 43, 226, 0.1) 50%,
            rgba(0, 212, 255, 0.1) 100%
          );
          pointer-events: none;
          z-index: -1;
          border-radius: 20px;
          filter: blur(10px);
          animation: enhanced-glow 3s ease-in-out infinite alternate;
        }
        
        @keyframes enhanced-glow {
          0% { opacity: 0.5; transform: scale(1); }
          100% { opacity: 0.8; transform: scale(1.02); }
        }
        
        .aircraft-marker-enhanced:hover {
          z-index: 1000;
        }
        
        .terminal-marker-enhanced:hover {
          z-index: 1000;
        }
        
        .leaflet-popup-content-wrapper {
          border-radius: 8px;
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
        }
        
        /* User Location Animations */
        @keyframes user-location-pulse {
          0%, 100% { 
            transform: scale(1);
            box-shadow: 
              0 0 25px rgba(0, 255, 136, 0.9),
              0 0 50px rgba(0, 255, 136, 0.6),
              0 6px 12px rgba(0, 0, 0, 0.3);
          }
          50% { 
            transform: scale(1.1);
            box-shadow: 
              0 0 35px rgba(0, 255, 136, 1),
              0 0 70px rgba(0, 255, 136, 0.8),
              0 8px 16px rgba(0, 0, 0, 0.4);
          }
        }
        
        @keyframes user-location-ripple {
          0% {
            transform: scale(0.5);
            opacity: 1;
          }
          100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        
        .user-location-marker-3d:hover {
          z-index: 1000;
        }
        
        .user-location-accuracy {
          animation: accuracy-pulse 3s ease-in-out infinite;
        }
        
        @keyframes accuracy-pulse {
          0%, 100% { opacity: 0.1; }
          50% { opacity: 0.2; }
        }
        
        /* Nearby Location Markers */
        .nearby-location-marker {
          z-index: 500;
        }
        
        .nearby-location-marker:hover {
          z-index: 1000;
        }
        
        .nearby-location-marker.city {
          animation: city-glow 3s ease-in-out infinite;
        }
        
        .nearby-location-marker.landmark {
          animation: landmark-glow 4s ease-in-out infinite;
        }
        
        .nearby-location-marker.nature {
          animation: nature-glow 2.5s ease-in-out infinite;
        }
        
        @keyframes city-glow {
          0%, 100% { box-shadow: 0 0 15px #ff6b3580; }
          50% { box-shadow: 0 0 25px #ff6b35cc; }
        }
        
        @keyframes landmark-glow {
          0%, 100% { box-shadow: 0 0 15px #8a2be280; }
          50% { box-shadow: 0 0 25px #8a2be2cc; }
        }
        
        @keyframes nature-glow {
          0%, 100% { box-shadow: 0 0 15px #32cd3280; }
          50% { box-shadow: 0 0 25px #32cd32cc; }
        }
        
        /* Distance Rings */
        .distance-label {
          animation: label-float 3s ease-in-out infinite;
        }
        
        @keyframes label-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2px); }
        }
        
        /* Distance ring animations */
        [class*="distance-ring-"] {
          animation: ring-pulse 4s ease-in-out infinite;
        }
        
        @keyframes ring-pulse {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};