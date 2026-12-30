import React, { useEffect, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import theme from './theme';
import AppHeader from './components/AppHeader';
import LeftNav from './components/LeftNav';
import DashboardPage from './components/DashboardPage';
import ScreenerPage from './components/ScreenerPage';
import CompanyPage from './components/CompanyPage';
import AnomaliesPage from './components/AnomaliesPage';
import WatchlistsPage from './components/WatchlistsPage';
import TickersPage from './components/TickersPage';
import ScreensPage from './components/ScreensPage';
import StrategiesPage from './components/StrategiesPage';
import BacktestsPage from './components/BacktestsPage';
import HealthPage from './components/HealthPage';

const DRAWER_WIDTH = 220;

// No router: `page` selects the view; `companyId` (when set) takes over the main
// area with the company detail page, like an in-app drill-down.
export default function App() {
  const [page, setPage] = useState('Dashboard');
  const [companyId, setCompanyId] = useState(null);
  // Bumped after an ingestion job finishes so every page refetches.
  const [refreshKey, setRefreshKey] = useState(0);

  function navigate(p) {
    setCompanyId(null);
    setPage(p);
  }

  const open = (id) => setCompanyId(id);
  // Opening a company (or going back) starts at the top, where its summary is.
  useEffect(() => { window.scrollTo(0, 0); }, [companyId, page]);
  const k = `${page}-${refreshKey}`;

  let content;
  if (companyId) content = <CompanyPage id={companyId} onBack={() => setCompanyId(null)} key={`c-${companyId}-${refreshKey}`} />;
  else if (page === 'Dashboard') content = <DashboardPage key={k} onOpenCompany={open} onNavigate={navigate} />;
  else if (page === 'Screener') content = <ScreenerPage key={k} onOpenCompany={open} />;
  else if (page === 'Screens') content = <ScreensPage key={k} onOpenCompany={open} />;
  else if (page === 'Anomalies') content = <AnomaliesPage key={k} onOpenCompany={open} />;
  else if (page === 'Watchlists') content = <WatchlistsPage key={k} onOpenCompany={open} />;
  else if (page === 'Tickers') content = <TickersPage key={k} onOpenCompany={open} />;
  else if (page === 'Scoring') content = <StrategiesPage key={k} />;
  else if (page === 'Backtests') content = <BacktestsPage key={k} />;
  else content = <HealthPage key={k} />;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppHeader onIngested={() => setRefreshKey((k) => k + 1)} />
      <Box sx={{ display: 'flex' }}>
        <LeftNav width={DRAWER_WIDTH} page={companyId ? null : page} onNavigate={navigate} />
        <Box component="main" sx={{ flexGrow: 1, p: 3, minWidth: 0, maxWidth: 1500 }}>
          {content}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
