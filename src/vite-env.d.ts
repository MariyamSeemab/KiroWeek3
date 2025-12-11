/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAPBOX_ACCESS_TOKEN: string;
  readonly VITE_ADSB_API_URL: string;
  readonly VITE_ADSB_API_KEY?: string;
  readonly VITE_AVIAN_DATA_URL: string;
  readonly VITE_AIRPORT_DATA_URL: string;
  readonly VITE_RISK_THRESHOLD: string;
  readonly VITE_UPDATE_INTERVAL_MS: string;
  readonly VITE_ALTITUDE_SIGMA: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
