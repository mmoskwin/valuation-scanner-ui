import React, { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TableContainer from '@mui/material/TableContainer';
import Paper from '@mui/material/Paper';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import DownloadIcon from '@mui/icons-material/Download';
import useApi from '../useApi';
import { fmtPct, fmtScore } from '../format';
import { Disclaimer, Loading, MetricCell, PageTitle, RankedChip } from './common';

const COLUMNS = [
  { key: 'forward_pe', label: 'Fwd P/E' },
  { key: 'forward_peg', label: 'Fwd PEG' },
  { key: 'roic', label: 'ROIC' },
  { key: 'eps_revision_90d', label: 'EPS rev 90d' },
  { key: 'revenue_growth', label: 'Rev growth' },
  { key: 'revenue_acceleration', label: 'Rev accel' },
  { key: 'operating_margin_expansion', label: 'Op margin Δ' },
  { key: 'fcf_yield', label: 'FCF yield' },
  { key: 'fcf_growth', label: 'FCF growth' },
  { key: 'sbc_to_revenue', label: 'SBC/rev' },
  { key: 'net_debt_to_ebitda', label: 'ND/EBITDA' },
  { key: 'return_90s', label: '90-session return' },
  { key: 'volatility_252s', label: 'Vol 1y' },
  { key: 'max_drawdown_252s', label: 'Max DD 1y' },
  { key: 'beta_3y_weekly', label: 'Beta 3y' },
  { key: 'beta_252s', label: 'Beta 1y' },
];

export default function ScreenerPage({ onOpenCompany }) {
  const [q, setQ] = useState('');
  const [industry, setIndustry] = useState('');
  const [rankedOnly, setRankedOnly] = useState(false);
  const [asOf, setAsOf] = useState('');
  const [sort, setSort] = useState({ key: 'rank', dir: 'asc' });
  const [strategyId, setStrategyId] = useState('');
  const { data: allStrategies } = useApi('/api/strategies');
  // Latest version of each strategy (the list is newest-first per name); all of them are scored every run.
  const strategies = (allStrategies || []).filter((s, i, a) => a.findIndex((x) => x.name === s.name) === i);
  const chosen = strategies.find((s) => String(s.id) === String(strategyId)) || strategies.find((s) => s.active);
  const { data: dates } = useApi(`/api/scores/dates${strategyId ? `?strategyId=${strategyId}` : ''}`);

  const url = useMemo(() => {
    const p = new URLSearchParams({ sort: sort.key, dir: sort.dir, size: '500', rankedOnly: String(rankedOnly) });
    if (q) p.set('q', q);
    if (industry) p.set('industry', industry);
    if (asOf) p.set('asOf', asOf);
    if (strategyId) p.set('strategyId', strategyId);
    return `/api/scores?${p}`;
  }, [q, industry, rankedOnly, asOf, sort, strategyId]);
  const { data, error, loading } = useApi(url);
  const { data: allSecurities } = useApi('/api/securities');
  const industries = Array.from(new Set((allSecurities || []).filter((s) => s.sector !== 'Benchmark').map((s) => s.industry))).sort();

  function sortBy(key) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : key === 'rank' || key === 'ticker' ? 'asc' : 'desc' }));
  }
  const head = (key, label, align = 'right') => (
    <TableCell align={align} sortDirection={sort.key === key ? sort.dir : false}>
      <TableSortLabel active={sort.key === key} direction={sort.key === key ? sort.dir : 'asc'} onClick={() => sortBy(key)}>{label}</TableSortLabel>
    </TableCell>
  );
  const csvParams = new URLSearchParams();
  if (asOf) csvParams.set('asOf', asOf);
  if (strategyId) csvParams.set('strategyId', strategyId);
  const csvHref = `/api/scores/export.csv${csvParams.toString() ? `?${csvParams}` : ''}`;

  return (
    <>
      <PageTitle
        title="Screener"
        subtitle={data ? `${data.total} securities · as of ${data.asOf} · strategy ${data.strategy.name} v${data.strategy.version}` : null}
        actions={<Button size="small" variant="outlined" startIcon={<DownloadIcon />} href={csvHref}>Export CSV</Button>}
      />
      <Box sx={{ display: 'flex', gap: 1.5, mb: chosen?.notes ? 0.5 : 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField size="small" label="Strategy" select value={strategyId || (chosen ? String(chosen.id) : '')}
          onChange={(e) => { setStrategyId(e.target.value); setAsOf(''); }} sx={{ minWidth: 220 }}>
          {strategies.map((s) => (
            <MenuItem key={s.id} value={String(s.id)}>{s.name} v{s.version}{s.active ? ' (active)' : ''}</MenuItem>
          ))}
        </TextField>
        <TextField size="small" label="As of" select value={asOf} onChange={(e) => setAsOf(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">Latest</MenuItem>
          {(dates || []).map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
        </TextField>
        <TextField size="small" label="Search ticker or name" value={q} onChange={(e) => setQ(e.target.value)} />
        <TextField size="small" label="Industry" select value={industry} onChange={(e) => setIndustry(e.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="">All</MenuItem>
          {industries.map((i) => <MenuItem key={i} value={i}>{i}</MenuItem>)}
        </TextField>
        <FormControlLabel control={<Switch checked={rankedOnly} onChange={(e) => setRankedOnly(e.target.checked)} />} label="Ranked only" />
      </Box>
      {chosen?.notes && <Typography variant="caption" color="text.secondary" component="p" sx={{ mb: 2 }}>{chosen.notes}</Typography>}
      <Loading loading={loading} error={error} />
      {data && (
        <TableContainer component={Paper} variant="outlined" sx={{ opacity: loading ? 0.6 : 1 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {head('rank', 'Rank', 'left')}
                {head('ticker', 'Ticker', 'left')}
                {head('score', 'Score')}
                {head('coverage', 'Coverage')}
                {COLUMNS.map((c) => <React.Fragment key={c.key}>{head(c.key, c.label)}</React.Fragment>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.items.map((r) => (
                <TableRow key={r.securityId} hover>
                  <TableCell>
                    <Tooltip title={r.ranked ? '' : r.unrankedReasons.join('; ')}>
                      <span><RankedChip ranked={r.ranked} rank={r.rank} /></span>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    <Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(r.securityId)}>{r.ticker}</Link>
                    <Typography variant="caption" color="text.secondary" component="div" noWrap sx={{ maxWidth: 200 }}>{r.industry}</Typography>
                  </TableCell>
                  <TableCell align="right"><b>{fmtScore(r.score)}</b></TableCell>
                  <TableCell align="right">{fmtPct(r.coverage, 0)}</TableCell>
                  {COLUMNS.map((c) => <TableCell key={c.key} align="right"><MetricCell metric={r.metrics[c.key]} /></TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Disclaimer>
        Sorting by a metric puts missing/stale/invalid values last. Hover an “unranked” chip for the reason. EPS revisions are calendar-day
        windows; returns are trading-session windows. Weights and thresholds are illustrative, not backtested.
      </Disclaimer>
    </>
  );
}
