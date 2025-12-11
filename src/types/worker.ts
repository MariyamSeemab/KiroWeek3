/**
 * Web Worker message types for risk calculation
 */

import type { Aircraft } from './aircraft';
import type { AvianFeatureCollection } from './avian';
import type { TerminalArea, TerminalAreaRisk } from './terminal';

// Messages sent TO the worker
export type WorkerMessage =
  | {
      type: 'INIT';
      avianData: AvianFeatureCollection;
    }
  | {
      type: 'CALCULATE_RISK';
      aircraft: Aircraft[];
      terminalAreas: TerminalArea[];
    }
  | {
      type: 'UPDATE_TEMPORAL';
      timestamp: number;
    };

// Messages received FROM the worker
export type WorkerResponse =
  | {
      type: 'INIT_COMPLETE';
    }
  | {
      type: 'RISK_RESULTS';
      risks: TerminalAreaRisk[];
    }
  | {
      type: 'ERROR';
      error: string;
    };
