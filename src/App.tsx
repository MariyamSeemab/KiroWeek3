import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { useRiskCalculation } from './hooks/useRiskCalculation';
import { MapContainer } from './components/MapContainer';
import { ControlPanel } from './components/ControlPanel';
import { AircraftInfoModal } from './components/AircraftInfoModal';
import { NotificationBanner } from './components/NotificationBanner';
import { DebugPanel } from './components/DebugPanel';
import { DiagnosticPanel } from './components/DiagnosticPanel';
import './utils/errorHandler'; // Global error handling
import './utils/systemHealth'; // System health monitoring
import './App.css';
import 'leaflet/dist/leaflet.css';

function App() {
  const { ui, errors, setSelectedAircraft, removeError, setUserLocation } = useAppStore();
  
  // Initialize risk calculation system
  useRiskCalculation();

  // Auto-request user location on app load
  useEffect(() => {
    const requestLocation = () => {
      if (navigator.geolocation && !ui.userLocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setUserLocation([latitude, longitude]);
            console.log(`Auto-detected location: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
            useAppStore.getState().addError(`Location detected: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, 'info');
          },
          (error) => {
            console.log('Location auto-detection failed:', error.message);
            // Don't show error for auto-detection failure, user can manually enable
          },
          {
            enableHighAccuracy: false,
            timeout: 5000,
            maximumAge: 300000 // 5 minutes
          }
        );
      }
    };

    // Request location after a short delay to let the app initialize
    const timer = setTimeout(requestLocation, 1000);
    return () => clearTimeout(timer);
  }, [setUserLocation, ui.userLocation]);

  // Reload data and restart simulator when user location changes
  useEffect(() => {
    if (ui.userLocation) {
      const updateLocationData = async () => {
        // Update aircraft simulator
        const { aircraftSimulator } = await import('./utils/aircraftSimulator');
        aircraftSimulator.setUserLocation(ui.userLocation![0], ui.userLocation![1]);
        
        // Reload location-based data
        await loadLocationData();
      };
      updateLocationData();
    }
  }, [ui.userLocation]);

  const loadLocationData = async () => {
    const userLocation = useAppStore.getState().ui.userLocation;
    if (!userLocation) return;

    try {
      // Load nearby airports
      const { getRegionalAirports } = await import('./utils/locationAirports');
      const airports = getRegionalAirports(userLocation[0], userLocation[1]);
      useAppStore.getState().setTerminalAreas(airports);

      // Generate location-based avian data
      const { generateLocationAvianData } = await import('./utils/locationAvianData');
      const avianData = generateLocationAvianData(userLocation[0], userLocation[1]);
      useAppStore.getState().setAvianData(avianData);
      
      console.log(`Updated to ${airports.length} nearby airports for your location`);
      useAppStore.getState().addError(`Found ${airports.length} airports near your location`, 'info');
    } catch (error) {
      console.error('Error loading location data:', error);
      useAppStore.getState().addError('Failed to load location-based data', 'error');
    }
  };

  // Load sample data on mount
  useEffect(() => {
    loadSampleData();
  }, []);

  const loadSampleData = async () => {
    try {
      // Check if we have user location for personalized data
      const userLocation = useAppStore.getState().ui.userLocation;
      
      if (userLocation) {
        // Load location-based airports
        const { getRegionalAirports } = await import('./utils/locationAirports');
        const airports = getRegionalAirports(userLocation[0], userLocation[1]);
        useAppStore.getState().setTerminalAreas(airports);

        // Generate location-based avian data
        const { generateLocationAvianData } = await import('./utils/locationAvianData');
        const avianData = generateLocationAvianData(userLocation[0], userLocation[1]);
        useAppStore.getState().setAvianData(avianData);
        
        console.log(`Loaded ${airports.length} nearby airports and location-based migration data`);
      } else {
        // Fallback to comprehensive airport data
        const airportsResponse = await fetch('/data/airports-comprehensive.json');
        const airports = await airportsResponse.json();
        useAppStore.getState().setTerminalAreas(airports);

        const avianResponse = await fetch('/data/avian-migration.geojson');
        const avianData = await avianResponse.json();
        useAppStore.getState().setAvianData(avianData);
        
        console.log('Loaded default sample data');
      }

      // Start aircraft simulator
      const { aircraftSimulator } = await import('./utils/aircraftSimulator');
      
      // Set user location if available (will be set by MapContainer)
      if (userLocation) {
        aircraftSimulator.setUserLocation(userLocation[0], userLocation[1]);
      }
      
      aircraftSimulator.start((aircraft) => {
        useAppStore.getState().setAircraft(aircraft);
      });

      console.log('Sample data loaded successfully');
      
      // Initialize demo graph data
      const { initializeDemoData } = await import('./utils/graphDemoData');
      initializeDemoData();
    } catch (error) {
      console.error('Error loading sample data:', error);
      useAppStore.getState().addError('Failed to load sample data', 'error');
    }
  };

  return (
    <div className="w-full h-screen bg-navy-dark text-white relative overflow-hidden flex">
      {/* Main Map Area */}
      <MapContainer />

      {/* Control Panel */}
      <ControlPanel />

      {/* Debug Panel */}
      <DebugPanel />

      {/* Diagnostic Panel */}
      <DiagnosticPanel />

      {/* Aircraft Info Modal */}
      <AircraftInfoModal
        aircraft={ui.selectedAircraft}
        isOpen={ui.selectedAircraft !== null}
        onClose={() => setSelectedAircraft(null)}
      />

      {/* Notification Banners */}
      <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
        <div className="pointer-events-auto">
          {errors.map((error) => (
            <NotificationBanner
              key={error.timestamp}
              message={error.message}
              type={error.type}
              onDismiss={() => removeError(error.timestamp)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
