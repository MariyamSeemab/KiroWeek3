/**
 * Location-based avian migration data generator
 */

import type { AvianFeatureCollection } from '../types/avian';
import { calculateDistance } from './locationUtils';

/**
 * Generate avian migration data around user location
 */
export function generateLocationAvianData(
  userLat: number,
  userLon: number,
  radiusKm: number = 300
): AvianFeatureCollection {
  const features = [];
  
  // Generate migration corridors based on geographic region
  const migrationPatterns = getMigrationPatterns(userLat, userLon);
  
  // Generate points along migration routes
  for (const pattern of migrationPatterns) {
    const points = generateMigrationPoints(pattern, userLat, userLon, radiusKm);
    features.push(...points);
  }
  
  // Add local hotspots around user location
  const localHotspots = generateLocalHotspots(userLat, userLon, radiusKm);
  features.push(...localHotspots);
  
  return {
    type: 'FeatureCollection',
    features
  };
}

interface MigrationPattern {
  name: string;
  startLat: number;
  startLon: number;
  endLat: number;
  endLon: number;
  peakMonths: number[]; // 1-12
  densityMultiplier: number;
  altitude: number;
}

/**
 * Get migration patterns based on user's geographic region
 */
function getMigrationPatterns(userLat: number, userLon: number): MigrationPattern[] {
  const patterns: MigrationPattern[] = [];
  
  // North America - Major flyways
  if (userLat >= 25 && userLat <= 70 && userLon >= -170 && userLon <= -50) {
    patterns.push(
      // Atlantic Flyway
      {
        name: 'Atlantic Flyway',
        startLat: 70, startLon: -60,
        endLat: 25, endLon: -80,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.2,
        altitude: 5000
      },
      // Mississippi Flyway
      {
        name: 'Mississippi Flyway',
        startLat: 65, startLon: -100,
        endLat: 25, endLon: -90,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.5,
        altitude: 4500
      },
      // Central Flyway
      {
        name: 'Central Flyway',
        startLat: 65, startLon: -110,
        endLat: 25, endLon: -100,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.0,
        altitude: 6000
      },
      // Pacific Flyway
      {
        name: 'Pacific Flyway',
        startLat: 70, startLon: -165,
        endLat: 25, endLon: -120,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.3,
        altitude: 4000
      }
    );
  }
  
  // Europe - East Atlantic Flyway
  if (userLat >= 35 && userLat <= 70 && userLon >= -10 && userLon <= 40) {
    patterns.push(
      {
        name: 'East Atlantic Flyway',
        startLat: 70, startLon: 10,
        endLat: 35, endLon: 0,
        peakMonths: [4, 5, 8, 9],
        densityMultiplier: 1.1,
        altitude: 5500
      },
      {
        name: 'Black Sea Flyway',
        startLat: 60, startLon: 30,
        endLat: 35, endLon: 35,
        peakMonths: [4, 5, 8, 9],
        densityMultiplier: 1.4,
        altitude: 4800
      }
    );
  }
  
  // Asia - Central Asian Flyway
  if (userLat >= 10 && userLat <= 70 && userLon >= 60 && userLon <= 180) {
    patterns.push(
      {
        name: 'Central Asian Flyway',
        startLat: 70, startLon: 100,
        endLat: 10, endLon: 110,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.2,
        altitude: 7000
      },
      {
        name: 'East Asian Flyway',
        startLat: 70, startLon: 140,
        endLat: 10, endLon: 120,
        peakMonths: [4, 5, 9, 10],
        densityMultiplier: 1.6,
        altitude: 5200
      }
    );
  }
  
  return patterns;
}

/**
 * Generate migration points along a pattern route
 */
function generateMigrationPoints(
  pattern: MigrationPattern,
  userLat: number,
  userLon: number,
  radiusKm: number
) {
  const points = [];
  const numPoints = 8; // Points along the route
  
  for (let i = 0; i <= numPoints; i++) {
    const progress = i / numPoints;
    const lat = pattern.startLat + (pattern.endLat - pattern.startLat) * progress;
    const lon = pattern.startLon + (pattern.endLon - pattern.startLon) * progress;
    
    // Only include points within radius of user
    const distance = calculateDistance(userLat, userLon, lat, lon);
    if (distance <= radiusKm) {
      // Calculate density based on current month and distance from user
      const currentMonth = new Date().getMonth() + 1;
      const isPeakMonth = pattern.peakMonths.includes(currentMonth);
      const baseDensity = isPeakMonth ? 8.0 : 4.0;
      
      // Reduce density with distance from user
      const distanceFactor = Math.max(0.3, 1 - (distance / radiusKm));
      const density = baseDensity * pattern.densityMultiplier * distanceFactor;
      
      points.push({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [lon, lat]
        },
        properties: {
          densityScore: Math.min(10, Math.max(1, density)),
          meanAltitude: pattern.altitude + (Math.random() - 0.5) * 1000,
          phenology: {
            startDate: '2025-03-01T00:00:00Z',
            peakDate: `2025-0${pattern.peakMonths[0] || 4}-15T00:00:00Z`,
            endDate: '2025-06-30T00:00:00Z'
          },
          migrationRoute: pattern.name
        }
      });
    }
  }
  
  return points;
}

/**
 * Generate local hotspots around user location
 */
function generateLocalHotspots(userLat: number, userLon: number, radiusKm: number) {
  const hotspots = [];
  const numHotspots = 12;
  
  for (let i = 0; i < numHotspots; i++) {
    // Random position within radius
    const angle = (Math.PI * 2 * i) / numHotspots + (Math.random() - 0.5) * 0.5;
    const distance = Math.random() * radiusKm * 0.8; // Keep within 80% of radius
    
    const deltaLat = (distance / 111) * Math.cos(angle);
    const deltaLon = (distance / 111) * Math.sin(angle) / Math.cos(userLat * Math.PI / 180);
    
    const lat = userLat + deltaLat;
    const lon = userLon + deltaLon;
    
    // Vary density based on local factors
    const density = 3 + Math.random() * 5; // 3-8 range
    const altitude = 3000 + Math.random() * 4000; // 3000-7000 feet
    
    hotspots.push({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [lon, lat]
      },
      properties: {
        densityScore: density,
        meanAltitude: altitude,
        phenology: {
          startDate: '2025-03-01T00:00:00Z',
          peakDate: '2025-04-15T00:00:00Z',
          endDate: '2025-06-30T00:00:00Z'
        },
        migrationRoute: 'Local Hotspot'
      }
    });
  }
  
  return hotspots;
}