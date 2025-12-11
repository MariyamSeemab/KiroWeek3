/**
 * Property-based tests for AvianDataService
 * **Feature: aero-aviary-dashboard, Property 20: GeoJSON validation and acceptance**
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { AvianDataService } from './AvianDataService';
import type { AvianFeatureCollection, AvianFeature } from '../types/avian';

describe('AvianDataService - Property Tests', () => {
  /**
   * **Feature: aero-aviary-dashboard, Property 20: GeoJSON validation and acceptance**
   * **Validates: Requirements 9.1, 9.2**
   * 
   * For any valid GeoJSON FeatureCollection containing features with required properties
   * (latitude, longitude, densityScore, meanAltitude, phenology), the system should
   * successfully parse and accept the data.
   */
  it('should accept valid GeoJSON with all required properties', () => {
    // Custom arbitrary for generating valid avian features
    const phenologyArbitrary = fc.record({
      startDate: fc.date({ min: new Date('2024-01-01'), max: new Date('2024-06-01') }).map(d => d.toISOString()),
      peakDate: fc.date({ min: new Date('2024-06-01'), max: new Date('2024-09-01') }).map(d => d.toISOString()),
      endDate: fc.date({ min: new Date('2024-09-01'), max: new Date('2024-12-31') }).map(d => d.toISOString()),
    });

    const avianFeatureArbitrary: fc.Arbitrary<AvianFeature> = fc.record({
      type: fc.constant('Feature' as const),
      geometry: fc.record({
        type: fc.constantFrom('Point' as const, 'Polygon' as const),
        coordinates: fc.oneof(
          // Point coordinates
          fc.tuple(
            fc.double({ min: -180, max: 180, noNaN: true }),
            fc.double({ min: -90, max: 90, noNaN: true })
          ),
          // Polygon coordinates (simplified)
          fc.array(
            fc.array(
              fc.tuple(
                fc.double({ min: -180, max: 180, noNaN: true }),
                fc.double({ min: -90, max: 90, noNaN: true })
              ),
              { minLength: 4, maxLength: 4 }
            ),
            { minLength: 1, maxLength: 1 }
          )
        ),
      }),
      properties: fc.record({
        densityScore: fc.double({ min: 0, max: 10, noNaN: true }),
        meanAltitude: fc.integer({ min: 0, max: 50000 }),
        phenology: phenologyArbitrary,
      }),
    });

    const featureCollectionArbitrary = fc.record({
      type: fc.constant('FeatureCollection' as const),
      features: fc.array(avianFeatureArbitrary, { minLength: 1, maxLength: 10 }),
    });

    fc.assert(
      fc.property(featureCollectionArbitrary, (data) => {
        const service = new AvianDataService();

        // Validate the generated data
        const isValid = service.validateFeatures(data);
        expect(isValid).toBe(true);

        // Extract phenology data
        const phenologyMap = service.extractPhenologyData(data as AvianFeatureCollection);
        expect(Object.keys(phenologyMap).length).toBeGreaterThan(0);

        // Verify each feature has required properties
        for (const feature of data.features) {
          expect(feature.type).toBe('Feature');
          expect(feature.geometry).toBeDefined();
          expect(feature.properties).toBeDefined();
          expect(feature.properties.densityScore).toBeGreaterThanOrEqual(0);
          expect(feature.properties.densityScore).toBeLessThanOrEqual(10);
          expect(feature.properties.meanAltitude).toBeGreaterThanOrEqual(0);
          expect(feature.properties.phenology).toBeDefined();
          expect(feature.properties.phenology.startDate).toBeDefined();
          expect(feature.properties.phenology.peakDate).toBeDefined();
          expect(feature.properties.phenology.endDate).toBeDefined();
        }
      }),
      { numRuns: 100 }
    );
  });

  it('should reject GeoJSON with missing required properties', () => {
    const service = new AvianDataService();

    // Missing densityScore
    const missingDensity = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-122.4, 37.8] },
          properties: {
            meanAltitude: 5000,
            phenology: {
              startDate: '2024-01-01',
              peakDate: '2024-06-01',
              endDate: '2024-12-31',
            },
          },
        },
      ],
    };

    expect(service.validateFeatures(missingDensity)).toBe(false);

    // Missing phenology
    const missingPhenology = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-122.4, 37.8] },
          properties: {
            densityScore: 7.5,
            meanAltitude: 5000,
          },
        },
      ],
    };

    expect(service.validateFeatures(missingPhenology)).toBe(false);
  });

  it('should reject GeoJSON with invalid density score range', () => {
    const service = new AvianDataService();

    const invalidDensity = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-122.4, 37.8] },
          properties: {
            densityScore: 15, // Invalid: > 10
            meanAltitude: 5000,
            phenology: {
              startDate: '2024-01-01',
              peakDate: '2024-06-01',
              endDate: '2024-12-31',
            },
          },
        },
      ],
    };

    expect(service.validateFeatures(invalidDensity)).toBe(false);
  });

  it('should reject GeoJSON with negative altitude', () => {
    const service = new AvianDataService();

    const negativeAltitude = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-122.4, 37.8] },
          properties: {
            densityScore: 7.5,
            meanAltitude: -1000, // Invalid: negative
            phenology: {
              startDate: '2024-01-01',
              peakDate: '2024-06-01',
              endDate: '2024-12-31',
            },
          },
        },
      ],
    };

    expect(service.validateFeatures(negativeAltitude)).toBe(false);
  });

  it('should extract phenology range correctly', () => {
    const service = new AvianDataService();

    const testData: AvianFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-122.4, 37.8] },
          properties: {
            densityScore: 7.5,
            meanAltitude: 5000,
            phenology: {
              startDate: '2024-01-15',
              peakDate: '2024-06-15',
              endDate: '2024-11-15',
            },
          },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-120.0, 38.0] },
          properties: {
            densityScore: 8.0,
            meanAltitude: 6000,
            phenology: {
              startDate: '2024-02-01',
              peakDate: '2024-07-01',
              endDate: '2024-12-01',
            },
          },
        },
      ],
    };

    const range = service.getOverallPhenologyRange(testData);
    
    expect(range.earliest).toEqual(new Date('2024-01-15'));
    expect(range.latest).toEqual(new Date('2024-12-01'));
  });
});
