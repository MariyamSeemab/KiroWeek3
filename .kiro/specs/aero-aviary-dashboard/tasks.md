# Implementation Plan

- [x] 1. Set up project infrastructure and development environment


  - Initialize Vite + React + TypeScript project with proper configuration
  - Configure Tailwind CSS with custom dark theme (navy background, white text, vibrant accents)
  - Install and configure dependencies: Mapbox GL JS, Zustand, fast-check, Vitest
  - Set up environment variable handling for API keys and configuration
  - Create basic folder structure: components/, services/, workers/, types/, utils/
  - _Requirements: 8.1, 8.2_



- [ ] 2. Define core TypeScript types and interfaces
  - Create type definitions for Aircraft, AvianFeature, TerminalArea, TerminalAreaRisk, RiskZone
  - Define Web Worker message types (WorkerMessage, WorkerResponse)
  - Create service interface types (AircraftDataService, AvianDataService)
  - Define configuration and environment types


  - _Requirements: 3.1, 9.1, 10.2_

- [ ] 3. Implement data services layer
  - [ ] 3.1 Create AircraftDataService with WebSocket connection to ADS-B API
    - Implement connect/disconnect methods with exponential backoff retry logic



    - Parse ADS-B messages to extract ID, callsign, lat, lon, altitude, velocity, heading


    - Implement onUpdate and onError callback handlers
    - Add connection state management and automatic reconnection
    - _Requirements: 10.1, 10.2, 6.1_
  



  - [ ] 3.2 Write property test for ADS-B parsing
    - **Property 21: ADS-B data parsing completeness**


    - **Validates: Requirements 10.2**
  
  - [ ] 3.3 Create AvianDataService for loading GeoJSON migration data
    - Implement async loadGeoJSON method with fetch and error handling


    - Validate GeoJSON features contain required properties (densityScore, meanAltitude, phenology)
    - Extract and organize phenology data (start/peak/end dates) into accessible map
    - _Requirements: 9.1, 9.2, 6.3_
  

  - [ ] 3.4 Write property test for GeoJSON validation
    - **Property 20: GeoJSON validation and acceptance**
    - **Validates: Requirements 9.1, 9.2**

- [x] 4. Build Web Worker for risk calculation


  - [ ] 4.1 Create RiskCalculatorWorker with message handling infrastructure
    - Set up worker message listener for INIT, CALCULATE_RISK, UPDATE_TEMPORAL message types

    - Implement postMessage responses with proper error handling
    - Add worker-side error catching and reporting
    - _Requirements: 3.3, 6.2_
  
  - [x] 4.2 Implement R-Tree spatial index for avian density queries

    - Build spatial index from GeoJSON features on INIT message
    - Implement efficient bounding box queries for aircraft positions
    - Create getAvianDensity(lat, lon) function returning density score 0-10

    - _Requirements: 9.3, 9.4_
  
  - [ ] 4.3 Implement risk score calculation formula
    - Code calculateRiskScore function: R_city = (1/N_flights) * Σ(D_avian * F_altitude * V_influence)



    - Implement getAvianDensity spatial query for each aircraft
    - Handle edge case of N_flights = 0 by returning risk score of 0
    - _Requirements: 3.1_


  
  - [ ] 4.4 Write property test for risk score formula
    - **Property 7: Risk score formula correctness**
    - **Validates: Requirements 3.1**
  
  - [ ] 4.5 Implement Gaussian altitude conflict factor
    - Code calculateAltitudeFactor function: F_altitude = exp(-(A_flight - A_mig)^2 / (2*σ^2))
    - Use appropriate sigma value (e.g., 1000 feet for reasonable spread)
    - Handle edge cases where altitude data is missing
    - _Requirements: 3.2_
  
  - [ ] 4.6 Write property test for Gaussian altitude factor
    - **Property 8: Gaussian altitude factor correctness**
    - **Validates: Requirements 3.2**
  
  - [ ] 4.7 Implement velocity and proximity influence factor
    - Code calculateVelocityInfluence function considering aircraft speed and distance to high-density zones
    - Apply exponential increase for low-speed aircraft near high-density areas
    - _Requirements: 3.1_
  
  - [ ] 4.8 Implement temporal adjustment for phenology-based predictions
    - Add logic to adjust avian density based on selected timestamp
    - Interpolate density values based on migration phenology (start/peak/end dates)
    - Handle UPDATE_TEMPORAL messages to recalculate with time-adjusted data
    - _Requirements: 5.2, 5.3_

