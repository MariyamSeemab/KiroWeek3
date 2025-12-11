/**
 * RiskCalculatorWorker - Web Worker for calculating bird strike risk scores
 * Runs in a separate thread to avoid blocking the UI
 */

import type { WorkerMessage, WorkerResponse } from '../types/worker';
import type { Aircraft } from '../types/aircraft';
import type { TerminalArea, TerminalAreaRisk } from '../types/terminal';
import type { AvianFeatureCollection } from '../types/avian';
import { SpatialIndex } from '../utils/SpatialIndex';

// Worker state
let avianData: AvianFeatureCollection | null = null;
let spatialIndex: SpatialIndex | null = null;

/**
 * Message handler for worker communication
 */
self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  try {
    // Validate message structure
    if (!event.data || typeof event.data !== 'object') {
      sendError('Invalid message format received');
      return;
    }

    const message = event.data;

    // Validate message type
    if (!message.type) {
      sendError('Message missing type field');
      return;
    }

    console.log(`Worker received message: ${message.type}`);

    switch (message.type) {
      case 'INIT':
        if (!message.avianData) {
          sendError('INIT message missing avianData');
          return;
        }
        handleInit(message.avianData);
        break;

      case 'CALCULATE_RISK':
        if (!message.aircraft || !message.terminalAreas) {
          sendError('CALCULATE_RISK message missing required data');
          return;
        }
        handleCalculateRisk(message.aircraft, message.terminalAreas);
        break;

      case 'UPDATE_TEMPORAL':
        if (typeof message.timestamp !== 'number') {
          sendError('UPDATE_TEMPORAL message missing or invalid timestamp');
          return;
        }
        handleUpdateTemporal(message.timestamp);
        break;

      default:
        sendError(`Unknown message type: ${(message as any).type}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Worker error:', errorMessage);
    sendError(`Worker processing error: ${errorMessage}`);
  }
};

/**
 * Handle uncaught errors in worker
 */
self.onerror = (error) => {
  console.error('Worker uncaught error:', error);
  const errorMessage = typeof error === 'string' ? error : 
                      (error instanceof ErrorEvent && error.message) ? error.message : 
                      'Unknown error';
  sendError(`Worker uncaught error: ${errorMessage}`);
};

/**
 * Handle unhandled promise rejections in worker
 */
self.addEventListener('unhandledrejection', (event) => {
  console.error('Worker unhandled promise rejection:', event.reason);
  sendError(`Worker promise rejection: ${event.reason}`);
  event.preventDefault();
});

/**
 * Initialize worker with avian data
 */
function handleInit(data: AvianFeatureCollection): void {
  try {
    console.log('Worker initializing with avian data...');
    
    // Validate avian data structure
    if (!data || !data.features || !Array.isArray(data.features)) {
      throw new Error('Invalid avian data structure - missing or invalid features array');
    }

    console.log(`Processing ${data.features.length} avian features`);
    avianData = data;
    
    // Build spatial index for efficient queries
    try {
      spatialIndex = new SpatialIndex();
      spatialIndex.build(data);
      console.log('Spatial index built successfully');
    } catch (indexError) {
      console.warn('Failed to build spatial index, using fallback:', indexError);
      // Continue without spatial index - calculations will be slower but still work
      spatialIndex = null;
    }
    
    const response: WorkerResponse = {
      type: 'INIT_COMPLETE',
    };
    
    console.log('Worker initialization complete');
    self.postMessage(response);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Worker initialization failed:', errorMessage);
    sendError(`Initialization failed: ${errorMessage}`);
  }
}

/**
 * Calculate risk scores for terminal areas
 */
function handleCalculateRisk(aircraft: Aircraft[], terminalAreas: TerminalArea[]): void {
  try {
    if (!avianData) {
      sendError('Worker not initialized with avian data');
      return;
    }

    const risks: TerminalAreaRisk[] = [];

    for (const terminalArea of terminalAreas) {
      const riskScore = calculateTerminalAreaRisk(aircraft, terminalArea);
      
      risks.push({
        terminalArea,
        riskScore,
        trend: 'stable', // Will be calculated based on historical data
        trendValue: 0,
        timestamp: Date.now(),
      });
    }

    const response: WorkerResponse = {
      type: 'RISK_RESULTS',
      risks,
    };

    self.postMessage(response);
  } catch (error) {
    sendError(`Risk calculation failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Update temporal position for phenology-based predictions
 */
function handleUpdateTemporal(timestamp: number): void {
  try {
    // Update spatial index with new temporal position
    if (spatialIndex) {
      spatialIndex.setTemporalTimestamp(timestamp);
    }
    
    console.log(`Temporal position updated to: ${new Date(timestamp).toISOString()}`);
  } catch (error) {
    sendError(`Temporal update failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Calculate risk score for a terminal area
 * Formula: R_city = (1/N_flights) * Σ(D_avian * F_altitude * V_influence)
 */
function calculateTerminalAreaRisk(aircraft: Aircraft[], terminalArea: TerminalArea): number {
  // Filter aircraft within terminal area radius
  const aircraftInArea = aircraft.filter((ac) => {
    const distance = calculateDistance(
      ac.latitude,
      ac.longitude,
      terminalArea.latitude,
      terminalArea.longitude
    );
    return distance <= terminalArea.radius;
  });

  // Handle edge case: no flights
  if (aircraftInArea.length === 0) {
    return 0;
  }

  let totalRisk = 0;

  for (const ac of aircraftInArea) {
    // Get avian density at aircraft position (placeholder - will use spatial index in 4.2)
    const avianDensity = getAvianDensity(ac.latitude, ac.longitude);
    
    // Calculate altitude conflict factor (will be implemented in 4.5)
    const altitudeFactor = calculateAltitudeFactor(ac.altitude, 5000, 1000); // Placeholder values
    
    // Calculate velocity influence (will be implemented in 4.7)
    const velocityInfluence = calculateVelocityInfluence(ac.velocity, 0); // Placeholder
    
    totalRisk += avianDensity * altitudeFactor * velocityInfluence;
  }

  // Average risk across all flights
  const averageRisk = totalRisk / aircraftInArea.length;

  // Clamp to 0-10 range
  return Math.max(0, Math.min(10, averageRisk));
}

/**
 * Get avian density at a specific location using spatial index or fallback
 */
function getAvianDensity(latitude: number, longitude: number): number {
  if (spatialIndex) {
    try {
      return spatialIndex.getAvianDensity(latitude, longitude);
    } catch (error) {
      console.warn('Spatial index query failed, using fallback:', error);
    }
  }

  // Fallback: calculate density manually (slower but works)
  if (!avianData || !avianData.features) {
    return 0;
  }

  let density = 0;
  const searchRadius = 0.1; // degrees (~11km)

  for (const feature of avianData.features) {
    if (!feature.geometry || feature.geometry.type !== 'Point') {
      continue;
    }

    const coords = feature.geometry.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) {
      continue;
    }
    const [lon, lat] = coords as [number, number];
    const distance = calculateDistance(latitude, longitude, lat, lon);
    
    if (distance <= searchRadius * 60) { // Convert degrees to nautical miles
      // Weight by inverse distance
      const weight = 1 / (1 + distance);
      density += weight;
    }
  }

  // Normalize density (0-1 range)
  return Math.min(1, density / 10);
}

/**
 * Calculate altitude conflict factor using Gaussian function
 * F_altitude = exp(-(A_flight - A_mig)^2 / (2*σ^2))
 * Placeholder - will be fully implemented in task 4.5
 */
function calculateAltitudeFactor(
  flightAltitude: number,
  migrationAltitude: number,
  sigma: number
): number {
  const diff = flightAltitude - migrationAltitude;
  const factor = Math.exp(-(diff * diff) / (2 * sigma * sigma));
  return factor;
}

/**
 * Calculate velocity and proximity influence
 */
function calculateVelocityInfluence(velocity: number, _proximityToHighDensity: number): number {
  // Lower velocity = higher risk
  const velocityFactor = 1 - Math.min(velocity / 600, 1);
  return 0.5 + velocityFactor * 0.5; // Range: 0.5 to 1.0
}

/**
 * Calculate distance between two coordinates in nautical miles
 * Uses Haversine formula
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065; // Earth's radius in nautical miles
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Send error message to main thread
 */
function sendError(message: string): void {
  const response: WorkerResponse = {
    type: 'ERROR',
    error: message,
  };
  self.postMessage(response);
}

// Export for testing (won't be used in actual worker context)
export {};
