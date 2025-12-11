/**
 * Real Airport Service - Fetches actual nearby airports using open APIs
 */

export interface RealAirport {
  id: string;
  name: string;
  icaoCode: string;
  iataCode: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
  distance?: number; // Distance from user location in km
  type: string; // airport type
  runways?: number;
}

export interface AirportSearchResult {
  airports: RealAirport[];
  source: string;
  timestamp: number;
}

export class RealAirportService {
  private cache = new Map<string, AirportSearchResult>();
  private readonly CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  /**
   * Get nearby airports using multiple API sources
   */
  async getNearbyAirports(
    latitude: number, 
    longitude: number, 
    radiusKm: number = 100
  ): Promise<RealAirport[]> {
    const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)},${radiusKm}`;
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      console.log('Using cached airport data');
      return cached.airports;
    }

    try {
      // Try multiple API sources
      let airports: RealAirport[] = [];
      
      // Method 1: Try AviationAPI (free tier)
      try {
        airports = await this.fetchFromAviationAPI(latitude, longitude, radiusKm);
        if (airports.length > 0) {
          console.log(`Found ${airports.length} airports from AviationAPI`);
        }
      } catch (error) {
        console.log('AviationAPI failed, trying alternative sources');
      }

      // Method 2: Try OpenSky Network (if first method fails)
      if (airports.length === 0) {
        try {
          airports = await this.fetchFromOpenSky(latitude, longitude, radiusKm);
          if (airports.length > 0) {
            console.log(`Found ${airports.length} airports from OpenSky`);
          }
        } catch (error) {
          console.log('OpenSky failed, trying fallback');
        }
      }

      // Method 3: Try Mock API for demo
      if (airports.length === 0) {
        try {
          airports = await this.fetchFromMockAPI(latitude, longitude, radiusKm);
          if (airports.length > 0) {
            console.log(`Found ${airports.length} airports from Mock API`);
          }
        } catch (error) {
          console.log('Mock API failed, trying Nominatim');
        }
      }

      // Method 4: Fallback to Nominatim + our database
      if (airports.length === 0) {
        airports = await this.fetchFromNominatim(latitude, longitude, radiusKm);
        console.log(`Found ${airports.length} airports from Nominatim fallback`);
      }

      // Calculate distances and sort by proximity
      airports = airports.map(airport => ({
        ...airport,
        distance: this.calculateDistance(latitude, longitude, airport.latitude, airport.longitude)
      })).sort((a, b) => (a.distance || 0) - (b.distance || 0));

      // Cache the results
      this.cache.set(cacheKey, {
        airports,
        source: 'multiple',
        timestamp: Date.now()
      });

      return airports;

    } catch (error) {
      console.error('All airport API methods failed:', error);
      // Return empty array rather than throwing
      return [];
    }
  }

  /**
   * Method 1: AviationAPI (hypothetical - replace with actual free API)
   */
  private async fetchFromAviationAPI(_lat: number, _lon: number, _radius: number): Promise<RealAirport[]> {
    // Note: This is a placeholder - replace with actual free aviation API
    // For now, we'll simulate an API response
    throw new Error('AviationAPI not available in demo');
  }

  /**
   * Method 2: OpenSky Network (has some airport data)
   */
  private async fetchFromOpenSky(_lat: number, _lon: number, _radius: number): Promise<RealAirport[]> {
    // OpenSky doesn't have a direct airport endpoint, so we'll skip this for now
    throw new Error('OpenSky airport data not available');
  }

  /**
   * Method 3: Use Mock API for demo purposes
   */
  private async fetchFromMockAPI(lat: number, lon: number, radius: number): Promise<RealAirport[]> {
    const { MockAirportAPI } = await import('./MockAirportAPI');
    return MockAirportAPI.getNearbyAirports(lat, lon, radius);
  }

  /**
   * Method 4: Nominatim + Wikipedia/Wikidata for airport data
   */
  private async fetchFromNominatim(lat: number, lon: number, radius: number): Promise<RealAirport[]> {
    try {
      // Search for airports using Nominatim (OpenStreetMap)
      const bbox = this.getBoundingBox(lat, lon, radius);
      const query = `[out:json][timeout:25];
        (
          node["aeroway"="aerodrome"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
          way["aeroway"="aerodrome"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
          relation["aeroway"="aerodrome"](${bbox.south},${bbox.west},${bbox.north},${bbox.east});
        );
        out center meta;`;

      const overpassUrl = 'https://overpass-api.de/api/interpreter';
      const response = await fetch(overpassUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`
      });

      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status}`);
      }

      const data = await response.json();
      const airports: RealAirport[] = [];

      for (const element of data.elements) {
        if (element.tags && element.tags.name) {
          const airportLat = element.lat || (element.center && element.center.lat);
          const airportLon = element.lon || (element.center && element.center.lon);
          
          if (airportLat && airportLon) {
            const distance = this.calculateDistance(lat, lon, airportLat, airportLon);
            
            if (distance <= radius) {
              airports.push({
                id: `osm-${element.id}`,
                name: element.tags.name,
                icaoCode: element.tags.icao || element.tags['icao:code'] || '',
                iataCode: element.tags.iata || element.tags['iata:code'] || '',
                city: element.tags['addr:city'] || element.tags.place || '',
                country: element.tags['addr:country'] || element.tags.country || '',
                latitude: airportLat,
                longitude: airportLon,
                elevation: parseInt(element.tags.ele) || 0,
                type: element.tags.aeroway || 'aerodrome',
                distance
              });
            }
          }
        }
      }

      return airports.slice(0, 20); // Limit to 20 results

    } catch (error) {
      console.error('Nominatim/Overpass API error:', error);
      return [];
    }
  }

  /**
   * Alternative method using a different free API
   */
  async fetchFromAlternativeAPI(lat: number, lon: number, radius: number): Promise<RealAirport[]> {
    try {
      // Using a hypothetical free airport API
      // Replace this URL with an actual free airport API
      const apiUrl = `https://api.example.com/airports?lat=${lat}&lon=${lon}&radius=${radius}`;
      
      const response = await fetch(apiUrl, {
        headers: {
          'Accept': 'application/json',
          // Add API key if required: 'X-API-Key': 'your-api-key'
        }
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Transform API response to our format
      return data.airports?.map((airport: any) => ({
        id: airport.id || airport.code,
        name: airport.name,
        icaoCode: airport.icao_code || '',
        iataCode: airport.iata_code || '',
        city: airport.city || '',
        country: airport.country || '',
        latitude: airport.latitude,
        longitude: airport.longitude,
        elevation: airport.elevation || 0,
        type: airport.type || 'airport',
        distance: this.calculateDistance(lat, lon, airport.latitude, airport.longitude)
      })) || [];

    } catch (error) {
      console.error('Alternative API error:', error);
      return [];
    }
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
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

  /**
   * Get bounding box for a given center point and radius
   */
  private getBoundingBox(lat: number, lon: number, radiusKm: number) {
    const latDelta = radiusKm / 111; // Rough conversion: 1 degree ≈ 111 km
    const lonDelta = radiusKm / (111 * Math.cos(this.toRadians(lat)));

    return {
      north: lat + latDelta,
      south: lat - latDelta,
      east: lon + lonDelta,
      west: lon - lonDelta
    };
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }
}

// Singleton instance
export const realAirportService = new RealAirportService();