/**
 * AircraftInfoModal - Displays detailed aircraft information
 */

import { useEffect } from 'react';
import type { Aircraft } from '../types/aircraft';

interface AircraftInfoModalProps {
  aircraft: Aircraft | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AircraftInfoModal({ aircraft, isOpen, onClose }: AircraftInfoModalProps) {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen || !aircraft) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="bg-navy-medium border-2 border-accent-blue rounded-lg shadow-2xl p-6 max-w-md w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 id="modal-title" className="text-2xl font-bold text-accent-blue">
            ✈️ Aircraft Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-accent-blue rounded p-1"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3">
          <InfoRow label="ID" value={aircraft.id} />
          <InfoRow label="Callsign" value={aircraft.callsign} />
          <InfoRow label="Latitude" value={`${aircraft.latitude.toFixed(4)}°`} />
          <InfoRow label="Longitude" value={`${aircraft.longitude.toFixed(4)}°`} />
          <InfoRow label="Altitude" value={`${aircraft.altitude.toLocaleString()} ft`} />
          <InfoRow label="Velocity" value={`${aircraft.velocity} knots`} />
          <InfoRow label="Heading" value={`${aircraft.heading}°`} />
          <InfoRow
            label="Last Update"
            value={new Date(aircraft.timestamp).toLocaleTimeString()}
          />
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-accent-blue text-navy-dark font-semibold rounded hover:bg-accent-cyan transition-colors focus:outline-none focus:ring-2 focus:ring-accent-blue focus:ring-offset-2 focus:ring-offset-navy-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-navy-light">
      <span className="text-gray-400 font-medium">{label}:</span>
      <span className="text-white font-mono">{value}</span>
    </div>
  );
}
