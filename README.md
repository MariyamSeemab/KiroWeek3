# 🦅 Aero-Aviary Dashboard

A real-time, professional-grade risk management dashboard identifying critical conflict zones between air traffic and migrating birds.

## Features

- **Real-time Aircraft Tracking**: Live ADS-B data visualization with WebSocket integration
- **Bird Migration Overlay**: Validated avian migration data with density heatmaps
- **Risk Calculation**: Client-side Web Worker-based collision risk analysis
- **Interactive Visualization**: Mapbox GL JS with multiple layers and smooth animations
- **Temporal Analysis**: Timeline slider for future risk prediction
- **Accessibility**: WCAG 2.1 Level AA compliant
- **Dark Theme**: Professional command-center aesthetic

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Mapping**: Mapbox GL JS v3
- **State Management**: Zustand
- **Styling**: Tailwind CSS
- **Testing**: Vitest + fast-check (property-based testing)
- **Build Tool**: Vite

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Mapbox API token

### Installation

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Add your Mapbox token to .env
# VITE_MAPBOX_ACCESS_TOKEN=your_token_here
```

### Development

```bash
# Start development server
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build for production
npm run build
```

## Project Structure

```
src/
├── components/     # React components
├── services/       # Data services (ADS-B, Avian data)
├── workers/        # Web Workers for risk calculation
├── types/          # TypeScript type definitions
├── utils/          # Utility functions
└── store/          # Zustand state management
```

## Environment Variables

See `.env.example` for all configuration options:

- `VITE_MAPBOX_ACCESS_TOKEN`: Mapbox API token (required)
- `VITE_ADSB_API_URL`: ADS-B data source URL
- `VITE_AVIAN_DATA_URL`: Avian migration GeoJSON URL
- `VITE_RISK_THRESHOLD`: Risk score threshold for warnings
- `VITE_UPDATE_INTERVAL_MS`: Data update frequency

## License

MIT
