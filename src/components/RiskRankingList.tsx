/**
 * RiskRankingList - Displays top 5 terminal areas by risk score
 */

import { useAppStore } from '../store/useAppStore';
import { calculateDistance } from '../utils/locationUtils';

export function RiskRankingList() {
  const getTop5Risks = useAppStore((state) => state.getTop5Risks);
  const userLocation = useAppStore((state) => state.ui.userLocation);
  const risks = getTop5Risks();

  // Sort risks by proximity to user if location is available
  const sortedRisks = userLocation 
    ? [...risks].sort((a, b) => {
        const distanceA = calculateDistance(
          userLocation[0], userLocation[1],
          a.terminalArea.latitude, a.terminalArea.longitude
        );
        const distanceB = calculateDistance(
          userLocation[0], userLocation[1],
          b.terminalArea.latitude, b.terminalArea.longitude
        );
        
        // Prioritize nearby high-risk areas
        const scoreA = a.riskScore - (distanceA / 1000); // Reduce score by distance in thousands of km
        const scoreB = b.riskScore - (distanceB / 1000);
        
        return scoreB - scoreA;
      })
    : risks;

  if (risks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p className="text-sm">No risk data available</p>
        <p className="text-xs mt-1">Waiting for aircraft and avian data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {sortedRisks.map((risk, index) => (
        <RiskCard 
          key={risk.terminalArea.id} 
          risk={risk} 
          rank={index + 1}
          userLocation={userLocation}
        />
      ))}
    </div>
  );
}

interface RiskCardProps {
  risk: ReturnType<ReturnType<typeof useAppStore.getState>['getTop5Risks']>[0];
  rank: number;
  userLocation: [number, number] | null;
}

function RiskCard({ risk, rank, userLocation }: RiskCardProps) {
  const getRiskColor = (score: number) => {
    if (score >= 8) return 'text-accent-red';
    if (score >= 5) return 'text-accent-yellow';
    return 'text-accent-green';
  };

  const getTrendIcon = (trend: 'increasing' | 'decreasing' | 'stable') => {
    if (trend === 'increasing') return '▲';
    if (trend === 'decreasing') return '▼';
    return '━';
  };

  const getTrendColor = (trend: 'increasing' | 'decreasing' | 'stable') => {
    if (trend === 'increasing') return 'text-accent-red';
    if (trend === 'decreasing') return 'text-accent-green';
    return 'text-gray-400';
  };

  const getDistanceText = () => {
    if (!userLocation) return '';
    const distance = calculateDistance(
      userLocation[0], userLocation[1],
      risk.terminalArea.latitude, risk.terminalArea.longitude
    );
    return distance < 1000 ? `${Math.round(distance)}km` : `${Math.round(distance / 10) / 100}k km`;
  };

  return (
    <div className="bg-navy-dark rounded-lg p-3 border border-navy-light hover:border-accent-blue transition-colors cursor-pointer">
      <div className="flex items-start justify-between">
        {/* Rank and Name */}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-accent-blue font-bold text-lg">#{rank}</span>
            <span className="text-white font-semibold text-sm">
              {risk.terminalArea.name}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-gray-500">{risk.terminalArea.icaoCode}</p>
            {userLocation && (
              <span className="text-xs text-accent-blue">📍 {getDistanceText()}</span>
            )}
          </div>
        </div>

        {/* Risk Score */}
        <div className="text-right">
          <div className={`text-2xl font-bold ${getRiskColor(risk.riskScore)}`}>
            {risk.riskScore.toFixed(1)}
          </div>
          <div className="text-xs text-gray-400">/ 10</div>
        </div>
      </div>

      {/* Trend Indicator */}
      <div className="mt-2 flex items-center gap-2">
        <span className={`text-sm ${getTrendColor(risk.trend)}`}>
          {getTrendIcon(risk.trend)}
        </span>
        <span className="text-xs text-gray-400">
          {risk.trend === 'stable'
            ? 'Stable'
            : `${Math.abs(risk.trendValue).toFixed(1)}% ${risk.trend}`}
        </span>
      </div>
    </div>
  );
}
