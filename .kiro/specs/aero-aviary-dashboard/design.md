# Aero-Aviary Dashboard - Design Document

## Overview

Aero-Aviary is a client-side web application that provides real-time visualization and risk analysis of bird strike hazards for aviation operations. The system integrates live ADS-B aircraft tracking data with validated avian migration datasets to compute collision risk scores entirely in the browser using Web Workers. The architecture emphasizes performance, scalability, and professional UX through efficient data structures, GPU-accelerated rendering, and a command-center aesthetic.

**Technology Stack:**
- **Frontend Framework:** React 18 with TypeScript for type safety and component architecture
- **Mapping Library:** Mapbox GL JS v3 for high-performance vector tile rendering and WebGL acceleration
- **State Management:** Zustand for lightweight, performant global state
- **Web Workers:** Dedicated worker threads for risk calculation and data processing
- **Data Formats:** GeoJSON for avian data, Protocol Buffers for ADS-B streaming
- **Build Tool:** Vite for fast development and optimized production builds
- **Styling:** Tailwind CSS with custom dark theme configuration

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "External Data Sources"
        A[ADS-B API<br/>OpenSky Network]
        B[Avian Migration Data<br/>GeoJSON/Vector Tiles]
        C[Airport Reference Data<br/>ICAO/IATA Codes]
    end
    
    subgraph "Client Browser"
        subgraph "Main Thread"
            D[React UI Components]
            E[Mapbox GL Renderer]
            F[State Manager<br/>Zustand]
            G[Data Fetcher]
        end
        
        subgraph "Web Worker Thread"
            H[Risk Calculator]
            I[Spatial Index<br/>R-Tree]
            J[Data Processor]
        end
    end
    
    A -->|WebSocket/REST| G
    B -->|Static Load| G
    C -->|Static Load| G
    G -->|Raw Data| J
    J -->|Processed Data| F
    F -->|Aircraft Positions| E
    F -->|Risk Scores| D
    F -->|Calculation Request| H
    H -->|Spatial Query| I
    H -->|Risk Results| F
    D -->|Layer Updates| E
    E -->|60 FPS Render| D
```

### Data Flow

1. **Initialization Phase:**
   - Load static avian migration GeoJSON and airport reference data
   - Initialize Web Worker and transfer avian data for spatial indexing
   - Establish WebSocket connection to ADS-B API
   - Render initial map view centered on default location

2. **Real-Time Update Cycle:**
   - Receive ADS-B updates every 5-10 seconds via WebSocket
   - Parse and validate aircraft data in main thread
   - Update Zustand store with new aircraft positions
   - Trigger Mapbox layer updates for aircraft icons
   - Post aircraft data to Web Worker for risk calculation
   - Receive risk scores from Web Worker
   - Update UI with new risk rankings and visual indicators

3. **User Interaction Flow:**
   - User clicks aircraft icon → Display modal with details
   - User clicks Terminal Area in top 5 list → Animate map to location
   - User drags temporal slider → Update avian density layer, recalculate risks
   - User toggles layer visibility → Show/hide heatmap or risk zones

## Components and Interfaces

### Frontend Components

#### 1. MapContainer Component
**Responsibility:** Manages Mapbox GL instance and all map layers

**Props:**
```typescript
interface MapContainerProps {
  center: [number, number];
  zoom: number;
  onAircraftClick: (aircraft: Aircraft) => void;
  onTerminalAreaClick: (terminalArea: TerminalArea) => void;
}
```

**Key Methods:**
- `initializeMap()`: Creates Mapbox instance with dark theme
- `addAvianHeatmapLayer()`: Renders bird density as heatmap
- `updateAircraftLayer(aircraft: Aircraft[])`: Updates aircraft icon positions
- `addRiskZoneLayer(zones: RiskZone[])`: Renders flickering circles
- `animateToLocation(coords: [number, number], zoom: number)`: Smooth camera transition

#### 2. ControlPanel Component
**Responsibility:** Displays top 5 risk areas, filters, and controls

**Props:**
```typescript
interface ControlPanelProps {
  topRisks: TerminalAreaRisk[];
  onTerminalAreaSelect: (id: string) => void;
  onLayerToggle: (layer: LayerType) => void;
  onTemporalChange: (timestamp: number) => void;
}
```

**Subcomponents:**
- `RiskRankingList`: Displays top 5 with trend indicators
- `LayerToggle`: Checkbox controls for map layers
- `TemporalSlider`: Timeline control for phenology navigation

#### 3. AircraftInfoModal Component
**Responsibility:** Displays detailed aircraft information

**Props:**
```typescript
interface AircraftInfoModalProps {
  aircraft: Aircraft | null;
  isOpen: boolean;
  onClose: () => void;
}
```

#### 4. NotificationBanner Component
**Responsibility:** Displays error and status messages

**Props:**
```typescript
interface NotificationBannerProps {
  message: string;
  type: 'error' | 'warning' | 'info';
  onDismiss: () => void;
  autoHideDelay?: number;
}
```

### Web Worker Interface

#### RiskCalculatorWorker

**Input Message Types:**
```typescript
type WorkerMessage = 
  | { type: 'INIT', avianData: GeoJSON.FeatureCollection }
  | { type: 'CALCULATE_RISK', aircraft: Aircraft[], terminalAreas: TerminalArea[] }
  | { type: 'UPDATE_TEMPORAL', timestamp: number };
