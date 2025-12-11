/**
 * SearchBar - Search for airports, coordinates, and locations
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

interface SearchResult {
  id: string;
  type: 'airport' | 'coordinate' | 'city';
  title: string;
  subtitle: string;
  coordinates: [number, number];
  icon: string;
}

export const SearchBar: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { terminalAreas, setUserLocation } = useAppStore();

  // Search function
  const performSearch = (searchQuery: string): SearchResult[] => {
    if (!searchQuery.trim()) return [];

    const results: SearchResult[] = [];
    const query = searchQuery.toLowerCase();

    // Search airports
    terminalAreas.forEach(airport => {
      const nameMatch = airport.name.toLowerCase().includes(query);
      const icaoMatch = airport.icaoCode.toLowerCase().includes(query);
      
      if (nameMatch || icaoMatch) {
        results.push({
          id: airport.id,
          type: 'airport',
          title: airport.name,
          subtitle: `${airport.icaoCode} • ${airport.latitude.toFixed(4)}, ${airport.longitude.toFixed(4)}`,
          coordinates: [airport.latitude, airport.longitude],
          icon: '✈️'
        });
      }
    });

    // Search coordinates (format: lat,lon or lat lon)
    const coordRegex = /^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/;
    const coordMatch = query.match(coordRegex);
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lon = parseFloat(coordMatch[2]);
      
      if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
        results.push({
          id: `coord-${lat}-${lon}`,
          type: 'coordinate',
          title: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
          subtitle: 'Coordinates',
          coordinates: [lat, lon],
          icon: '📍'
        });
      }
    }

    // Search major cities (simplified list)
    const cities = [
      { name: 'New York', coords: [40.7128, -74.0060] as [number, number] },
      { name: 'Los Angeles', coords: [34.0522, -118.2437] as [number, number] },
      { name: 'Chicago', coords: [41.8781, -87.6298] as [number, number] },
      { name: 'London', coords: [51.5074, -0.1278] as [number, number] },
      { name: 'Paris', coords: [48.8566, 2.3522] as [number, number] },
      { name: 'Tokyo', coords: [35.6762, 139.6503] as [number, number] },
      { name: 'Sydney', coords: [-33.8688, 151.2093] as [number, number] },
      { name: 'Dubai', coords: [25.2048, 55.2708] as [number, number] },
    ];

    cities.forEach(city => {
      if (city.name.toLowerCase().includes(query)) {
        results.push({
          id: `city-${city.name}`,
          type: 'city',
          title: city.name,
          subtitle: `${city.coords[0].toFixed(4)}, ${city.coords[1].toFixed(4)}`,
          coordinates: city.coords,
          icon: '🏙️'
        });
      }
    });

    return results.slice(0, 8); // Limit to 8 results
  };

  // Handle search input
  useEffect(() => {
    const results = performSearch(query);
    setResults(results);
    setSelectedIndex(-1);
  }, [query, terminalAreas]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          selectResult(results[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  // Select a search result
  const selectResult = (result: SearchResult) => {
    setUserLocation(result.coordinates);
    setQuery(result.title);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={searchRef} className="relative w-full max-w-md">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search airports, coordinates, cities..."
          className="w-full px-4 py-2 pl-10 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent"
        />
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
          🔍
        </div>
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            ✕
          </button>
        )}
      </div>

      {/* Search Results */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          {results.map((result, index) => (
            <button
              key={result.id}
              onClick={() => selectResult(result)}
              className={`w-full px-4 py-3 text-left hover:bg-navy-light dark:hover:bg-gray-700 transition-colors border-b border-gray-600 last:border-b-0 ${
                index === selectedIndex ? 'bg-navy-light dark:bg-gray-700' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{result.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium truncate">
                    {result.title}
                  </div>
                  <div className="text-gray-400 text-sm truncate">
                    {result.subtitle}
                  </div>
                </div>
                <div className="text-xs text-gray-500 uppercase">
                  {result.type}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No Results */}
      {isOpen && query && results.length === 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 p-4 text-center text-gray-400">
          No results found for "{query}"
          <div className="text-xs mt-1">
            Try searching for airport codes, coordinates (lat,lon), or city names
          </div>
        </div>
      )}
    </div>
  );
};