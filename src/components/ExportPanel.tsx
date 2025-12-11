/**
 * Export Panel - Export dashboard data in various formats
 */

import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';

interface ExportOptions {
  format: 'csv' | 'json' | 'pdf';
  dataTypes: {
    riskScores: boolean;
    aircraft: boolean;
    weatherData: boolean;
    bookmarks: boolean;
    alerts: boolean;
  };
  timeRange: {
    start: string;
    end: string;
  };
  includeMetadata: boolean;
}

export const ExportPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({
    format: 'csv',
    dataTypes: {
      riskScores: true,
      aircraft: true,
      weatherData: false,
      bookmarks: false,
      alerts: false,
    },
    timeRange: {
      start: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      end: new Date().toISOString().slice(0, 16),
    },
    includeMetadata: true,
  });

  const { riskScores, aircraft, ui } = useAppStore();

  // Export data based on selected options
  const exportData = async () => {
    setExporting(true);
    
    try {
      const exportData = await generateExportData();
      
      switch (options.format) {
        case 'csv':
          downloadCSV(exportData);
          break;
        case 'json':
          downloadJSON(exportData);
          break;
        case 'pdf':
          await generatePDF(exportData);
          break;
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  // Generate export data based on selections
  const generateExportData = async () => {
    const data: any = {};
    const startTime = new Date(options.timeRange.start).getTime();
    const endTime = new Date(options.timeRange.end).getTime();

    // Add metadata
    if (options.includeMetadata) {
      data.metadata = {
        exportTime: new Date().toISOString(),
        timeRange: {
          start: options.timeRange.start,
          end: options.timeRange.end,
        },
        location: ui.userLocation ? {
          latitude: ui.userLocation[0],
          longitude: ui.userLocation[1],
        } : null,
        exportedBy: 'Aero-Aviary Dashboard',
        version: '1.0.0',
      };
    }

    // Risk scores
    if (options.dataTypes.riskScores) {
      data.riskScores = riskScores
        .filter(risk => risk.timestamp >= startTime && risk.timestamp <= endTime)
        .map(risk => ({
          terminalAreaId: risk.terminalArea.id,
          terminalAreaName: risk.terminalArea.name,
          icaoCode: risk.terminalArea.icaoCode,
          latitude: risk.terminalArea.latitude,
          longitude: risk.terminalArea.longitude,
          riskScore: risk.riskScore,
          trend: risk.trend,
          trendValue: risk.trendValue,
          timestamp: new Date(risk.timestamp).toISOString(),
        }));
    }

    // Aircraft data
    if (options.dataTypes.aircraft) {
      data.aircraft = aircraft.map(ac => ({
        id: ac.id,
        callsign: ac.callsign,
        latitude: ac.latitude,
        longitude: ac.longitude,
        altitude: ac.altitude,
        heading: ac.heading,
        groundSpeed: ac.velocity,
        verticalRate: 0, // Not available in current Aircraft type
        timestamp: new Date().toISOString(), // Current snapshot
      }));
    }

    // Bookmarks (from localStorage)
    if (options.dataTypes.bookmarks) {
      try {
        const bookmarks = JSON.parse(localStorage.getItem('aero-aviary-bookmarks') || '[]');
        data.bookmarks = bookmarks.map((bookmark: any) => ({
          id: bookmark.id,
          name: bookmark.name,
          latitude: bookmark.coordinates[0],
          longitude: bookmark.coordinates[1],
          type: bookmark.type,
          description: bookmark.description,
          createdAt: new Date(bookmark.createdAt).toISOString(),
        }));
      } catch {
        data.bookmarks = [];
      }
    }

    // Alerts (from localStorage)
    if (options.dataTypes.alerts) {
      try {
        const alertData = JSON.parse(localStorage.getItem('aero-aviary-alerts') || '{"rules":[],"activeAlerts":[]}');
        data.alertRules = alertData.rules.map((rule: any) => ({
          id: rule.id,
          name: rule.name,
          type: rule.type,
          enabled: rule.enabled,
          conditions: rule.conditions,
          createdAt: new Date(rule.createdAt).toISOString(),
        }));
        data.activeAlerts = alertData.activeAlerts
          .filter((alert: any) => alert.timestamp >= startTime && alert.timestamp <= endTime)
          .map((alert: any) => ({
            id: alert.id,
            ruleId: alert.ruleId,
            message: alert.message,
            severity: alert.severity,
            acknowledged: alert.acknowledged,
            timestamp: new Date(alert.timestamp).toISOString(),
          }));
      } catch {
        data.alertRules = [];
        data.activeAlerts = [];
      }
    }

    return data;
  };

  // Download as CSV
  const downloadCSV = (data: any) => {
    let csvContent = '';

    // Export each data type as separate CSV sections
    Object.keys(data).forEach(key => {
      if (key === 'metadata') return;
      
      const items = data[key];
      if (!Array.isArray(items) || items.length === 0) return;

      csvContent += `\n# ${key.toUpperCase()}\n`;
      
      // Headers
      const headers = Object.keys(items[0]);
      csvContent += headers.join(',') + '\n';
      
      // Data rows
      items.forEach(item => {
        const row = headers.map(header => {
          const value = item[header];
          // Escape commas and quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        });
        csvContent += row.join(',') + '\n';
      });
    });

    // Add metadata as comments
    if (data.metadata) {
      csvContent = `# Aero-Aviary Data Export\n# Generated: ${data.metadata.exportTime}\n# Time Range: ${data.metadata.timeRange.start} to ${data.metadata.timeRange.end}\n${csvContent}`;
    }

    downloadFile(csvContent, `aero-aviary-export-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  };

  // Download as JSON
  const downloadJSON = (data: any) => {
    const jsonContent = JSON.stringify(data, null, 2);
    downloadFile(jsonContent, `aero-aviary-export-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  };

  // Generate PDF report
  const generatePDF = async (data: any) => {
    // Simple HTML-based PDF generation
    const htmlContent = generateHTMLReport(data);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // Wait for content to load, then print
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 1000);
    }
  };

  // Generate HTML report for PDF
  const generateHTMLReport = (data: any) => {
    const metadata = data.metadata || {};
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Aero-Aviary Risk Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; }
          .section { margin: 20px 0; }
          .section h2 { color: #333; border-bottom: 1px solid #ccc; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
          .risk-high { color: #d32f2f; font-weight: bold; }
          .risk-medium { color: #f57c00; font-weight: bold; }
          .risk-low { color: #388e3c; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🦅 Aero-Aviary Risk Analysis Report</h1>
          <p>Generated: ${metadata.exportTime || new Date().toISOString()}</p>
          ${metadata.timeRange ? `<p>Time Range: ${metadata.timeRange.start} to ${metadata.timeRange.end}</p>` : ''}
          ${metadata.location ? `<p>Location: ${metadata.location.latitude.toFixed(4)}, ${metadata.location.longitude.toFixed(4)}</p>` : ''}
        </div>

        ${data.riskScores ? `
        <div class="section">
          <h2>Risk Scores Summary</h2>
          <table>
            <thead>
              <tr>
                <th>Terminal Area</th>
                <th>ICAO Code</th>
                <th>Risk Score</th>
                <th>Trend</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              ${data.riskScores.map((risk: any) => `
                <tr>
                  <td>${risk.terminalAreaName}</td>
                  <td>${risk.icaoCode}</td>
                  <td class="${risk.riskScore >= 7 ? 'risk-high' : risk.riskScore >= 4 ? 'risk-medium' : 'risk-low'}">
                    ${risk.riskScore.toFixed(1)}
                  </td>
                  <td>${risk.trend} (${risk.trendValue > 0 ? '+' : ''}${risk.trendValue.toFixed(1)}%)</td>
                  <td>${new Date(risk.timestamp).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        ${data.aircraft ? `
        <div class="section">
          <h2>Aircraft Status</h2>
          <table>
            <thead>
              <tr>
                <th>Callsign</th>
                <th>Position</th>
                <th>Altitude</th>
                <th>Ground Speed</th>
                <th>Heading</th>
              </tr>
            </thead>
            <tbody>
              ${data.aircraft.map((ac: any) => `
                <tr>
                  <td>${ac.callsign}</td>
                  <td>${ac.latitude.toFixed(4)}, ${ac.longitude.toFixed(4)}</td>
                  <td>${ac.altitude} ft</td>
                  <td>${ac.velocity} kts</td>
                  <td>${ac.heading}°</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ` : ''}

        <div class="section">
          <h2>Report Notes</h2>
          <p>This report was generated by the Aero-Aviary Bird Strike Risk Dashboard.</p>
          <p>Risk scores are calculated based on real-time avian data, weather conditions, and historical patterns.</p>
          <p>For the most current information, please refer to the live dashboard.</p>
        </div>
      </body>
      </html>
    `;
  };

  // Download file helper
  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative">
      {/* Export Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-2 bg-navy-light hover:bg-navy-medium dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-lg transition-colors"
        title="Export Data"
      >
        <span className="text-lg">📊</span>
        <span className="text-sm">Export</span>
      </button>

      {/* Export Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50">
          {/* Header */}
          <div className="p-4 border-b border-gray-600">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold">📊 Export Data</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4">
            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">Export Format</label>
              <select
                value={options.format}
                onChange={(e) => setOptions(prev => ({ ...prev, format: e.target.value as ExportOptions['format'] }))}
                className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
              >
                <option value="csv">CSV (Spreadsheet)</option>
                <option value="json">JSON (Data)</option>
                <option value="pdf">PDF (Report)</option>
              </select>
            </div>

            {/* Data Type Selection */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">Data to Export</label>
              <div className="space-y-2">
                {Object.entries(options.dataTypes).map(([key, value]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-white">
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(e) => setOptions(prev => ({
                        ...prev,
                        dataTypes: { ...prev.dataTypes, [key]: e.target.checked }
                      }))}
                      className="rounded"
                    />
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </label>
                ))}
              </div>
            </div>

            {/* Time Range */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">Time Range</label>
              <div className="space-y-2">
                <input
                  type="datetime-local"
                  value={options.timeRange.start}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    timeRange: { ...prev.timeRange, start: e.target.value }
                  }))}
                  className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue text-sm"
                />
                <input
                  type="datetime-local"
                  value={options.timeRange.end}
                  onChange={(e) => setOptions(prev => ({
                    ...prev,
                    timeRange: { ...prev.timeRange, end: e.target.value }
                  }))}
                  className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue text-sm"
                />
              </div>
            </div>

            {/* Options */}
            <div>
              <label className="flex items-center gap-2 text-sm text-white">
                <input
                  type="checkbox"
                  checked={options.includeMetadata}
                  onChange={(e) => setOptions(prev => ({ ...prev, includeMetadata: e.target.checked }))}
                  className="rounded"
                />
                Include metadata and timestamps
              </label>
            </div>

            {/* Export Button */}
            <button
              onClick={exportData}
              disabled={exporting || !Object.values(options.dataTypes).some(Boolean)}
              className="w-full bg-accent-blue hover:bg-blue-600 disabled:bg-gray-500 text-white px-4 py-2 rounded transition-colors flex items-center justify-center gap-2"
            >
              {exporting ? (
                <>
                  <span className="animate-spin">⟳</span>
                  Exporting...
                </>
              ) : (
                <>
                  <span>📥</span>
                  Export {options.format.toUpperCase()}
                </>
              )}
            </button>

            {/* Info */}
            <div className="text-xs text-gray-400 text-center">
              Export includes selected data from the specified time range.
              {options.format === 'pdf' && ' PDF will open in a new window for printing.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};