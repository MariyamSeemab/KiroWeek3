/**
 * Airport Service - Manages comprehensive airport data
 */

export interface Airport {
  id: string;
  name: string;
  icaoCode: string;
  iataCode: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number; // feet MSL
  radius: number; // km
  runways: number;
  annualOperations: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface AirportRiskFactors {
  airport: Airport;
  birdStrikeHistory: number; // strikes per year
  proximityToWetlands: number; // 0-100
  proximityToLandfills: number; // 0-100
  urbanDensity: number; // 0-100
  migrationRoutes: number; // number of major routes
  seasonalRisk: {
    spring: number;
    summer: number;
    fall: number;
    winter: number;
  };
}

export class AirportService {
  private airports: Airport[] = [];
  private loaded = false;

  async loadAirports(): Promise<void> {
    if (this.loaded) return;

    try {
      const response = await fetch('/data/airports-comprehensive.json');
      this.airports = await response.json();
      this.loaded = true;
      console.log(`Loaded ${this.airports.length} airports`);
    } catch (error) {
      console.error('Failed to load airport data:', error);
      throw error;
    }
  }

  getAllAirports(): Airport[] {
    return [...this.airports];
  }

  getAirportById(id: string): Airport | undefined {
    return this.airports.find(a => a.id === id);
  }

  getAirportByICAO(icao: string): Airport | undefined {
    return this.airports.find(a => a.icaoCode === icao);
  }

  getAirportByIATA(iata: string): Airport | undefined {
    return this.airports.find(a => a.iataCode === iata);
  }

  getAirportsByCountry(country: string): Airport[] {
    return this.airports.filter(a => a.country === country);
  }

  getAirportsByRiskLevel(riskLevel: Airport['riskLevel']): Airport[] {
    return this.airports.filter(a => a.riskLevel === riskLevel);
  }

  getNearbyAirports(latitude: number, longitude: number, radiusKm: number = 100): Airport[] {
    return this.airports.filter(airport => {
      const distance = this.calculateDistance(latitude, longitude, airport.latitude, airport.longitude);
      return distance <= radiusKm;
    });
  }

  getAirportsInRegion(
    minLat: number, 
    maxLat: number, 
    minLon: number, 
    maxLon: number
  ): Airport[] {
    return this.airports.filter(airport => 
      airport.latitude >= minLat && 
      airport.latitude <= maxLat &&
      airport.longitude >= minLon && 
      airport.longitude <= maxLon
    );
  }

  getBusiestAirports(limit: number = 10): Airport[] {
    return [...this.airports]
      .sort((a, b) => b.annualOperations - a.annualOperations)
      .slice(0, limit);
  }

  getHighestRiskAirports(limit: number = 10): Airport[] {
    const riskScores = { low: 1, medium: 2, high: 3 };
    return [...this.airports]
      .sort((a, b) => {
        const aScore = riskScores[a.riskLevel] * a.annualOperations;
        const bScore = riskScores[b.riskLevel] * b.annualOperations;
        return bScore - aScore;
      })
      .slice(0, limit);
  }

