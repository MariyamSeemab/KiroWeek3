/**
 * Custom Alerts - User-defined risk thresholds and notifications
 */

import React, { useState, useEffect } from 'react';
import { create } from 'zustand';
import { useAppStore } from '../store/useAppStore';

interface AlertRule {
  id: string;
  name: string;
  type: 'risk-threshold' | 'proximity' | 'altitude' | 'weather';
  enabled: boolean;
  conditions: {
    riskScore?: number;
    distance?: number; // km
    altitude?: number; // feet
    location?: [number, number];
    aircraftType?: string;
  };
  actions: {
    notification: boolean;
    sound: boolean;
    email?: string;
  };
  createdAt: number;
  lastTriggered?: number;
}

interface AlertState {
  rules: AlertRule[];
  activeAlerts: Array<{
    id: string;
    ruleId: string;
    message: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    timestamp: number;
    acknowledged: boolean;
  }>;
  addRule: (rule: Omit<AlertRule, 'id' | 'createdAt'>) => void;
  updateRule: (id: string, updates: Partial<AlertRule>) => void;
  removeRule: (id: string) => void;
  triggerAlert: (ruleId: string, message: string, severity: AlertState['activeAlerts'][0]['severity']) => void;
  acknowledgeAlert: (alertId: string) => void;
  clearAlerts: () => void;
}

const useAlerts = create<AlertState>((set, get) => {
  // Load from localStorage
  const loadData = () => {
    try {
      const saved = localStorage.getItem('aero-aviary-alerts');
      return saved ? JSON.parse(saved) : { rules: [], activeAlerts: [] };
    } catch {
      return { rules: [], activeAlerts: [] };
    }
  };

  // Save to localStorage
  const saveData = (rules: AlertRule[], activeAlerts: AlertState['activeAlerts']) => {
    localStorage.setItem('aero-aviary-alerts', JSON.stringify({ rules, activeAlerts }));
  };

  const initialData = loadData();

  return {
    rules: initialData.rules,
    activeAlerts: initialData.activeAlerts,
    
    addRule: (rule) => {
      const newRule: AlertRule = {
        ...rule,
        id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        createdAt: Date.now(),
      };
      
      set((state) => {
        const newRules = [...state.rules, newRule];
        saveData(newRules, state.activeAlerts);
        return { rules: newRules };
      });
    },
    
    updateRule: (id, updates) => {
      set((state) => {
        const newRules = state.rules.map(rule => 
          rule.id === id ? { ...rule, ...updates } : rule
        );
        saveData(newRules, state.activeAlerts);
        return { rules: newRules };
      });
    },
    
    removeRule: (id) => {
      set((state) => {
        const newRules = state.rules.filter(rule => rule.id !== id);
        saveData(newRules, state.activeAlerts);
        return { rules: newRules };
      });
    },
    
    triggerAlert: (ruleId, message, severity) => {
      const newAlert = {
        id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        ruleId,
        message,
        severity,
        timestamp: Date.now(),
        acknowledged: false,
      };
      
      set((state) => {
        const newAlerts = [...state.activeAlerts, newAlert];
        const newRules = state.rules.map(rule => 
          rule.id === ruleId ? { ...rule, lastTriggered: Date.now() } : rule
        );
        saveData(newRules, newAlerts);
        return { activeAlerts: newAlerts, rules: newRules };
      });
      
      // Play sound if enabled
      const rule = get().rules.find(r => r.id === ruleId);
      if (rule?.actions.sound) {
        try {
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
          const oscillator = audioContext.createOscillator();
          const gainNode = audioContext.createGain();
          
          oscillator.connect(gainNode);
          gainNode.connect(audioContext.destination);
          
          oscillator.frequency.value = severity === 'critical' ? 800 : 400;
          oscillator.type = 'sine';
          
          gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
          
          oscillator.start(audioContext.currentTime);
          oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
          console.warn('Audio playback failed:', error);
        }
      }
    },
    
    acknowledgeAlert: (alertId) => {
      set((state) => {
        const newAlerts = state.activeAlerts.map(alert => 
          alert.id === alertId ? { ...alert, acknowledged: true } : alert
        );
        saveData(state.rules, newAlerts);
        return { activeAlerts: newAlerts };
      });
    },
    
    clearAlerts: () => {
      set((state) => {
        saveData(state.rules, []);
        return { activeAlerts: [] };
      });
    },
  };
});

