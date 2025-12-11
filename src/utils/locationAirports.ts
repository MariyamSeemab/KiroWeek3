/**
 * Location-based airport database with worldwide coverage
 */

import type { TerminalArea } from '../types/terminal';
import { calculateDistance } from './locationUtils';

// Comprehensive airport database organized by region
const WORLD_AIRPORTS: TerminalArea[] = [
  // North America - USA
  { id: 'KATL', name: 'ATL - Atlanta', icaoCode: 'KATL', latitude: 33.6407, longitude: -84.4277, radius: 30 },
  { id: 'KLAX', name: 'LAX - Los Angeles', icaoCode: 'KLAX', latitude: 33.9416, longitude: -118.4085, radius: 30 },
  { id: 'KORD', name: 'ORD - Chicago', icaoCode: 'KORD', latitude: 41.9742, longitude: -87.9073, radius: 30 },
  { id: 'KDFW', name: 'DFW - Dallas', icaoCode: 'KDFW', latitude: 32.8998, longitude: -97.0403, radius: 30 },
  { id: 'KJFK', name: 'JFK - New York', icaoCode: 'KJFK', latitude: 40.6413, longitude: -73.7781, radius: 30 },
  { id: 'KDEN', name: 'DEN - Denver', icaoCode: 'KDEN', latitude: 39.8617, longitude: -104.6731, radius: 30 },
  { id: 'KSEA', name: 'SEA - Seattle', icaoCode: 'KSEA', latitude: 47.4502, longitude: -122.3088, radius: 30 },
  { id: 'KLAS', name: 'LAS - Las Vegas', icaoCode: 'KLAS', latitude: 36.0840, longitude: -115.1537, radius: 30 },
  { id: 'KMIA', name: 'MIA - Miami', icaoCode: 'KMIA', latitude: 25.7959, longitude: -80.2870, radius: 30 },
  { id: 'KPHX', name: 'PHX - Phoenix', icaoCode: 'KPHX', latitude: 33.4373, longitude: -112.0078, radius: 30 },

  // North America - Canada
  { id: 'CYYZ', name: 'YYZ - Toronto', icaoCode: 'CYYZ', latitude: 43.6777, longitude: -79.6248, radius: 30 },
  { id: 'CYVR', name: 'YVR - Vancouver', icaoCode: 'CYVR', latitude: 49.1967, longitude: -123.1815, radius: 30 },
  { id: 'CYUL', name: 'YUL - Montreal', icaoCode: 'CYUL', latitude: 45.4706, longitude: -73.7408, radius: 30 },

  // Europe - UK
  { id: 'EGLL', name: 'LHR - London Heathrow', icaoCode: 'EGLL', latitude: 51.4700, longitude: -0.4543, radius: 30 },
  { id: 'EGKK', name: 'LGW - London Gatwick', icaoCode: 'EGKK', latitude: 51.1481, longitude: -0.1903, radius: 30 },
  { id: 'EGCC', name: 'MAN - Manchester', icaoCode: 'EGCC', latitude: 53.3537, longitude: -2.2750, radius: 30 },

  // Europe - Germany
  { id: 'EDDF', name: 'FRA - Frankfurt', icaoCode: 'EDDF', latitude: 50.0379, longitude: 8.5622, radius: 30 },
  { id: 'EDDM', name: 'MUC - Munich', icaoCode: 'EDDM', latitude: 48.3537, longitude: 11.7750, radius: 30 },
  { id: 'EDDB', name: 'BER - Berlin', icaoCode: 'EDDB', latitude: 52.3667, longitude: 13.5033, radius: 30 },

  // Europe - France
  { id: 'LFPG', name: 'CDG - Paris Charles de Gaulle', icaoCode: 'LFPG', latitude: 49.0097, longitude: 2.5479, radius: 30 },
  { id: 'LFPO', name: 'ORY - Paris Orly', icaoCode: 'LFPO', latitude: 48.7233, longitude: 2.3794, radius: 30 },

  // Europe - Netherlands
  { id: 'EHAM', name: 'AMS - Amsterdam', icaoCode: 'EHAM', latitude: 52.3105, longitude: 4.7683, radius: 30 },

  // Europe - Spain
  { id: 'LEMD', name: 'MAD - Madrid', icaoCode: 'LEMD', latitude: 40.4839, longitude: -3.5680, radius: 30 },
  { id: 'LEBL', name: 'BCN - Barcelona', icaoCode: 'LEBL', latitude: 41.2974, longitude: 2.0833, radius: 30 },

  // Europe - Italy
  { id: 'LIRF', name: 'FCO - Rome Fiumicino', icaoCode: 'LIRF', latitude: 41.8003, longitude: 12.2389, radius: 30 },
  { id: 'LIMC', name: 'MXP - Milan Malpensa', icaoCode: 'LIMC', latitude: 45.6306, longitude: 8.7231, radius: 30 },

  // Asia - Japan
  { id: 'RJTT', name: 'NRT - Tokyo Narita', icaoCode: 'RJTT', latitude: 35.7647, longitude: 140.3864, radius: 30 },
  { id: 'RJAA', name: 'HND - Tokyo Haneda', icaoCode: 'RJAA', latitude: 35.5494, longitude: 139.7798, radius: 30 },

  // Asia - China
  { id: 'ZBAA', name: 'PEK - Beijing Capital', icaoCode: 'ZBAA', latitude: 40.0799, longitude: 116.6031, radius: 30 },
  { id: 'ZSPD', name: 'PVG - Shanghai Pudong', icaoCode: 'ZSPD', latitude: 31.1443, longitude: 121.8083, radius: 30 },

  // Asia - India
  { id: 'VIDP', name: 'DEL - Delhi', icaoCode: 'VIDP', latitude: 28.5562, longitude: 77.1000, radius: 30 },
  { id: 'VABB', name: 'BOM - Mumbai', icaoCode: 'VABB', latitude: 19.0896, longitude: 72.8656, radius: 30 },

  // Asia - Singapore
  { id: 'WSSS', name: 'SIN - Singapore Changi', icaoCode: 'WSSS', latitude: 1.3644, longitude: 103.9915, radius: 30 },

  // Middle East - UAE
  { id: 'OMDB', name: 'DXB - Dubai', icaoCode: 'OMDB', latitude: 25.2532, longitude: 55.3657, radius: 30 },

  // Australia
  { id: 'YSSY', name: 'SYD - Sydney', icaoCode: 'YSSY', latitude: -33.9399, longitude: 151.1753, radius: 30 },
  { id: 'YMML', name: 'MEL - Melbourne', icaoCode: 'YMML', latitude: -37.6690, longitude: 144.8410, radius: 30 },

  // South America - Brazil
  { id: 'SBGR', name: 'GRU - São Paulo', icaoCode: 'SBGR', latitude: -23.4356, longitude: -46.4731, radius: 30 },
  { id: 'SBGL', name: 'GIG - Rio de Janeiro', icaoCode: 'SBGL', latitude: -22.8099, longitude: -43.2436, radius: 30 },

  // Africa - South Africa
  { id: 'FAOR', name: 'JNB - Johannesburg', icaoCode: 'FAOR', latitude: -26.1367, longitude: 28.2411, radius: 30 },
];

