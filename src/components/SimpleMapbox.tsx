/**
 * SimpleMapbox - Minimal Mapbox implementation for debugging
 */

import React, { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

export const SimpleMapbox: React.FC = () => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Initializing...');

  useEffect(() => {
    if (!mapContainer.current) return;

    try {
      setStatus('Setting access token...');
      
      // Use the public Mapbox token
      mapboxgl.accessToken = 'pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw';
      
      setStatus('Creating map instance...');
      
      const map = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [-74.5, 40],
        zoom: 9
      });

      setStatus('Map created, waiting for load...');

      map.on('load', () => {
        setStatus('✅ Map loaded successfully!');
        console.log('Simple Mapbox loaded successfully');
      });

      map.on('error', (e) => {
        setStatus(`❌ Map error: ${e.error?.message || 'Unknown error'}`);
        console.error('Simple Mapbox error:', e);
      });

      return () => {
        map.remove();
      };

    } catch (error) {
      setStatus(`❌ Initialization error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.error('Simple Mapbox initialization error:', error);
    }
  }, []);

  return (
    <div className="w-full h-full relative">
      <div 
        ref={mapContainer} 
        className="w-full h-full"
      />
      <div className="absolute top-4 left-4 bg-black/80 text-white px-3 py-2 rounded text-sm">
        Status: {status}
      </div>
    </div>
  );
};