export const CustomAlerts: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRule, setNewRule] = useState<Partial<AlertRule>>({
    name: '',
    type: 'risk-threshold',
    enabled: true,
    conditions: {},
    actions: { notification: true, sound: false },
  });

  const { rules, activeAlerts, addRule, updateRule, removeRule, acknowledgeAlert, clearAlerts, triggerAlert } = useAlerts();
  const { riskScores, aircraft, ui } = useAppStore();

  // Monitor conditions and trigger alerts
  useEffect(() => {
    const checkAlerts = () => {
      rules.forEach(rule => {
        if (!rule.enabled) return;

        // Avoid spam - don't trigger same rule within 5 minutes
        if (rule.lastTriggered && Date.now() - rule.lastTriggered < 5 * 60 * 1000) return;

        switch (rule.type) {
          case 'risk-threshold':
            if (rule.conditions.riskScore) {
              const highRisks = riskScores.filter(risk => risk.riskScore >= rule.conditions.riskScore!);
              if (highRisks.length > 0) {
                const severity = rule.conditions.riskScore >= 8 ? 'critical' : 
                               rule.conditions.riskScore >= 6 ? 'high' : 'medium';
                triggerAlert(
                  rule.id,
                  `Risk threshold exceeded: ${highRisks.length} area(s) above ${rule.conditions.riskScore}`,
                  severity
                );
              }
            }
            break;

          case 'proximity':
            if (rule.conditions.location && rule.conditions.distance && ui.userLocation) {
              const distance = calculateDistance(
                ui.userLocation[0], ui.userLocation[1],
                rule.conditions.location[0], rule.conditions.location[1]
              );
              if (distance <= rule.conditions.distance) {
                triggerAlert(
                  rule.id,
                  `Approaching monitored area: ${distance.toFixed(1)}km away`,
                  'medium'
                );
              }
            }
            break;

          case 'altitude':
            if (rule.conditions.altitude) {
              const lowAircraft = aircraft.filter(ac => ac.altitude <= rule.conditions.altitude!);
              if (lowAircraft.length > 0) {
                triggerAlert(
                  rule.id,
                  `${lowAircraft.length} aircraft below ${rule.conditions.altitude}ft`,
                  'medium'
                );
              }
            }
            break;
        }
      });
    };

    const interval = setInterval(checkAlerts, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [rules, riskScores, aircraft, ui.userLocation, triggerAlert]);

  // Add new rule
  const handleAddRule = () => {
    if (!newRule.name) return;

    addRule(newRule as Omit<AlertRule, 'id' | 'createdAt'>);
    setNewRule({
      name: '',
      type: 'risk-threshold',
      enabled: true,
      conditions: {},
      actions: { notification: true, sound: false },
    });
    setShowAddForm(false);
  };

  // Get alert icon
  const getAlertIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return '🚨';
      case 'high': return '⚠️';
      case 'medium': return '⚡';
      case 'low': return 'ℹ️';
      default: return '🔔';
    }
  };

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-900/20';
      case 'high': return 'text-orange-400 bg-orange-900/20';
      case 'medium': return 'text-yellow-400 bg-yellow-900/20';
      case 'low': return 'text-blue-400 bg-blue-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  // Calculate distance between two points
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const unacknowledgedAlerts = activeAlerts.filter(alert => !alert.acknowledged);

  return (
    <div className="relative">
      {/* Alert Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-2 bg-navy-light hover:bg-navy-medium dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-lg transition-colors relative"
        title="Custom Alerts"
      >
        <span className="text-lg">🔔</span>
        <span className="text-sm">Alerts</span>
        {unacknowledgedAlerts.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full animate-pulse">
            {unacknowledgedAlerts.length}
          </span>
        )}
      </button>

      {/* Alert Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-96 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-600">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold">🔔 Custom Alerts</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="text-xs bg-accent-blue hover:bg-blue-600 text-white px-2 py-1 rounded transition-colors"
                >
                  + Add Rule
                </button>
                {activeAlerts.length > 0 && (
                  <button
                    onClick={clearAlerts}
                    className="text-xs bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded transition-colors"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {/* Active Alerts */}
            {activeAlerts.length > 0 && (
              <div className="p-4 border-b border-gray-600">
                <h4 className="text-sm font-bold text-white mb-2">Active Alerts</h4>
                <div className="space-y-2">
                  {activeAlerts.map(alert => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-lg border ${getSeverityColor(alert.severity)} ${
                        alert.acknowledged ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-lg">{getAlertIcon(alert.severity)}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white">{alert.message}</div>
                          <div className="text-xs text-gray-400 mt-1">
                            {new Date(alert.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                        {!alert.acknowledged && (
                          <button
                            onClick={() => acknowledgeAlert(alert.id)}
                            className="text-xs bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded transition-colors"
                          >
                            ✓
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add Rule Form */}
            {showAddForm && (
              <div className="p-4 border-b border-gray-600 bg-navy-dark dark:bg-gray-900">
                <h4 className="text-sm font-bold text-white mb-3">Add Alert Rule</h4>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={newRule.name || ''}
                    onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Rule name..."
                    className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                  />
                  
                  <select
                    value={newRule.type || 'risk-threshold'}
                    onChange={(e) => setNewRule(prev => ({ ...prev, type: e.target.value as AlertRule['type'] }))}
                    className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                  >
                    <option value="risk-threshold">Risk Threshold</option>
                    <option value="proximity">Proximity Alert</option>
                    <option value="altitude">Altitude Alert</option>
                  </select>

                  {newRule.type === 'risk-threshold' && (
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={newRule.conditions?.riskScore || ''}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        conditions: { ...prev.conditions, riskScore: parseFloat(e.target.value) }
                      }))}
                      placeholder="Risk score threshold (0-10)"
                      className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                    />
                  )}

                  {newRule.type === 'altitude' && (
                    <input
                      type="number"
                      min="0"
                      max="50000"
                      step="100"
                      value={newRule.conditions?.altitude || ''}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        conditions: { ...prev.conditions, altitude: parseInt(e.target.value) }
                      }))}
                      placeholder="Altitude threshold (feet)"
                      className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                    />
                  )}

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm text-white">
                      <input
                        type="checkbox"
                        checked={newRule.actions?.notification || false}
                        onChange={(e) => setNewRule(prev => ({
                          ...prev,
                          actions: { ...prev.actions, notification: e.target.checked, sound: prev.actions?.sound || false }
                        }))}
                        className="rounded"
                      />
                      Notification
                    </label>
                    <label className="flex items-center gap-2 text-sm text-white">
                      <input
                        type="checkbox"
                        checked={newRule.actions?.sound || false}
                        onChange={(e) => setNewRule(prev => ({
                          ...prev,
                          actions: { ...prev.actions, sound: e.target.checked, notification: prev.actions?.notification || false }
                        }))}
                        className="rounded"
                      />
                      Sound
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleAddRule}
                      disabled={!newRule.name}
                      className="flex-1 bg-accent-green hover:bg-green-600 disabled:bg-gray-500 text-white px-3 py-2 rounded text-sm transition-colors"
                    >
                      Add Rule
                    </button>
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Alert Rules */}
            <div className="p-4">
              <h4 className="text-sm font-bold text-white mb-2">Alert Rules ({rules.length})</h4>
              {rules.length === 0 ? (
                <div className="text-center text-gray-400 py-4">
                  <div className="text-2xl mb-2">🔔</div>
                  <div className="text-sm">No alert rules configured</div>
                  <div className="text-xs mt-1">Click "Add Rule" to create your first alert</div>
                </div>
              ) : (
                <div className="space-y-2">
                  {rules.map(rule => (
                    <div
                      key={rule.id}
                      className="p-3 bg-navy-light dark:bg-gray-700 rounded-lg border border-gray-600"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h5 className="text-white font-medium">{rule.name}</h5>
                            <span className={`text-xs px-2 py-1 rounded ${
                              rule.enabled ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'
                            }`}>
                              {rule.enabled ? 'ON' : 'OFF'}
                            </span>
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {rule.type.replace('-', ' ').toUpperCase()}
                            {rule.lastTriggered && (
                              <span className="ml-2">
                                Last: {new Date(rule.lastTriggered).toLocaleTimeString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => updateRule(rule.id, { enabled: !rule.enabled })}
                            className="text-xs bg-gray-600 hover:bg-gray-500 text-white px-2 py-1 rounded transition-colors"
                          >
                            {rule.enabled ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => removeRule(rule.id)}
                            className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};