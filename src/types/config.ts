/**
 * Application configuration types
 */

export interface EnvironmentConfig {
  MAPBOX_ACCESS_TOKEN: string;
  ADSB_API_URL: string;
  ADSB_API_KEY?: string;
  AVIAN_DATA_URL: string;
  AIRPORT_DATA_URL: string;
  RISK_THRESHOLD: number;
  UPDATE_INTERVAL_MS: number;
  ALTITUDE_SIGMA: number;
}

export interface RiskCalculationParams {
  altitudeSigma: number; // Sigma for Gaussian altitude factor (feet)
  riskThreshold: number; // Threshold for displaying risk zones (0-10)
}
