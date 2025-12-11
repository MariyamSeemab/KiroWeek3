/**
 * Flight Path Service - Predict aircraft trajectories and risk corridors
 */

import type { Aircraft } from '../types/aircraft';
import type { TerminalAreaRisk } from '../types/terminal';

export interface FlightPathPoint {
  latitude: number;
  longitude: number;
  altitude: number;
  timestamp: number;
  riskScore: number;
}

export interface FlightPath {
  aircraftId: string;
  points: FlightPathPoint[];
  totalRisk: number;
  highRiskSegments: Array<{
    startIndex: number;
    endIndex: number;
    riskLevel: 'medium' | 'high' | 'critical';
    reason: string;
  }>;
  estimatedDuration: number; // minutes
}

export interface RiskCorridor {
  center: [number, number];
  width: number; // meters
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  affectedAltitudes: [number, number]; // min, max altitude in feet
}

export class FlightPathService {
  /**
   * Predict flight path for an aircraft
   */
  static predictFlightPath(
    aircraft: Aircraft,
    predictionMinutes: number = 30,
    riskScores: TerminalAreaRisk[] = []
  ): FlightPath {
    const points: FlightPathPoint[] = [];
    const currentTime = Date.now();
    
    // Calculate prediction interval (every 2 minutes)
    const intervalMinutes = 2;
    const totalPoints = Math.ceil(predictionMinutes / intervalMinutes);
    
    // Convert heading to radians
    const headingRad = (aircraft.heading * Math.PI) / 180;
    
    // Estimate ground speed (simplified - in real world would use wind data)
    const groundSpeedKnots = aircraft.velocity || 450; // Default 450 knots
    const groundSpeedMPS = groundSpeedKnots * 0.514444; // Convert to m/s
    
    // Generate predicted points
    for (let i = 0; i <= totalPoints; i++) {
      const timeOffset = i * intervalMinutes * 60 * 1000; // milliseconds
      const distanceMeters = groundSpeedMPS * (i * intervalMinutes * 60);
      
      // Calculate new position using great circle navigation
      const newPosition = this.calculateNewPosition(
        aircraft.latitude,
        aircraft.longitude,
        headingRad,
        distanceMeters
      );
      
      // Estimate altitude change (simplified climb/descent model)
      const altitudeChange = this.estimateAltitudeChange(aircraft, i * intervalMinutes);
      
      // Calculate risk score for this position
      const riskScore = this.calculatePositionRisk(
        newPosition.latitude,
        newPosition.longitude,
        aircraft.altitude + altitudeChange,
        riskScores
      );
      
      points.push({
        latitude: newPosition.latitude,
        longitude: newPosition.longitude,
        altitude: aircraft.altitude + altitudeChange,
        timestamp: currentTime + timeOffset,
        riskScore,
      });
    }
    
    // Analyze risk segments
    const highRiskSegments = this.analyzeRiskSegments(points);
    
    // Calculate total risk
    const totalRisk = points.reduce((sum, point) => sum + point.riskScore, 0) / points.length;
    
    return {
      aircraftId: aircraft.id,
      points,
      totalRisk,
      highRiskSegments,
      estimatedDuration: predictionMinutes,
    };
  }
  
  /**
   * Generate multiple flight paths for route optimization
   */
  static generateAlternativeRoutes(
    aircraft: Aircraft,
    destination: [number, number],
    riskScores: TerminalAreaRisk[] = []
  ): FlightPath[] {
    const routes: FlightPath[] = [];
    
    // Direct route
    const directRoute = this.calculateDirectRoute(aircraft, destination, riskScores);
    routes.push(directRoute);
    
    // Alternative routes with different waypoints
    const alternatives = this.generateAlternativeWaypoints(
      [aircraft.latitude, aircraft.longitude],
      destination
    );
    
    alternatives.forEach((waypoints, index) => {
      const route = this.calculateRouteViaWaypoints(aircraft, waypoints, riskScores);
      route.aircraftId = `${aircraft.id}-alt-${index + 1}`;
      routes.push(route);
    });
    
    // Sort by total risk (lowest first)
    return routes.sort((a, b) => a.totalRisk - b.totalRisk);
  }
  
