/**
 * Bird Species Service - Manages bird species data and risk analysis
 */

export interface BirdSpecies {
  id: string;
  commonName: string;
  scientificName: string;
  family: string;
  size: 'small' | 'medium' | 'large' | 'very-large';
  weight: number; // kg
  wingspan: number; // meters
  flightAltitude: {
    min: number;
    max: number;
    typical: number;
  };
  strikeRisk: 'low' | 'medium' | 'high' | 'very-high';
  seasonality: {
    spring: 'low' | 'medium' | 'high' | 'very-high';
    summer: 'low' | 'medium' | 'high' | 'very-high';
    fall: 'low' | 'medium' | 'high' | 'very-high';
    winter: 'low' | 'medium' | 'high' | 'very-high';
  };
  habitat: string[];
  flockSize: {
    min: number;
    max: number;
    typical: number;
  };
  behavior: 'resident' | 'migratory' | 'resident-migratory';
  damageCategory: 'minor' | 'moderate' | 'severe' | 'catastrophic';
}

export interface BirdRiskAnalysis {
  species: BirdSpecies;
  currentRisk: number; // 0-100
  seasonalMultiplier: number;
  altitudeRisk: number;
  flockRisk: number;
  damageRisk: number;
}

export class BirdSpeciesService {
  private species: BirdSpecies[] = [];
  private loaded = false;

  async loadSpecies(): Promise<void> {
    if (this.loaded) return;

    try {
      const response = await fetch('/data/bird-species.json');
      this.species = await response.json();
      this.loaded = true;
      console.log(`Loaded ${this.species.length} bird species`);
    } catch (error) {
      console.error('Failed to load bird species data:', error);
      throw error;
    }
  }

  getAllSpecies(): BirdSpecies[] {
    return [...this.species];
  }

  getSpeciesById(id: string): BirdSpecies | undefined {
    return this.species.find(s => s.id === id);
  }

  getSpeciesByFamily(family: string): BirdSpecies[] {
    return this.species.filter(s => s.family === family);
  }

  getSpeciesByRiskLevel(riskLevel: BirdSpecies['strikeRisk']): BirdSpecies[] {
    return this.species.filter(s => s.strikeRisk === riskLevel);
  }

  getSpeciesBySize(size: BirdSpecies['size']): BirdSpecies[] {
    return this.species.filter(s => s.size === size);
  }

  getSpeciesInAltitudeRange(minAlt: number, maxAlt: number): BirdSpecies[] {
    return this.species.filter(s => 
      s.flightAltitude.min <= maxAlt && s.flightAltitude.max >= minAlt
    );
  }

  getSpeciesForSeason(season: keyof BirdSpecies['seasonality']): BirdSpecies[] {
    return this.species.filter(s => 
      s.seasonality[season] === 'high' || s.seasonality[season] === 'very-high'
    );
  }

  analyzeSpeciesRisk(species: BirdSpecies, currentSeason: string, altitude: number): BirdRiskAnalysis {
    // Base risk from species classification
    const baseRisk = this.getRiskScore(species.strikeRisk);
    
    // Seasonal multiplier
    const seasonKey = currentSeason.toLowerCase() as keyof BirdSpecies['seasonality'];
    const seasonalMultiplier = this.getRiskScore(species.seasonality[seasonKey]) / 100;
    
    // Altitude risk - higher if aircraft altitude matches bird's typical range
    const altitudeDiff = Math.abs(altitude - species.flightAltitude.typical);
    const altitudeRisk = Math.max(0, 100 - (altitudeDiff / 100));
    
    // Flock size risk
    const flockRisk = Math.min(100, (species.flockSize.typical / 10) * 10);
    
    // Damage potential
    const damageRisk = this.getDamageScore(species.damageCategory);
    
    // Calculate overall risk
    const currentRisk = Math.min(100, 
      (baseRisk * seasonalMultiplier) + 
      (altitudeRisk * 0.3) + 
      (flockRisk * 0.2) + 
      (damageRisk * 0.5)
    );

    return {
      species,
      currentRisk,
      seasonalMultiplier,
      altitudeRisk,
      flockRisk,
      damageRisk
    };
  }

  getTopRiskSpeciesForLocation(
    latitude: number, 
    longitude: number, 
    season: string = 'spring',
    altitude: number = 1000
  ): BirdRiskAnalysis[] {
    // Filter species by habitat (simplified - in real implementation would use geographic data)
    const relevantSpecies = this.getRelevantSpeciesForLocation(latitude, longitude);
    
    // Analyze risk for each species
    const analyses = relevantSpecies.map(species => 
      this.analyzeSpeciesRisk(species, season, altitude)
    );
    
    // Sort by risk and return top 10
    return analyses
      .sort((a, b) => b.currentRisk - a.currentRisk)
      .slice(0, 10);
  }

  private getRiskScore(risk: string): number {
    switch (risk) {
      case 'low': return 25;
      case 'medium': return 50;
      case 'high': return 75;
      case 'very-high': return 100;
      default: return 0;
    }
  }

  private getDamageScore(damage: string): number {
    switch (damage) {
      case 'minor': return 20;
      case 'moderate': return 40;
      case 'severe': return 70;
      case 'catastrophic': return 100;
      default: return 0;
    }
  }

  private getRelevantSpeciesForLocation(latitude: number, longitude: number): BirdSpecies[] {
    // Simplified habitat matching - in real implementation would use detailed geographic data
    const isCoastal = this.isCoastalLocation(latitude, longitude);
    const isUrban = this.isUrbanLocation(latitude, longitude);
    const isWetland = this.isWetlandLocation(latitude, longitude);
    
    return this.species.filter(species => {
      const habitats = species.habitat;
      
      if (isCoastal && habitats.some(h => h.includes('coastal'))) return true;
      if (isUrban && habitats.some(h => h.includes('urban'))) return true;
      if (isWetland && habitats.some(h => h.includes('wetland'))) return true;
      if (habitats.includes('airports')) return true; // Always include airport species
      
      return habitats.includes('open-areas') || habitats.includes('grasslands');
    });
  }

  private isCoastalLocation(lat: number, lon: number): boolean {
    // Simplified coastal detection - would use real geographic data
    return Math.abs(lat) < 60 && (Math.abs(lon) > 60 || Math.abs(lon) < 30);
  }

  private isUrbanLocation(_lat: number, _lon: number): boolean {
    // Simplified urban detection - would use real urban area data
    return true; // Most airports are near urban areas
  }

  private isWetlandLocation(lat: number, _lon: number): boolean {
    // Simplified wetland detection - would use real wetland data
    return Math.abs(lat) > 30 && Math.abs(lat) < 70;
  }

  // Statistics methods
  getSpeciesStatistics() {
    const total = this.species.length;
    const byRisk = {
      low: this.getSpeciesByRiskLevel('low').length,
      medium: this.getSpeciesByRiskLevel('medium').length,
      high: this.getSpeciesByRiskLevel('high').length,
      'very-high': this.getSpeciesByRiskLevel('very-high').length,
    };
    
    const bySize = {
      small: this.getSpeciesBySize('small').length,
      medium: this.getSpeciesBySize('medium').length,
      large: this.getSpeciesBySize('large').length,
      'very-large': this.getSpeciesBySize('very-large').length,
    };

    const families = [...new Set(this.species.map(s => s.family))];
    
    return {
      total,
      byRisk,
      bySize,
      families: families.length,
      familyList: families
    };
  }
}

// Singleton instance
export const birdSpeciesService = new BirdSpeciesService();