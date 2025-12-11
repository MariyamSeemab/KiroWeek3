/**
 * Avian migration data types
 */

export interface Phenology {
  startDate: string; // ISO 8601 date string
  peakDate: string;
  endDate: string;
}

export interface AvianProperties {
  densityScore: number; // 0-10 scale
  meanAltitude: number; // Feet MSL (Mean Sea Level)
  phenology: Phenology;
}

export interface AvianFeature {
  type: 'Feature';
  geometry: {
    type: 'Point' | 'Polygon';
    coordinates: number[] | number[][] | number[][][];
  };
  properties: AvianProperties;
}

export interface AvianFeatureCollection {
  type: 'FeatureCollection';
  features: AvianFeature[];
}

export interface PhenologyMap {
  [key: string]: Phenology;
}
