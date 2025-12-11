/**
 * ErrorHandler - Centralized error handling and recovery
 */

import { useAppStore } from '../store/useAppStore';

export class ErrorHandler {
  static handleError(error: Error, context: string): void {
    console.error(`[${context}] Error:`, error);
    
    const store = useAppStore.getState();
    
    // Add user-friendly error message
    let userMessage = 'An error occurred';
    
    switch (context) {
      case 'DATA_LOADING':
        userMessage = 'Failed to load data. Retrying...';
        break;
      case 'RISK_CALCULATION':
        userMessage = 'Risk calculation unavailable. Using fallback mode.';
        break;
      case 'LOCATION_SERVICES':
        userMessage = 'Location services unavailable. Using default location.';
        break;
      case 'MAP_RENDERING':
        userMessage = 'Map rendering issue. Refreshing...';
        break;
      default:
        userMessage = `${context}: ${error.message}`;
    }
    
    store.addError(userMessage, 'warning');
  }

  static async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        console.log(`Retry ${i + 1}/${maxRetries} failed:`, error);
        
        if (i < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
        }
      }
    }
    
    throw lastError!;
  }

  static validateData(data: any, expectedFields: string[]): boolean {
    if (!data || typeof data !== 'object') {
      return false;
    }
    
    return expectedFields.every(field => {
      const value = data[field];
      return value !== undefined && value !== null;
    });
  }

  static sanitizeCoordinates(lat: number, lon: number): [number, number] {
    // Ensure coordinates are valid
    const sanitizedLat = Math.max(-90, Math.min(90, lat || 0));
    const sanitizedLon = Math.max(-180, Math.min(180, lon || 0));
    
    return [sanitizedLat, sanitizedLon];
  }
}

// Global error handler for unhandled promises
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  ErrorHandler.handleError(
    new Error(event.reason?.message || 'Unhandled promise rejection'),
    'GLOBAL'
  );
  event.preventDefault();
});

// Global error handler for JavaScript errors
window.addEventListener('error', (event) => {
  console.error('Global JavaScript error:', event.error);
  ErrorHandler.handleError(
    event.error || new Error(event.message),
    'GLOBAL'
  );
});