/**
 * AircraftDataService - Manages ADS-B data connection and parsing
 * Implements WebSocket connection with exponential backoff retry logic
 */

import type { Aircraft } from '../types/aircraft';
import type { IAircraftDataService } from '../types/services';

export class AircraftDataService implements IAircraftDataService {
  private ws: WebSocket | null = null;
  private updateCallback: ((aircraft: Aircraft[]) => void) | null = null;
  private errorCallback: ((error: Error) => void) | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: number | null = null;
  private isConnecting = false;
  private url = '';

  /**
   * Connect to ADS-B WebSocket API
   */
  async connect(url: string): Promise<void> {
    this.url = url;
    this.isConnecting = true;

    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          console.log('ADS-B WebSocket connected');
          this.reconnectAttempts = 0;
          this.isConnecting = false;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const aircraft = this.parseADSBData(data);
            if (this.updateCallback && aircraft.length > 0) {
              this.updateCallback(aircraft);
            }
          } catch (error) {
            console.error('Error parsing ADS-B message:', error);
            if (this.errorCallback) {
              this.errorCallback(error as Error);
            }
          }
        };

        this.ws.onerror = (event) => {
          console.error('WebSocket error:', event);
          const error = new Error('WebSocket connection error');
          if (this.errorCallback) {
            this.errorCallback(error);
          }
          this.isConnecting = false;
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('WebSocket closed');
          this.isConnecting = false;
          this.attemptReconnect();
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Disconnect from ADS-B API
   */
  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.reconnectAttempts = 0;
    this.isConnecting = false;
  }

  /**
   * Register callback for aircraft updates
   */
  onUpdate(callback: (aircraft: Aircraft[]) => void): void {
    this.updateCallback = callback;
  }

  /**
   * Register callback for errors
   */
  onError(callback: (error: Error) => void): void {
    this.errorCallback = callback;
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      if (this.errorCallback) {
        this.errorCallback(new Error('Failed to reconnect after maximum attempts'));
      }
      return;
    }

    if (this.isConnecting) {
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 60000);
    
    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    this.reconnectTimeout = window.setTimeout(() => {
      this.connect(this.url).catch((error) => {
        console.error('Reconnection failed:', error);
      });
    }, delay);
  }

  /**
   * Parse ADS-B data and extract aircraft information
   * Supports multiple ADS-B data formats
   */
  private parseADSBData(data: unknown): Aircraft[] {
    const aircraft: Aircraft[] = [];

    try {
      // Handle OpenSky Network format
      if (this.isOpenSkyFormat(data)) {
        return this.parseOpenSkyData(data as { time: number; states: unknown[] });
      }

      // Handle generic array format
      if (Array.isArray(data)) {
        for (const item of data) {
          const parsed = this.parseAircraftItem(item);
          if (parsed) {
            aircraft.push(parsed);
          }
        }
      }

      // Handle object with states array (OpenSky format)
      if (typeof data === 'object' && data !== null && 'states' in data) {
        const states = (data as { states: unknown[] }).states;
        if (Array.isArray(states)) {
          for (const state of states) {
            const parsed = this.parseAircraftItem(state);
            if (parsed) {
              aircraft.push(parsed);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error parsing ADS-B data:', error);
    }

    return aircraft;
  }

  /**
   * Check if data is in OpenSky Network format
   */
  private isOpenSkyFormat(data: unknown): boolean {
    return (
      typeof data === 'object' &&
      data !== null &&
      'time' in data &&
      'states' in data &&
      Array.isArray((data as { states: unknown }).states)
    );
  }

  /**
   * Parse OpenSky Network format
   * Format: [icao24, callsign, origin_country, time_position, last_contact, 
   *          longitude, latitude, baro_altitude, on_ground, velocity, 
   *          true_track, vertical_rate, sensors, geo_altitude, squawk, spi, position_source]
   */
  private parseOpenSkyData(data: { time: number; states: unknown[] }): Aircraft[] {
    const aircraft: Aircraft[] = [];

    for (const state of data.states) {
      if (!Array.isArray(state) || state.length < 11) {
        continue;
      }

      const [
        icao24,
        callsign,
        ,
        ,
        ,
        longitude,
        latitude,
        baroAltitude,
        onGround,
        velocity,
        trueTrack,
      ] = state;

      // Skip aircraft on ground or with missing data
      if (
        onGround ||
        longitude === null ||
        latitude === null ||
        baroAltitude === null ||
        velocity === null ||
        trueTrack === null
      ) {
        continue;
      }

      aircraft.push({
        id: String(icao24),
        callsign: String(callsign || icao24).trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        altitude: Math.round(Number(baroAltitude) * 3.28084), // Convert meters to feet
        velocity: Math.round(Number(velocity) * 1.94384), // Convert m/s to knots
        heading: Math.round(Number(trueTrack)),
        timestamp: data.time * 1000, // Convert to milliseconds
      });
    }

    return aircraft;
  }

  /**
   * Parse individual aircraft item (generic format)
   */
  private parseAircraftItem(item: unknown): Aircraft | null {
    if (typeof item !== 'object' || item === null) {
      return null;
    }

    const obj = item as Record<string, unknown>;

    // Required fields - use ?? instead of || to handle 0 values correctly
    const id = obj.id ?? obj.icao24 ?? obj.hex;
    const latitude = obj.latitude ?? obj.lat;
    const longitude = obj.longitude ?? obj.lon ?? obj.lng;
    const altitude = obj.altitude ?? obj.alt ?? obj.alt_baro;
    const velocity = obj.velocity ?? obj.speed ?? obj.gs;
    const heading = obj.heading ?? obj.track ?? obj.true_track;

    if (
      !id ||
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      typeof altitude !== 'number' ||
      typeof velocity !== 'number' ||
      typeof heading !== 'number'
    ) {
      return null;
    }

    const callsignValue = obj.callsign ?? obj.flight ?? id;
    const callsignRaw = String(callsignValue).trim();
    const callsign = callsignRaw.length > 0 ? callsignRaw : String(id);

    return {
      id: String(id),
      callsign,
      latitude,
      longitude,
      altitude,
      velocity,
      heading,
      timestamp: typeof obj.timestamp === 'number' ? obj.timestamp : Date.now(),
    };
  }
}
