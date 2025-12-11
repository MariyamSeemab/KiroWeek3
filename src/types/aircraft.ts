/**
 * Aircraft data from ADS-B tracking
 */
export interface Aircraft {
  id: string;
  callsign: string;
  latitude: number;
  longitude: number;
  altitude: number; // Pressure altitude in feet
  velocity: number; // Ground speed in knots
  heading: number; // Degrees from north (0-359)
  timestamp: number; // Unix timestamp in milliseconds
}
