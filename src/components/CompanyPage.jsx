import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import useApi from '../useApi';
import { api } from '../api';
import { fmtPct, fmtScore, fmtValue } from '../format';
import { Disclaimer, Loading, MetricCell, RankedChip, Section } from './common';
import LineChart from './LineChart';
import AnomalyCard from './AnomalyCard';
import TechnicalCharts from './TechnicalCharts';
import AtAGlance, { TONE_COLOR } from './AtAGlance';

const COMPONENT_LABELS = {
  forward_peg: 'Forward PEG (lower better)',
  roic: 'ROIC',
  eps_revision_90d: 'EPS revision 90d',
  revenue_acceleration: 'Revenue acceleration',
  fcf_growth: 'FCF growth',
  operating_margin_expansion: 'Op margin expansion',
  sbc_to_revenue: 'SBC / revenue (lower better)',
  net_debt_to_ebitda: 'Net debt / EBITDA (lower better)',
  fcf_yield: 'FCF yield',
  revenue_growth: 'Revenue growth',
  forward_pe: 'Forward P/E (lower better)',
  operating_margin: 'Operating margin',
  cash_conversion: 'Cash conversion',
  debt_to_equity: 'Debt / equity (lower better)',
  share_dilution: 'Share dilution (lower better)',
  volatility: 'Volatility (lower better)',
  max_drawdown: 'Max drawdown (shallower better)',
  beta_3y: 'Beta 3y weekly (lower better)',
};

// Shown in their own Risk section, in this order; everything else goes in the main metrics table.
// The 3-year weekly beta (the long-term measure) is shown in both: first in the main table, and with the other price risk.
const RISK_METRICS = [
  'beta_3y_weekly', 'beta_252s', 'volatility_252s', 'downside_volatility_252s', 'max_drawdown_252s', 'drawdown_from_high_252s',
  'avg_dollar_volume_63s', 'debt_to_equity', 'net_debt_to_ebitda', 'cash_runway_years', 'share_dilution_yoy',
  'operating_margin_stdev_8q', 'cash_conversion',
];

// Beta has no note of its own; its correlation (in the inputs) says how much to trust it.
const BETAS = ['beta_252s', 'beta_3y_weekly'];
const noteOf = (m) => (BETAS.includes(m.name) && m.inputs?.correlation != null
  ? `correlation ${Number(m.inputs.correlation).toFixed(2)} over ${m.inputs.overlapSessions ?? m.inputs.weeklyReturns} ${m.inputs.weeklyReturns ? 'weeks' : 'sessions'}` : m.note);

/** Server reading (MetricInterpretation) for one metric: band label chip + band and peer rank. */
function ReadingCell({ r, note }) {
  if (!r) return <Typography variant="body2" color="text.secondary">{note}</Typography>;
  return (
    <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-start' }}>
      <Chip size="small" variant="outlined" color={TONE_COLOR[r.tone] || 'default'} label={r.label}
        sx={{ height: 20, fontSize: 11, flexShrink: 0, mt: '1px' }} />
      <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12.5 }}>{r.text}</Typography>
    </Box>
  );
}

