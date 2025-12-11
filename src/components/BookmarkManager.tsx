/**
 * BookmarkManager - Save and manage favorite locations
 */

import React, { useState } from 'react';
import { create } from 'zustand';
import { useAppStore } from '../store/useAppStore';

interface Bookmark {
  id: string;
  name: string;
  coordinates: [number, number];
  type: 'airport' | 'location' | 'risk-zone';
  description?: string;
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
  createdAt: number;
}

interface BookmarkState {
  bookmarks: Bookmark[];
  addBookmark: (bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => void;
  removeBookmark: (id: string) => void;
  updateBookmark: (id: string, updates: Partial<Bookmark>) => void;
}

const useBookmarks = create<BookmarkState>((set) => {
  // Load from localStorage
  const loadBookmarks = (): Bookmark[] => {
    try {
      const saved = localStorage.getItem('aero-aviary-bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  // Save to localStorage
  const saveBookmarks = (bookmarks: Bookmark[]) => {
    localStorage.setItem('aero-aviary-bookmarks', JSON.stringify(bookmarks));
  };

  return {
    bookmarks: loadBookmarks(),
    
    addBookmark: (bookmark) => {
      const newBookmark: Bookmark = {
        ...bookmark,
        id: `bookmark-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        createdAt: Date.now(),
      };
      
      set((state) => {
        const newBookmarks = [...state.bookmarks, newBookmark];
        saveBookmarks(newBookmarks);
        return { bookmarks: newBookmarks };
      });
    },
    
    removeBookmark: (id) => {
      set((state) => {
        const newBookmarks = state.bookmarks.filter(b => b.id !== id);
        saveBookmarks(newBookmarks);
        return { bookmarks: newBookmarks };
      });
    },
    
    updateBookmark: (id, updates) => {
      set((state) => {
        const newBookmarks = state.bookmarks.map(b => 
          b.id === id ? { ...b, ...updates } : b
        );
        saveBookmarks(newBookmarks);
        return { bookmarks: newBookmarks };
      });
    },
  };
});

export const BookmarkManager: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBookmarkName, setNewBookmarkName] = useState('');
  const [newBookmarkDescription, setNewBookmarkDescription] = useState('');
  
  const { bookmarks, addBookmark, removeBookmark } = useBookmarks();
  const { ui, setUserLocation } = useAppStore();

  // Add current location as bookmark
  const addCurrentLocation = () => {
    if (!ui.userLocation) return;

    const name = newBookmarkName || `Location ${bookmarks.length + 1}`;
    
    addBookmark({
      name,
      coordinates: ui.userLocation,
      type: 'location',
      description: newBookmarkDescription || `Saved location at ${ui.userLocation[0].toFixed(4)}, ${ui.userLocation[1].toFixed(4)}`,
    });

    setNewBookmarkName('');
    setNewBookmarkDescription('');
    setShowAddForm(false);
  };

  // Navigate to bookmark
  const goToBookmark = (bookmark: Bookmark) => {
    setUserLocation(bookmark.coordinates);
    setIsOpen(false);
  };

  // Get bookmark icon
  const getBookmarkIcon = (type: Bookmark['type']) => {
    switch (type) {
      case 'airport': return '✈️';
      case 'location': return '📍';
      case 'risk-zone': return '⚠️';
      default: return '📌';
    }
  };

  // Get risk level color
  const getRiskColor = (riskLevel?: Bookmark['riskLevel']) => {
    switch (riskLevel) {
      case 'critical': return 'text-red-400';
      case 'high': return 'text-orange-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="relative">
      {/* Bookmark Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-2 bg-navy-light hover:bg-navy-medium dark:bg-gray-700 dark:hover:bg-gray-600 text-white rounded-lg transition-colors"
        title="Manage Bookmarks"
      >
        <span className="text-lg">📚</span>
        <span className="text-sm">Bookmarks</span>
        {bookmarks.length > 0 && (
          <span className="bg-accent-blue text-white text-xs px-2 py-1 rounded-full">
            {bookmarks.length}
          </span>
        )}
      </button>

      {/* Bookmark Panel */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-navy-medium dark:bg-gray-800 border border-gray-600 rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-600">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-bold">📚 Bookmarks</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  disabled={!ui.userLocation}
                  className="text-xs bg-accent-blue hover:bg-blue-600 disabled:bg-gray-500 text-white px-2 py-1 rounded transition-colors"
                  title={ui.userLocation ? 'Add current location' : 'Enable location to bookmark'}
                >
                  + Add
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>

          {/* Add Bookmark Form */}
          {showAddForm && ui.userLocation && (
            <div className="p-4 border-b border-gray-600 bg-navy-dark dark:bg-gray-900">
              <div className="space-y-3">
                <input
                  type="text"
                  value={newBookmarkName}
                  onChange={(e) => setNewBookmarkName(e.target.value)}
                  placeholder="Bookmark name..."
                  className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                />
                <input
                  type="text"
                  value={newBookmarkDescription}
                  onChange={(e) => setNewBookmarkDescription(e.target.value)}
                  placeholder="Description (optional)..."
                  className="w-full px-3 py-2 bg-navy-light dark:bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-accent-blue"
                />
                <div className="flex gap-2">
                  <button
                    onClick={addCurrentLocation}
                    className="flex-1 bg-accent-green hover:bg-green-600 text-white px-3 py-2 rounded text-sm transition-colors"
                  >
                    Save Location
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

          {/* Bookmark List */}
          <div className="max-h-64 overflow-y-auto">
            {bookmarks.length === 0 ? (
              <div className="p-4 text-center text-gray-400">
                <div className="text-2xl mb-2">📍</div>
                <div className="text-sm">No bookmarks yet</div>
                <div className="text-xs mt-1">
                  {ui.userLocation ? 'Click "Add" to save current location' : 'Enable location to start bookmarking'}
                </div>
              </div>
            ) : (
              bookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="p-3 border-b border-gray-600 last:border-b-0 hover:bg-navy-light dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg mt-1">
                      {getBookmarkIcon(bookmark.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-white font-medium truncate">
                          {bookmark.name}
                        </h4>
                        {bookmark.riskLevel && (
                          <span className={`text-xs ${getRiskColor(bookmark.riskLevel)}`}>
                            {bookmark.riskLevel.toUpperCase()}
                          </span>
                        )}
                      </div>
                      {bookmark.description && (
                        <p className="text-gray-400 text-sm mt-1 truncate">
                          {bookmark.description}
                        </p>
                      )}
                      <div className="text-gray-500 text-xs mt-1">
                        {bookmark.coordinates[0].toFixed(4)}, {bookmark.coordinates[1].toFixed(4)}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => goToBookmark(bookmark)}
                        className="text-xs bg-accent-blue hover:bg-blue-600 text-white px-2 py-1 rounded transition-colors"
                        title="Go to location"
                      >
                        Go
                      </button>
                      <button
                        onClick={() => removeBookmark(bookmark.id)}
                        className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors"
                        title="Remove bookmark"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};