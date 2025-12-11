/**
 * Property-based tests for AircraftDataService
 * **Feature: aero-aviary-dashboard, Property 21: ADS-B data parsing completeness**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { AircraftDataService } from './AircraftDataService';
import type { Aircraft } from '../types/aircraft';

describe('AircraftDataService - Property Tests', () => {
  /**
   * **Feature: aero-aviary-dashboard, Property 21: ADS-B data parsing completeness**
   * **Validates: Requirements 10.2**
   * 
   * For any valid ADS-B message, the parser should successfully extract all required fields:
   * aircraft ID, latitude, longitude, pressure altitude, ground speed, and callsign.
   */
  it('should extract all required fields from valid generic format messages', () => {
    const genericAircraftArbitrary = fc.record({
      id: fc.uuid(),
      callsign: fc.string({ minLength: 3, maxLength: 8 }),
      latitude: fc.double({ min: -90, max: 90, noNaN: true }),
      longitude: fc.double({ min: -180, max: 180, noNaN: true }),
      altitude: fc.integer({ min: 0, max: 50000 }),
      velocity: fc.integer({ min: 0, max: 600 }),
      heading: fc.integer({ min: 0, max: 359 }),
      timestamp: fc.integer({ min: 1600000000000, max: 2000000000000 }),
    });

    fc.assert(
      fc.property(fc.array(genericAircraftArbitrary, { minLength: 1, maxLength: 10 }), (data) => {
        const service = new AircraftDataService();

        // Call the private parseADSBData method
        const serviceAny = service as any;
        const parsed: Aircraft[] = serviceAny.parseADSBData(data);

        // Verify all aircraft have required fields
        expect(parsed.length).toBe(data.length);

        for (let i = 0; i < parsed.length; i++) {
          const aircraft = parsed[i];
          const original = data[i];

          // Verify all required fields are present and match
          expect(aircraft.id).toBe(original.id);
          // Callsign may be replaced with ID if original is empty/whitespace
          const trimmedCallsign = original.callsign.trim();
          const expectedCallsign = trimmedCallsign.length > 0 ? trimmedCallsign : original.id;
          expect(aircraft.callsign).toBe(expectedCallsign);
          expect(aircraft.latitude).toBe(original.latitude);
          expect(aircraft.longitude).toBe(original.longitude);
          expect(aircraft.altitude).toBe(original.altitude);
          expect(aircraft.velocity).toBe(original.velocity);
          expect(aircraft.heading).toBe(original.heading);
          expect(aircraft.timestamp).toBe(original.timestamp);

          // Verify types
          expect(typeof aircraft.id).toBe('string');
          expect(typeof aircraft.callsign).toBe('string');
          expect(typeof aircraft.latitude).toBe('number');
          expect(typeof aircraft.longitude).toBe('number');
          expect(typeof aircraft.altitude).toBe('number');
          expect(typeof aircraft.velocity).toBe('number');
          expect(typeof aircraft.heading).toBe('number');
          expect(typeof aircraft.timestamp).toBe('number');
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should handle empty arrays gracefully', () => {
    const service = new AircraftDataService();
    const serviceAny = service as any;
    
    const parsed = serviceAny.parseADSBData([]);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(0);
  });

  it('should skip aircraft with missing required fields', () => {
    const service = new AircraftDataService();
    const serviceAny = service as any;
    
    const invalidData = [
      { id: '123', latitude: 37.8 }, // missing longitude, altitude, etc.
      { latitude: 37.8, longitude: -122.4 }, // missing id
      { id: '456', longitude: -122.4 }, // missing latitude
    ];
    
    const parsed = serviceAny.parseADSBData(invalidData);
    expect(Array.isArray(parsed)).toBe(true);
    expect(parsed).toHaveLength(0);
  });

  it('should validate coordinate ranges', () => {
    const service = new AircraftDataService();
    const serviceAny = service as any;
    
    const validData = [
      {
        id: '123',
        callsign: 'TEST',
        latitude: 45.0,
        longitude: -122.0,
        altitude: 10000,
        velocity: 250,
        heading: 180,
        timestamp: Date.now(),
      },
    ];
    
    const parsed = serviceAny.parseADSBData(validData);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].latitude).toBeGreaterThanOrEqual(-90);
    expect(parsed[0].latitude).toBeLessThanOrEqual(90);
    expect(parsed[0].longitude).toBeGreaterThanOrEqual(-180);
    expect(parsed[0].longitude).toBeLessThanOrEqual(180);
  });
});
