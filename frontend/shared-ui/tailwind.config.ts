import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../../apps/*/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'hsl(221, 83%, 53%)', // #2563EB
        secondary: 'hsl(199, 89%, 48%)', // #0EA5E9
        success: 'hsl(142, 71%, 45%)', // #22C55E
        warning: 'hsl(38, 92%, 50%)', // #F59E0B
        danger: 'hsl(0, 84%, 60%)', // #EF4444
        dark: 'hsl(222, 47%, 11%)', // #0F172A
        light: 'hsl(210, 40%, 98%)', // #F8FAFC
        muted: 'hsl(215, 16%, 47%)', // #64748B
        border: 'hsl(214, 32%, 91%)', // #E2E8F0
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
      boxShadow: {
        sm: '0px 1px 2px 0px rgba(15, 23, 42, 0.05)',
        md: '0px 4px 6px -1px rgba(15, 23, 42, 0.1), 0px 2px 4px -2px rgba(15, 23, 42, 0.05)',
        lg: '0px 10px 15px -3px rgba(15, 23, 42, 0.1), 0px 4px 6px -4px rgba(15, 23, 42, 0.1)',
        '2xl': '0px 25px 50px -12px rgba(15, 23, 42, 0.25)',
      },
      borderRadius: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
      },
    },
  },
  plugins: [],
};

export default config;
