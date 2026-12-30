import React from 'react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import DashboardIcon from '@mui/icons-material/SpaceDashboard';
import TableChartIcon from '@mui/icons-material/TableChart';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import BookmarksIcon from '@mui/icons-material/Bookmarks';
import ListAltIcon from '@mui/icons-material/ListAlt';
import FilterAltIcon from '@mui/icons-material/FilterAltOutlined';
import TuneIcon from '@mui/icons-material/Tune';
import TimelineIcon from '@mui/icons-material/Timeline';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';

const ITEMS = [
  { page: 'Dashboard', icon: <DashboardIcon /> },
  { page: 'Screener', icon: <TableChartIcon /> },
  { page: 'Screens', icon: <FilterAltIcon /> },
  { page: 'Anomalies', icon: <WarningAmberIcon /> },
  { page: 'Watchlists', icon: <BookmarksIcon /> },
  { page: 'Tickers', icon: <ListAltIcon /> },
  { page: 'Scoring', icon: <TuneIcon /> },
  { page: 'Backtests', icon: <TimelineIcon /> },
  { page: 'Data health', icon: <MonitorHeartIcon /> },
];

export default function LeftNav({ width, page, onNavigate }) {
  return (
    <Box component="nav" sx={{ width, flexShrink: 0, borderRight: '1px solid #e6e5e0', minHeight: 'calc(100vh - 48px)', bgcolor: '#fff' }}>
      <List dense sx={{ pt: 1 }}>
        {ITEMS.map((it) => (
          <ListItemButton key={it.page} selected={page === it.page} onClick={() => onNavigate(it.page)} sx={{ mx: 1, borderRadius: 1 }}>
            <ListItemIcon sx={{ minWidth: 34 }}>{it.icon}</ListItemIcon>
            <ListItemText primary={it.page} />
          </ListItemButton>
        ))}
      </List>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ px: 2, pt: 2, lineHeight: 1.4 }}>
        Discover with mathematics, investigate with AI, decide with human judgment. Scores are relative ranks — not
        recommendations, probabilities or fair values.
      </Typography>
    </Box>
  );
}
