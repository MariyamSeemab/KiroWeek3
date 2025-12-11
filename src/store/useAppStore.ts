/**
 * Zustand store for Aero-Aviary application state
 */

import { create } from 'zustand';
import type { Aircraft } from '../types/aircraft';
import type { AvianFeatureCollection } from '../types/avian';
import type { TerminalArea, TerminalAreaRisk } from '../types/terminal';

interface UIState {
  selectedAircraft: Aircraft | null;
  showHeatmap: boolean;
  showAircraft: boolean;
  showRiskZones: boolean;
  showFlightPaths: boolean;
  show3D: boolean;
  map3DSettings: {
    pitch: number; // 0-60 degrees
    bearing: number; // 0-360 degrees
    tilt: number; // 0-60 degrees
  };
  temporalTimestamp: number | null; // null = live mode
  userLocation: [number, number] | null; // [lat, lon]
  searchQuery: string;
  isAnimationPlaying: boolean;
  animationSpeed: number; // 1x, 2x, 4x, etc.
}

interface ErrorState {
  message: string;
  type: 'error' | 'warning' | 'info';
  timestamp: number;
}

interface Bookmark {
  id: string;
  name: string;
  location: [number, number];
  description?: string;
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
}

interface CustomAlert {
  id: string;
  name: string;
  location: [number, number];
  radius: number; // km
  riskThreshold: number; // 0-10
  enabled: boolean;
  lastTriggered?: number;
}

interface FlightPath {
  id: string;
  aircraftId: string;
  points: Array<{
    lat: number;
    lon: number;
    altitude: number;
    timestamp: number;
    riskScore?: number;
  }>;
  predictedPoints?: Array<{
    lat: number;
    lon: number;
    altitude: number;
    timestamp: number;
    riskScore: number;
    confidence: number;
  }>;
}

interface AppState {
  // Data
  aircraft: Aircraft[];
  avianData: AvianFeatureCollection | null;
  terminalAreas: TerminalArea[];
  riskScores: TerminalAreaRisk[];
  riskHistory: Map<string, TerminalAreaRisk[]>; // terminalAreaId -> historical risks
  flightPaths: FlightPath[];

  // UI State
  ui: UIState;

  // User Data
  bookmarks: Bookmark[];
  customAlerts: CustomAlert[];

  // Error State
  errors: ErrorState[];

  // Actions - Aircraft
  setAircraft: (aircraft: Aircraft[]) => void;
  updateAircraft: (aircraft: Aircraft[]) => void;

  // Actions - Avian Data
  setAvianData: (data: AvianFeatureCollection) => void;

  // Actions - Terminal Areas
  setTerminalAreas: (areas: TerminalArea[]) => void;

  // Actions - Risk Scores
  setRiskScores: (risks: TerminalAreaRisk[]) => void;
  updateRiskHistory: (risks: TerminalAreaRisk[]) => void;

  // Actions - UI
  setSelectedAircraft: (aircraft: Aircraft | null) => void;
  toggleHeatmap: () => void;
  toggleAircraft: () => void;
  toggleRiskZones: () => void;
  toggleFlightPaths: () => void;
  toggle3D: () => void;
  update3DSettings: (settings: Partial<UIState['map3DSettings']>) => void;
  setTemporalTimestamp: (timestamp: number | null) => void;
  setUserLocation: (location: [number, number] | null) => void;
  setSearchQuery: (query: string) => void;
  toggleAnimation: () => void;
  setAnimationSpeed: (speed: number) => void;

  // Actions - Flight Paths
  setFlightPaths: (paths: FlightPath[]) => void;
  addFlightPath: (path: FlightPath) => void;
  updateFlightPath: (id: string, path: Partial<FlightPath>) => void;

