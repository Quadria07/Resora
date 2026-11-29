/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { navy: { 950: '#060f1e', 900: '#0a1a30', 800: '#102642', 700: '#17335a', 600: '#21467a' } },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      keyframes: {
        float: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(34px,-26px) scale(1.12)' } },
        shimmer: { '0%': { backgroundPosition: '0% 50%' }, '100%': { backgroundPosition: '200% 50%' } },
        pulseGlow: { '0%,100%': { opacity: 0.5 }, '50%': { opacity: 1 } },
      },
      animation: { float: 'float 14s ease-in-out infinite', 'float-slow': 'float 20s ease-in-out infinite reverse', shimmer: 'shimmer 6s linear infinite', glow: 'pulseGlow 3s ease-in-out infinite' },
    },
  },
}
