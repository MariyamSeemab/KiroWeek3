/**
 * RiskCalculationService - Manages Web Worker communication for risk calculations
 */

import type { WorkerMessage, WorkerResponse } from '../types/worker';
import type { Aircraft } from '../types/aircraft';
import type { TerminalArea, TerminalAreaRisk } from '../types/terminal';
import type { AvianFeatureCollection } from '../types/avian';
import { fallbackRiskCalculation } from './FallbackRiskCalculation';

export class RiskCalculationService {
  private worker: Worker | null = null;
  private isInitialized = false;
  private useFallback = false;
  private onRiskResults: ((risks: TerminalAreaRisk[]) => void) | null = null;
  private onError: ((error: string) => void) | null = null;

  /**
   * Initialize the Web Worker
   */
  async initialize(): Promise<void> {
    try {
      // Create worker from the TypeScript file
      // In production, this would be compiled to JS
      this.worker = new Worker(
        new URL('../workers/RiskCalculatorWorker.ts', import.meta.url),
        { type: 'module' }
      );

      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        this.handleWorkerMessage(event.data);
      };

      this.worker.onerror = (error) => {
        console.error('Worker error:', error);
        if (this.onError) {
          this.onError(`Web Worker error: ${error.message || 'Unknown error'}`);
        }
        // Try to reinitialize after error
        this.reinitialize();
      };

      this.worker.onmessageerror = (error) => {
        console.error('Worker message error:', error);
        if (this.onError) {
          this.onError('Web Worker message error - data serialization failed');
        }
      };

      console.log('Risk calculation worker initialized');
    } catch (error) {
      console.error('Failed to initialize worker:', error);
      
      // Fallback: try without module type for compatibility
      try {
        console.log('Trying fallback worker initialization...');
        this.worker = new Worker(
          new URL('../workers/RiskCalculatorWorker.ts', import.meta.url)
        );
        
        this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
          this.handleWorkerMessage(event.data);
        };
        
        this.worker.onerror = (error) => {
          console.error('Fallback worker error:', error);
          if (this.onError) {
            this.onError('Web Worker fallback failed');
          }
        };
        
        console.log('Fallback worker initialized');
      } catch (fallbackError) {
        console.error('Fallback worker also failed:', fallbackError);
        console.log('Switching to synchronous fallback risk calculation');
        this.useFallback = true;
        // Don't throw error, just use fallback
      }
    }
  }

  /**
   * Reinitialize worker after error
   */
  private async reinitialize(): Promise<void> {
    console.log('Attempting to reinitialize worker...');
    this.terminate();
    
    setTimeout(async () => {
      try {
        await this.initialize();
        console.log('Worker successfully reinitialized');
      } catch (error) {
        console.error('Failed to reinitialize worker:', error);
        if (this.onError) {
          this.onError('Failed to recover from worker error');
        }
      }
    }, 1000);
  }

  /**
   * Initialize worker with avian data
   */
  async initializeWithData(avianData: AvianFeatureCollection): Promise<void> {
    if (this.useFallback) {
      // Use synchronous fallback
      fallbackRiskCalculation.initialize(avianData);
      this.isInitialized = true;
      console.log('Risk calculation initialized with fallback mode');
      return Promise.resolve();
    }

    if (!this.worker) {
      await this.initialize();
    }

    if (this.useFallback) {
      // If initialize() switched to fallback
      fallbackRiskCalculation.initialize(avianData);
      this.isInitialized = true;
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log('Worker initialization timeout, switching to fallback');
        this.useFallback = true;
        fallbackRiskCalculation.initialize(avianData);
        this.isInitialized = true;
        resolve();
      }, 5000); // Reduced timeout

      const originalHandler = this.onRiskResults;
      this.onRiskResults = (_risks) => {
        // Restore original handler
        this.onRiskResults = originalHandler;
        clearTimeout(timeout);
        this.isInitialized = true;
        resolve();
      };

      const message: WorkerMessage = {
        type: 'INIT',
        avianData,
      };

      this.worker!.postMessage(message);
    });
  }

  /**
   * Calculate risk scores for terminal areas
   */
  calculateRisks(aircraft: Aircraft[], terminalAreas: TerminalArea[]): void {
    if (!this.isInitialized) {
      console.warn('Risk calculation not initialized');
      return;
    }

    if (this.useFallback) {
      // Use synchronous fallback calculation
      try {
        const risks = fallbackRiskCalculation.calculateRisks(aircraft, terminalAreas);
        if (this.onRiskResults) {
          // Simulate async behavior
          setTimeout(() => {
            this.onRiskResults!(risks);
          }, 100);
        }
      } catch (error) {
        console.error('Fallback risk calculation error:', error);
        if (this.onError) {
          this.onError('Fallback risk calculation failed');
        }
      }
      return;
    }

    if (!this.worker) {
      console.warn('Worker not available, cannot calculate risks');
      return;
    }

    const message: WorkerMessage = {
      type: 'CALCULATE_RISK',
      aircraft,
      terminalAreas,
    };

    this.worker.postMessage(message);
  }

  /**
   * Update temporal position for phenology-based predictions
   */
  updateTemporal(timestamp: number): void {
    if (!this.isInitialized) {
      console.warn('Risk calculation not initialized, cannot update temporal position');
      return;
    }

    if (this.useFallback) {
      // Fallback doesn't need temporal updates for now
      console.log('Temporal update (fallback mode):', new Date(timestamp).toISOString());
      return;
    }

    if (!this.worker) {
      console.warn('Worker not available, cannot update temporal position');
      return;
    }

    const message: WorkerMessage = {
      type: 'UPDATE_TEMPORAL',
      timestamp,
    };

    this.worker.postMessage(message);
  }

  /**
   * Set callback for risk results
   */
  setOnRiskResults(callback: (risks: TerminalAreaRisk[]) => void): void {
    this.onRiskResults = callback;
  }

  /**
   * Set callback for errors
   */
  setOnError(callback: (error: string) => void): void {
    this.onError = callback;
  }

  /**
   * Handle messages from worker
   */
  private handleWorkerMessage(response: WorkerResponse): void {
    switch (response.type) {
      case 'INIT_COMPLETE':
        console.log('Worker initialization complete');
        if (this.onRiskResults) {
          this.onRiskResults([]); // Signal completion with empty results
        }
        break;

      case 'RISK_RESULTS':
        console.log('Received risk results:', response.risks.length, 'areas');
        if (this.onRiskResults) {
          this.onRiskResults(response.risks);
        }
        break;

      case 'ERROR':
        console.error('Worker error:', response.error);
        if (this.onError) {
          this.onError(response.error);
        }
        break;

      default:
        console.warn('Unknown worker response type:', (response as any).type);
    }
  }

  /**
   * Terminate the worker
   */
  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }
}

// Singleton instance
export const riskCalculationService = new RiskCalculationService();