- [ ] 5. Set up Zustand state management
  - Create global store with slices for: aircraft data, avian data, risk scores, UI state, errors
  - Implement actions for updating aircraft positions, risk scores, selected aircraft, temporal position
  - Add actions for layer visibility toggles and error notifications
  - Implement computed selectors for top 5 risks and filtered data
  - _Requirements: 2.1, 6.1_

- [ ] 6. Create base map component with Mapbox GL JS
  - [x] 6.1 Implement MapContainer component with Mapbox initialization



    - Initialize Mapbox instance with dark theme style and WebGL rendering
    - Set up map event handlers for clicks and interactions
    - Implement map state management (center, zoom, bearing)
    - Add error handling for Mapbox initialization failures
    - _Requirements: 1.1, 8.1_
  
  - [ ] 6.2 Implement smooth map animation function
    - Code animateToLocation method using Mapbox flyTo with easing
    - Configure animation duration and zoom level based on distance
    - _Requirements: 2.4_
  
  - [ ] 6.3 Write property test for map animation trigger
    - **Property 6: Map animation triggered on click**
    - **Validates: Requirements 2.4**

- [ ] 7. Implement aircraft visualization layer
  - [ ] 7.1 Create aircraft icon layer with real-time position updates
    - Add Mapbox symbol layer for aircraft icons
    - Implement updateAircraftLayer method to refresh positions from state
    - Configure icon images and sizing
    - _Requirements: 1.2_
  
  - [ ] 7.2 Implement aircraft icon rotation based on heading
    - Set icon-rotate property to match aircraft heading in degrees
    - Ensure rotation updates in real-time as heading changes
    - _Requirements: 1.2_
  
  - [ ] 7.3 Write property test for icon rotation
    - **Property 1: Aircraft icon rotation matches heading**
    - **Validates: Requirements 1.2**
  
  - [ ] 7.4 Add click handler for aircraft icons
    - Implement map click event to detect aircraft icon clicks
    - Trigger modal display with selected aircraft data
    - _Requirements: 1.4_
  
  - [ ] 7.5 Write property test for modal field completeness
    - **Property 3: Modal contains required aircraft fields**
    - **Validates: Requirements 1.4**

- [ ] 8. Implement avian density heatmap layer
  - [ ] 8.1 Create multi-level heatmap visualization
    - Add Mapbox heatmap layer with GeoJSON source
    - Configure color stops: blue (0-3.33), yellow (3.34-6.66), red (6.67-10)
    - Set opacity levels: low 10%, medium 40%, high 80%
    - _Requirements: 1.3_
  
  - [ ] 8.2 Write property test for color mapping
    - **Property 2: Heatmap color mapping correctness**
    - **Validates: Requirements 1.3**
  
  - [ ] 8.3 Implement layer toggle control
    - Add checkbox control to show/hide heatmap layer
    - Update Zustand state and Mapbox layer visibility
    - _Requirements: 7.2_

- [ ] 9. Implement risk zone visualization
  - [ ] 9.1 Create flickering circle layer for high-risk terminal areas
    - Add Mapbox circle layer with animated radius and opacity
    - Filter to only show circles where risk score exceeds threshold
    - _Requirements: 4.1_
  
  - [ ] 9.2 Write property test for risk zone creation
    - **Property 9: Risk zones created for high-risk areas**
    - **Validates: Requirements 4.1**
  
  - [ ] 9.3 Implement proportional visual scaling
    - Calculate circle radius proportional to risk score magnitude
    - Calculate flicker frequency (animation speed) increasing with risk score
    - Ensure both scale monotonically with risk
    - _Requirements: 4.2, 4.3_
  
  - [ ] 9.4 Write property test for visual scaling
    - **Property 10: Risk zone visual scaling**
    - **Validates: Requirements 4.2, 4.3**
  
  - [ ] 9.5 Write property test for multiple risk zones
    - **Property 11: Multiple risk zones rendered simultaneously**
    - **Validates: Requirements 4.4**

