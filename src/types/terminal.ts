/**
 * Terminal area and risk types
 */

export interface TerminalArea {
  id: string;
  name: string; // e.g., "ATL - Atlanta"
  icaoCode: string; // e.g., "KATL"
  latitude: number;
  longitude: number;
  radius: number; // Nautical miles
}

export type TrendDirection = 'increasing' | 'decreasing' | 'stable';

export interface TerminalAreaRisk {
  terminalArea: TerminalArea;
  riskScore: number; // 0-10 scale
  trend: TrendDirection;
  trendValue: number; // Percentage change
  timestamp: number; // Unix timestamp in milliseconds
}

export interface RiskZone {
  terminalArea: TerminalArea;
  riskScore: number;
  radius: number; // Calculated from risk score (in pixels or map units)
  flickerFrequency: number; // Hz, calculated from risk score
}
