/**
 * Location-based utilities for finding nearby airports and risk areas
 */

import type { TerminalArea } from '../types/terminal';

/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Find airports within a specified radius of user location
 */
export function findNearbyAirports(
  userLat: number,
  userLon: number,
  airports: TerminalArea[],
  maxDistanceKm: number = 500
): TerminalArea[] {
  return airports
    .map((airport) => ({
      ...airport,
      distanceFromUser: calculateDistance(userLat, userLon, airport.latitude, airport.longitude),
    }))
    .filter((airport) => airport.distanceFromUser <= maxDistanceKm)
    .sort((a, b) => a.distanceFromUser - b.distanceFromUser);
}

/**
 * Get the closest airport to user location
 */
export function getClosestAirport(
  userLat: number,
  userLon: number,
  airports: TerminalArea[]
): TerminalArea | null {
  if (airports.length === 0) return null;

  let closest = airports[0];
  let minDistance = calculateDistance(userLat, userLon, closest.latitude, closest.longitude);

  for (const airport of airports) {
    const distance = calculateDistance(userLat, userLon, airport.latitude, airport.longitude);
    if (distance < minDistance) {
      minDistance = distance;
      closest = airport;
    }
  }

  return closest;
}

/**
 * Generate aircraft positions around user location
 */
export function generateLocalAircraft(
  userLat: number,
  userLon: number,
  count: number = 10,
  radiusKm: number = 100
) {
  const aircraft = [];
  
  for (let i = 0; i < count; i++) {
    // Generate random position within radius
    const angle = Math.random() * 2 * Math.PI;
    const distance = Math.random() * radiusKm;
    
    // Convert to lat/lon offset
    const latOffset = (distance * Math.cos(angle)) / 111; // ~111 km per degree
    const lonOffset = (distance * Math.sin(angle)) / (111 * Math.cos(toRadians(userLat)));
    
    aircraft.push({
      id: `LOCAL_${i + 1}`,
      callsign: `LOC${String(i + 1).padStart(3, '0')}`,
      latitude: userLat + latOffset,
      longitude: userLon + lonOffset,
      altitude: Math.floor(Math.random() * 35000) + 5000, // 5,000 - 40,000 feet
      velocity: Math.floor(Math.random() * 400) + 150, // 150 - 550 knots
      heading: Math.floor(Math.random() * 360),
      timestamp: Date.now(),
    });
  }
  
  return aircraft;
}

/**
 * Determine user's region for relevant airports
 */
export function getUserRegion(userLat: number, userLon: number): string {
  // North America regions
  if (userLat >= 25 && userLat <= 70 && userLon >= -170 && userLon <= -50) {
    if (userLat >= 49) return 'Canada';
    if (userLat <= 32 && userLon >= -117) return 'Southwest US';
    if (userLat <= 32 && userLon <= -95) return 'Southeast US';
    if (userLat >= 40 && userLon <= -95) return 'Northeast US';
    if (userLat >= 40 && userLon >= -95) return 'Midwest US';
    return 'United States';
  }
  
  // Europe
  if (userLat >= 35 && userLat <= 70 && userLon >= -10 && userLon <= 40) {
    return 'Europe';
  }
  
  // Asia
  if (userLat >= 10 && userLat <= 70 && userLon >= 60 && userLon <= 180) {
    return 'Asia';
  }
  
  return 'International';
}