- [ ] 10. Build ControlPanel component and subcomponents
  - [x] 10.1 Create ControlPanel layout with fixed sidebar positioning


    - Implement vertical sidebar consuming ~20% viewport width
    - Apply dark theme styling with proper spacing and hierarchy
    - _Requirements: 8.3_

  
  - [ ] 10.2 Build RiskRankingList component for top 5 display
    - Fetch top 5 terminal areas from Zustand store
    - Display city name, risk score as decimal, and trend indicator
    - Implement click handler to trigger map animation
    - _Requirements: 2.1, 2.2, 2.4_
  
  - [ ] 10.3 Write property test for top 5 ranking
    - **Property 4: Top 5 ranking correctness**
    - **Validates: Requirements 2.1**
  
  - [ ] 10.3 Implement trend indicator calculation and display
    - Calculate trend by comparing current risk score to 15-minute-old score
    - Display green upward arrow for increasing, red downward arrow for decreasing
    - Store historical risk scores in Zustand for trend calculation
    - _Requirements: 2.3_
  
  - [ ] 10.4 Write property test for trend indicators
    - **Property 5: Trend indicator correctness**


    - **Validates: Requirements 2.3**
  
  - [ ] 10.5 Create LayerToggle component for visibility controls
    - Add checkboxes for heatmap, aircraft, and risk zone layers
    - Update Zustand state and trigger Mapbox layer visibility changes
    - Ensure toggles are keyboard accessible with focus indicators
    - _Requirements: 7.2, 7.3_

- [x] 11. Build TemporalSlider component



  - [-] 11.1 Create timeline slider with phenology date range

    - Initialize slider min/max from avian data phenology (start to end dates)
    - Display current selected date/time

    - _Requirements: 5.1_
  
  - [ ] 11.2 Implement slider change handler
    - Update Zustand state with selected timestamp
    - Post UPDATE_TEMPORAL message to Web Worker


    - Trigger heatmap layer update with time-adjusted density data
    - _Requirements: 5.2_
  

  - [ ] 11.3 Write property test for heatmap update
    - **Property 12: Temporal slider updates heatmap**
    - **Validates: Requirements 5.2**
  
  - [x] 11.4 Write property test for risk recalculation

    - **Property 13: Temporal slider triggers risk recalculation**
    - **Validates: Requirements 5.3**
  
  - [ ] 11.5 Implement return to current time functionality
    - Add "Live" button to reset slider to current time
    - Restore live ADS-B data visualization when returning to current time
    - _Requirements: 5.5_
  
  - [ ] 11.6 Write property test for temporal round-trip
    - **Property 14: Temporal slider round-trip**
    - **Validates: Requirements 5.5**

- [x] 12. Create AircraftInfoModal component

  - Implement modal dialog with aircraft details (ID, callsign, altitude, velocity)
  - Add close button and escape key handler
  - Style with dark theme and proper contrast
  - Ensure modal is keyboard accessible and screen-reader friendly
  - _Requirements: 1.4, 7.3_

- [x] 13. Build NotificationBanner component

  - [ ] 13.1 Create banner component with message types (error, warning, info)
    - Style with appropriate colors and icons for each type
    - Position as non-disruptive overlay at top of screen
    - _Requirements: 6.1_

  
  - [ ] 13.2 Implement dismiss action and auto-hide timeout
    - Add close button to manually dismiss
    - Implement 10-second auto-hide timer
    - Clear timer on manual dismiss
    - _Requirements: 6.4_
  
  - [ ] 13.3 Integrate with error handling system
    - Display banner on ADS-B connection loss
    - Display banner on Web Worker calculation errors
    - Display banner on avian data load failures
    - _Requirements: 6.1, 6.2, 6.3_
  
  - [ ] 13.4 Write property test for connection restoration
    - **Property 15: Connection restoration removes errors**
    - **Validates: Requirements 6.5**

