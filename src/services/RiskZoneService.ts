/**
 * Risk Zone Service - Generates and manages risk zones for map visualization
 */

import type { TerminalArea, TerminalAreaRisk } from '../types/terminal';

export interface RiskZoneLayer {
  id: string;
  center: [number, number];
  radius: number; // in meters
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  color: string;
  opacity: number;
  pulseSpeed: number; // animation speed
  terminalArea: TerminalArea;
}

export class RiskZoneService {
  /**
   * Generate risk zones from terminal area risks
   */
  static generateRiskZones(terminalRisks: TerminalAreaRisk[]): RiskZoneLayer[] {
    return terminalRisks.map(risk => {
      const riskLevel = this.getRiskLevel(risk.riskScore);
      const radius = this.calculateRadius(risk.riskScore, risk.terminalArea.radius);
      const color = this.getRiskColor(riskLevel);
      const opacity = this.getRiskOpacity(risk.riskScore);
      const pulseSpeed = this.getPulseSpeed(risk.riskScore);

      return {
        id: `risk-zone-${risk.terminalArea.id}`,
        center: [risk.terminalArea.latitude, risk.terminalArea.longitude],
        radius,
        riskLevel,
        riskScore: risk.riskScore,
        color,
        opacity,
        pulseSpeed,
        terminalArea: risk.terminalArea
      };
    });
  }

  /**
   * Generate additional risk zones based on bird migration patterns
   */
  static generateMigrationRiskZones(userLocation?: [number, number]): RiskZoneLayer[] {
    if (!userLocation) return [];

    const migrationZones: RiskZoneLayer[] = [];
    const [lat, lon] = userLocation;

    // Generate risk zones around user location based on seasonal migration patterns
    const seasonalRisks = this.getSeasonalMigrationRisks(lat, lon);

    seasonalRisks.forEach((zone, index) => {
      migrationZones.push({
        id: `migration-zone-${index}`,
        center: zone.center,
        radius: zone.radius,
        riskLevel: zone.riskLevel,
        riskScore: zone.riskScore,
        color: zone.color,
        opacity: zone.opacity * 0.6, // Make migration zones more subtle
        pulseSpeed: zone.pulseSpeed * 0.8,
        terminalArea: {
          id: `migration-${index}`,
          name: `Migration Zone ${index + 1}`,
          icaoCode: `MIG${index}`,
          latitude: zone.center[0],
          longitude: zone.center[1],
          radius: zone.radius / 1852 // Convert meters to nautical miles
        }
      });
    });

    return migrationZones;
  }

