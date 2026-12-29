import React, { useState } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import RefreshIcon from '@mui/icons-material/Refresh';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import { api, waitForJob } from '../api';
import useApi from '../useApi';

export default function AppHeader({ onIngested }) {
  const { data: dash, reload } = useApi('/api/dashboard');
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState(null);

  async function runIngest() {
    setRunning(true);
    try {
      const job = await api('/api/jobs/ingest', { method: 'POST' });
      const done = await waitForJob(job.id);
      if (done.state === 'SUCCEEDED') {
        setToast({ severity: 'success', text: `Pipeline ${done.result?.status ?? 'done'} — as of ${done.result?.asOf ?? '?'}` });
      } else {
        setToast({ severity: 'error', text: `Pipeline failed: ${done.message}` });
      }
      reload();
      onIngested();
    } catch (e) {
      setToast({ severity: 'error', text: e.message });
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid #e6e5e0' }}>
        <Toolbar variant="dense" sx={{ gap: 1.5 }}>
          <QueryStatsIcon color="primary" />
          <Typography variant="h6" sx={{ fontSize: 17 }}>Valuation Scanner</Typography>
          {dash?.synthetic && <Chip size="small" color="warning" label="SYNTHETIC DATA — fixture provider" />}
          <Box sx={{ flexGrow: 1 }} />
          {dash?.asOf && (
            <Typography variant="body2" color="text.secondary">
              Data as of <b>{dash.asOf}</b> · provider <b>{dash.provider}</b>
            </Typography>
          )}
          <Button size="small" variant="outlined" startIcon={<RefreshIcon />} disabled={running} onClick={runIngest}>
            {running ? 'Running…' : 'Run ingestion'}
          </Button>
        </Toolbar>
      </AppBar>
      <Snackbar open={Boolean(toast)} autoHideDuration={6000} onClose={() => setToast(null)}>
        {toast ? <Alert severity={toast.severity} onClose={() => setToast(null)}>{toast.text}</Alert> : undefined}
      </Snackbar>
    </>
  );
}
