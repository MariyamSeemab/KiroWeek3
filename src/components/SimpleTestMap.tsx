/**
 * SimpleTestMap - Basic map test without external dependencies
 */

import React, { useRef, useEffect, useState } from 'react';

export const SimpleTestMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (containerRef.current) {
      setIsVisible(true);
      console.log('Simple test map container is ready');
    }
  }, []);

  return (
    <div className="w-full h-full bg-gray-800 relative">
      <div
        ref={containerRef}
        className="w-full h-full bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center"
      >
        <div className="text-center text-white">
          <div className="text-2xl mb-4">🗺️</div>
          <div className="text-lg font-bold mb-2">Simple Test Map</div>
          <div className="text-sm opacity-80">
            Container Status: {isVisible ? '✅ Ready' : '⏳ Loading'}
          </div>
          <div className="text-xs mt-2 opacity-60">
            This is a fallback test map to verify container rendering
          </div>
        </div>
      </div>
      
      {/* Test markers */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
      </div>
      
      <div className="absolute top-1/3 left-1/3 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
      </div>
      
      <div className="absolute top-2/3 left-2/3 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
      </div>
    </div>
  );
};