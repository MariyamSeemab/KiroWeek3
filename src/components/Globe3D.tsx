/**
 * Globe3D - True 3D globe using Three.js
 */

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';

interface Globe3DProps {
  width?: number;
  height?: number;
}

export const Globe3D: React.FC<Globe3DProps> = ({ 
  width = 800, 
  height = 600 
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const globeRef = useRef<THREE.Mesh>();
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const frameRef = useRef<number>();
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { aircraft, ui, terminalAreas } = useAppStore();

  useEffect(() => {
    if (!mountRef.current) return;

    try {
      // Scene setup
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000011);
      sceneRef.current = scene;

      // Camera setup
      const camera = new THREE.PerspectiveCamera(
        75,
        width / height,
        0.1,
        1000
      );
      camera.position.z = 3;
      cameraRef.current = camera;

      // Renderer setup
      const renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        alpha: true 
      });
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;

      mountRef.current.appendChild(renderer.domElement);

      // Create Earth globe
      const geometry = new THREE.SphereGeometry(1, 64, 64);
      
      // Load Earth texture
      const textureLoader = new THREE.TextureLoader();
      
      // Use a free Earth texture from NASA or similar
      const earthTexture = textureLoader.load(
        'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
        () => {
          console.log('Earth texture loaded');
          setIsLoaded(true);
        },
        undefined,
        (error) => {
          console.error('Failed to load Earth texture:', error);
          // Fallback to a simple blue material
          const fallbackMaterial = new THREE.MeshPhongMaterial({ 
            color: 0x4444ff,
            shininess: 100
          });
          if (globeRef.current) {
            globeRef.current.material = fallbackMaterial;
          }
          setIsLoaded(true);
        }
      );

      const material = new THREE.MeshPhongMaterial({
        map: earthTexture,
        shininess: 100,
        transparent: true,
        opacity: 0.9
      });

      const globe = new THREE.Mesh(geometry, material);
      globe.castShadow = true;
      globe.receiveShadow = true;
      scene.add(globe);
      globeRef.current = globe;

      // Add atmosphere glow
      const atmosphereGeometry = new THREE.SphereGeometry(1.05, 64, 64);
      const atmosphereMaterial = new THREE.MeshBasicMaterial({
        color: 0x4488ff,
        transparent: true,
        opacity: 0.1,
        side: THREE.BackSide
      });
      const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
      scene.add(atmosphere);

      // Lighting
      const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
      directionalLight.position.set(5, 3, 5);
      directionalLight.castShadow = true;
      directionalLight.shadow.mapSize.width = 2048;
      directionalLight.shadow.mapSize.height = 2048;
      scene.add(directionalLight);

      // Stars background
      const starsGeometry = new THREE.BufferGeometry();
      const starsCount = 10000;
      const positions = new Float32Array(starsCount * 3);

      for (let i = 0; i < starsCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 2000;
      }

      starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const starsMaterial = new THREE.PointsMaterial({ 
        color: 0xffffff, 
        size: 2,
        transparent: true,
        opacity: 0.8
      });
      const stars = new THREE.Points(starsGeometry, starsMaterial);
      scene.add(stars);

      // Mouse controls
      let mouseX = 0;
      let mouseY = 0;
      let targetRotationX = 0;
      let targetRotationY = 0;

      const handleMouseMove = (event: MouseEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        
        targetRotationX = mouseY * 0.5;
        targetRotationY = mouseX * 0.5;
      };

      renderer.domElement.addEventListener('mousemove', handleMouseMove);

      // Animation loop
      const animate = () => {
        frameRef.current = requestAnimationFrame(animate);

        if (globe) {
          // Auto-rotate the globe
          globe.rotation.y += 0.005;
          
          // Smooth mouse interaction
          globe.rotation.x += (targetRotationX - globe.rotation.x) * 0.05;
          globe.rotation.z += (targetRotationY - globe.rotation.z) * 0.05;
        }

        // Rotate stars slowly
        if (stars) {
          stars.rotation.x += 0.0001;
          stars.rotation.y += 0.0002;
        }

        renderer.render(scene, camera);
      };

      animate();

      // Cleanup function
      return () => {
        if (frameRef.current) {
          cancelAnimationFrame(frameRef.current);
        }
        
        renderer.domElement.removeEventListener('mousemove', handleMouseMove);
        
        if (mountRef.current && renderer.domElement) {
          mountRef.current.removeChild(renderer.domElement);
        }
        
        renderer.dispose();
        geometry.dispose();
        material.dispose();
      };

    } catch (error) {
      console.error('Failed to initialize 3D globe:', error);
      setError('Failed to initialize 3D globe. WebGL may not be supported.');
    }
  }, [width, height]);

  // Add aircraft markers to globe
  useEffect(() => {
    if (!sceneRef.current || !globeRef.current || !isLoaded) return;

    // Remove existing aircraft markers
    const existingMarkers = sceneRef.current.children.filter(
      child => (child as any).isAircraftMarker
    );
    existingMarkers.forEach(marker => {
      sceneRef.current!.remove(marker);
    });

    // Add new aircraft markers
    aircraft.forEach(ac => {
      // Convert lat/lon to 3D coordinates on sphere
      const phi = (90 - ac.latitude) * (Math.PI / 180);
      const theta = (ac.longitude + 180) * (Math.PI / 180);
      
      const x = -(1.02 * Math.sin(phi) * Math.cos(theta));
      const z = (1.02 * Math.sin(phi) * Math.sin(theta));
      const y = (1.02 * Math.cos(phi));

      // Create aircraft marker
      const markerGeometry = new THREE.SphereGeometry(0.01, 8, 8);
      const markerMaterial = new THREE.MeshBasicMaterial({ 
        color: 0x00d4ff,
        transparent: true,
        opacity: 0.9
      });
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      
      marker.position.set(x, y, z);
      (marker as any).isAircraftMarker = true;
      (marker as any).aircraftData = ac;
      
      sceneRef.current!.add(marker);

      // Add aircraft trail/glow
      const glowGeometry = new THREE.SphereGeometry(0.02, 8, 8);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0x00d4ff,
        transparent: true,
        opacity: 0.3
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.position.copy(marker.position);
      (glow as any).isAircraftMarker = true;
      
      sceneRef.current!.add(glow);
    });
  }, [aircraft, isLoaded]);

  // Add terminal area markers
  useEffect(() => {
    if (!sceneRef.current || !globeRef.current || !isLoaded) return;

    // Remove existing terminal markers
    const existingTerminals = sceneRef.current.children.filter(
      child => (child as any).isTerminalMarker
    );
    existingTerminals.forEach(marker => {
      sceneRef.current!.remove(marker);
    });

    // Add new terminal markers
    terminalAreas.forEach(terminal => {
      // Convert lat/lon to 3D coordinates
      const phi = (90 - terminal.latitude) * (Math.PI / 180);
      const theta = (terminal.longitude + 180) * (Math.PI / 180);
      
      const x = -(1.01 * Math.sin(phi) * Math.cos(theta));
      const z = (1.01 * Math.sin(phi) * Math.sin(theta));
      const y = (1.01 * Math.cos(phi));

      // Create terminal marker
      const markerGeometry = new THREE.ConeGeometry(0.015, 0.03, 8);
      const markerMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xff6b35,
        transparent: true,
        opacity: 0.8
      });
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      
      marker.position.set(x, y, z);
      marker.lookAt(0, 0, 0); // Point towards center of Earth
      (marker as any).isTerminalMarker = true;
      (marker as any).terminalData = terminal;
      
      sceneRef.current!.add(marker);
    });
  }, [terminalAreas, isLoaded]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-red-900/20 border border-red-500 rounded-lg">
        <div className="text-center text-red-400">
          <div className="text-lg mb-2">⚠️ 3D Globe Error</div>
          <div className="text-sm">{error}</div>
          <div className="text-xs mt-2 opacity-70">
            Your browser may not support WebGL
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mountRef} 
        className="w-full h-full rounded-lg overflow-hidden"
        style={{ width, height }}
      />
      
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-navy-dark/80 rounded-lg">
          <div className="text-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue mx-auto mb-4"></div>
            <div className="text-lg font-semibold mb-2">Loading 3D Globe...</div>
            <div className="text-sm opacity-70">Initializing WebGL renderer</div>
          </div>
        </div>
      )}

      {isLoaded && (
        <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-2 rounded-lg text-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
            3D Globe Active
          </div>
          <div className="text-xs opacity-70 mt-1">
            Mouse to rotate • {aircraft.length} aircraft • {terminalAreas.length} terminals
          </div>
        </div>
      )}
    </div>
  );
};