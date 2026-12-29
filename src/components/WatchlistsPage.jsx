import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import useApi from '../useApi';
import { api } from '../api';
import { Loading, PageTitle, Section } from './common';

function WatchlistCard({ w, securities, onOpenCompany, onChanged, onError }) {
  const [pick, setPick] = useState(null);
  const act = (fn) => async () => {
    try {
      await fn();
      onChanged();
    } catch (e) {
      onError(e.message);
    }
  };
  return (
    <Section
      title={`${w.name} (${w.items.length})`}
      action={<Button size="small" color="error" onClick={act(() => api(`/api/watchlists/${w.id}`, { method: 'DELETE' }))}>Delete list</Button>}
    >
      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
        <Autocomplete
          size="small" sx={{ width: 320 }} options={securities} value={pick} onChange={(e, v) => setPick(v)}
          getOptionLabel={(s) => `${s.ticker} — ${s.name}`} renderInput={(p) => <TextField {...p} label="Add security" />}
        />
        <Button variant="outlined" size="small" disabled={!pick}
          onClick={act(async () => { await api(`/api/watchlists/${w.id}/items`, { method: 'POST', body: { securityId: pick.id } }); setPick(null); })}>
          Add
        </Button>
      </Box>
      {w.items.length === 0 ? <Typography variant="body2" color="text.secondary">Empty.</Typography> : (
        <Table size="small">
          <TableHead><TableRow><TableCell>Ticker</TableCell><TableCell>Name</TableCell><TableCell>Industry</TableCell><TableCell>Added</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {w.items.map((i) => (
              <TableRow key={i.securityId}>
                <TableCell><Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(i.securityId)}>{i.ticker}</Link></TableCell>
                <TableCell>{i.name}</TableCell>
                <TableCell>{i.industry}</TableCell>
                <TableCell>{i.addedAt?.slice(0, 10)}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" aria-label={`Remove ${i.ticker}`} onClick={act(() => api(`/api/watchlists/${w.id}/items/${i.securityId}`, { method: 'DELETE' }))}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  );
}

export default function WatchlistsPage({ onOpenCompany }) {
  const { data, error, loading, reload } = useApi('/api/watchlists');
  const { data: securities } = useApi('/api/securities');
  const [name, setName] = useState('');
  const [err, setErr] = useState(null);

  async function create() {
    try {
      await api('/api/watchlists', { method: 'POST', body: { name } });
      setName('');
      setErr(null);
      reload();
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <>
      <PageTitle title="Watchlists" subtitle="Watchlist names get a WATCHLIST_CHANGE alert on material score or consensus changes between snapshots." />
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField size="small" label="New watchlist name" value={name} onChange={(e) => setName(e.target.value)} />
        <Button variant="contained" disabled={!name.trim()} onClick={create}>Create</Button>
      </Box>
      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}
      <Loading loading={loading} error={error} />
      {data?.length === 0 && <Typography color="text.secondary">No watchlists yet.</Typography>}
      {data?.map((w) => (
        <WatchlistCard key={w.id} w={w} securities={(securities || []).filter((s) => s.sector !== 'Benchmark')}
          onOpenCompany={onOpenCompany} onChanged={reload} onError={setErr} />
      ))}
    </>
  );
}
