/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        // LiftingSocial's own site fonts: Outfit for display/headings,
        // Inter for UI/sans, IBM Plex Sans for body copy.
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Primary palette: blue (accent), white, black. Slate is a
        // utility gray for borders/secondary text only, not a brand color.
        accent: {
          DEFAULT: '#233dff',
          hover: '#1c31d9',
        },
        navy: '#000000',
        cloud: '#ffffff',
        charcoal: '#000000',
      },
    },
  },
  plugins: [],
};
