/**
 * Aircraft Simulator - Generates sample aircraft data for demonstration
 */

import type { Aircraft } from '../types/aircraft';
import { calculateDistance } from './locationUtils';

interface AirportLocation {
  latitude: number;
  longitude: number;
  name: string;
}

const MAJOR_AIRPORTS: AirportLocation[] = [
  { latitude: 33.6407, longitude: -84.4277, name: 'ATL' },
  { latitude: 33.9416, longitude: -118.4085, name: 'LAX' },
  { latitude: 41.9742, longitude: -87.9073, name: 'ORD' },
  { latitude: 32.8998, longitude: -97.0403, name: 'DFW' },
  { latitude: 40.6413, longitude: -73.7781, name: 'JFK' },
];

export class AircraftSimulator {
  private aircraft: Aircraft[] = [];
  private isRunning = false;
  private intervalId: number | null = null;
  private userLocation: [number, number] | null = null;

  /**
   * Set user location for location-based aircraft generation
   */
  setUserLocation(latitude: number, longitude: number): void {
    this.userLocation = [latitude, longitude];
  }

  /**
   * Start generating aircraft data
   */
  start(onUpdate: (aircraft: Aircraft[]) => void): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.generateInitialAircraft();

    // Update aircraft positions every 5 seconds
    this.intervalId = window.setInterval(() => {
      this.updateAircraft();
      onUpdate([...this.aircraft]);
    }, 5000);

    // Initial update
    onUpdate([...this.aircraft]);
  }

  /**
   * Stop generating aircraft data
   */
  stop(): void {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Generate initial aircraft around airports (prioritizing user location)
   */
  private generateInitialAircraft(): void {
    this.aircraft = [];

    if (this.userLocation) {
      // Generate more aircraft near user location
      this.generateAircraftNearLocation(this.userLocation[0], this.userLocation[1], 15);
      
      // Find nearby airports and prioritize them
      const nearbyAirports = MAJOR_AIRPORTS
        .map(airport => ({
          ...airport,
          distance: calculateDistance(this.userLocation![0], this.userLocation![1], airport.latitude, airport.longitude)
        }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3); // Top 3 closest airports

      for (const airport of nearbyAirports) {
        const count = airport.distance < 200 ? Math.floor(Math.random() * 8) + 5 : Math.floor(Math.random() * 4) + 2;
        for (let i = 0; i < count; i++) {
          const aircraft = this.createAircraftNearAirport(airport);
          this.aircraft.push(aircraft);
        }
      }
    } else {
      // Fallback to all major airports
      for (const airport of MAJOR_AIRPORTS) {
        const count = Math.floor(Math.random() * 6) + 3;
        for (let i = 0; i < count; i++) {
          const aircraft = this.createAircraftNearAirport(airport);
          this.aircraft.push(aircraft);
        }
      }
    }
  }

  /**
   * Generate aircraft near a specific location
   */
  private generateAircraftNearLocation(lat: number, lon: number, count: number): void {
    for (let i = 0; i < count; i++) {
      // Random position within 100km of location
      const distance = Math.random() * 100; // kilometers
      const bearing = Math.random() * 360; // degrees

      const deltaLat = (distance / 111) * Math.cos(this.toRadians(bearing));
      const deltaLon = (distance / 111) * Math.sin(this.toRadians(bearing)) / Math.cos(this.toRadians(lat));

      this.aircraft.push({
        id: this.generateId(),
        callsign: this.generateCallsign('LOCAL'),
        latitude: lat + deltaLat,
        longitude: lon + deltaLon,
        altitude: Math.floor(Math.random() * 35000) + 5000,
        velocity: Math.floor(Math.random() * 400) + 150,
        heading: Math.floor(Math.random() * 360),
        timestamp: Date.now(),
      });
    }
  }

  /**
   * Create aircraft near an airport
   */
  private createAircraftNearAirport(airport: AirportLocation): Aircraft {
    // Random position within 50nm of airport
    const distance = Math.random() * 50; // nautical miles
    const bearing = Math.random() * 360; // degrees

    const lat = airport.latitude + (distance / 60) * Math.cos(this.toRadians(bearing));
    const lon = airport.longitude + (distance / 60) * Math.sin(this.toRadians(bearing)) / Math.cos(this.toRadians(airport.latitude));

    return {
      id: this.generateId(),
      callsign: this.generateCallsign(airport.name),
      latitude: lat,
      longitude: lon,
      altitude: Math.floor(Math.random() * 35000) + 5000, // 5,000 - 40,000 ft
      velocity: Math.floor(Math.random() * 400) + 150, // 150 - 550 knots
      heading: Math.floor(Math.random() * 360),
      timestamp: Date.now(),
    };
  }

  /**
   * Update aircraft positions
   */
  private updateAircraft(): void {
    for (const aircraft of this.aircraft) {
      // Move aircraft based on heading and velocity
      const distanceNm = (aircraft.velocity * 5) / 3600; // Distance in 5 seconds
      
      const deltaLat = (distanceNm / 60) * Math.cos(this.toRadians(aircraft.heading));
      const deltaLon = (distanceNm / 60) * Math.sin(this.toRadians(aircraft.heading)) / Math.cos(this.toRadians(aircraft.latitude));

      aircraft.latitude += deltaLat;
      aircraft.longitude += deltaLon;

      // Slight random changes to heading and altitude
      aircraft.heading += (Math.random() - 0.5) * 10;
      aircraft.heading = (aircraft.heading + 360) % 360;

      aircraft.altitude += (Math.random() - 0.5) * 1000;
      aircraft.altitude = Math.max(1000, Math.min(45000, aircraft.altitude));

      aircraft.timestamp = Date.now();
    }

    // Occasionally add/remove aircraft
    if (Math.random() < 0.1) {
      if (this.aircraft.length < 50 && Math.random() < 0.7) {
        // Add aircraft
        const airport = MAJOR_AIRPORTS[Math.floor(Math.random() * MAJOR_AIRPORTS.length)];
        this.aircraft.push(this.createAircraftNearAirport(airport));
      } else if (this.aircraft.length > 10) {
        // Remove aircraft
        const index = Math.floor(Math.random() * this.aircraft.length);
        this.aircraft.splice(index, 1);
      }
    }
  }

  /**
   * Generate random aircraft ID
   */
  private generateId(): string {
    const chars = 'ABCDEF0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Generate callsign based on airport
   */
  private generateCallsign(_airport: string): string {
    const airlines = ['AAL', 'DAL', 'UAL', 'SWA', 'JBU', 'ASA', 'FFT'];
    const airline = airlines[Math.floor(Math.random() * airlines.length)];
    const number = Math.floor(Math.random() * 9999) + 1;
    return `${airline}${number}`;
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}

// Singleton instance
export const aircraftSimulator = new AircraftSimulator();