- [ ] 14. Implement accessibility features
  - [ ] 14.1 Add ARIA labels and roles to all interactive elements
    - Label map controls, buttons, and form inputs
    - Add role="button" to clickable elements
    - Provide aria-live regions for dynamic updates
    - _Requirements: 7.3_
  
  - [ ] 14.2 Implement keyboard navigation support
    - Ensure all interactive elements are focusable with Tab
    - Add Enter/Space key handlers for custom controls
    - Implement escape key to close modals
    - _Requirements: 7.3_
  
  - [ ] 14.3 Write property test for focus indicators
    - **Property 17: Focus indicators present**
    - **Validates: Requirements 7.3**
  
  - [ ] 14.4 Verify and document color contrast ratios
    - Test all text/background combinations with contrast checker
    - Test all accent/background combinations
    - Document color palette with contrast ratios
    - _Requirements: 7.1, 7.4, 8.2_
  
  - [ ] 14.5 Write property test for WCAG contrast compliance
    - **Property 16: WCAG contrast compliance**
    - **Validates: Requirements 7.1, 7.4, 8.2**
  
  - [ ] 14.6 Add non-color information indicators
    - Add text labels alongside color-coded elements
    - Use icons in addition to colors for status indicators
    - Ensure trend arrows have text alternatives
    - _Requirements: 7.5_
  
  - [ ] 14.7 Write property test for non-color indicators
    - **Property 18: Non-color information indicators**
    - **Validates: Requirements 7.5**

- [ ] 15. Implement interactive state feedback
  - Add hover styles to all interactive controls (buttons, list items, toggles)
  - Add active/pressed styles for click feedback
  - Ensure styles maintain contrast requirements

  - _Requirements: 8.5_

- [ ] 15.1 Write property test for interactive states
  - **Property 19: Interactive state feedback**
  - **Validates: Requirements 8.5**

- [ ] 16. Integrate all components and establish data flow
  - Wire up AircraftDataService to Zustand store updates
  - Connect Zustand store to Web Worker for risk calculations


  - Connect Web Worker results back to Zustand store


  - Wire up all UI components to Zustand state
  - Implement real-time update cycle: ADS-B → Parse → Store → Calculate → Display
  - _Requirements: 1.2, 2.1, 3.1_

- [ ] 17. Implement error recovery and resilience
  - Add exponential backoff retry logic for ADS-B connection failures
  - Implement fallback behavior for missing or invalid data
  - Add error boundaries around major component trees
  - Ensure UI remains functional during partial failures
  - _Requirements: 6.1, 6.2, 6.3_

- [ ] 18. Add stale data timestamp display
  - Calculate data age from aircraft timestamp vs current time
  - Display timestamp when data exceeds acceptable latency threshold
  - Update timestamp display in real-time
  - _Requirements: 10.5_

- [ ] 18.1 Write property test for stale data display
  - **Property 22: Stale data timestamp display**
  - **Validates: Requirements 10.5**

- [ ] 19. Optimize performance and rendering
  - Implement throttling for high-frequency map updates
  - Use React.memo for expensive component renders
  - Optimize Mapbox layer updates to minimize redraws
  - Profile and optimize Web Worker calculation performance
  - _Requirements: 1.5, 3.5_

- [ ] 20. Create environment configuration system
  - Set up .env file structure for API URLs, keys, and thresholds
  - Create config loader with validation
  - Document required environment variables
  - Add .env.example template
  - _Requirements: 10.1_

- [ ] 21. Write unit tests for core components
  - Test MapContainer initialization and error handling
  - Test ControlPanel rendering with empty and populated data
  - Test AircraftInfoModal display and close functionality
  - Test NotificationBanner auto-hide and dismiss
  - Test TemporalSlider initialization with phenology data
  - _Requirements: All_

- [ ] 22. Write integration tests for data flow
  - Test end-to-end: Mock ADS-B → Process → Calculate → Display
  - Test Web Worker communication: Post → Calculate → Receive
  - Test map interaction: Click aircraft → Modal → Close
  - Test temporal navigation: Drag slider → Update → Recalculate
  - Test error scenarios: Connection loss → Notification → Reconnect
  - _Requirements: All_

- [ ] 23. Final checkpoint - Ensure all tests pass
  - Run all unit tests and verify passing
  - Run all property-based tests and verify passing
  - Run integration tests and verify passing
  - Fix any failing tests
  - Ensure all tests pass, ask the user if questions arise.