function MetricsTable({ metrics, readings = {} }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Metric</TableCell><TableCell align="right">Value</TableCell><TableCell>Status</TableCell>
          <TableCell sx={{ minWidth: 300 }}>Reading</TableCell><TableCell>Inputs (provenance)</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {metrics.map((m) => (
          <TableRow key={m.name}>
            <TableCell>
              <Tooltip title={readings[m.name]?.meaning || ''} disableHoverListener={!readings[m.name]?.meaning}>
                <span style={{ cursor: readings[m.name]?.meaning ? 'help' : undefined }}>{m.label}</span>
              </Tooltip>
            </TableCell>
            <TableCell align="right">{m.value == null ? '—' : fmtValue(m.value, m.unit)}</TableCell>
            <TableCell><Chip size="small" variant="outlined" color={m.status === 'VALID' ? 'success' : m.status === 'STALE' ? 'warning' : m.status === 'INVALID' ? 'error' : 'default'} label={m.status} sx={{ height: 20, fontSize: 11 }} /></TableCell>
            <TableCell sx={{ maxWidth: 420 }}>
              <ReadingCell r={readings[m.name]} note={noteOf(m)} />
              {readings[m.name] && BETAS.includes(m.name) && <Typography variant="caption" color="text.secondary">{noteOf(m)}</Typography>}
            </TableCell>
            <TableCell>
              <Tooltip title={<pre style={{ margin: 0, fontSize: 11 }}>{JSON.stringify(m.inputs, null, 2)}</pre>}>
                <Typography variant="caption" color="text.secondary" sx={{ cursor: 'help' }}>{Object.keys(m.inputs || {}).length} inputs · {m.formulaVersion}</Typography>
              </Tooltip>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Shown for on-demand lookups: not in the universe, so not scored or refreshed by the daily run. */
function LookupBanner({ ticker }) {
  const [state, setState] = useState(null);
  async function add() {
    try {
      const r = await api('/api/tickers', { method: 'POST', body: { tickers: [ticker] } });
      setState(r.added.length || r.alreadyListed.length
        ? { ok: true, text: `Added ${ticker}. It will be scored and refreshed from the next ingestion run.` }
        : { ok: false, text: r.rejected.map((x) => x.reason).join('; ') });
    } catch (e) {
      setState({ ok: false, text: e.message });
    }
  }
  if (state?.ok) return <Alert severity="success" sx={{ mb: 2 }}>{state.text}</Alert>;
  return (
    <Alert severity="info" sx={{ mb: 2 }}
      action={<Button color="inherit" size="small" onClick={add}>Add to ticker list</Button>}>
      Looked up on demand. {ticker} isn&apos;t in your ticker list, so it has no score, isn&apos;t refreshed by the daily run, and is
      compared against your universe without being part of it. Looking it up again refreshes its data.
      {state && !state.ok && <Box sx={{ color: 'error.main', mt: 0.5 }}>{state.text}</Box>}
    </Alert>
  );
}

function WatchlistAdd({ securityId }) {
  const { data: lists } = useApi('/api/watchlists');
  const [msg, setMsg] = useState(null);
  if (!lists?.length) return null;
  return (
    <TextField select size="small" label="Add to watchlist" value="" sx={{ minWidth: 180 }}
      onChange={async (e) => {
        try {
          await api(`/api/watchlists/${e.target.value}/items`, { method: 'POST', body: { securityId } });
          setMsg('Added');
        } catch (err) {
          setMsg(err.message);
        }
      }}
      helperText={msg}>
      {lists.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
    </TextField>
  );
}

export default function CompanyPage({ id, onBack }) {
  const { data: d, error, loading, reload } = useApi(`/api/securities/${id}`);
  if (!d) return <Loading loading={loading} error={error} />;
  const s = d.security;
  const score = d.score;
  const unitOf = Object.fromEntries(d.metrics.map((m) => [m.name, m.unit]));
  const readings = d.interpretation?.metrics || {};
  const riskMetrics = RISK_METRICS.map((name) => d.metrics.find((m) => m.name === name)).filter(Boolean);
  const beta = d.metrics.find((m) => m.name === 'beta_3y_weekly');
  const otherMetrics = [...(beta ? [beta] : []), ...d.metrics.filter((m) => !RISK_METRICS.includes(m.name))];
  const priceSeries = [{ name: 'Close', points: d.prices.map((p) => ({ x: p.date, y: Number(p.close) })) }];
  const scoreSeries = [{ name: 'Score', points: d.scoreHistory.map((p) => ({ x: p.asOf, y: p.score })) }];
  const epsSeries = [{ name: `Consensus EPS FY${Number(d.asOf.slice(0, 4)) + 1}`, points: d.estimates.map((e) => ({ x: e.estimateAsOf, y: Number(e.consensusEps) })) }];

  return (
    <>
      <Button size="small" startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ mb: 1 }}>Back</Button>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5">{s.ticker}</Typography>
        <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>{s.name}</Typography>
        {s.synthetic && <Chip size="small" color="warning" label="synthetic" />}
        <Chip size="small" variant="outlined" label={`${s.sector} · ${s.industry}`} />
        {s.financial && <Chip size="small" variant="outlined" label="financial — ROIC excluded" />}
        <Box sx={{ flexGrow: 1 }} />
        <WatchlistAdd securityId={s.id} />
      </Box>

      {d.inUniverse === false && <LookupBanner ticker={s.ticker} />}
      <AtAGlance d={d} />

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Section title="Score">
            {score ? (
              <>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                  <Typography variant="h3" sx={{ fontWeight: 700 }}>{fmtScore(score.score)}</Typography>
                  <RankedChip ranked={score.ranked} rank={score.rank} />
                </Box>
                <Typography variant="body2" color="text.secondary">
                  coverage {fmtPct(score.coverage, 0)} · {d.strategy.name} v{d.strategy.version} · as of {d.asOf}
                </Typography>
                {!score.ranked && <Alert severity="info" sx={{ mt: 1 }}>Unranked: {score.unrankedReasons.join('; ')}</Alert>}
              </>
            ) : <Typography color="text.secondary">Not in the scored universe.</Typography>}
            <Disclaimer>Relative peer rank (0–100), not a probability or fair value.</Disclaimer>
          </Section>
        </Grid>
        <Grid item xs={12} md={8}>
          <Section title="Score history (weekly snapshots)">
            <LineChart series={scoreSeries} height={180} yFormat={(v) => v.toFixed(0)} ariaLabel="Score history" />
          </Section>
        </Grid>
      </Grid>

      {score && (
        <Section title="Component contributions">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Component</TableCell><TableCell align="right">Weight</TableCell><TableCell align="right">Raw value</TableCell>
                <TableCell align="right">Peer percentile</TableCell><TableCell align="right">Contribution</TableCell><TableCell>Peer group</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {score.components.map((c) => (
                <TableRow key={c.key}>
                  <TableCell>{COMPONENT_LABELS[c.key] || c.key}</TableCell>
                  <TableCell align="right">{c.weight}</TableCell>
                  <TableCell align="right"><MetricCell metric={{ value: c.rawValue, status: c.status, unit: unitOf[c.metric] }} /></TableCell>
                  <TableCell align="right">{c.percentile == null ? '—' : c.percentile.toFixed(1)}</TableCell>
                  <TableCell align="right">{c.contribution == null ? <Chip size="small" variant="outlined" label="excluded" sx={{ height: 18, fontSize: 10 }} /> : c.contribution.toFixed(2)}</TableCell>
                  <TableCell>{c.peerGroup ? `${c.peerGroup} (n=${c.peerCount})` : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Disclaimer>Score = Σ(weight × percentile) ÷ Σ(available weights). Unavailable components are excluded, never imputed.</Disclaimer>
        </Section>
      )}

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Section title="Price (1 year, close)">
            <LineChart series={priceSeries} height={200} yFormat={(v) => `$${v.toFixed(0)}`} ariaLabel="Price history" />
          </Section>
        </Grid>
        <Grid item xs={12} md={6}>
          <Section title="Consensus EPS (same fiscal target, 1 year)">
            <LineChart series={epsSeries} height={200} yFormat={(v) => `$${v.toFixed(2)}`} ariaLabel="Consensus EPS history" />
          </Section>
        </Grid>
      </Grid>

      <TechnicalCharts id={s.id} />

      {riskMetrics.length > 0 && (
        <Section title={`Risk as of ${d.asOf}`}>
          <MetricsTable metrics={riskMetrics} readings={readings} />
          <Disclaimer>
            Price risk uses daily adjusted-close returns over trailing trading sessions; beta is against the benchmark index.
            Balance-sheet risk uses the latest reported quarters. Informational only: not part of the score.
          </Disclaimer>
        </Section>
      )}

      <Section title={`Metrics as of ${d.asOf}`}>
        <MetricsTable metrics={otherMetrics} readings={readings} />
      </Section>

      <Section title="Anomalies">
        {d.anomalies.length === 0 && <Typography variant="body2" color="text.secondary">None recorded.</Typography>}
        {d.anomalies.map((a) => <AnomalyCard key={a.id} a={a} onChanged={reload} />)}
      </Section>
    </>
  );
}
