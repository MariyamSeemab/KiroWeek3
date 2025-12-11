/**
 * Mock Airport API - Simulates real airport API responses for demo purposes
 * In production, replace this with actual airport API calls
 */

import { RealAirport } from './RealAirportService';

export class MockAirportAPI {
  // Sample airport data for different regions
  private static readonly SAMPLE_AIRPORTS: RealAirport[] = [
    // US East Coast
    {
      id: 'mock-kjfk',
      name: 'John F. Kennedy International Airport',
      icaoCode: 'KJFK',
      iataCode: 'JFK',
      city: 'New York',
      country: 'United States',
      latitude: 40.6413,
      longitude: -73.7781,
      elevation: 13,
      type: 'large_airport',
      runways: 4
    },
    {
      id: 'mock-klga',
      name: 'LaGuardia Airport',
      icaoCode: 'KLGA',
      iataCode: 'LGA',
      city: 'New York',
      country: 'United States',
      latitude: 40.7769,
      longitude: -73.8740,
      elevation: 21,
      type: 'large_airport',
      runways: 2
    },
    {
      id: 'mock-kewr',
      name: 'Newark Liberty International Airport',
      icaoCode: 'KEWR',
      iataCode: 'EWR',
      city: 'Newark',
      country: 'United States',
      latitude: 40.6895,
      longitude: -74.1745,
      elevation: 18,
      type: 'large_airport',
      runways: 3
    },
    // US West Coast
    {
      id: 'mock-klax',
      name: 'Los Angeles International Airport',
      icaoCode: 'KLAX',
      iataCode: 'LAX',
      city: 'Los Angeles',
      country: 'United States',
      latitude: 33.9416,
      longitude: -118.4085,
      elevation: 125,
      type: 'large_airport',
      runways: 4
    },
    {
      id: 'mock-ksfo',
      name: 'San Francisco International Airport',
      icaoCode: 'KSFO',
      iataCode: 'SFO',
      city: 'San Francisco',
      country: 'United States',
      latitude: 37.6213,
      longitude: -122.3790,
      elevation: 13,
      type: 'large_airport',
      runways: 4
    },
    // Europe
    {
      id: 'mock-egll',
      name: 'London Heathrow Airport',
      icaoCode: 'EGLL',
      iataCode: 'LHR',
      city: 'London',
      country: 'United Kingdom',
      latitude: 51.4700,
      longitude: -0.4543,
      elevation: 83,
      type: 'large_airport',
      runways: 2
    },
    {
      id: 'mock-lfpg',
      name: 'Charles de Gaulle Airport',
      icaoCode: 'LFPG',
      iataCode: 'CDG',
      city: 'Paris',
      country: 'France',
      latitude: 49.0097,
      longitude: 2.5479,
      elevation: 392,
      type: 'large_airport',
      runways: 4
    },
    // Asia
    {
      id: 'mock-rjtt',
      name: 'Tokyo Haneda Airport',
      icaoCode: 'RJTT',
      iataCode: 'HND',
      city: 'Tokyo',
      country: 'Japan',
      latitude: 35.5494,
      longitude: 139.7798,
      elevation: 35,
      type: 'large_airport',
      runways: 4
    },
    // Smaller airports for variety
    {
      id: 'mock-kbos',
      name: 'Logan International Airport',
      icaoCode: 'KBOS',
      iataCode: 'BOS',
      city: 'Boston',
      country: 'United States',
      latitude: 42.3656,
      longitude: -71.0096,
      elevation: 20,
      type: 'large_airport',
      runways: 6
    },
    {
      id: 'mock-kmia',
      name: 'Miami International Airport',
      icaoCode: 'KMIA',
      iataCode: 'MIA',
      city: 'Miami',
      country: 'United States',
      latitude: 25.7959,
      longitude: -80.2870,
      elevation: 8,
      type: 'large_airport',
      runways: 4
    }
  ];

  /**
   * Simulate API call to get nearby airports
   */
  static async getNearbyAirports(
    latitude: number, 
    longitude: number, 
    radiusKm: number = 100
  ): Promise<RealAirport[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

    // Calculate distances and filter by radius
    const nearbyAirports = this.SAMPLE_AIRPORTS
      .map(airport => ({
        ...airport,
        distance: this.calculateDistance(latitude, longitude, airport.latitude, airport.longitude)
      }))
      .filter(airport => airport.distance! <= radiusKm)
      .sort((a, b) => a.distance! - b.distance!)
      .slice(0, 10); // Limit to 10 results

    console.log(`Mock API: Found ${nearbyAirports.length} airports within ${radiusKm}km of ${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);

    return nearbyAirports;
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Simulate different API responses based on location
   */
  static async getAirportsByRegion(latitude: number, longitude: number): Promise<RealAirport[]> {
    // Determine region and return relevant airports
    if (latitude > 40 && latitude < 50 && longitude > -80 && longitude < -70) {
      // Northeast US
      return this.SAMPLE_AIRPORTS.filter(a => a.city.includes('New York') || a.city.includes('Boston'));
    } else if (latitude > 30 && latitude < 40 && longitude > -125 && longitude < -115) {
      // West Coast US
      return this.SAMPLE_AIRPORTS.filter(a => a.city.includes('Los Angeles') || a.city.includes('San Francisco'));
    } else if (latitude > 45 && latitude < 55 && longitude > -5 && longitude < 5) {
      // Europe
      return this.SAMPLE_AIRPORTS.filter(a => a.country === 'United Kingdom' || a.country === 'France');
    } else {
      // Default - return a few random airports
      return this.SAMPLE_AIRPORTS.slice(0, 3);
    }
  }
}