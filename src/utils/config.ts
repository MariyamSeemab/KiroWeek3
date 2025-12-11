/**
 * Environment configuration loader
 */

import type { EnvironmentConfig } from '../types/config';

export function loadConfig(): EnvironmentConfig {
  const config: EnvironmentConfig = {
    MAPBOX_ACCESS_TOKEN: import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || '',
    ADSB_API_URL: import.meta.env.VITE_ADSB_API_URL || '',
    ADSB_API_KEY: import.meta.env.VITE_ADSB_API_KEY,
    AVIAN_DATA_URL: import.meta.env.VITE_AVIAN_DATA_URL || '/data/avian-migration.geojson',
    AIRPORT_DATA_URL: import.meta.env.VITE_AIRPORT_DATA_URL || '/data/airports.json',
    RISK_THRESHOLD: parseFloat(import.meta.env.VITE_RISK_THRESHOLD || '7.0'),
    UPDATE_INTERVAL_MS: parseInt(import.meta.env.VITE_UPDATE_INTERVAL_MS || '10000', 10),
    ALTITUDE_SIGMA: parseInt(import.meta.env.VITE_ALTITUDE_SIGMA || '1000', 10),
  };

  // Validate required fields
  if (!config.MAPBOX_ACCESS_TOKEN) {
    console.warn('VITE_MAPBOX_ACCESS_TOKEN is not set. Map functionality will be limited.');
  }

  if (!config.ADSB_API_URL) {
    console.warn('VITE_ADSB_API_URL is not set. Aircraft tracking will not work.');
  }

  return config;
}

export const config = loadConfig();
