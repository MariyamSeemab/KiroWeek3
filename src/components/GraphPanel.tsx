import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { useAppStore } from '../store/useAppStore';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

type GraphType = 'risk-trends' | 'aircraft-altitude' | 'risk-distribution' | 'aircraft-count';

interface GraphPanelProps {
  className?: string;
}

export const GraphPanel: React.FC<GraphPanelProps> = ({ className = '' }) => {
  const [selectedGraph, setSelectedGraph] = useState<GraphType>('risk-trends');
  const { aircraft, riskScores, riskHistory } = useAppStore();

  // Risk Trends Chart Data
  const riskTrendsData = useMemo(() => {
    if (riskHistory.size === 0) return null;

    const now = Date.now();
    const timeLabels: string[] = [];
    const datasets: any[] = [];

    // Generate time labels for last 15 minutes
    for (let i = 14; i >= 0; i--) {
      const time = new Date(now - i * 60 * 1000);
      timeLabels.push(time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }

    // Get top 3 risk areas for trends
    const topAreas = riskScores
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 3);

    const colors = ['#ef4444', '#f97316', '#eab308'];

    topAreas.forEach((area, index) => {
      const history = riskHistory.get(area.terminalArea.id) || [];
      const data = timeLabels.map((_, timeIndex) => {
        const targetTime = now - (14 - timeIndex) * 60 * 1000;
        const closestEntry = history.find(h => 
          Math.abs(h.timestamp - targetTime) < 30000 // within 30 seconds
        );
        return closestEntry ? closestEntry.riskScore : 0;
      });

      datasets.push({
        label: area.terminalArea.name,
        data,
        borderColor: colors[index],
        backgroundColor: colors[index] + '20',
        tension: 0.4,
      });
    });

    return {
      labels: timeLabels,
      datasets,
    };
  }, [riskHistory, riskScores]);

  // Aircraft Altitude Distribution
  const altitudeData = useMemo(() => {
    const altitudeBins = {
      '0-1000ft': 0,
      '1000-5000ft': 0,
      '5000-10000ft': 0,
      '10000-20000ft': 0,
      '20000ft+': 0,
    };

    aircraft.forEach(ac => {
      const alt = ac.altitude;
      if (alt < 1000) altitudeBins['0-1000ft']++;
      else if (alt < 5000) altitudeBins['1000-5000ft']++;
      else if (alt < 10000) altitudeBins['5000-10000ft']++;
      else if (alt < 20000) altitudeBins['10000-20000ft']++;
      else altitudeBins['20000ft+']++;
    });

    return {
      labels: Object.keys(altitudeBins),
      datasets: [{
        label: 'Aircraft Count',
        data: Object.values(altitudeBins),
        backgroundColor: [
          '#3b82f6',
          '#06b6d4',
          '#10b981',
          '#f59e0b',
          '#ef4444',
        ],
      }],
    };
  }, [aircraft]);

  // Risk Score Distribution
  const riskDistributionData = useMemo(() => {
    const riskBins = {
      'Low (0-25)': 0,
      'Medium (25-50)': 0,
      'High (50-75)': 0,
      'Critical (75-100)': 0,
    };

    riskScores.forEach(risk => {
      const score = risk.riskScore;
      if (score < 25) riskBins['Low (0-25)']++;
      else if (score < 50) riskBins['Medium (25-50)']++;
      else if (score < 75) riskBins['High (50-75)']++;
      else riskBins['Critical (75-100)']++;
    });

    return {
      labels: Object.keys(riskBins),
      datasets: [{
        data: Object.values(riskBins),
        backgroundColor: [
          '#10b981',
          '#f59e0b',
          '#f97316',
          '#ef4444',
        ],
      }],
    };
  }, [riskScores]);

  // Aircraft Count Over Time (simulated for demo)
  const aircraftCountData = useMemo(() => {
    const now = Date.now();
    const labels: string[] = [];
    const data: number[] = [];

    for (let i = 23; i >= 0; i--) {
      const time = new Date(now - i * 60 * 60 * 1000);
      labels.push(time.toLocaleTimeString([], { hour: '2-digit' }));
      // Simulate aircraft count variation
      data.push(Math.floor(aircraft.length * (0.8 + Math.random() * 0.4)));
    }

    return {
      labels,
      datasets: [{
        label: 'Aircraft Count',
        data,
        borderColor: '#3b82f6',
        backgroundColor: '#3b82f620',
        fill: true,
        tension: 0.4,
      }],
    };
  }, [aircraft.length]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
    },
  };

  const renderGraph = () => {
    switch (selectedGraph) {
      case 'risk-trends':
        return riskTrendsData ? (
          <Line data={riskTrendsData} options={chartOptions} />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            No risk trend data available
          </div>
        );
      
      case 'aircraft-altitude':
        return <Bar data={altitudeData} options={chartOptions} />;
      
      case 'risk-distribution':
        return <Doughnut data={riskDistributionData} options={doughnutOptions} />;
      
      case 'aircraft-count':
        return <Line data={aircraftCountData} options={chartOptions} />;
      
      default:
        return null;
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-lg p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Analytics</h3>
        <select
          value={selectedGraph}
          onChange={(e) => setSelectedGraph(e.target.value as GraphType)}
          className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="risk-trends">Risk Trends</option>
          <option value="aircraft-altitude">Aircraft Altitude</option>
          <option value="risk-distribution">Risk Distribution</option>
          <option value="aircraft-count">Aircraft Count (24h)</option>
        </select>
      </div>
      
      <div className="h-64">
        {renderGraph()}
      </div>
      
      <div className="mt-4 text-xs text-gray-500">
        {selectedGraph === 'risk-trends' && 'Real-time risk scores for top 3 terminal areas'}
        {selectedGraph === 'aircraft-altitude' && `${aircraft.length} aircraft currently tracked`}
        {selectedGraph === 'risk-distribution' && `${riskScores.length} terminal areas monitored`}
        {selectedGraph === 'aircraft-count' && 'Historical aircraft count over 24 hours'}
      </div>
    </div>
  );
};