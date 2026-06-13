import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../shared-ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'rgb(37, 99, 235)', // #2563EB
        secondary: 'rgb(14, 165, 233)', // #0EA5E9
        success: 'rgb(34, 197, 94)', // #22C55E
        warning: 'rgb(245, 158, 11)', // #F59E0B
        danger: 'rgb(239, 68, 68)', // #EF4444
        dark: 'rgb(15, 23, 42)', // #0F172A
        light: 'rgb(248, 250, 252)', // #F8FAFC
        muted: 'rgb(100, 116, 139)', // #64748B
        border: 'rgb(226, 232, 240)', // #E2E8F0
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