/**
 * Get airports near user location with distance-based filtering
 */
export function getNearbyAirports(
  userLat: number,
  userLon: number,
  maxCount: number = 10,
  maxDistanceKm: number = 500
): (TerminalArea & { distanceKm: number })[] {
  return WORLD_AIRPORTS
    .map(airport => ({
      ...airport,
      distanceKm: calculateDistance(userLat, userLon, airport.latitude, airport.longitude)
    }))
    .filter(airport => airport.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, maxCount);
}

/**
 * Get regional airports based on user location
 */
export function getRegionalAirports(userLat: number, userLon: number): TerminalArea[] {
  // Get closest airports first
  const nearby = getNearbyAirports(userLat, userLon, 5, 200);
  
  if (nearby.length >= 3) {
    return nearby;
  }

  // If not enough nearby, expand search and add regional hubs
  const expanded = getNearbyAirports(userLat, userLon, 8, 1000);
  
  // Add major regional hubs based on location
  const regionalHubs = getRegionalHubs(userLat, userLon);
  
  // Combine and deduplicate
  const combined = [...expanded, ...regionalHubs];
  const unique = combined.filter((airport, index, self) => 
    index === self.findIndex(a => a.id === airport.id)
  );
  
  return unique.slice(0, 10);
}

/**
 * Get major regional hub airports based on user's geographic region
 */
function getRegionalHubs(userLat: number, userLon: number): TerminalArea[] {
  // North America
  if (userLat >= 25 && userLat <= 70 && userLon >= -170 && userLon <= -50) {
    return WORLD_AIRPORTS.filter(a => 
      ['KATL', 'KLAX', 'KORD', 'KDFW', 'KJFK', 'CYYZ'].includes(a.id)
    );
  }
  
  // Europe
  if (userLat >= 35 && userLat <= 70 && userLon >= -10 && userLon <= 40) {
    return WORLD_AIRPORTS.filter(a => 
      ['EGLL', 'EDDF', 'LFPG', 'EHAM', 'LEMD'].includes(a.id)
    );
  }
  
  // Asia
  if (userLat >= 10 && userLat <= 70 && userLon >= 60 && userLon <= 180) {
    return WORLD_AIRPORTS.filter(a => 
      ['RJTT', 'ZBAA', 'VIDP', 'WSSS'].includes(a.id)
    );
  }
  
  // Australia/Oceania
  if (userLat >= -50 && userLat <= -10 && userLon >= 110 && userLon <= 180) {
    return WORLD_AIRPORTS.filter(a => 
      ['YSSY', 'YMML'].includes(a.id)
    );
  }
  
  // Default to major global hubs
  return WORLD_AIRPORTS.filter(a => 
    ['KATL', 'EGLL', 'RJTT', 'OMDB', 'YSSY'].includes(a.id)
  );
}