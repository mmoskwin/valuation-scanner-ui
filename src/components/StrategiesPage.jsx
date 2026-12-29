import React, { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import Checkbox from '@mui/material/Checkbox';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import useApi from '../useApi';
import { api } from '../api';
import { Disclaimer, Loading, PageTitle, Section } from './common';

function Editor({ base, components, onSaved }) {
  const [name, setName] = useState(base.name);
  const [weights, setWeights] = useState({});
  const [required, setRequired] = useState([]);
  const [minCov, setMinCov] = useState(base.minimumCoverage);
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState(null);

  useEffect(() => {
    setName(base.name);
    setWeights(Object.fromEntries(components.map((c) => [c.key, base.weights[c.key] ?? 0])));
    setRequired(base.requiredComponents);
    setMinCov(base.minimumCoverage);
    setNotes('');
  }, [base, components]);

  const sum = Object.values(weights).reduce((a, b) => a + (Number(b) || 0), 0);

  async function save() {
    try {
      const w = Object.fromEntries(Object.entries(weights).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Number(v)]));
      const saved = await api('/api/strategies', { method: 'POST', body: { name, weights: w, requiredComponents: required, minimumCoverage: Number(minCov), notes } });
      setErr(null);
      onSaved(saved);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <Section title={`Edit — saves as a new version of “${name}”`}>
      <Box sx={{ display: 'flex', gap: 1.5, mb: 1.5, flexWrap: 'wrap' }}>
        <TextField size="small" label="Profile name" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField size="small" type="number" label="Minimum coverage (0–1)" value={minCov} inputProps={{ step: 0.05, min: 0, max: 1 }}
          onChange={(e) => setMinCov(e.target.value)} />
        <TextField size="small" label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} sx={{ flexGrow: 1 }} />
      </Box>
      <Table size="small">
        <TableHead><TableRow><TableCell>Component</TableCell><TableCell>Direction</TableCell><TableCell align="right">Weight</TableCell><TableCell align="center">Required for ranking</TableCell></TableRow></TableHead>
        <TableBody>
          {components.map((c) => (
            <TableRow key={c.key}>
              <TableCell>{c.key}</TableCell>
              <TableCell>{c.higherIsBetter ? 'higher is better' : 'lower is better'}</TableCell>
              <TableCell align="right">
                <TextField size="small" type="number" value={weights[c.key] ?? 0} inputProps={{ step: 0.5, min: 0, style: { textAlign: 'right', width: 70 } }}
                  onChange={(e) => setWeights((w) => ({ ...w, [c.key]: e.target.value }))} />
              </TableCell>
              <TableCell align="center">
                <Checkbox size="small" checked={required.includes(c.key)}
                  onChange={(e) => setRequired((r) => (e.target.checked ? [...r, c.key] : r.filter((x) => x !== c.key)))} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1.5 }}>
        <Typography variant="body2" color={Math.abs(sum - 100) < 1e-6 ? 'success.main' : 'error.main'} sx={{ fontWeight: 700 }}>
          Sum of weights: {sum} {Math.abs(sum - 100) < 1e-6 ? '✓' : '(must be 100)'}
        </Typography>
        <Button variant="contained" onClick={save} disabled={Math.abs(sum - 100) > 1e-6}>Save new version</Button>
      </Box>
      {err && <Alert severity="error" sx={{ mt: 1 }}>{err}</Alert>}
    </Section>
  );
}

export default function StrategiesPage() {
  const { data, error, loading, reload } = useApi('/api/strategies');
  const { data: components } = useApi('/api/strategies/components');
  const [selected, setSelected] = useState(null);
  const [msg, setMsg] = useState(null);

  async function activate(s) {
    setMsg(`Activating ${s.name} v${s.version} and rescoring stored snapshots…`);
    try {
      await api(`/api/strategies/${s.id}/activate`, { method: 'POST' });
      setMsg(`${s.name} v${s.version} is now active.`);
      reload();
    } catch (e) {
      setMsg(e.message);
    }
  }

  const base = selected || data?.find((s) => s.active);
  return (
    <>
      <PageTitle title="Scoring profiles" subtitle="Versioned and immutable: editing creates a new version so past scores stay reproducible." />
      <Loading loading={loading} error={error} />
      {msg && <Alert severity="info" sx={{ mb: 2 }} onClose={() => setMsg(null)}>{msg}</Alert>}
      {data && (
        <Section title="Profiles">
          <Table size="small">
            <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Version</TableCell><TableCell>Weights</TableCell><TableCell>Required</TableCell><TableCell>Min coverage</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>
              {data.map((s) => (
                <TableRow key={s.id} selected={base?.id === s.id}>
                  <TableCell>{s.name} {s.active && <Chip size="small" color="primary" label="active" sx={{ ml: 1 }} />}</TableCell>
                  <TableCell>v{s.version}</TableCell>
                  <TableCell sx={{ fontSize: 12 }}>{Object.entries(s.weights).map(([k, v]) => `${k} ${v}`).join(' · ')}</TableCell>
                  <TableCell sx={{ fontSize: 12 }}>{s.requiredComponents.join(', ')}</TableCell>
                  <TableCell>{s.minimumCoverage}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Button size="small" onClick={() => setSelected(s)}>Edit</Button>
                    {!s.active && <Button size="small" onClick={() => activate(s)}>Activate</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Disclaimer>Initial weights are the specification's hypotheses, not a validated strategy.</Disclaimer>
        </Section>
      )}
      {base && components && <Editor base={base} components={components} onSaved={(s) => { setSelected(s); reload(); setMsg(`Saved ${s.name} v${s.version}. Activate it to rescore.`); }} />}
    </>
  );
}
