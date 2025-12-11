/**
 * SystemHealth - Check and fix common system issues
 */

import { useAppStore } from '../store/useAppStore';
import { ErrorHandler } from './errorHandler';

export class SystemHealth {
  static async performHealthCheck(): Promise<void> {
    console.log('🔍 Performing system health check...');
    
    const store = useAppStore.getState();
    const issues: string[] = [];
    
    // Check data integrity
    if (!store.avianData || store.avianData.features.length === 0) {
      issues.push('Missing avian data');
      await this.fixAvianData();
    }
    
    if (store.terminalAreas.length === 0) {
      issues.push('Missing terminal areas');
      await this.fixTerminalAreas();
    }
    
    if (store.aircraft.length === 0) {
      issues.push('No aircraft data');
      await this.fixAircraftData();
    }
    
    // Check services
    if (store.riskScores.length === 0 && store.aircraft.length > 0 && store.terminalAreas.length > 0) {
      issues.push('Risk calculation not working');
      await this.fixRiskCalculation();
    }
    
    // Check location services
    if (!store.ui.userLocation) {
      issues.push('No user location');
      await this.fixLocationServices();
    }
    
    if (issues.length === 0) {
      console.log('✅ System health check passed');
      store.addError('System health check: All systems operational', 'info');
    } else {
      console.log('⚠️ System health issues found and fixed:', issues);
      store.addError(`Fixed ${issues.length} system issues`, 'info');
    }
  }
  
  private static async fixAvianData(): Promise<void> {
    try {
      console.log('🔧 Fixing avian data...');
      
      // Try to load from file first
      try {
        const response = await fetch('/data/avian-migration.geojson');
        if (response.ok) {
          const data = await response.json();
          useAppStore.getState().setAvianData(data);
          return;
        }
      } catch (error) {
        console.warn('Failed to load avian data from file:', error);
      }
      
      // Generate fallback data
      const { generateLocationAvianData } = await import('./locationAvianData');
      const userLocation = useAppStore.getState().ui.userLocation || [40.7128, -74.0060];
      const fallbackData = generateLocationAvianData(userLocation[0], userLocation[1]);
      useAppStore.getState().setAvianData(fallbackData);
      
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'AVIAN_DATA_FIX');
    }
  }
  
  private static async fixTerminalAreas(): Promise<void> {
    try {
      console.log('🔧 Fixing terminal areas...');
      
      // Try to load from file first
      try {
        const response = await fetch('/data/airports-comprehensive.json');
        if (response.ok) {
          const data = await response.json();
          useAppStore.getState().setTerminalAreas(data);
          return;
        }
      } catch (error) {
        console.warn('Failed to load airports from file:', error);
      }
      
      // Generate fallback data
      const { getRegionalAirports } = await import('./locationAirports');
      const userLocation = useAppStore.getState().ui.userLocation || [40.7128, -74.0060];
      const fallbackAirports = getRegionalAirports(userLocation[0], userLocation[1]);
      useAppStore.getState().setTerminalAreas(fallbackAirports);
      
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'TERMINAL_AREAS_FIX');
    }
  }
  
  private static async fixAircraftData(): Promise<void> {
    try {
      console.log('🔧 Fixing aircraft data...');
      
      const { aircraftSimulator } = await import('./aircraftSimulator');
      const userLocation = useAppStore.getState().ui.userLocation || [40.7128, -74.0060];
      
      aircraftSimulator.setUserLocation(userLocation[0], userLocation[1]);
      aircraftSimulator.start((aircraft) => {
        useAppStore.getState().setAircraft(aircraft);
      });
      
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'AIRCRAFT_DATA_FIX');
    }
  }
  
  private static async fixRiskCalculation(): Promise<void> {
    try {
      console.log('🔧 Fixing risk calculation...');
      
      // Force reinitialize risk calculation
      const { riskCalculationService } = await import('../services/RiskCalculationService');
      const store = useAppStore.getState();
      
      if (store.avianData) {
        await riskCalculationService.initializeWithData(store.avianData);
        
        if (store.aircraft.length > 0 && store.terminalAreas.length > 0) {
          riskCalculationService.calculateRisks(store.aircraft, store.terminalAreas);
        }
      }
      
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'RISK_CALCULATION_FIX');
    }
  }
  
  private static async fixLocationServices(): Promise<void> {
    try {
      console.log('🔧 Fixing location services...');
      
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            useAppStore.getState().setUserLocation([latitude, longitude]);
          },
          (error) => {
            console.warn('Geolocation failed:', error);
            // Use default NYC location
            useAppStore.getState().setUserLocation([40.7128, -74.0060]);
          },
          { timeout: 5000 }
        );
      } else {
        // Use default location
        useAppStore.getState().setUserLocation([40.7128, -74.0060]);
      }
      
    } catch (error) {
      ErrorHandler.handleError(error as Error, 'LOCATION_SERVICES_FIX');
    }
  }
}

// Auto-run health check on module load
setTimeout(() => {
  SystemHealth.performHealthCheck();
}, 2000);