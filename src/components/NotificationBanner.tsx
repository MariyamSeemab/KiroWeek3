/**
 * NotificationBanner - Displays error, warning, and info messages
 */

import { useEffect } from 'react';

interface NotificationBannerProps {
  message: string;
  type: 'error' | 'warning' | 'info';
  onDismiss: () => void;
  autoHideDelay?: number;
}

export function NotificationBanner({
  message,
  type,
  onDismiss,
  autoHideDelay = 10000,
}: NotificationBannerProps) {
  useEffect(() => {
    if (autoHideDelay > 0) {
      const timer = setTimeout(() => {
        onDismiss();
      }, autoHideDelay);

      return () => clearTimeout(timer);
    }
  }, [autoHideDelay, onDismiss]);

  const bgColor = {
    error: 'bg-accent-red/20 border-accent-red',
    warning: 'bg-accent-yellow/20 border-accent-yellow',
    info: 'bg-accent-blue/20 border-accent-blue',
  }[type];

  const textColor = {
    error: 'text-accent-red',
    warning: 'text-accent-yellow',
    info: 'text-accent-blue',
  }[type];

  const icon = {
    error: '⚠️',
    warning: '⚡',
    info: 'ℹ️',
  }[type];

  return (
    <div
      className={`fixed top-4 left-1/2 transform -translate-x-1/2 z-50 ${bgColor} ${textColor} border-2 rounded-lg px-6 py-3 shadow-lg max-w-2xl w-full mx-4`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">
            {icon}
          </span>
          <p className="text-sm font-medium">{message}</p>
        </div>
        <button
          onClick={onDismiss}
          className="text-white hover:text-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-white rounded"
          aria-label="Dismiss notification"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
