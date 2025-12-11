/**
 * Animation Controls - Time-lapse and playback controls
 */

import React, { useState, useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore';

interface AnimationState {
  isPlaying: boolean;
  speed: number; // 1x, 2x, 4x, 8x
  currentTime: number; // Unix timestamp
  startTime: number;
  endTime: number;
  loop: boolean;
}

export const AnimationControls: React.FC = () => {
  const [animation, setAnimation] = useState<AnimationState>({
    isPlaying: false,
    speed: 1,
    currentTime: Date.now(),
    startTime: Date.now() - 24 * 60 * 60 * 1000, // 24 hours ago
    endTime: Date.now(),
    loop: false,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { setTemporalTimestamp } = useAppStore();

  // Animation loop
  useEffect(() => {
    if (animation.isPlaying) {
      intervalRef.current = setInterval(() => {
        setAnimation(prev => {
          const timeStep = 60 * 1000 * prev.speed; // 1 minute per step * speed
          let newTime = prev.currentTime + timeStep;

          // Check if we've reached the end
          if (newTime >= prev.endTime) {
            if (prev.loop) {
              newTime = prev.startTime;
            } else {
              // Stop animation
              return { ...prev, isPlaying: false, currentTime: prev.endTime };
            }
          }

          return { ...prev, currentTime: newTime };
        });
      }, 100); // Update every 100ms for smooth animation
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [animation.isPlaying, animation.speed]);

  // Update temporal timestamp when current time changes
  useEffect(() => {
    setTemporalTimestamp(animation.currentTime);
  }, [animation.currentTime, setTemporalTimestamp]);

  // Play/Pause
  const togglePlayback = () => {
    setAnimation(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  // Stop and reset
  const stopAnimation = () => {
    setAnimation(prev => ({
      ...prev,
      isPlaying: false,
      currentTime: prev.startTime,
    }));
  };

  // Change speed
  const changeSpeed = (newSpeed: number) => {
    setAnimation(prev => ({ ...prev, speed: newSpeed }));
  };

  // Seek to specific time
  const seekToTime = (timestamp: number) => {
    setAnimation(prev => ({ ...prev, currentTime: timestamp }));
  };

  // Set time range
  const setTimeRange = (start: number, end: number) => {
    setAnimation(prev => ({
      ...prev,
      startTime: start,
      endTime: end,
      currentTime: Math.max(start, Math.min(end, prev.currentTime)),
    }));
  };

  // Toggle loop
  const toggleLoop = () => {
    setAnimation(prev => ({ ...prev, loop: !prev.loop }));
  };

  // Go to live mode
  const goLive = () => {
    const now = Date.now();
    setAnimation(prev => ({
      ...prev,
      isPlaying: false,
      currentTime: now,
      endTime: now,
    }));
    setTemporalTimestamp(null); // null = live mode
  };

  // Quick time presets
  const setTimePreset = (hours: number) => {
    const now = Date.now();
    const start = now - (hours * 60 * 60 * 1000);
    setTimeRange(start, now);
    setAnimation(prev => ({ ...prev, currentTime: start }));
  };

  // Format time for display
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  // Calculate progress percentage
  const progress = ((animation.currentTime - animation.startTime) / (animation.endTime - animation.startTime)) * 100;

  return (
    <div className="bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white font-bold flex items-center gap-2">
          <span>🎬</span>
          Time Controls
        </h3>
        <button
          onClick={goLive}
          className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors"
          title="Go to live mode"
        >
          🔴 LIVE
        </button>
      </div>

      {/* Time Display */}
      <div className="mb-3">
        <div className="text-sm text-gray-300 mb-1">
          Current Time: {formatTime(animation.currentTime)}
        </div>
        <div className="text-xs text-gray-400">
          Range: {formatTime(animation.startTime)} → {formatTime(animation.endTime)}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="relative bg-gray-700 rounded-full h-2 mb-2">
          <div
            className="absolute top-0 left-0 h-full bg-accent-blue rounded-full transition-all duration-100"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
          <input
            type="range"
            min={animation.startTime}
            max={animation.endTime}
            value={animation.currentTime}
            onChange={(e) => seekToTime(parseInt(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={stopAnimation}
          className="p-2 bg-gray-600 hover:bg-gray-500 text-white rounded transition-colors"
          title="Stop and reset"
        >
          ⏹️
        </button>
        <button
          onClick={togglePlayback}
          className="p-2 bg-accent-blue hover:bg-blue-600 text-white rounded transition-colors"
          title={animation.isPlaying ? 'Pause' : 'Play'}
        >
          {animation.isPlaying ? '⏸️' : '▶️'}
        </button>
        <button
          onClick={toggleLoop}
          className={`p-2 text-white rounded transition-colors ${
            animation.loop ? 'bg-accent-green' : 'bg-gray-600 hover:bg-gray-500'
          }`}
          title="Toggle loop"
        >
          🔄
        </button>
      </div>

      {/* Speed Controls */}
      <div className="mb-3">
        <div className="text-xs text-gray-400 mb-2">Playback Speed</div>
        <div className="flex gap-1">
          {[0.5, 1, 2, 4, 8].map(speed => (
            <button
              key={speed}
              onClick={() => changeSpeed(speed)}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                animation.speed === speed
                  ? 'bg-accent-blue text-white'
                  : 'bg-gray-600 hover:bg-gray-500 text-gray-300'
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>

      {/* Time Range Presets */}
      <div className="mb-3">
        <div className="text-xs text-gray-400 mb-2">Quick Ranges</div>
        <div className="grid grid-cols-2 gap-1">
          {[
            { label: '1 Hour', hours: 1 },
            { label: '6 Hours', hours: 6 },
            { label: '12 Hours', hours: 12 },
            { label: '24 Hours', hours: 24 },
          ].map(preset => (
            <button
              key={preset.hours}
              onClick={() => setTimePreset(preset.hours)}
              className="px-2 py-1 text-xs bg-gray-600 hover:bg-gray-500 text-gray-300 rounded transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Time Range */}
      <div className="border-t border-gray-600 pt-3">
        <div className="text-xs text-gray-400 mb-2">Custom Range</div>
        <div className="space-y-2">
          <input
            type="datetime-local"
            value={new Date(animation.startTime).toISOString().slice(0, 16)}
            onChange={(e) => {
              const newStart = new Date(e.target.value).getTime();
              setTimeRange(newStart, animation.endTime);
            }}
            className="w-full px-2 py-1 text-xs bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-accent-blue"
          />
          <input
            type="datetime-local"
            value={new Date(animation.endTime).toISOString().slice(0, 16)}
            onChange={(e) => {
              const newEnd = new Date(e.target.value).getTime();
              setTimeRange(animation.startTime, newEnd);
            }}
            className="w-full px-2 py-1 text-xs bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-1 focus:ring-accent-blue"
          />
        </div>
      </div>

      {/* Status Indicators */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-600">
        <div className="flex items-center gap-2 text-xs">
          {animation.isPlaying && (
            <span className="flex items-center gap-1 text-green-400">
              <span className="animate-pulse">●</span>
              Playing
            </span>
          )}
          {animation.loop && (
            <span className="text-blue-400">🔄 Loop</span>
          )}
        </div>
        <div className="text-xs text-gray-400">
          {animation.speed}x speed
        </div>
      </div>
    </div>
  );
};