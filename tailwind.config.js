/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        navy: {
          900: '#0F172A',
          800: '#1E293B',
          700: '#0B57D0'
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          500: '#1A85FF',
          600: '#0B70E5',
          700: '#0759BC'
        },
        surface: {
          bg: '#EEF4FA',
          card: '#FFFFFF'
        }
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 16px rgba(11, 112, 229, 0.10)',
        pill: '0 4px 14px rgba(11, 112, 229, 0.28)'
      }
    }
  },
  plugins: []
};
