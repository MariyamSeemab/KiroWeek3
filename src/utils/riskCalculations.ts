/**
 * Risk calculation utilities
 * Extracted for testing purposes
 */

/**
 * Calculate Gaussian altitude conflict factor
 * F_altitude = exp(-(A_flight - A_mig)^2 / (2*σ^2))
 */
export function calculateAltitudeFactor(
  flightAltitude: number,
  migrationAltitude: number,
  sigma: number
): number {
  const diff = flightAltitude - migrationAltitude;
  const factor = Math.exp(-(diff * diff) / (2 * sigma * sigma));
  return factor;
}

/**
 * Calculate velocity and proximity influence
 */
export function calculateVelocityInfluence(velocity: number, proximityToHighDensity: number): number {
  // Lower velocity = higher risk (aircraft moving slower are more vulnerable)
  const velocityFactor = 1 - Math.min(velocity / 600, 1);
  
  // Closer to high density = higher risk
  const proximityFactor = proximityToHighDensity > 0 ? Math.exp(-proximityToHighDensity / 50) : 0;
  
  // Combine factors: base 0.5, velocity adds up to 0.3, proximity adds up to 0.2
  return 0.5 + velocityFactor * 0.3 + proximityFactor * 0.2;
}

/**
 * Calculate distance between two coordinates in nautical miles
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065; // Earth's radius in nautical miles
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
export function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
