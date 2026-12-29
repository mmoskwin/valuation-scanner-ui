import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import useApi from '../useApi';
import { api, waitForJob } from '../api';
import { fmtDateTime, fmtPct } from '../format';
import { Loading, PageTitle, Section } from './common';
import LineChart from './LineChart';

const STATUS_COLOR = { COMPLETED: 'success', BLOCKED: 'warning', FAILED: 'error', RUNNING: 'info' };

function StatsTable({ variants }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Variant</TableCell><TableCell align="right">Cumulative</TableCell><TableCell align="right">CAGR</TableCell>
          <TableCell align="right">Volatility</TableCell><TableCell align="right">Sharpe</TableCell><TableCell align="right">Max drawdown</TableCell>
          <TableCell align="right">Turnover / yr</TableCell><TableCell align="right">Trades</TableCell><TableCell align="right">Slot fill</TableCell><TableCell align="right">Costs</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {variants.map((v) => (
          <TableRow key={v.name}>
            <TableCell><b>{v.name}</b><Typography variant="caption" color="text.secondary" component="div">{v.description}</Typography></TableCell>
            <TableCell align="right">{fmtPct(v.stats.cumulativeReturn)}</TableCell>
            <TableCell align="right">{fmtPct(v.stats.cagr)}</TableCell>
            <TableCell align="right">{fmtPct(v.stats.annualVolatility)}</TableCell>
            <TableCell align="right">{v.stats.sharpe.toFixed(2)}</TableCell>
            <TableCell align="right">{fmtPct(v.stats.maxDrawdown)}</TableCell>
            <TableCell align="right">{fmtPct(v.stats.annualTurnover, 0)}</TableCell>
            <TableCell align="right">{v.stats.tradeCount}</TableCell>
            <TableCell align="right">{fmtPct(v.stats.avgCoverage, 0)}</TableCell>
            <TableCell align="right">${v.stats.totalCosts.toFixed(0)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RunDetail({ id }) {
  const { data: r, error, loading } = useApi(`/api/backtests/${id}`);
  if (!r) return <Loading loading={loading} error={error} />;
  const variants = r.result?.variants || [];
  // Fixed entity order -> fixed colors: strategy, peg-only, equal-weight, benchmark.
  const series = variants.map((v) => ({ name: v.name, points: v.equity.map((p) => ({ x: p.date, y: p.value })) }));
  return (
    <Section title={`Backtest #${r.id} — ${r.config.strategy}, ${r.startDate} → ${r.endDate}`}
      action={<Chip size="small" color={STATUS_COLOR[r.status] || 'default'} label={r.status} />}>
      {r.error && <Alert severity={r.status === 'BLOCKED' ? 'warning' : 'error'} sx={{ mb: 1 }}>{r.error}</Alert>}
      {r.warnings?.map((w) => <Alert key={w} severity="warning" sx={{ mb: 0.5, py: 0 }}>{w}</Alert>)}
      {variants.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
            {r.result.signals} monthly signals · top {r.config.topN} · {r.config.costBpsPerSide} bps per side · risk-free {fmtPct(r.config.riskFreeRate)} · {r.config.rebalance}
          </Typography>
          <LineChart series={series} height={280} yFormat={(v) => `$${(v / 1000).toFixed(0)}k`} ariaLabel="Equity curves for strategy and baselines" />
          <Box sx={{ mt: 2 }}><StatsTable variants={variants} /></Box>
          <Accordion disableGutters variant="outlined" sx={{ mt: 2 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2">Sensitivity (top N × cost) and split periods</Typography></AccordionSummary>
            <AccordionDetails>
              <Table size="small">
                <TableHead><TableRow><TableCell>Setting</TableCell><TableCell align="right">CAGR</TableCell><TableCell align="right">Sharpe</TableCell><TableCell align="right">Max DD</TableCell></TableRow></TableHead>
                <TableBody>
                  {Object.entries(r.result.sensitivity || {}).map(([k, v]) => (
                    <TableRow key={k}><TableCell>{k.replace('_', ', ').replace('top', 'top ').replace('cost', 'cost ')} bps</TableCell>
                      <TableCell align="right">{fmtPct(v.cagr)}</TableCell><TableCell align="right">{v.sharpe.toFixed(2)}</TableCell><TableCell align="right">{fmtPct(v.maxDrawdown)}</TableCell></TableRow>
                  ))}
                  {['firstHalf', 'secondHalf'].filter((k) => r.result.periods?.[k]).map((k) => (
                    <TableRow key={k}><TableCell><b>{k === 'firstHalf' ? 'First half' : 'Second half'}</b> (strategy)</TableCell>
                      <TableCell align="right">{fmtPct(r.result.periods[k].cagr)}</TableCell><TableCell align="right">{r.result.periods[k].sharpe.toFixed(2)}</TableCell>
                      <TableCell align="right">{fmtPct(r.result.periods[k].maxDrawdown)}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
              {r.result.periods?.note && <Typography variant="caption" color="text.secondary">{r.result.periods.note}</Typography>}
            </AccordionDetails>
          </Accordion>
          <Accordion disableGutters variant="outlined">
            <AccordionSummary expandIcon={<ExpandMoreIcon />}><Typography variant="body2">Monthly selections (strategy)</Typography></AccordionSummary>
            <AccordionDetails>
              <Table size="small">
                <TableHead><TableRow><TableCell>Signal</TableCell><TableCell>Executed</TableCell><TableCell>Holdings</TableCell><TableCell align="right">Eligible / universe</TableCell></TableRow></TableHead>
                <TableBody>
                  {variants[0].selections.map((s) => (
                    <TableRow key={s.signalDate}><TableCell>{s.signalDate}</TableCell><TableCell>{s.executionDate}</TableCell>
                      <TableCell sx={{ fontSize: 12 }}>{s.tickers.join(', ') || '(cash)'}</TableCell><TableCell align="right">{s.eligible} / {s.universeSize}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </AccordionDetails>
          </Accordion>
        </>
      )}
    </Section>
  );
}

export default function BacktestsPage() {
  const { data: runs, reload } = useApi('/api/backtests');
  const [form, setForm] = useState({ start: '2023-01-01', end: '', topN: 10, costBps: 10, riskFreeRate: 0 });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const body = { ...form, end: form.end || null, topN: Number(form.topN), costBps: Number(form.costBps), riskFreeRate: Number(form.riskFreeRate) };
      const res = await api('/api/backtests', { method: 'POST', body });
      await waitForJob(res.jobId, null, 700);
      setSelected(res.id);
      reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = selected ?? runs?.[0]?.id;
  const field = (k, label, type = 'text', extra = {}) => (
    <TextField size="small" label={label} type={type} value={form[k]} InputLabelProps={{ shrink: true }}
      onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} {...extra} />
  );
  return (
    <>
      <PageTitle title="Backtests" subtitle="Point-in-time monthly rebalance using the live scoring engine. No predictive power is claimed." />
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        {field('start', 'Start', 'date')}
        {field('end', 'End (blank = latest)', 'date')}
        {field('topN', 'Top N', 'number', { sx: { width: 90 } })}
        {field('costBps', 'Cost bps/side', 'number', { sx: { width: 120 } })}
        {field('riskFreeRate', 'Risk-free (annual, 0.04 = 4%)', 'number', { sx: { width: 200 }, inputProps: { step: 0.005 } })}
        <Button variant="contained" onClick={run} disabled={busy}>{busy ? 'Running…' : 'Run backtest'}</Button>
      </Box>
      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
      {runs?.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          {runs.slice(0, 12).map((r) => (
            <Chip key={r.id} clickable color={r.id === shown ? 'primary' : 'default'} variant={r.id === shown ? 'filled' : 'outlined'}
              label={`#${r.id} ${r.startDate}→${r.endDate} · ${r.status}`} title={fmtDateTime(r.createdAt)} onClick={() => setSelected(r.id)} />
          ))}
        </Box>
      )}
      {shown ? <RunDetail id={shown} key={shown} /> : <Typography color="text.secondary">No backtests yet.</Typography>}
    </>
  );
}