  /**
   * Generate risk corridors around flight paths
   */
  static generateRiskCorridors(flightPaths: FlightPath[]): RiskCorridor[] {
    const corridors: RiskCorridor[] = [];
    
    flightPaths.forEach(path => {
      const highRiskPoints = path.points.filter(point => point.riskScore >= 6);
      
      if (highRiskPoints.length > 0) {
        // Calculate center point
        const centerLat = highRiskPoints.reduce((sum, p) => sum + p.latitude, 0) / highRiskPoints.length;
        const centerLon = highRiskPoints.reduce((sum, p) => sum + p.longitude, 0) / highRiskPoints.length;
        const avgAltitude = highRiskPoints.reduce((sum, p) => sum + p.altitude, 0) / highRiskPoints.length;
        const maxRiskScore = Math.max(...highRiskPoints.map(p => p.riskScore));
        
        corridors.push({
          center: [centerLat, centerLon],
          riskLevel: this.getRiskLevel(maxRiskScore),
          affectedAltitudes: [avgAltitude - 1000, avgAltitude + 1000],
          width: 5000,
        });
      }
    });
    
    return corridors;
  }
  
  /**
   * Calculate new position given bearing and distance
   */
  private static calculateNewPosition(
    lat: number,
    lon: number,
    bearing: number,
    distance: number
  ): { latitude: number; longitude: number } {
    const R = 6371000; // Earth's radius in meters
    const φ1 = (lat * Math.PI) / 180;
    const λ1 = (lon * Math.PI) / 180;
    
    const φ2 = Math.asin(
      Math.sin(φ1) * Math.cos(distance / R) +
      Math.cos(φ1) * Math.sin(distance / R) * Math.cos(bearing)
    );
    
    const λ2 = λ1 + Math.atan2(
      Math.sin(bearing) * Math.sin(distance / R) * Math.cos(φ1),
      Math.cos(distance / R) - Math.sin(φ1) * Math.sin(φ2)
    );
    
    return {
      latitude: (φ2 * 180) / Math.PI,
      longitude: (λ2 * 180) / Math.PI,
    };
  }
  
  /**
   * Estimate altitude change over time (simplified model)
   */
  private static estimateAltitudeChange(aircraft: Aircraft, minutes: number): number {
    // Simplified model - in reality would consider flight phase, weather, etc.
    const currentAltitude = aircraft.altitude;
    
    // Assume cruise altitude around 35,000 ft
    const cruiseAltitude = 35000;
    
    if (currentAltitude < cruiseAltitude) {
      // Climbing - assume 2000 ft/min climb rate
      const climbRate = 2000;
      const maxClimb = cruiseAltitude - currentAltitude;
      return Math.min(climbRate * minutes, maxClimb);
    } else if (currentAltitude > cruiseAltitude + 5000) {
      // Descending - assume 1500 ft/min descent rate
      const descentRate = -1500;
      const maxDescent = currentAltitude - cruiseAltitude;
      return Math.max(descentRate * minutes, -maxDescent);
    }
    
    // Cruise - minimal altitude change
    return 0;
  }
  
  /**
   * Calculate risk score for a specific position
   */
  private static calculatePositionRisk(
    lat: number,
    lon: number,
    altitude: number,
    riskScores: TerminalAreaRisk[]
  ): number {
    let maxRisk = 0;
    
    riskScores.forEach(risk => {
      const distance = this.calculateDistance(
        lat, lon,
        risk.terminalArea.latitude,
        risk.terminalArea.longitude
      );
      
      // Risk decreases with distance from terminal area
      const terminalRadiusKm = risk.terminalArea.radius * 1.852; // Convert NM to km
      
      if (distance <= terminalRadiusKm) {
        // Inside terminal area - full risk
        const altitudeRisk = this.calculateAltitudeRisk(altitude);
        maxRisk = Math.max(maxRisk, risk.riskScore * altitudeRisk);
      } else if (distance <= terminalRadiusKm * 2) {
        // Near terminal area - reduced risk
        const distanceFactor = 1 - ((distance - terminalRadiusKm) / terminalRadiusKm);
        const altitudeRisk = this.calculateAltitudeRisk(altitude);
        maxRisk = Math.max(maxRisk, risk.riskScore * distanceFactor * altitudeRisk);
      }
    });
    
    return maxRisk;
  }
  