```

**Output Message Types:**
```typescript
type WorkerResponse =
  | { type: 'INIT_COMPLETE' }
  | { type: 'RISK_RESULTS', risks: TerminalAreaRisk[] }
  | { type: 'ERROR', error: string };
```

**Key Functions:**
- `buildSpatialIndex(avianData)`: Constructs R-Tree for O(log n) spatial queries
- `calculateRiskScore(aircraft, terminalArea)`: Implements risk formula
- `getAvianDensity(lat, lon)`: Queries spatial index for density score
- `calculateAltitudeFactor(flightAlt, migrationAlt, sigma)`: Gaussian altitude conflict
- `calculateVelocityInfluence(velocity, proximity)`: Velocity/proximity factor

### Data Service Layer

#### AircraftDataService
**Responsibility:** Manages ADS-B data connection and parsing

**Methods:**
```typescript
class AircraftDataService {
  connect(url: string): Promise<void>;
  disconnect(): void;
  onUpdate(callback: (aircraft: Aircraft[]) => void): void;
  onError(callback: (error: Error) => void): void;
}
```

#### AvianDataService
**Responsibility:** Loads and validates avian migration data

**Methods:**
```typescript
class AvianDataService {
  async loadGeoJSON(url: string): Promise<GeoJSON.FeatureCollection>;
  validateFeatures(features: GeoJSON.Feature[]): boolean;
  extractPhenologyData(features: GeoJSON.Feature[]): PhenologyMap;
}
```

## Data Models

### Core Data Types

```typescript
interface Aircraft {
  id: string;
  callsign: string;
  latitude: number;
  longitude: number;
  altitude: number; // Pressure altitude in feet
  velocity: number; // Ground speed in knots
  heading: number; // Degrees from north
  timestamp: number; // Unix timestamp
}

interface AvianFeature {
  geometry: {
    type: 'Point' | 'Polygon';
    coordinates: number[];
  };
  properties: {
    densityScore: number; // 0-10
    meanAltitude: number; // Feet MSL
    phenology: {
      startDate: string; // ISO 8601
      peakDate: string;
      endDate: string;
    };
  };
}

interface TerminalArea {
  id: string;
  name: string; // e.g., "ATL - Atlanta"
  icaoCode: string;
  latitude: number;
  longitude: number;
  radius: number; // Nautical miles
}

interface TerminalAreaRisk {
  terminalArea: TerminalArea;
  riskScore: number; // 0-10
  trend: 'increasing' | 'decreasing' | 'stable';
  trendValue: number; // Percentage change
  timestamp: number;
}

interface RiskZone {
  terminalArea: TerminalArea;
  riskScore: number;
  radius: number; // Calculated from risk score
  flickerFrequency: number; // Hz, calculated from risk score
}
```

### Spatial Index Structure

The Web Worker maintains an R-Tree spatial index for efficient avian density queries:

```typescript
interface RTreeNode {
  bounds: BoundingBox;
  children: RTreeNode[] | AvianFeature[];
  isLeaf: boolean;
}

interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property Reflection

Before defining the final properties, I've reviewed all testable criteria to eliminate redundancy:

**Consolidations:**
- Properties 7.1, 7.4, and 8.2 all test contrast ratios - consolidated into a single comprehensive contrast property
- Properties 1.4 and 2.2 both test that rendered UI contains required fields - consolidated into a general "required fields" property
- Properties 4.2 and 4.3 both test risk zone visual scaling - consolidated into a single property about proportional visual indicators

**Redundancies Removed:**
- Property 9.2 (validation of required properties) is subsumed by Property 9.1 (accepting valid GeoJSON with required fields)
- Property 5.4 (maintaining layers during temporal navigation) is implied by Property 5.2 and 5.3 working correctly

