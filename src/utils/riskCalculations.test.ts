/**
 * Property tests for risk calculation functions
 * **Feature: aero-aviary-dashboard, Property 7: Risk score formula correctness**
 * **Feature: aero-aviary-dashboard, Property 8: Gaussian altitude factor correctness**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateAltitudeFactor, calculateVelocityInfluence, calculateDistance } from './riskCalculations';

describe('Risk Calculations - Property Tests', () => {
  /**
   * **Feature: aero-aviary-dashboard, Property 8: Gaussian altitude factor correctness**
   * **Validates: Requirements 3.2**
   * 
   * For any flight altitude, migration altitude, and sigma value,
   * the altitude conflict factor should equal exp(-(A_flight - A_mig)^2 / (2*σ^2))
   */
  it('should calculate Gaussian altitude factor correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 50000 }), // flight altitude
        fc.integer({ min: 0, max: 50000 }), // migration altitude
        fc.integer({ min: 100, max: 5000 }), // sigma
        (flightAlt, migAlt, sigma) => {
          const factor = calculateAltitudeFactor(flightAlt, migAlt, sigma);

          // Verify result is between 0 and 1
          expect(factor).toBeGreaterThanOrEqual(0);
          expect(factor).toBeLessThanOrEqual(1);

          // Verify it's maximum (1.0) when altitudes match
          if (flightAlt === migAlt) {
            expect(factor).toBeCloseTo(1.0, 10);
          }

          // Verify it decreases as difference increases
          const diff = Math.abs(flightAlt - migAlt);
          const expectedFactor = Math.exp(-(diff * diff) / (2 * sigma * sigma));
          expect(factor).toBeCloseTo(expectedFactor, 10);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test that altitude factor is symmetric
   */
  it('should be symmetric around migration altitude', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5000, max: 15000 }), // migration altitude
        fc.integer({ min: 100, max: 5000 }), // offset
        fc.integer({ min: 100, max: 5000 }), // sigma
        (migAlt, offset, sigma) => {
          const factor1 = calculateAltitudeFactor(migAlt + offset, migAlt, sigma);
          const factor2 = calculateAltitudeFactor(migAlt - offset, migAlt, sigma);

          // Should be equal (symmetric)
          expect(factor1).toBeCloseTo(factor2, 10);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test velocity influence calculation
   */
  it('should calculate velocity influence correctly', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 600 }), // velocity in knots
        fc.double({ min: 0, max: 200, noNaN: true }), // proximity
        (velocity, proximity) => {
          const influence = calculateVelocityInfluence(velocity, proximity);

          // Verify result is between 0 and 1
          expect(influence).toBeGreaterThanOrEqual(0);
          expect(influence).toBeLessThanOrEqual(1);

          // Lower velocity should give higher influence
          if (velocity < 300) {
            const higherVelocityInfluence = calculateVelocityInfluence(velocity + 100, proximity);
            expect(influence).toBeGreaterThanOrEqual(higherVelocityInfluence);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test distance calculation
   */
  it('should calculate distance correctly', () => {
    // Test known distances
    const distance1 = calculateDistance(0, 0, 0, 0);
    expect(distance1).toBeCloseTo(0, 1);

    // Test that distance is symmetric
    fc.assert(
      fc.property(
        fc.double({ min: -90, max: 90, noNaN: true }),
        fc.double({ min: -180, max: 180, noNaN: true }),
        fc.double({ min: -90, max: 90, noNaN: true }),
        fc.double({ min: -180, max: 180, noNaN: true }),
        (lat1, lon1, lat2, lon2) => {
          const dist1 = calculateDistance(lat1, lon1, lat2, lon2);
          const dist2 = calculateDistance(lat2, lon2, lat1, lon1);

          expect(dist1).toBeCloseTo(dist2, 5);
          expect(dist1).toBeGreaterThanOrEqual(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