  generateRiskFactors(airport: Airport): AirportRiskFactors {
    // Simulate risk factors based on airport characteristics
    const baseRisk = airport.riskLevel === 'high' ? 80 : 
                    airport.riskLevel === 'medium' ? 50 : 20;

    // Proximity factors (simulated based on location and characteristics)
    const proximityToWetlands = this.calculateWetlandProximity(airport);
    const proximityToLandfills = this.calculateLandfillProximity(airport);
    const urbanDensity = this.calculateUrbanDensity(airport);
    
    // Migration routes (simulated based on geographic location)
    const migrationRoutes = this.calculateMigrationRoutes(airport);
    
    // Historical bird strikes (simulated based on operations and risk level)
    const birdStrikeHistory = Math.floor(
      (airport.annualOperations / 10000) * (baseRisk / 20) * (1 + Math.random())
    );

    // Seasonal risk variations
    const seasonalRisk = {
      spring: baseRisk + this.getSeasonalModifier(airport, 'spring'),
      summer: baseRisk + this.getSeasonalModifier(airport, 'summer'),
      fall: baseRisk + this.getSeasonalModifier(airport, 'fall'),
      winter: baseRisk + this.getSeasonalModifier(airport, 'winter'),
    };

    return {
      airport,
      birdStrikeHistory,
      proximityToWetlands,
      proximityToLandfills,
      urbanDensity,
      migrationRoutes,
      seasonalRisk,
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private calculateWetlandProximity(airport: Airport): number {
    // Simulate wetland proximity based on geographic factors
    const coastalFactor = Math.abs(airport.latitude) < 60 ? 30 : 0;
    const elevationFactor = airport.elevation < 500 ? 40 : 10;
    const randomFactor = Math.random() * 30;
    return Math.min(100, coastalFactor + elevationFactor + randomFactor);
  }

  private calculateLandfillProximity(airport: Airport): number {
    // Simulate landfill proximity (urban airports more likely)
    const urbanFactor = airport.annualOperations > 300000 ? 50 : 20;
    const randomFactor = Math.random() * 50;
    return Math.min(100, urbanFactor + randomFactor);
  }

  private calculateUrbanDensity(airport: Airport): number {
    // Simulate urban density based on operations and location
    const operationsFactor = Math.min(80, airport.annualOperations / 10000);
    const randomFactor = Math.random() * 20;
    return Math.min(100, operationsFactor + randomFactor);
  }

  private calculateMigrationRoutes(airport: Airport): number {
    // Simulate migration routes based on latitude (more routes in temperate zones)
    const latitudeFactor = Math.abs(airport.latitude);
    if (latitudeFactor > 60) return Math.floor(Math.random() * 2); // Arctic - few routes
    if (latitudeFactor > 40) return Math.floor(Math.random() * 8) + 2; // Temperate - many routes
    if (latitudeFactor > 20) return Math.floor(Math.random() * 5) + 1; // Subtropical - moderate
    return Math.floor(Math.random() * 3); // Tropical - few routes
  }

  private getSeasonalModifier(airport: Airport, season: string): number {
    const lat = Math.abs(airport.latitude);
    
    // Northern hemisphere seasonal patterns
    if (airport.latitude > 0) {
      switch (season) {
        case 'spring': return lat > 40 ? 20 : 10; // High migration in temperate zones
        case 'summer': return 5; // Lower migration, but more resident birds
        case 'fall': return lat > 40 ? 25 : 15; // Peak migration season
        case 'winter': return lat > 50 ? -10 : 0; // Fewer birds in cold regions
      }
    } else {
      // Southern hemisphere - seasons reversed
      switch (season) {
        case 'spring': return lat > 40 ? -10 : 0;
        case 'summer': return lat > 40 ? 25 : 15;
        case 'fall': return 5;
        case 'winter': return lat > 40 ? 20 : 10;
      }
    }
    
    return 0;
  }

  // Statistics methods
  getAirportStatistics() {
    const total = this.airports.length;
    const byCountry = this.airports.reduce((acc, airport) => {
      acc[airport.country] = (acc[airport.country] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byRiskLevel = {
      low: this.getAirportsByRiskLevel('low').length,
      medium: this.getAirportsByRiskLevel('medium').length,
      high: this.getAirportsByRiskLevel('high').length,
    };

    const totalOperations = this.airports.reduce((sum, a) => sum + a.annualOperations, 0);
    const averageOperations = totalOperations / total;

    return {
      total,
      byCountry,
      byRiskLevel,
      totalOperations,
      averageOperations,
      countries: Object.keys(byCountry).length,
    };
  }

  searchAirports(query: string): Airport[] {
    const searchTerm = query.toLowerCase();
    return this.airports.filter(airport => 
      airport.name.toLowerCase().includes(searchTerm) ||
      airport.city.toLowerCase().includes(searchTerm) ||
      airport.country.toLowerCase().includes(searchTerm) ||
      airport.icaoCode.toLowerCase().includes(searchTerm) ||
      airport.iataCode.toLowerCase().includes(searchTerm)
    );
  }
}

// Singleton instance
export const airportService = new AirportService();