/**
 * Demo data generator for graph features
 */

import type { TerminalAreaRisk } from '../types/terminal';

export const generateDemoRiskHistory = (): Map<string, TerminalAreaRisk[]> => {
  const history = new Map<string, TerminalAreaRisk[]>();
  const now = Date.now();
  
  // Generate sample terminal areas
  const terminalAreas = [
    { id: 'LAX-1', name: 'LAX Terminal 1' },
    { id: 'LAX-2', name: 'LAX Terminal 2' },
    { id: 'JFK-1', name: 'JFK Terminal 1' },
    { id: 'ORD-1', name: 'ORD Terminal 1' },
    { id: 'ATL-1', name: 'ATL Terminal 1' },
  ];

  terminalAreas.forEach(area => {
    const areaHistory: TerminalAreaRisk[] = [];
    
    // Generate 15 minutes of historical data (1 point per minute)
    for (let i = 14; i >= 0; i--) {
      const timestamp = now - i * 60 * 1000;
      const baseRisk = 30 + Math.random() * 40; // Base risk 30-70
      const variation = Math.sin((timestamp / 60000) * 0.1) * 15; // Sine wave variation
      const noise = (Math.random() - 0.5) * 10; // Random noise
      
      const riskScore = Math.max(0, Math.min(100, baseRisk + variation + noise));
      
      areaHistory.push({
        terminalArea: {
          id: area.id,
          name: area.name,
          icaoCode: area.id,
          latitude: 0,
          longitude: 0,
          radius: 1000,
        },
        riskScore,
        timestamp,
        trend: 'stable',
        trendValue: 0,
      });
    }
    
    history.set(area.id, areaHistory);
  });

  return history;
};

export const initializeDemoData = () => {
  // This can be called to populate the store with demo data
  const { useAppStore } = require('../store/useAppStore');
  const store = useAppStore.getState();
  
  // Generate demo risk history
  const demoHistory = generateDemoRiskHistory();
  store.riskHistory = demoHistory;
  
  // Generate current risk scores from the latest history entries
  const currentRisks: TerminalAreaRisk[] = [];
  demoHistory.forEach((history) => {
    const latest = history[history.length - 1];
    if (latest) {
      currentRisks.push(latest);
    }
  });
  
  store.setRiskScores(currentRisks);
};