### Core Properties

**Property 1: Aircraft icon rotation matches heading**
*For any* aircraft data with a heading value, the rendered icon rotation angle should equal the aircraft's heading in degrees.
**Validates: Requirements 1.2**

**Property 2: Heatmap color mapping correctness**
*For any* avian density value, the heatmap color should be blue for density 0-3.33, yellow for density 3.34-6.66, and red for density 6.67-10.
**Validates: Requirements 1.3**

**Property 3: Modal contains required aircraft fields**
*For any* aircraft, when its icon is clicked, the displayed modal should contain all required fields: ID, callsign, altitude, and velocity.
**Validates: Requirements 1.4**

**Property 4: Top 5 ranking correctness**
*For any* set of terminal area risk scores, the displayed top 5 list should contain the 5 terminal areas with the highest risk scores in descending order.
**Validates: Requirements 2.1**

**Property 5: Trend indicator correctness**
*For any* pair of risk scores (previous, current) for a terminal area, the trend indicator should be green upward arrow when current > previous, red downward arrow when current < previous, and stable when equal.
**Validates: Requirements 2.3**

**Property 6: Map animation triggered on click**
*For any* terminal area in the top 5 list, clicking it should trigger a map animation to that terminal area's coordinates.
**Validates: Requirements 2.4**

**Property 7: Risk score formula correctness**
*For any* set of aircraft positions and terminal area, the calculated risk score should equal (1/N_flights) * Σ(D_avian * F_altitude * V_influence) where each component is correctly computed.
**Validates: Requirements 3.1**

**Property 8: Gaussian altitude factor correctness**
*For any* flight altitude, migration altitude, and sigma value, the altitude conflict factor should equal exp(-(A_flight - A_mig)^2 / (2*σ^2)).
**Validates: Requirements 3.2**

**Property 9: Risk zones created for high-risk areas**
*For any* terminal area with risk score exceeding the threshold, a risk zone indicator should be rendered at that terminal area's location.
**Validates: Requirements 4.1**

**Property 10: Risk zone visual scaling**
*For any* risk zone, both the circle radius and flicker frequency should increase monotonically with the risk score magnitude.
**Validates: Requirements 4.2, 4.3**

**Property 11: Multiple risk zones rendered simultaneously**
*For any* set of terminal areas where multiple exceed the risk threshold, distinct risk zone indicators should be rendered for each high-risk terminal area.
**Validates: Requirements 4.4**

**Property 12: Temporal slider updates heatmap**
*For any* temporal slider position change, the avian density heatmap should be updated to reflect the density data corresponding to the selected timestamp.
**Validates: Requirements 5.2**

**Property 13: Temporal slider triggers risk recalculation**
*For any* temporal slider position change, risk scores should be recalculated using the avian density data for the selected timestamp.
**Validates: Requirements 5.3**

**Property 14: Temporal slider round-trip**
*For any* initial slider position at current time, moving the slider to a different time and then back to current time should restore live ADS-B visualization.
**Validates: Requirements 5.5**

**Property 15: Connection restoration removes errors**
*For any* error notification displayed due to connection loss, restoring the API connection should remove the error notification and resume normal operation.
**Validates: Requirements 6.5**

**Property 16: WCAG contrast compliance**
*For any* color pair used in the dashboard (text/background, accent/background), the contrast ratio should meet or exceed WCAG AA standards (4.5:1 for text, 3:1 for UI components).
**Validates: Requirements 7.1, 7.4, 8.2**

**Property 17: Focus indicators present**
*For any* interactive element, when focused via keyboard navigation, a visible focus indicator should be displayed.
**Validates: Requirements 7.3**

**Property 18: Non-color information indicators**
*For any* information conveyed by color, additional non-color indicators (patterns, labels, icons, or text) should also be present.
**Validates: Requirements 7.5**

**Property 19: Interactive state feedback**
*For any* interactive control element, hover and active CSS states should be defined to provide visual feedback.
**Validates: Requirements 8.5**

**Property 20: GeoJSON validation and acceptance**
*For any* valid GeoJSON FeatureCollection containing features with required properties (latitude, longitude, densityScore, meanAltitude, phenology), the system should successfully parse and accept the data.
**Validates: Requirements 9.1, 9.2**

**Property 21: ADS-B data parsing completeness**
*For any* valid ADS-B message, the parser should successfully extract all required fields: aircraft ID, latitude, longitude, pressure altitude, ground speed, and callsign.
**Validates: Requirements 10.2**

