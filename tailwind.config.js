import tailwindcssAnimate from 'tailwindcss-animate'
import typography from '@tailwindcss/typography'

/** @type {import('tailwindcss').Config} */
const c = (v) => `hsl(var(--${v}) / <alpha-value>)`
// Words and edges in the member's colour. --primary itself is the fill, which may be too bright to read.
const primaryInk = { DEFAULT: 'hsl(var(--primary-text, var(--primary)) / <alpha-value>)', foreground: c('primary-foreground') }
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      textColor: { primary: primaryInk },
      borderColor: { primary: { ...primaryInk, border: 'var(--primary-border)' } },
      borderRadius: { lg: '.5625rem', md: '.375rem', sm: '.1875rem' },
      colors: {
        background: c('background'), foreground: c('foreground'), border: c('border'), input: c('input'), ring: c('ring'),
        card: { DEFAULT: c('card'), foreground: c('card-foreground'), border: 'hsl(var(--card-border) / <alpha-value>)' },
        popover: { DEFAULT: c('popover'), foreground: c('popover-foreground'), border: 'hsl(var(--popover-border) / <alpha-value>)' },
        primary: { DEFAULT: c('primary'), foreground: c('primary-foreground'), border: 'var(--primary-border)' },
        secondary: { DEFAULT: c('secondary'), foreground: c('secondary-foreground'), border: 'var(--secondary-border)' },
        muted: { DEFAULT: c('muted'), foreground: c('muted-foreground'), border: 'var(--muted-border)' },
        accent: { DEFAULT: c('accent'), foreground: c('accent-foreground'), border: 'var(--accent-border)' },
        destructive: { DEFAULT: c('destructive'), foreground: c('destructive-foreground'), text: c('destructive-text'), border: 'var(--destructive-border)' },
        chart: { 1: c('chart-1'), 2: c('chart-2'), 3: c('chart-3'), 4: c('chart-4'), 5: c('chart-5') },
        sidebar: { DEFAULT: c('sidebar'), foreground: c('sidebar-foreground'), border: c('sidebar-border'), primary: c('sidebar-primary'), 'primary-foreground': c('sidebar-primary-foreground'), accent: c('sidebar-accent'), 'accent-foreground': c('sidebar-accent-foreground'), ring: c('sidebar-ring') },
        status: { completed: c('status-completed'), current: c('status-current'), locked: c('status-locked') },
      },
      fontFamily: { sans: ['var(--font-sans)'], serif: ['var(--font-serif)'], mono: ['var(--font-mono)'] },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        shimmer: { '0%': { backgroundPosition: '-1000px 0' }, '100%': { backgroundPosition: '1000px 0' } },
      },
      animation: { 'accordion-down': 'accordion-down 0.2s ease-out', 'accordion-up': 'accordion-up 0.2s ease-out', shimmer: 'shimmer 2s infinite linear' },
    },
  },
  plugins: [tailwindcssAnimate, typography],
}
