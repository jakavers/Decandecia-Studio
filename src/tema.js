import { defineTheme } from '@astryxdesign/core/theme'

// Cada color va como [claro, oscuro].
export const tema = defineTheme({
  name: 'decadencia',
  typography: {
    scale: { base: 15, ratio: 1.2 },
    body: { family: 'Lexend Variable', fallbacks: 'system-ui, sans-serif' },
    heading: { family: 'Michroma', fallbacks: 'system-ui, sans-serif' },
  },
  radius: { base: 4, multiplier: 1.25 },
  tokens: {
    '--color-background-body': ['#ffffff', '#000000'],
    '--color-background-surface': ['#ffffff', '#081018'],
    '--color-background-card': ['#f1f9fe', '#0a141d'],
    '--color-background-popover': ['#ffffff', '#0f1c27'],
    '--color-background-muted': ['#e4f4fd', '#10202c'],
    '--color-text-primary': ['#06141d', '#f2faff'],
    '--color-text-secondary': ['#47606f', '#a3bac8'],
    '--color-icon-primary': ['#06141d', '#f2faff'],
    '--color-icon-secondary': ['#47606f', '#a3bac8'],
    '--color-accent': ['#0b76b0', '#7cd0f7'],
    '--color-on-accent': ['#ffffff', '#00202f'],
    '--color-accent-muted': ['#cdebfb', '#12384c'],
    '--color-text-accent': ['#0b6a9e', '#8dd8fa'],
    '--color-icon-accent': ['#0b76b0', '#7cd0f7'],
    '--color-info': ['#0b76b0', '#7cd0f7'],
    '--color-on-info': ['#ffffff', '#00202f'],
    '--size-element-lg': '44px',
    '--color-neutral': ['#ddeffa', '#142735'],
    '--color-border': ['#d3e8f4', '#17303f'],
    '--color-border-emphasized': ['#a9cfe4', '#2b5068'],
    '--color-border-control': ['#7295a8', '#54798f'],
  },
})
