/**
 * Risk Zone Legend - Shows what different risk zone colors mean
 */

import { useAppStore } from '../store/useAppStore';

export const RiskZoneLegend: React.FC = () => {
  const { ui } = useAppStore();

  if (!ui.showRiskZones) return null;

  const riskLevels = [
    { level: 'Critical', color: '#dc2626', description: 'Immediate danger - avoid area' },
    { level: 'High', color: '#ea580c', description: 'Elevated risk - exercise caution' },
    { level: 'Medium', color: '#d97706', description: 'Moderate risk - monitor conditions' },
    { level: 'Low', color: '#16a34a', description: 'Minimal risk - normal operations' },
  ];

  return (
    <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-3 z-10 max-w-xs">
      <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-1">
        ⚠️ Risk Zone Legend
      </h3>
      
      <div className="space-y-2">
        {riskLevels.map((risk) => (
          <div key={risk.level} className="flex items-center gap-2 text-xs">
            <div 
              className="w-4 h-4 rounded-full border border-gray-300"
              style={{ backgroundColor: risk.color, opacity: 0.7 }}
            />
            <div className="flex-1">
              <div className="font-medium text-gray-800">{risk.level}</div>
              <div className="text-gray-600 text-xs">{risk.description}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-3 pt-2 border-t border-gray-200 text-xs text-gray-600">
        <div className="flex items-center gap-1 mb-1">
          <span className="animate-pulse">●</span>
          <span>Pulsing zones indicate active high risk</span>
        </div>
        <div className="flex items-center gap-1">
          <span>🌊</span>
          <span>Larger zones = higher risk radius</span>
        </div>
      </div>
    </div>
  );
};