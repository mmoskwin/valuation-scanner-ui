import React, { useRef, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import SearchIcon from '@mui/icons-material/Search';
import useApi from '../useApi';
import { api } from '../api';

/**
 * Type any ticker and open its company page. Known tickers are suggested; anything else is fetched
 * on demand by POST /api/lookup (FMP only), which can take a few seconds the first time.
 */
export default function QuickLookup({ onOpenCompany }) {
  const { data: securities } = useApi('/api/securities');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const inFlight = useRef(false); // state updates are async; this stops a double submit
  const options = (securities || []).filter((s) => s.sector !== 'Benchmark');

  async function go(value) {
    const ticker = (typeof value === 'string' ? value : value?.ticker || '').trim().toUpperCase();
    if (!ticker || inFlight.current) return;
    inFlight.current = true;
    const known = options.some((s) => s.ticker === ticker);
    setBusy(known ? `Opening ${ticker}…` : `Fetching ${ticker}…`);
    setErr(null);
    try {
      const r = await api('/api/lookup', { method: 'POST', body: { ticker } });
      setText('');
      onOpenCompany(r.securityId);
    } catch (e) {
      setErr(e.message);
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <Autocomplete
        freeSolo size="small" sx={{ width: 340 }} options={options} inputValue={text}
        onInputChange={(e, v) => { setText(v); setErr(null); }}
        onChange={(e, v) => { if (v && typeof v !== 'string') go(v); }}
        getOptionLabel={(s) => (typeof s === 'string' ? s : s.ticker)}
        filterOptions={(opts, { inputValue }) => {
          const q = inputValue.trim().toUpperCase();
          if (!q) return [];
          return opts.filter((s) => s.ticker.startsWith(q) || s.name.toUpperCase().includes(q)).slice(0, 8);
        }}
        renderOption={(props, s) => <li {...props} key={s.id}><b style={{ minWidth: 56, display: 'inline-block' }}>{s.ticker}</b>&nbsp;{s.name}</li>}
        renderInput={(p) => (
          <TextField {...p} label="Quick lookup: any ticker" placeholder="e.g. ORCL, SHOP, COST"
            error={Boolean(err)} helperText={err || busy || 'Not in your list? It is fetched on demand.'}
            InputProps={{ ...p.InputProps, startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 0.5 }} /> }}
            onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { e.preventDefault(); go(text); } }} />
        )}
      />
      <Button variant="contained" disabled={!text.trim() || Boolean(busy)} onClick={() => go(text)} sx={{ mt: '1px', minWidth: 96 }}>
        {busy ? <CircularProgress size={20} color="inherit" /> : 'Look up'}
      </Button>
    </Box>
  );
}
