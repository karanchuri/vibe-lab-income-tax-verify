import { createTheme } from '@mui/material/styles'

export function buildTheme(mode: 'light' | 'dark') {
  const isDark = mode === 'dark'
  return createTheme({
    palette: {
      mode,
      primary: { main: isDark ? '#7DDBB6' : '#0F3D4C' },
      secondary: { main: isDark ? '#F2C14E' : '#B45309' },
      background: {
        default: isDark ? '#0B1418' : '#F4F0E6',
        paper: isDark ? '#122027' : '#FFFCF6',
      },
      success: { main: '#1F8A5B' },
      warning: { main: '#C47B17' },
      error: { main: '#B42318' },
    },
    typography: {
      fontFamily: '"Source Sans 3", "Segoe UI", sans-serif',
      h4: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 600 },
      h5: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 600 },
      h6: { fontFamily: '"Fraunces", Georgia, serif', fontWeight: 600 },
    },
    shape: { borderRadius: 14 },
    components: {
      MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 700 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    },
  })
}
