/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: '#F7F6F2',
        card: '#FFFFFF',
        hairline: '#E6E3DC',
        ink: '#1C1B19',
        muted: '#57534C',
        pen: '#C62828',
        dark: {
          paper: '#161513',
          card: '#1F1E1B',
          hairline: '#33302A',
          ink: '#F0EDE6',
          muted: '#A39E93',
          pen: '#E05252',
        },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'ui-serif', 'serif'],
      },
      boxShadow: {
        paper: '0 1px 0 rgba(28, 27, 25, 0.04), 0 8px 24px rgba(28, 27, 25, 0.06)',
      },
    },
  },
  plugins: [],
};
