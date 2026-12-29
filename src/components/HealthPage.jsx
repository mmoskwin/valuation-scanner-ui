import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import useApi from '../useApi';
import { api } from '../api';
import { fmtDateTime } from '../format';
import { Loading, PageTitle, Section } from './common';

const yes = (b) => <Chip size="small" variant="outlined" color={b ? 'success' : 'default'} label={b ? 'yes' : 'no'} sx={{ height: 20 }} />;

export default function HealthPage() {
  const { data: d, error, loading } = useApi('/api/health/providers');
  const { data: research } = useApi('/api/research/status');
  const [integrity, setIntegrity] = useState(null);
  const [msg, setMsg] = useState(null);

  async function check() {
    try { setIntegrity(await api('/api/admin/integrity')); } catch (e) { setMsg({ s: 'error', t: e.message }); }
  }
  async function backup() {
    try {
      const r = await api('/api/admin/backup', { method: 'POST' });
      setMsg({ s: 'success', t: `Backup written to ${r.path}` });
    } catch (e) { setMsg({ s: 'error', t: e.message }); }
  }

  if (!d) return <Loading loading={loading} error={error} />;
  const c = d.capabilities;
  return (
    <>
      <PageTitle title="Data health" subtitle={`Provider ${d.provider} · database ${d.database}`}
        actions={<Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" variant="outlined" href="/api/reports/daily.md" target="_blank">Daily report (Markdown)</Button>
          <Button size="small" variant="outlined" onClick={check}>Integrity check</Button>
          <Button size="small" variant="contained" onClick={backup}>Back up database</Button>
        </Box>} />
      {msg && <Alert severity={msg.s} sx={{ mb: 2 }} onClose={() => setMsg(null)}>{msg.t}</Alert>}
      {integrity && (
        <Alert severity={integrity.ok ? 'success' : 'error'} sx={{ mb: 2 }}>
          integrity_check: {integrity.integrityCheck.join(', ')} · foreign key violations: {integrity.foreignKeyViolations} · journal {integrity.journalMode}
        </Alert>
      )}
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Section title="Provider capabilities">
            <Table size="small"><TableBody>
              {[['Prices', c.prices], ['Adjusted prices', c.adjustedPrices], ['Financials', c.financials], ['Estimates', c.estimates],
                ['Point-in-time estimate history', c.pointInTimeEstimates], ['Long-term growth', c.longTermGrowth],
                ['Revision counts', c.revisionCounts], ['Total-return series', c.totalReturn]].map(([k, v]) => (
                <TableRow key={k}><TableCell>{k}</TableCell><TableCell align="right">{yes(v)}</TableCell></TableRow>
              ))}
            </TableBody></Table>
            <Typography variant="subtitle2" sx={{ mt: 1.5 }}>Unavailable</Typography>
            {c.unavailableFields.map((f) => <Typography key={f} variant="body2" color="text.secondary">• {f}</Typography>)}
            <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>Licence: {c.licenseNote}</Typography>
          </Section>
          <Section title="Schedule & research">
            <Typography variant="body2">Ingestion cron <code>{d.schedule.cron}</code> ({d.schedule.timezone}), {d.schedule.enabled ? 'enabled' : 'disabled'}; exchange holidays are skipped.</Typography>
            {research && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Research client: <b>{research.isAi ? `local LLM ${research.model} at ${research.baseUrl}` : 'fixture template (not AI)'}</b> — {research.available ? 'available' : 'unavailable'};
                automatic research after ingestion {research.autoResearchEnabled ? `on (top ${research.maxCompaniesPerRun})` : 'off'}.
              </Typography>
            )}
          </Section>
        </Grid>
        <Grid item xs={12} md={6}>
          <Section title="Row counts">
            <Table size="small"><TableBody>
              {Object.entries(d.rowCounts).map(([k, v]) => <TableRow key={k}><TableCell>{k}</TableCell><TableCell align="right">{v.toLocaleString()}</TableCell></TableRow>)}
            </TableBody></Table>
          </Section>
        </Grid>
      </Grid>
      <Section title="Ingestion runs">
        <Table size="small">
          <TableHead><TableRow><TableCell>#</TableCell><TableCell>Trigger</TableCell><TableCell>Started</TableCell><TableCell>Finished</TableCell><TableCell>Status</TableCell><TableCell>As of</TableCell><TableCell>Counts</TableCell><TableCell>Errors</TableCell></TableRow></TableHead>
          <TableBody>
            {d.runs.map((r) => (
              <TableRow key={r.id}>
                <TableCell>{r.id}</TableCell><TableCell>{r.trigger}</TableCell><TableCell>{fmtDateTime(r.startedAt)}</TableCell><TableCell>{fmtDateTime(r.finishedAt)}</TableCell>
                <TableCell><Chip size="small" variant="outlined" color={r.status?.startsWith('COMPLETED') ? 'success' : r.status === 'RUNNING' ? 'info' : 'error'} label={r.status} sx={{ height: 20 }} /></TableCell>
                <TableCell>{r.asOf || '—'}</TableCell>
                <TableCell sx={{ fontSize: 11 }}>{r.counts ? Object.entries(r.counts).map(([k, v]) => `${k}=${v}`).join(' ') : ''}</TableCell>
                <TableCell sx={{ fontSize: 11, color: 'error.main', maxWidth: 240 }}>{r.errorSummary}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <Section title="Freshness by security">
        <Table size="small">
          <TableHead><TableRow><TableCell>Ticker</TableCell><TableCell>Latest price</TableCell><TableCell>Latest fiscal period</TableCell><TableCell>Latest consensus</TableCell></TableRow></TableHead>
          <TableBody>
            {d.freshness.map((f) => (
              <TableRow key={f.securityId}><TableCell>{f.ticker}</TableCell><TableCell>{f.latestPrice || '—'}</TableCell>
                <TableCell>{f.latestFinancial || '—'}</TableCell><TableCell>{f.latestEstimate || <Chip size="small" variant="outlined" label="no coverage" sx={{ height: 20 }} />}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </>
  );
}