  // Actions - Bookmarks
  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'timestamp'>) => void;
  removeBookmark: (id: string) => void;
  updateBookmark: (id: string, bookmark: Partial<Bookmark>) => void;

  // Actions - Custom Alerts
  addCustomAlert: (alert: Omit<CustomAlert, 'id'>) => void;
  removeCustomAlert: (id: string) => void;
  updateCustomAlert: (id: string, alert: Partial<CustomAlert>) => void;
  triggerAlert: (id: string) => void;

  // Actions - Errors
  addError: (message: string, type: 'error' | 'warning' | 'info') => void;
  removeError: (timestamp: number) => void;
  clearErrors: () => void;

  // Computed - Top 5 Risks
  getTop5Risks: () => TerminalAreaRisk[];
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  aircraft: [],
  avianData: null,
  terminalAreas: [],
  riskScores: [],
  riskHistory: new Map(),

  ui: {
    selectedAircraft: null,
    showHeatmap: true,
    showAircraft: true,
    showRiskZones: true,
    showFlightPaths: true,
    show3D: false,
    map3DSettings: {
      pitch: 15,
      bearing: 0,
      tilt: 5,
    },
    temporalTimestamp: null,
    userLocation: null,
    searchQuery: '',
    isAnimationPlaying: false,
    animationSpeed: 1,
  },

  flightPaths: [],
  bookmarks: [],
  customAlerts: [],
  errors: [],

  // Aircraft actions
  setAircraft: (aircraft) => set({ aircraft }),
  
  updateAircraft: (newAircraft) => {
    set({ aircraft: newAircraft });
  },

  // Avian data actions
  setAvianData: (data) => set({ avianData: data }),

  // Terminal areas actions
  setTerminalAreas: (areas) => set({ terminalAreas: areas }),

  // Risk scores actions
  setRiskScores: (risks) => {
    set({ riskScores: risks });
    get().updateRiskHistory(risks);
  },

  updateRiskHistory: (risks) => {
    const history = new Map(get().riskHistory);
    const now = Date.now();
    const maxHistoryAge = 15 * 60 * 1000; // 15 minutes

    for (const risk of risks) {
      const areaId = risk.terminalArea.id;
      const areaHistory = history.get(areaId) || [];

      // Add new risk
      areaHistory.push(risk);

      // Remove old entries (older than 15 minutes)
      const filtered = areaHistory.filter((r) => now - r.timestamp < maxHistoryAge);

      history.set(areaId, filtered);
    }

    set({ riskHistory: history });
  },

  // UI actions
  setSelectedAircraft: (aircraft) =>
    set((state) => ({
      ui: { ...state.ui, selectedAircraft: aircraft },
    })),

  toggleHeatmap: () =>
    set((state) => ({
      ui: { ...state.ui, showHeatmap: !state.ui.showHeatmap },
    })),

  toggleAircraft: () =>
    set((state) => ({
      ui: { ...state.ui, showAircraft: !state.ui.showAircraft },
    })),

  toggleRiskZones: () =>
    set((state) => ({
      ui: { ...state.ui, showRiskZones: !state.ui.showRiskZones },
    })),

  toggleFlightPaths: () =>
    set((state) => ({
      ui: { ...state.ui, showFlightPaths: !state.ui.showFlightPaths },
    })),

  toggle3D: () =>
    set((state) => ({
      ui: { ...state.ui, show3D: !state.ui.show3D },
    })),

  update3DSettings: (settings: Partial<UIState['map3DSettings']>) =>
    set((state) => ({
      ui: { 
        ...state.ui, 
        map3DSettings: { ...state.ui.map3DSettings, ...settings }
      },
    })),

  setTemporalTimestamp: (timestamp) =>
    set((state) => ({
      ui: { ...state.ui, temporalTimestamp: timestamp },
    })),

  setUserLocation: (location) =>
    set((state) => ({
      ui: { ...state.ui, userLocation: location },
    })),

  setSearchQuery: (query) =>
    set((state) => ({
      ui: { ...state.ui, searchQuery: query },
    })),

  toggleAnimation: () =>
    set((state) => ({
      ui: { ...state.ui, isAnimationPlaying: !state.ui.isAnimationPlaying },
    })),

  setAnimationSpeed: (speed) =>
    set((state) => ({
      ui: { ...state.ui, animationSpeed: speed },
    })),

  // Flight path actions
  setFlightPaths: (paths) => set({ flightPaths: paths }),
  
  addFlightPath: (path) =>
    set((state) => ({
      flightPaths: [...state.flightPaths, path],
    })),

  updateFlightPath: (id, pathUpdate) =>
    set((state) => ({
      flightPaths: state.flightPaths.map((path) =>
        path.id === id ? { ...path, ...pathUpdate } : path
      ),
    })),

  // Bookmark actions
  addBookmark: (bookmarkData) =>
    set((state) => ({
      bookmarks: [
        ...state.bookmarks,
        {
          ...bookmarkData,
          id: `bookmark-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
          timestamp: Date.now(),
        },
      ],
    })),

  removeBookmark: (id) =>
    set((state) => ({
      bookmarks: state.bookmarks.filter((b) => b.id !== id),
    })),

  updateBookmark: (id, bookmarkUpdate) =>
    set((state) => ({
      bookmarks: state.bookmarks.map((bookmark) =>
        bookmark.id === id ? { ...bookmark, ...bookmarkUpdate } : bookmark
      ),
    })),

  // Custom alert actions
  addCustomAlert: (alertData) =>
    set((state) => ({
      customAlerts: [
        ...state.customAlerts,
        {
          ...alertData,
          id: `alert-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
        },
      ],
    })),

  removeCustomAlert: (id) =>
    set((state) => ({
      customAlerts: state.customAlerts.filter((a) => a.id !== id),
    })),

  updateCustomAlert: (id, alertUpdate) =>
    set((state) => ({
      customAlerts: state.customAlerts.map((alert) =>
        alert.id === id ? { ...alert, ...alertUpdate } : alert
      ),
    })),

  triggerAlert: (id) =>
    set((state) => ({
      customAlerts: state.customAlerts.map((alert) =>
        alert.id === id ? { ...alert, lastTriggered: Date.now() } : alert
      ),
    })),

  // Error actions
  addError: (message, type) =>
    set((state) => ({
      errors: [
        ...state.errors,
        {
          message,
          type,
          timestamp: Date.now(),
        },
      ],
    })),

  removeError: (timestamp) =>
    set((state) => ({
      errors: state.errors.filter((e) => e.timestamp !== timestamp),
    })),

  clearErrors: () => set({ errors: [] }),

  // Computed selectors
  getTop5Risks: () => {
    const { riskScores, riskHistory } = get();

    // Calculate trends
    const risksWithTrends = riskScores.map((risk) => {
      const history = riskHistory.get(risk.terminalArea.id) || [];

      if (history.length < 2) {
        return { ...risk, trend: 'stable' as const, trendValue: 0 };
      }

      // Compare current with 15 minutes ago
      const oldest = history[0];
      const trendValue = ((risk.riskScore - oldest.riskScore) / oldest.riskScore) * 100;

      let trend: 'increasing' | 'decreasing' | 'stable';
      if (Math.abs(trendValue) < 5) {
        trend = 'stable';
      } else if (trendValue > 0) {
        trend = 'increasing';
      } else {
        trend = 'decreasing';
      }

      return { ...risk, trend, trendValue };
    });

    // Sort by risk score and return top 5
    return risksWithTrends.sort((a, b) => b.riskScore - a.riskScore).slice(0, 5);
  },
}));
