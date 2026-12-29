import { createTheme } from '@mui/material/styles';

// Chart roles (validated categorical slots 1–4, light mode; see LineChart.jsx).
export const VIZ = {
  surface: '#fcfcfb',
  grid: '#e6e5e0',
  axis: '#8a8984',
  textPrimary: '#0b0b0b',
  textSecondary: '#52514e',
  series: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'],
};

// Status palette — never reused for series; always paired with a label/icon.
export const STATUS = {
  good: '#0ca30c',
  warning: '#fab219',
  serious: '#ec835a',
  critical: '#d03b3b',
};

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1c5cab' },
    secondary: { main: '#52514e' },
    background: { default: '#f5f5f2', paper: '#ffffff' },
    text: { primary: '#0b0b0b', secondary: '#52514e' },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontSize: 13,
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
  },
  components: {
    MuiTableCell: {
      styleOverrides: {
        root: { padding: '6px 10px', borderColor: '#ecebe6' },
        head: { fontWeight: 700, color: '#52514e', whiteSpace: 'nowrap', background: '#fafaf8' },
      },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
  },
});

export default theme;
