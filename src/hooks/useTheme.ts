/**
 * Theme hook for dark/light mode management
 */

import { create } from 'zustand';

interface ThemeState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: 'dark', // Default to dark theme
  
  toggleTheme: () => {
    const newTheme = get().theme === 'light' ? 'dark' : 'light';
    set({ theme: newTheme });
    
    // Apply theme to document
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    // Save to localStorage
    localStorage.setItem('aero-aviary-theme', newTheme);
  },
  
  setTheme: (theme) => {
    set({ theme });
    
    // Apply theme to document
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    // Save to localStorage
    localStorage.setItem('aero-aviary-theme', theme);
  },
}));

// Initialize theme from localStorage
const savedTheme = localStorage.getItem('aero-aviary-theme') as 'light' | 'dark' | null;
if (savedTheme) {
  useTheme.getState().setTheme(savedTheme);
}