  /**
   * Get risk level category from score
   */
  private static getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 8) return 'critical';
    if (score >= 6) return 'high';
    if (score >= 4) return 'medium';
    return 'low';
  }

  /**
   * Calculate risk zone radius based on risk score and terminal area
   */
  private static calculateRadius(riskScore: number, terminalRadius: number): number {
    // Base radius from terminal area (convert nautical miles to meters)
    const baseRadius = terminalRadius * 1852;
    
    // Scale radius based on risk score (higher risk = larger zone)
    const riskMultiplier = 1 + (riskScore / 10) * 2; // 1x to 3x multiplier
    
    return Math.min(baseRadius * riskMultiplier, 50000); // Cap at 50km
  }

  /**
   * Get color for risk level
   */
  private static getRiskColor(riskLevel: string): string {
    switch (riskLevel) {
      case 'critical': return '#dc2626'; // Red
      case 'high': return '#ea580c'; // Orange
      case 'medium': return '#d97706'; // Amber
      case 'low': return '#16a34a'; // Green
      default: return '#6b7280'; // Gray
    }
  }

  /**
   * Get opacity based on risk score
   */
  private static getRiskOpacity(riskScore: number): number {
    return Math.max(0.2, Math.min(0.7, riskScore / 10 * 0.7));
  }

  /**
   * Get pulse animation speed based on risk score
   */
  private static getPulseSpeed(riskScore: number): number {
    // Higher risk = faster pulse (1-3 seconds)
    return Math.max(1, 3 - (riskScore / 10) * 2);
  }

  /**
   * Generate seasonal migration risk zones around a location
   */
  private static getSeasonalMigrationRisks(lat: number, lon: number): {
    center: [number, number];
    radius: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskScore: number;
    color: string;
    opacity: number;
    pulseSpeed: number;
  }[] {
    const zones: {
      center: [number, number];
      radius: number;
      riskLevel: 'low' | 'medium' | 'high' | 'critical';
      riskScore: number;
      color: string;
      opacity: number;
      pulseSpeed: number;
    }[] = [];
    const currentMonth = new Date().getMonth();
    
    // Determine if it's migration season
    const isMigrationSeason = currentMonth >= 2 && currentMonth <= 4 || // Spring
                             currentMonth >= 8 && currentMonth <= 10;   // Fall

    if (!isMigrationSeason) return zones;

    // Generate zones based on geographic location
    if (lat > 30 && lat < 50) { // Temperate zone - high migration activity
      // Major flyway zones
      zones.push(
        {
          center: [lat + 0.1, lon - 0.1],
          radius: 15000,
          riskLevel: 'high',
          riskScore: 7.5,
          color: '#ea580c',
          opacity: 0.4,
          pulseSpeed: 1.5
        },
        {
          center: [lat - 0.05, lon + 0.08],
          radius: 12000,
          riskLevel: 'medium',
          riskScore: 5.5,
          color: '#d97706',
          opacity: 0.3,
          pulseSpeed: 2.0
        }
      );
    }

    // Coastal areas - higher risk due to waterbird migration
    if (this.isCoastalArea(lat, lon)) {
      zones.push({
        center: [lat, lon + (lon > 0 ? -0.05 : 0.05)], // Offset toward water
        radius: 20000,
        riskLevel: 'high',
        riskScore: 8.0,
        color: '#dc2626',
        opacity: 0.5,
        pulseSpeed: 1.2
      });
    }

    return zones;
  }

  /**
   * Simple coastal area detection
   */
  private static isCoastalArea(lat: number, lon: number): boolean {
    // Simplified coastal detection - in production would use real geographic data
    const coastalRegions = [
      // US East Coast
      { minLat: 25, maxLat: 45, minLon: -85, maxLon: -65 },
      // US West Coast  
      { minLat: 30, maxLat: 50, minLon: -125, maxLon: -115 },
      // European Coast
      { minLat: 45, maxLat: 65, minLon: -10, maxLon: 15 },
    ];

    return coastalRegions.some(region => 
      lat >= region.minLat && lat <= region.maxLat &&
      lon >= region.minLon && lon <= region.maxLon
    );
  }

  /**
   * Update risk zones based on real-time data
   */
  static updateRiskZones(
    existingZones: RiskZoneLayer[], 
    newRisks: TerminalAreaRisk[]
  ): RiskZoneLayer[] {
    const updatedZones = [...existingZones];

    newRisks.forEach(risk => {
      const existingIndex = updatedZones.findIndex(
        zone => zone.terminalArea.id === risk.terminalArea.id
      );

      const newZone = this.generateRiskZones([risk])[0];

      if (existingIndex >= 0) {
        updatedZones[existingIndex] = newZone;
      } else {
        updatedZones.push(newZone);
      }
    });

    return updatedZones;
  }

  /**
   * Filter zones by risk level
   */
  static filterZonesByRisk(
    zones: RiskZoneLayer[], 
    minRiskLevel: 'low' | 'medium' | 'high' | 'critical'
  ): RiskZoneLayer[] {
    const riskOrder = { low: 1, medium: 2, high: 3, critical: 4 };
    const minLevel = riskOrder[minRiskLevel];

    return zones.filter(zone => riskOrder[zone.riskLevel] >= minLevel);
  }
}