/**
 * Service interface types
 */

import type { Aircraft } from './aircraft';
import type { AvianFeatureCollection, PhenologyMap } from './avian';

/**
 * ADS-B Aircraft Data Service Interface
 */
export interface IAircraftDataService {
  connect(url: string): Promise<void>;
  disconnect(): void;
  onUpdate(callback: (aircraft: Aircraft[]) => void): void;
  onError(callback: (error: Error) => void): void;
}

/**
 * Avian Migration Data Service Interface
 */
export interface IAvianDataService {
  loadGeoJSON(url: string): Promise<AvianFeatureCollection>;
  validateFeatures(features: AvianFeatureCollection): boolean;
  extractPhenologyData(features: AvianFeatureCollection): PhenologyMap;
}
