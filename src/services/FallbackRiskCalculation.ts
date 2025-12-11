/**
 * FallbackRiskCalculation - Synchronous risk calculation when Web Workers fail
 */

import type { Aircraft } from '../types/aircraft';
import type { TerminalArea, TerminalAreaRisk } from '../types/terminal';
import type { AvianFeatureCollection } from '../types/avian';

export class FallbackRiskCalculation {
  private avianData: AvianFeatureCollection | null = null;

  /**
   * Initialize with avian data
   */
  initialize(avianData: AvianFeatureCollection): void {
    this.avianData = avianData;
    console.log('Fallback risk calculation initialized with', avianData.features.length, 'avian features');
  }

  /**
   * Calculate risk scores for terminal areas (synchronous)
   */
  calculateRisks(aircraft: Aircraft[], terminalAreas: TerminalArea[]): TerminalAreaRisk[] {
    if (!this.avianData) {
      console.warn('Fallback risk calculation not initialized');
      return [];
    }

    const risks: TerminalAreaRisk[] = [];

    for (const terminalArea of terminalAreas) {
      const riskScore = this.calculateTerminalAreaRisk(aircraft, terminalArea);
      
      risks.push({
        terminalArea,
        riskScore,
        trend: 'stable', // Will be calculated based on historical data
        trendValue: 0,
        timestamp: Date.now(),
      });
    }

    console.log('Fallback calculated', risks.length, 'risk scores');
    return risks;
  }

  /**
   * Calculate risk score for a terminal area
   */
  private calculateTerminalAreaRisk(aircraft: Aircraft[], terminalArea: TerminalArea): number {
    // Filter aircraft within terminal area radius
    const aircraftInArea = aircraft.filter((ac) => {
      const distance = this.calculateDistance(
        ac.latitude,
        ac.longitude,
        terminalArea.latitude,
        terminalArea.longitude
      );
      return distance <= terminalArea.radius / 1000; // Convert meters to km
    });

    // Handle edge case: no flights
    if (aircraftInArea.length === 0) {
      return Math.random() * 3; // Random low risk for demo
    }

    let totalRisk = 0;

    for (const ac of aircraftInArea) {
      // Get avian density at aircraft position
      const avianDensity = this.getAvianDensity(ac.latitude, ac.longitude);
      
      // Calculate altitude conflict factor
      const altitudeFactor = this.calculateAltitudeFactor(ac.altitude, 1500, 500); // Birds typically fly at 1500ft
      
      // Calculate velocity influence
      const velocityInfluence = this.calculateVelocityInfluence(ac.velocity);
      
      totalRisk += avianDensity * altitudeFactor * velocityInfluence;
    }

    // Average risk across all flights and scale to 0-10
    const averageRisk = (totalRisk / aircraftInArea.length) * 10;

    // Add some randomness for demo purposes
    const randomFactor = 0.8 + Math.random() * 0.4; // 0.8 to 1.2

    // Clamp to 0-10 range
    return Math.max(0, Math.min(10, averageRisk * randomFactor));
  }

  /**
   * Get avian density at a specific location
   */
  private getAvianDensity(latitude: number, longitude: number): number {
    if (!this.avianData) return 0;

    let density = 0;
    const searchRadius = 0.1; // degrees (~11km)

    for (const feature of this.avianData.features) {
      if (!feature.geometry || feature.geometry.type !== 'Point') {
        continue;
      }

      const coordinates = feature.geometry.coordinates;
      if (coordinates.length < 2) continue;
      
      const lon = coordinates[0] as number;
      const lat = coordinates[1] as number;
      const distance = this.calculateDistance(latitude, longitude, lat, lon);
      
      if (distance <= searchRadius * 111) { // Convert degrees to km
        // Weight by inverse distance
        const weight = 1 / (1 + distance / 10);
        density += weight;
      }
    }

    // Normalize density (0-1 range)
    return Math.min(1, density / 5);
  }

  /**
   * Calculate altitude conflict factor using Gaussian function
   */
  private calculateAltitudeFactor(flightAltitude: number, migrationAltitude: number, sigma: number): number {
    const diff = flightAltitude - migrationAltitude;
    const factor = Math.exp(-(diff * diff) / (2 * sigma * sigma));
    return factor;
  }

  /**
   * Calculate velocity influence
   */
  private calculateVelocityInfluence(velocity: number): number {
    // Higher velocity = higher risk (less time to avoid)
    const velocityFactor = Math.min(velocity / 300, 1); // Normalize to 0-1
    return 0.3 + velocityFactor * 0.7; // Range: 0.3 to 1.0
  }

  /**
   * Calculate distance between two coordinates in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}

// Singleton instance
export const fallbackRiskCalculation = new FallbackRiskCalculation();