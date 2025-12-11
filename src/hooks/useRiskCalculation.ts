/**
 * useRiskCalculation - Hook for managing risk calculation integration
 */

import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';
import { riskCalculationService } from '../services/RiskCalculationService';

export function useRiskCalculation() {
  const {
    aircraft,
    avianData,
    terminalAreas,
    ui,
    setRiskScores,
    addError,
  } = useAppStore();

  const isInitialized = useRef(false);
  const lastCalculationTime = useRef(0);

  // Initialize worker when avian data is available
  useEffect(() => {
    if (!avianData || isInitialized.current) return;

    const initializeWorker = async () => {
      try {
        console.log('Initializing risk calculation service...');
        
        // Set up callbacks before initialization
        riskCalculationService.setOnRiskResults((risks) => {
          console.log('Received risk results:', risks.length);
          if (risks.length > 0) {
            setRiskScores(risks);
          }
        });

        riskCalculationService.setOnError((error) => {
          console.error('Risk calculation service error:', error);
          addError(`Risk calculation: ${error}`, 'warning');
          // Don't mark as failed - allow retries
        });

        await riskCalculationService.initializeWithData(avianData);
        isInitialized.current = true;
        console.log('Risk calculation service initialized successfully');

      } catch (error) {
        console.error('Failed to initialize risk calculation:', error);
        addError('Risk calculation engine unavailable - using fallback mode', 'info');
        
        // The service will handle fallback mode internally
        isInitialized.current = true; // Allow the app to continue
      }
    };

    initializeWorker();

    // Cleanup on unmount
    return () => {
      if (isInitialized.current) {
        riskCalculationService.terminate();
        isInitialized.current = false;
      }
    };
  }, [avianData, setRiskScores, addError]);

  // Update temporal position when slider changes
  useEffect(() => {
    if (!isInitialized.current || ui.temporalTimestamp === null) return;

    riskCalculationService.updateTemporal(ui.temporalTimestamp);
  }, [ui.temporalTimestamp]);

  // Calculate risks when aircraft or terminal areas change
  useEffect(() => {
    if (
      !isInitialized.current ||
      aircraft.length === 0 ||
      terminalAreas.length === 0
    ) {
      return;
    }

    // Throttle calculations to avoid overwhelming the worker
    const now = Date.now();
    if (now - lastCalculationTime.current < 1000) {
      return;
    }

    lastCalculationTime.current = now;
    riskCalculationService.calculateRisks(aircraft, terminalAreas);
  }, [aircraft, terminalAreas]);

  return {
    isInitialized: isInitialized.current,
  };
}