**Property 22: Stale data timestamp display**
*For any* ADS-B data that is older than the acceptable latency threshold, a timestamp indicating the age of the data should be displayed.
**Validates: Requirements 10.5**

## Error Handling

### Error Categories and Strategies

**1. Network Errors**
- **ADS-B Connection Failure:** Display banner notification, attempt reconnection with exponential backoff (5s, 10s, 30s, 60s), continue displaying last known aircraft positions
- **Avian Data Load Failure:** Display warning, allow dashboard to function with empty avian layer, provide retry button
- **Timeout Errors:** Display latency warning with data age timestamp, continue operation with stale data

**2. Data Validation Errors**
- **Malformed GeoJSON:** Log detailed error, display user-friendly message, reject the dataset
- **Missing Required Fields:** Log which fields are missing, skip invalid features, process valid ones
- **Invalid Coordinate Values:** Clamp to valid ranges (lat: -90 to 90, lon: -180 to 180), log warning

**3. Calculation Errors**
- **Web Worker Exceptions:** Catch in worker, post error message to main thread, display notification, log stack trace
- **Division by Zero:** Handle N_flights = 0 case by returning risk score of 0
- **NaN/Infinity Results:** Validate calculation outputs, replace invalid values with 0, log warning

**4. UI Errors**
- **Mapbox Initialization Failure:** Display error message with browser compatibility check, suggest WebGL-enabled browser
- **Layer Rendering Errors:** Catch Mapbox errors, log details, attempt to remove and re-add layer
- **Modal State Errors:** Ensure modal can always be closed, provide escape key handler

### Error Recovery Mechanisms

```typescript
interface ErrorRecoveryStrategy {
  maxRetries: number;
  backoffMultiplier: number;
  fallbackBehavior: () => void;
}

const connectionRecovery: ErrorRecoveryStrategy = {
  maxRetries: 5,
  backoffMultiplier: 2,
  fallbackBehavior: () => {
    // Display "offline mode" indicator
    // Continue with last known data
  }
};
```

## Testing Strategy

### Unit Testing Approach

The system will use **Vitest** as the unit testing framework for its speed, TypeScript support, and compatibility with Vite.

**Unit Test Coverage:**
- **Component Rendering:** Test that each React component renders without errors with valid props
- **User Interactions:** Test click handlers, form inputs, and keyboard navigation
- **Data Parsing:** Test ADS-B and GeoJSON parsers with specific valid and invalid examples
- **Error Boundaries:** Test that error boundaries catch and display errors gracefully
- **State Management:** Test Zustand store actions and state updates
- **Edge Cases:** Test empty data sets, single aircraft, boundary coordinate values

**Example Unit Tests:**
- Test that `AircraftInfoModal` displays all fields when given complete aircraft data
- Test that `RiskRankingList` handles empty risk array without crashing
- Test that `TemporalSlider` initializes with correct min/max from phenology data
- Test that connection error triggers notification banner display

### Property-Based Testing Approach

The system will use **fast-check** as the property-based testing library for JavaScript/TypeScript.

**Configuration:**
- Each property test will run a minimum of **100 iterations** to ensure thorough coverage
- Custom generators will be created for domain-specific types (Aircraft, AvianFeature, TerminalArea)
- Shrinking will be enabled to find minimal failing examples

**Property Test Requirements:**
- Each property-based test MUST include a comment tag in this exact format: `**Feature: aero-aviary-dashboard, Property {number}: {property_text}**`
- Each correctness property from this design document MUST be implemented by exactly ONE property-based test
- Tests should use realistic value ranges (e.g., lat: -90 to 90, altitude: 0 to 50000 feet)

**Custom Generators:**
```typescript
// Example generator for Aircraft
const aircraftArbitrary = fc.record({
  id: fc.uuid(),
  callsign: fc.stringOf(fc.char(), { minLength: 3, maxLength: 8 }),
  latitude: fc.double({ min: -90, max: 90 }),
  longitude: fc.double({ min: -180, max: 180 }),
  altitude: fc.integer({ min: 0, max: 50000 }),
  velocity: fc.integer({ min: 0, max: 600 }),
  heading: fc.integer({ min: 0, max: 359 }),
  timestamp: fc.date().map(d => d.getTime())
});
```

**Property Test Coverage:**
- **Risk Calculation:** Verify formula correctness with random aircraft positions and densities
- **Gaussian Function:** Verify altitude factor calculation with random altitude values
- **Ranking Algorithm:** Verify top 5 selection with random risk scores
- **Color Mapping:** Verify heatmap colors with random density values
- **Trend Calculation:** Verify trend indicators with random score pairs
- **Data Validation:** Verify parser accepts valid data and rejects invalid data
- **Contrast Ratios:** Verify all color combinations meet WCAG standards
- **Round-Trip Properties:** Verify temporal slider and connection restoration

