/**
 * Design tokens live in app/globals.css (@theme).
 * This file documents semantic names for the Bloomreach-aligned palette.
 */
import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'br-yellow': '#F5DF0F',
        'br-ink': '#14213D',
        'br-page': '#F4F5F7',
        'br-surface': '#F4F5F7',
        'br-white': '#FFFFFF',
        'br-border': '#E4E7EC',
        'br-muted': '#5B657A',
        'br-success': '#1F7A4C',
        'br-warning': '#9A6700',
        'br-danger': '#B42318'
      },
      maxWidth: {
        content: '1100px'
      }
    }
  },
  plugins: []
};

export default config;
