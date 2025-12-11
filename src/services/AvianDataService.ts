/**
 * AvianDataService - Loads and validates avian migration GeoJSON data
 */

import type { AvianFeatureCollection, PhenologyMap } from '../types/avian';
import type { IAvianDataService } from '../types/services';

export class AvianDataService implements IAvianDataService {
  /**
   * Load GeoJSON data from URL
   */
  async loadGeoJSON(url: string): Promise<AvianFeatureCollection> {
    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to load avian data: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (!this.validateFeatures(data)) {
        throw new Error('Invalid GeoJSON format or missing required properties');
      }

      return data as AvianFeatureCollection;
    } catch (error) {
      console.error('Error loading avian GeoJSON:', error);
      throw error;
    }
  }

  /**
   * Validate that GeoJSON features contain required properties
   */
  validateFeatures(data: unknown): boolean {
    if (typeof data !== 'object' || data === null) {
      return false;
    }

    const geojson = data as Record<string, unknown>;

    // Check for FeatureCollection type
    if (geojson.type !== 'FeatureCollection') {
      return false;
    }

    // Check for features array
    if (!Array.isArray(geojson.features)) {
      return false;
    }

    // Validate each feature
    for (const feature of geojson.features) {
      if (!this.validateFeature(feature)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Validate individual feature
   */
  private validateFeature(feature: unknown): boolean {
    if (typeof feature !== 'object' || feature === null) {
      return false;
    }

    const f = feature as Record<string, unknown>;

    // Check feature type
    if (f.type !== 'Feature') {
      return false;
    }

    // Check geometry
    if (typeof f.geometry !== 'object' || f.geometry === null) {
      return false;
    }

    const geometry = f.geometry as Record<string, unknown>;
    if (!geometry.type || !geometry.coordinates) {
      return false;
    }

    // Check properties
    if (typeof f.properties !== 'object' || f.properties === null) {
      return false;
    }

    const props = f.properties as Record<string, unknown>;

    // Check required properties
    if (
      typeof props.densityScore !== 'number' ||
      typeof props.meanAltitude !== 'number' ||
      typeof props.phenology !== 'object' ||
      props.phenology === null
    ) {
      return false;
    }

    const phenology = props.phenology as Record<string, unknown>;

    // Check phenology dates
    if (
      typeof phenology.startDate !== 'string' ||
      typeof phenology.peakDate !== 'string' ||
      typeof phenology.endDate !== 'string'
    ) {
      return false;
    }

    // Validate density score range
    if (props.densityScore < 0 || props.densityScore > 10) {
      return false;
    }

    // Validate altitude is positive
    if (props.meanAltitude < 0) {
      return false;
    }

    return true;
  }

  /**
   * Extract phenology data from features into a map
   */
  extractPhenologyData(featureCollection: AvianFeatureCollection): PhenologyMap {
    const phenologyMap: PhenologyMap = {};

    for (const feature of featureCollection.features) {
      const { densityScore, phenology } = feature.properties;
      
      // Create a unique key for this feature (could be based on location or other identifier)
      // For now, we'll use a combination of density score and dates
      const key = `${densityScore}-${phenology.startDate}`;
      
      phenologyMap[key] = {
        startDate: phenology.startDate,
        peakDate: phenology.peakDate,
        endDate: phenology.endDate,
      };
    }

    return phenologyMap;
  }

  /**
   * Get the overall phenology range from all features
   */
  getOverallPhenologyRange(featureCollection: AvianFeatureCollection): {
    earliest: Date;
    latest: Date;
  } {
    let earliest: Date | null = null;
    let latest: Date | null = null;

    for (const feature of featureCollection.features) {
      const { phenology } = feature.properties;
      
      const startDate = new Date(phenology.startDate);
      const endDate = new Date(phenology.endDate);

      if (!earliest || startDate < earliest) {
        earliest = startDate;
      }

      if (!latest || endDate > latest) {
        latest = endDate;
      }
    }

    return {
      earliest: earliest || new Date(),
      latest: latest || new Date(),
    };
  }
}
