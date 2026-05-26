export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: { 950: '#0a0a0f', 900: '#12121a', 800: '#1c1c28', 700: '#26263a', 600: '#3a3a52' },
        gold: { 400: '#f5c842', 500: '#e8b800', 600: '#c99a00' },
      }
    }
  },
  plugins: []
}
