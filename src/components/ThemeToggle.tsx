/**
 * Theme Toggle - Switch between dark and light modes
 */

import React from 'react';
import { useTheme } from '../hooks/useTheme';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-2 p-2 rounded-lg bg-navy-light hover:bg-navy-medium dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      <span className="text-lg">
        {theme === 'dark' ? '☀️' : '🌙'}
      </span>
      <span className="text-sm text-white dark:text-gray-200">
        {theme === 'dark' ? 'Light' : 'Dark'}
      </span>
    </button>
  );
};