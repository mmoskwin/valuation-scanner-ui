import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import useApi from '../useApi';
import { api } from '../api';
import { Loading, PageTitle, Section } from './common';

// Mirrors TickerController.MAX_PER_REQUEST; each addition is one FMP profile lookup.
const MAX_PER_REQUEST = 50;

const splitTickers = (text) => text.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);

function BudgetSection({ d }) {
  const n = d.tickers.length;
  const firstLoad = n * d.callsPerTickerFirstLoad + 2;
  const daily = n * d.callsPerTickerDaily + 2;
  return (
    <Section title="Call budget">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
        <Typography variant="body2" sx={{ minWidth: 150 }}><b>{n}</b> of {d.maxTickers} tickers</Typography>
        <LinearProgress variant="determinate" value={Math.min(100, (100 * n) / d.maxTickers)} sx={{ flexGrow: 1, height: 8, borderRadius: 1 }} />
      </Box>
      <Typography variant="body2" color="text.secondary">
        A new ticker costs {d.callsPerTickerFirstLoad} FMP calls on its first run (profile, prices, three statements,
        estimates), then about {d.callsPerTickerDaily} a day plus statements every refresh period. If the whole list loaded
        from scratch it would take ~{firstLoad.toLocaleString()} calls (~{Math.ceil(firstLoad / 240)} min at 240/min);
        a normal day takes ~{daily.toLocaleString()}. The cap is <code>screener.fmp.daily-call-budget</code> ({d.dailyCallBudget.toLocaleString()})
        divided by {d.callsPerTickerFirstLoad}; raise the budget to allow more.
      </Typography>
    </Section>
  );
}

function AddResult({ r, onClose }) {
  const parts = [];
  if (r.added.length) parts.push(`Added ${r.added.join(', ')}.`);
  if (r.alreadyListed.length) parts.push(`Already listed: ${r.alreadyListed.join(', ')}.`);
  return (
    <Alert severity={r.rejected.length ? 'warning' : 'success'} sx={{ mb: 2 }} onClose={onClose}>
      {parts.join(' ')}
      {r.rejected.length > 0 && (
        <Box component="ul" sx={{ m: 0, pl: 2 }}>
          {r.rejected.map((x) => <li key={x.ticker}><b>{x.ticker}</b>: {x.reason}</li>)}
        </Box>
      )}
      {r.added.length > 0 && <Box sx={{ mt: 0.5 }}>New tickers load on the next run. Use <b>Run ingestion</b> at the top right.</Box>}
    </Alert>
  );
}

export default function TickersPage({ onOpenCompany }) {
  const { data, error, loading, reload } = useApi('/api/tickers');
  const [text, setText] = useState('');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);
  const [removed, setRemoved] = useState([]);

  const pending = splitTickers(text);

  async function add() {
    setBusy(true);
    setErr(null);
    try {
      const r = await api('/api/tickers', { method: 'POST', body: { tickers: pending } });
      setResult(r);
      setRemoved((prev) => prev.filter((t) => !r.added.includes(t)));
      setText('');
      reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(ticker) {
    setErr(null);
    try {
      await api(`/api/tickers/${encodeURIComponent(ticker)}`, { method: 'DELETE' });
      setRemoved((r) => [...r.filter((t) => t !== ticker), ticker]);
      reload();
    } catch (e) {
      setErr(e.message);
    }
  }

  const q = filter.trim().toUpperCase();
  const rows = (data?.tickers || []).filter((t) => !q || t.ticker.includes(q) || (t.name || '').toUpperCase().includes(q)
    || (t.industry || '').toUpperCase().includes(q));

  return (
    <>
      <PageTitle title="Tickers"
        subtitle={data ? `The ${data.universe} universe the ${data.provider} provider ingests, scores and backtests.` : null} />
      <Loading loading={loading} error={error} />
      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}
      {data && !data.editable && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Read-only: the {data.provider} provider has a fixed synthetic market. The ticker list applies when
          running with <code>screener.provider: fmp</code>.
        </Alert>
      )}
      {data?.editable && (
        <>
          <Section title="Add tickers">
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
              <TextField size="small" fullWidth label="Symbols, separated by spaces or commas" placeholder="ORCL, SHOP, UBER"
                value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
                onKeyDown={(e) => { if (e.key === 'Enter' && pending.length && pending.length <= MAX_PER_REQUEST) add(); }}
                error={pending.length > MAX_PER_REQUEST}
                helperText={pending.length > MAX_PER_REQUEST ? `At most ${MAX_PER_REQUEST} per add` : 'Each symbol is checked against FMP before it is added (one call, cached 30 days).'} />
              <Button variant="contained" disabled={busy || !pending.length || pending.length > MAX_PER_REQUEST} onClick={add} sx={{ whiteSpace: 'nowrap' }}>
                {busy ? 'Checking…' : `Add${pending.length > 1 ? ` ${pending.length}` : ''}`}
              </Button>
            </Box>
            {busy && <LinearProgress sx={{ mt: 1 }} />}
          </Section>
          {result && <AddResult r={result} onClose={() => setResult(null)} />}
          {removed.length > 0 && (
            <Alert severity="info" sx={{ mb: 2 }} onClose={() => setRemoved([])}>
              Removed {removed.join(', ')} from the universe; stored prices and statements are kept, so re-adding is cheap.
              The dashboard and screener drop them after the next run.
            </Alert>
          )}
          <BudgetSection d={data} />
        </>
      )}
      {data && (
        <Section
          title={`${data.tickers.length} tickers`}
          action={<TextField size="small" label="Filter" value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ width: 220 }} />}
        >
          {data.benchmark && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Benchmark <b>{data.benchmark}</b> is set by <code>screener.fmp.benchmark</code> and isn't part of this list.
            </Typography>
          )}
          {rows.length === 0 ? <Typography variant="body2" color="text.secondary">{data.tickers.length ? 'No matches.' : 'No tickers. Add some above.'}</Typography> : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Ticker</TableCell><TableCell>Name</TableCell><TableCell>Sector</TableCell><TableCell>Industry</TableCell>
                  <TableCell>Exchange</TableCell>{data.editable && <TableCell>Added</TableCell>}{data.editable && <TableCell />}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((t) => (
                  <TableRow key={t.ticker} hover>
                    <TableCell>
                      {t.securityId
                        ? <Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(t.securityId)}>{t.ticker}</Link>
                        : <b>{t.ticker}</b>}
                    </TableCell>
                    <TableCell>
                      {t.name ?? <Chip size="small" variant="outlined" label="loads on next run" sx={{ height: 20, fontSize: 11 }} />}
                    </TableCell>
                    <TableCell>{t.sector}</TableCell>
                    <TableCell>{t.industry}</TableCell>
                    <TableCell>{t.exchange}</TableCell>
                    {data.editable && <TableCell>{t.addedAt?.slice(0, 10)}</TableCell>}
                    {data.editable && (
                      <TableCell align="right">
                        <IconButton size="small" aria-label={`Remove ${t.ticker}`} onClick={() => remove(t.ticker)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      )}
    </>
  );
}
