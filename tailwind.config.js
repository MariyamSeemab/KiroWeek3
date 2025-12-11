/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'navy-dark': '#0a1929',
        'navy-medium': '#1a2332',
        'navy-light': '#2a3342',
        'accent-blue': '#00d4ff',
        'accent-cyan': '#00ffff',
        'accent-green': '#00ff88',
        'accent-red': '#ff4444',
        'accent-yellow': '#ffcc00',
      },
    },
  },
  plugins: [],
}
