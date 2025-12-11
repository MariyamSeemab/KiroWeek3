/**
 * Simple spatial index for efficient avian density queries
 * Implements a basic R-Tree-like structure for fast proximity searches
 */

import type { AvianFeature, AvianFeatureCollection } from '../types/avian';
import type { BoundingBox, SpatialQueryResult } from '../types/spatial';

interface IndexedFeature {
  feature: AvianFeature;
  bounds: BoundingBox;
  centerLat: number;
  centerLon: number;
}

export class SpatialIndex {
  private features: IndexedFeature[] = [];
  private gridSize = 10; // Divide world into 10x10 degree cells
  private grid: Map<string, IndexedFeature[]> = new Map();
  private temporalTimestamp: number = Date.now();

  /**
   * Build spatial index from GeoJSON features
   */
  build(featureCollection: AvianFeatureCollection): void {
    this.features = [];
    this.grid.clear();

    for (const feature of featureCollection.features) {
      const indexed = this.indexFeature(feature);
      if (indexed) {
        this.features.push(indexed);
        this.addToGrid(indexed);
      }
    }

    console.log(`Spatial index built with ${this.features.length} features`);
  }

  /**
   * Set temporal timestamp for phenology-based density adjustment
   */
  setTemporalTimestamp(timestamp: number): void {
    this.temporalTimestamp = timestamp;
  }

  /**
   * Query avian density at a specific location
   * Returns density score (0-10) at the given coordinates
   * Adjusted based on temporal position and phenology data
   */
  getAvianDensity(latitude: number, longitude: number): number {
    // Get nearby features from grid
    const nearbyFeatures = this.getNearbyFeatures(latitude, longitude);

    if (nearbyFeatures.length === 0) {
      return 0;
    }

    // Find closest feature
    let closestFeature: IndexedFeature | null = null;
    let minDistance = Infinity;

    for (const indexed of nearbyFeatures) {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        indexed.centerLat,
        indexed.centerLon
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestFeature = indexed;
      }
    }

    if (!closestFeature) {
      return 0;
    }

    // Get base density score and adjust for phenology
    const baseDensity = closestFeature.feature.properties.densityScore;
    const phenologyFactor = this.calculatePhenologyFactor(closestFeature.feature);
    const densityScore = baseDensity * phenologyFactor;

    // Apply distance decay: density decreases with distance
    // Full density within 50 nm, linear decay to 0 at 200 nm
    const maxDistance = 200; // nautical miles
    const fullDensityDistance = 50; // nautical miles

    if (minDistance <= fullDensityDistance) {
      return densityScore;
    } else if (minDistance >= maxDistance) {
      return 0;
    } else {
      const decay = 1 - (minDistance - fullDensityDistance) / (maxDistance - fullDensityDistance);
      return densityScore * decay;
    }
  }

  /**
   * Query detailed information at a location
   */
  query(latitude: number, longitude: number): SpatialQueryResult | null {
    const nearbyFeatures = this.getNearbyFeatures(latitude, longitude);

    if (nearbyFeatures.length === 0) {
      return null;
    }

    let closestFeature: IndexedFeature | null = null;
    let minDistance = Infinity;

    for (const indexed of nearbyFeatures) {
      const distance = this.calculateDistance(
        latitude,
        longitude,
        indexed.centerLat,
        indexed.centerLon
      );

      if (distance < minDistance) {
        minDistance = distance;
        closestFeature = indexed;
      }
    }

    if (!closestFeature) {
      return null;
    }

    return {
      densityScore: closestFeature.feature.properties.densityScore,
      meanAltitude: closestFeature.feature.properties.meanAltitude,
      distance: minDistance,
    };
  }

  /**
   * Index a single feature
   */
  private indexFeature(feature: AvianFeature): IndexedFeature | null {
    const bounds = this.calculateBounds(feature);
    if (!bounds) {
      return null;
    }

    const centerLat = (bounds.minLat + bounds.maxLat) / 2;
    const centerLon = (bounds.minLon + bounds.maxLon) / 2;

    return {
      feature,
      bounds,
      centerLat,
      centerLon,
    };
  }

  /**
   * Calculate bounding box for a feature
   */
  private calculateBounds(feature: AvianFeature): BoundingBox | null {
    const { geometry } = feature;

    if (geometry.type === 'Point') {
      const coords = geometry.coordinates as number[];
      if (coords.length < 2) return null;

      const [lon, lat] = coords;
      return {
        minLat: lat,
        maxLat: lat,
        minLon: lon,
        maxLon: lon,
      };
    } else if (geometry.type === 'Polygon') {
      const coords = geometry.coordinates as number[][][];
      if (coords.length === 0 || coords[0].length === 0) return null;

      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLon = Infinity;
      let maxLon = -Infinity;

      for (const ring of coords) {
        for (const point of ring) {
          const [lon, lat] = point;
          minLat = Math.min(minLat, lat);
          maxLat = Math.max(maxLat, lat);
          minLon = Math.min(minLon, lon);
          maxLon = Math.max(maxLon, lon);
        }
      }

      return { minLat, maxLat, minLon, maxLon };
    }

    return null;
  }

  /**
   * Add feature to grid for fast spatial lookup
   */
  private addToGrid(indexed: IndexedFeature): void {
    const cellKey = this.getCellKey(indexed.centerLat, indexed.centerLon);
    
    if (!this.grid.has(cellKey)) {
      this.grid.set(cellKey, []);
    }

    this.grid.get(cellKey)!.push(indexed);
  }

  /**
   * Get grid cell key for coordinates
   */
  private getCellKey(latitude: number, longitude: number): string {
    const latCell = Math.floor(latitude / this.gridSize);
    const lonCell = Math.floor(longitude / this.gridSize);
    return `${latCell},${lonCell}`;
  }

  /**
   * Get nearby features from grid
   */
  private getNearbyFeatures(latitude: number, longitude: number): IndexedFeature[] {
    const features: IndexedFeature[] = [];

    // Check center cell and 8 surrounding cells
    const latCell = Math.floor(latitude / this.gridSize);
    const lonCell = Math.floor(longitude / this.gridSize);

    for (let dLat = -1; dLat <= 1; dLat++) {
      for (let dLon = -1; dLon <= 1; dLon++) {
        const cellKey = `${latCell + dLat},${lonCell + dLon}`;
        const cellFeatures = this.grid.get(cellKey);
        if (cellFeatures) {
          features.push(...cellFeatures);
        }
      }
    }

    return features;
  }

  /**
   * Calculate distance between two coordinates in nautical miles
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 3440.065; // Earth's radius in nautical miles
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Calculate phenology factor based on temporal position
   * Returns 0-1 multiplier based on migration timing
   */
  private calculatePhenologyFactor(feature: AvianFeature): number {
    const { phenology } = feature.properties;
    
    const startDate = new Date(phenology.startDate).getTime();
    const peakDate = new Date(phenology.peakDate).getTime();
    const endDate = new Date(phenology.endDate).getTime();
    
    const currentTime = this.temporalTimestamp;

    // Before migration starts
    if (currentTime < startDate) {
      return 0;
    }

    // After migration ends
    if (currentTime > endDate) {
      return 0;
    }

    // During ramp-up (start to peak)
    if (currentTime <= peakDate) {
      const progress = (currentTime - startDate) / (peakDate - startDate);
      return progress; // Linear ramp from 0 to 1
    }

    // During ramp-down (peak to end)
    const progress = (currentTime - peakDate) / (endDate - peakDate);
    return 1 - progress; // Linear ramp from 1 to 0
  }
}