  /**
   * Calculate altitude-based risk factor
   */
  private static calculateAltitudeRisk(altitude: number): number {
    // Bird strikes most common below 10,000 ft
    if (altitude < 1000) return 1.0;
    if (altitude < 3000) return 0.8;
    if (altitude < 10000) return 0.6;
    if (altitude < 20000) return 0.3;
    return 0.1; // Very low risk above 20,000 ft
  }
  
  /**
   * Calculate distance between two points (Haversine formula)
   */
  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  
  /**
   * Analyze risk segments in flight path
   */
  private static analyzeRiskSegments(points: FlightPathPoint[]): FlightPath['highRiskSegments'] {
    const segments: FlightPath['highRiskSegments'] = [];
    
    let segmentStart = -1;
    let currentRiskLevel: 'medium' | 'high' | 'critical' | null = null;
    
    points.forEach((point, index) => {
      const riskLevel = this.getRiskLevel(point.riskScore);
      
      if (riskLevel === 'medium' || riskLevel === 'high' || riskLevel === 'critical') {
        if (segmentStart === -1) {
          // Start new segment
          segmentStart = index;
          currentRiskLevel = riskLevel;
        } else if (riskLevel !== currentRiskLevel) {
          // Risk level changed - end current segment and start new one
          segments.push({
            startIndex: segmentStart,
            riskLevel: currentRiskLevel!,
            reason: this.getRiskReason(points[segmentStart].riskScore, points[segmentStart].altitude),
            endIndex: index - 1,
          });
          
          segmentStart = index;
          currentRiskLevel = riskLevel;
        }
      } else if (segmentStart !== -1) {
        // End current segment
        segments.push({
          startIndex: segmentStart,
          riskLevel: currentRiskLevel!,
          reason: this.getRiskReason(points[segmentStart].riskScore, points[segmentStart].altitude),
          endIndex: index - 1,
        });
        segmentStart = -1;
        currentRiskLevel = null;
      }
    });
    
    // Add final segment if exists
    if (segmentStart !== -1 && currentRiskLevel) {
      segments.push({
        startIndex: segmentStart,
        riskLevel: currentRiskLevel,
        reason: this.getRiskReason(points[segmentStart].riskScore, points[segmentStart].altitude),
        endIndex: points.length - 1,
      });
    }
    
    return segments;
  }
  
  /**
   * Get risk level from score
   */
  private static getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 8) return 'critical';
    if (score >= 6) return 'high';
    if (score >= 4) return 'medium';
    return 'low';
  }
  
  /**
   * Get risk reason description
   */
  private static getRiskReason(riskScore: number, altitude: number): string {
    if (altitude < 3000) return 'Low altitude - high bird activity';
    if (altitude < 10000) return 'Medium altitude - moderate bird risk';
    if (riskScore >= 8) return 'Critical bird strike risk zone';
    if (riskScore >= 6) return 'High bird density area';
    return 'Elevated bird activity';
  }
  
  /**
   * Calculate direct route between two points
   */
  private static calculateDirectRoute(
    aircraft: Aircraft,
    _destination: [number, number],
    riskScores: TerminalAreaRisk[]
  ): FlightPath {
    // Simplified direct route calculation
    return this.predictFlightPath(aircraft, 60, riskScores);
  }
  
  /**
   * Generate alternative waypoints for route planning
   */
  private static generateAlternativeWaypoints(
    origin: [number, number],
    destination: [number, number]
  ): Array<Array<[number, number]>> {
    const alternatives: Array<Array<[number, number]>> = [];
    
    // Generate 2 alternative routes with different waypoints
    const midLat = (origin[0] + destination[0]) / 2;
    const midLon = (origin[1] + destination[1]) / 2;
    
    // Route 1: Northern detour
    alternatives.push([
      origin,
      [midLat + 0.5, midLon],
      destination,
    ]);
    
    // Route 2: Southern detour
    alternatives.push([
      origin,
      [midLat - 0.5, midLon],
      destination,
    ]);
    
    return alternatives;
  }
  
  /**
   * Calculate route via waypoints
   */
  private static calculateRouteViaWaypoints(
    aircraft: Aircraft,
    _waypoints: Array<[number, number]>,
    riskScores: TerminalAreaRisk[]
  ): FlightPath {
    // Simplified waypoint route calculation
    return this.predictFlightPath(aircraft, 90, riskScores);
  }
}