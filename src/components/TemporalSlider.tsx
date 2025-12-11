/**
 * TemporalSlider - Timeline control for phenology-based predictions
 */

import { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function TemporalSlider() {
  const { avianData, ui, setTemporalTimestamp } = useAppStore();
  const [sliderValue, setSliderValue] = useState(0);
  const [dateRange, setDateRange] = useState<{ min: Date; max: Date } | null>(null);

  // Calculate date range from avian data
  useEffect(() => {
    if (!avianData) return;

    let earliest: Date | null = null;
    let latest: Date | null = null;

    for (const feature of avianData.features) {
      const { phenology } = feature.properties;
      const startDate = new Date(phenology.startDate);
      const endDate = new Date(phenology.endDate);

      if (!earliest || startDate < earliest) {
        earliest = startDate;
      }
      if (!latest || endDate > latest) {
        latest = endDate;
      }
    }

    if (earliest && latest) {
      setDateRange({ min: earliest, max: latest });
      // Initialize to current time if within range, otherwise to start
      const now = new Date();
      if (now >= earliest && now <= latest) {
        const progress = (now.getTime() - earliest.getTime()) / (latest.getTime() - earliest.getTime());
        setSliderValue(progress * 100);
      } else {
        setSliderValue(0);
      }
    }
  }, [avianData]);

  const handleSliderChange = (value: number) => {
    setSliderValue(value);
    
    if (dateRange) {
      const progress = value / 100;
      const timestamp = dateRange.min.getTime() + 
        progress * (dateRange.max.getTime() - dateRange.min.getTime());
      setTemporalTimestamp(timestamp);
    }
  };

  const handleLiveMode = () => {
    setTemporalTimestamp(null);
    // Reset slider to current time position
    if (dateRange) {
      const now = new Date();
      if (now >= dateRange.min && now <= dateRange.max) {
        const progress = (now.getTime() - dateRange.min.getTime()) / 
          (dateRange.max.getTime() - dateRange.min.getTime());
        setSliderValue(progress * 100);
      }
    }
  };

  const getCurrentDate = () => {
    if (!dateRange) return new Date();
    
    const progress = sliderValue / 100;
    return new Date(
      dateRange.min.getTime() + 
      progress * (dateRange.max.getTime() - dateRange.min.getTime())
    );
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (!dateRange) {
    return (
      <div className="p-4 border-t border-navy-light">
        <h2 className="text-lg font-bold text-white mb-2">Timeline</h2>
        <p className="text-sm text-gray-500">Loading migration data...</p>
      </div>
    );
  }

  const isLiveMode = ui.temporalTimestamp === null;
  const currentDate = getCurrentDate();

  return (
    <div className="p-4 border-t border-navy-light">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-white">Timeline</h2>
        <button
          onClick={handleLiveMode}
          className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
            isLiveMode
              ? 'bg-accent-green text-navy-dark'
              : 'bg-navy-light text-gray-400 hover:bg-accent-green hover:text-navy-dark'
          }`}
        >
          {isLiveMode ? '🔴 LIVE' : '📅 LIVE'}
        </button>
      </div>

      {/* Current Date Display */}
      <div className="mb-3 text-center">
        <div className="text-accent-blue font-semibold">
          {formatDate(currentDate)}
        </div>
        <div className="text-xs text-gray-400">
          {isLiveMode ? 'Live Mode' : 'Historical View'}
        </div>
      </div>

      {/* Slider */}
      <div className="mb-3">
        <input
          type="range"
          min="0"
          max="100"
          value={sliderValue}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          className="w-full h-2 bg-navy-light rounded-lg appearance-none cursor-pointer slider"
          disabled={isLiveMode}
        />
      </div>

      {/* Date Range Labels */}
      <div className="flex justify-between text-xs text-gray-500">
        <span>{formatDate(dateRange.min)}</span>
        <span>{formatDate(dateRange.max)}</span>
      </div>

      {/* Migration Phase Indicator */}
      <div className="mt-3 text-center">
        <div className="text-xs text-gray-400">
          Migration Phase: <span className="text-accent-yellow font-semibold">
            {getMigrationPhase(currentDate, dateRange)}
          </span>
        </div>
      </div>
    </div>
  );
}

function getMigrationPhase(currentDate: Date, dateRange: { min: Date; max: Date }): string {
  const totalDuration = dateRange.max.getTime() - dateRange.min.getTime();
  const elapsed = currentDate.getTime() - dateRange.min.getTime();
  const progress = elapsed / totalDuration;

  if (progress < 0.33) return 'Early Migration';
  if (progress < 0.66) return 'Peak Migration';
  return 'Late Migration';
}