### Integration Testing

**Integration Test Scenarios:**
- End-to-end data flow: Mock ADS-B API → Data processing → Risk calculation → UI update
- Web Worker communication: Post message → Calculate → Receive results
- Map interaction: Click aircraft → Modal display → Close modal
- Temporal navigation: Drag slider → Update layers → Recalculate risks
- Error scenarios: Simulate connection loss → Display notification → Reconnect → Resume

### Performance Testing

**Performance Benchmarks:**
- Risk calculation for 100 aircraft across 50 terminal areas: < 100ms
- Spatial index query for single aircraft position: < 1ms
- Map rendering with 500 aircraft icons: 60 FPS
- GeoJSON parsing for 10MB file: < 2 seconds
- Web Worker initialization: < 500ms

## Implementation Phases

### Phase 1: Core Infrastructure
- Set up React + TypeScript + Vite project
- Configure Tailwind CSS with dark theme
- Initialize Mapbox GL JS with base map
- Create basic component structure
- Set up Zustand state management

### Phase 2: Data Layer
- Implement AircraftDataService with WebSocket connection
- Implement AvianDataService with GeoJSON loading
- Create data validation functions
- Set up Web Worker infrastructure
- Build spatial index (R-Tree) in worker

### Phase 3: Risk Calculation
- Implement risk score formula in Web Worker
- Implement Gaussian altitude factor calculation
- Implement velocity/proximity influence calculation
- Create worker message passing interface
- Add error handling for calculation failures

### Phase 4: Visualization
- Add aircraft icon layer with rotation
- Add avian density heatmap layer
- Add risk zone flickering circles
- Implement layer toggle controls
- Add smooth map animations

### Phase 5: UI Components
- Build ControlPanel with top 5 list
- Build AircraftInfoModal
- Build TemporalSlider
- Build NotificationBanner
- Implement keyboard navigation

### Phase 6: Testing & Polish
- Write unit tests for all components
- Write property-based tests for all properties
- Implement error recovery mechanisms
- Optimize performance
- Conduct accessibility audit
- Add documentation

## Deployment Considerations

**Build Optimization:**
- Code splitting for map library and worker code
- Tree shaking to remove unused dependencies
- Asset optimization (compress images, minify CSS)
- Service worker for offline capability (optional)

**Browser Compatibility:**
- Target: Modern browsers with WebGL support (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- Polyfills: None required for target browsers
- Fallback: Display compatibility message for unsupported browsers

**Hosting Requirements:**
- Static hosting (Vercel, Netlify, or AWS S3 + CloudFront)
- HTTPS required for WebSocket connections
- CORS configuration for ADS-B API
- CDN for fast global delivery

**Environment Configuration:**
```typescript
interface EnvironmentConfig {
  ADSB_API_URL: string;
  ADSB_API_KEY?: string;
  MAPBOX_ACCESS_TOKEN: string;
  AVIAN_DATA_URL: string;
  AIRPORT_DATA_URL: string;
  RISK_THRESHOLD: number;
  UPDATE_INTERVAL_MS: number;
}
```

## Security Considerations

- **API Keys:** Store Mapbox token in environment variables, never commit to repository
- **Input Validation:** Sanitize all external data before processing
- **XSS Prevention:** React's built-in escaping, avoid dangerouslySetInnerHTML
- **HTTPS Only:** Enforce secure connections for all API calls
- **Rate Limiting:** Implement client-side throttling for API requests
- **Error Messages:** Avoid exposing sensitive system information in error messages

## Accessibility Compliance

**WCAG 2.1 Level AA Requirements:**
- ✅ Contrast ratios: 4.5:1 for text, 3:1 for UI components
- ✅ Keyboard navigation: All interactive elements accessible via Tab/Enter/Space
- ✅ Focus indicators: Visible 2px outline on all focused elements
- ✅ Screen reader support: ARIA labels on map controls and interactive elements
- ✅ Color independence: Information not conveyed by color alone
- ✅ Text alternatives: Alt text for icons, labels for form controls
- ✅ Responsive design: Usable at 200% zoom level

**Testing Tools:**
- axe DevTools for automated accessibility scanning
- Manual keyboard navigation testing
- Screen reader testing (NVDA/JAWS on Windows, VoiceOver on macOS)
- Color contrast analyzer for all color combinations
