import React, { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import useApi from '../useApi';
import { api } from '../api';
import { Disclaimer, Loading, MetricCell, PageTitle, Section } from './common';
import { TONE_COLOR } from './AtAGlance';

// Thresholds are typed in display units and sent in metric units (ratio is a fraction: 15% → 0.15).
const UNIT = {
  ratio: { factor: 100, suffix: '%' },
  pct: { factor: 1, suffix: '%' },
  pp: { factor: 1, suffix: 'pp' },
  x: { factor: 1, suffix: '×' },
  usd: { factor: 1e9, suffix: '$B' },
  years: { factor: 1, suffix: 'yrs' },
};
const unitOf = (u) => UNIT[u] || { factor: 1, suffix: '' };
const OPS = [
  { op: 'lte', label: '≤' }, { op: 'gte', label: '≥' }, { op: 'lt', label: '<' }, { op: 'gt', label: '>' }, { op: 'between', label: 'between' },
];
// One letter per At a glance area, in the panel's order; the full verdict is in the tooltip.
const AREA_ABBR = { valuation: 'V', growth: 'G', quality: 'Q', estimates: 'E', balance: 'B', risk: 'R' };
const BLANK = { key: 'new', name: '', description: '', criteria: [{ metric: 'forward_pe', op: 'lte', value: 25, value2: null, missing: 'fail' }], sortMetric: 'forward_pe', sortDir: 'asc', builtin: false };

const round = (v) => (v == null ? '' : String(Number(v.toPrecision(10))));

/** API screen → editable draft (threshold strings in display units). */
function toDraft(screen, catalog) {
  const units = Object.fromEntries(catalog.map((m) => [m.metric, m.unit]));
  return {
    ...screen,
    rows: screen.criteria.map((c) => {
      const f = unitOf(units[c.metric]).factor;
      return { metric: c.metric, op: c.op, v1: round(c.value * f), v2: c.value2 == null ? '' : round(c.value2 * f), missing: c.missing || 'fail' };
    }),
  };
}

/** Draft rows → API criteria, or null while any threshold is incomplete. */
function toCriteria(rows, catalog) {
  const units = Object.fromEntries(catalog.map((m) => [m.metric, m.unit]));
  const out = [];
  for (const r of rows) {
    const f = unitOf(units[r.metric]).factor;
    const v1 = Number(r.v1), v2 = Number(r.v2);
    if (!r.metric || r.v1 === '' || !Number.isFinite(v1)) return null;
    if (r.op === 'between' && (r.v2 === '' || !Number.isFinite(v2))) return null;
    out.push({ metric: r.metric, op: r.op, value: v1 / f, value2: r.op === 'between' ? v2 / f : null, missing: r.missing });
  }
  return out.length ? out : null;
}

function requirement(r, unit) {
  const s = unitOf(unit).suffix;
  const fmt = (v) => (s === '$B' ? `$${v}B` : `${v}${s === '×' ? '×' : s ? ` ${s}`.replace(' %', '%') : ''}`);
  return r.op === 'between' ? `${fmt(r.v1)}–${fmt(r.v2)}` : `${OPS.find((o) => o.op === r.op)?.label} ${fmt(r.v1)}`;
}

function CriterionRow({ row, catalog, onChange, onDelete }) {
  const meta = catalog.find((m) => m.metric === row.metric);
  const suffix = unitOf(meta?.unit).suffix;
  const adorn = suffix ? { endAdornment: <InputAdornment position="end">{suffix}</InputAdornment> } : undefined;
  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1, flexWrap: 'wrap' }}>
      <Autocomplete size="small" sx={{ width: 260 }} options={catalog} value={meta || null} disableClearable
        getOptionLabel={(m) => m.name} isOptionEqualToValue={(a, b) => a.metric === b.metric}
        renderOption={(props, m) => (
          <li {...props} key={m.metric}>
            <Box><Typography variant="body2">{m.name}</Typography>
              {m.meaning && <Typography variant="caption" color="text.secondary">{m.meaning}</Typography>}</Box>
          </li>
        )}
        onChange={(e, m) => onChange({ ...row, metric: m.metric })}
        renderInput={(p) => <TextField {...p} label="Metric" />} />
      <TextField select size="small" value={row.op} onChange={(e) => onChange({ ...row, op: e.target.value })} sx={{ width: 110 }}>
        {OPS.map((o) => <MenuItem key={o.op} value={o.op}>{o.label}</MenuItem>)}
      </TextField>
      <TextField size="small" value={row.v1} onChange={(e) => onChange({ ...row, v1: e.target.value })} sx={{ width: 120 }}
        InputProps={adorn} inputProps={{ inputMode: 'decimal', 'aria-label': 'threshold' }} />
      {row.op === 'between' && (
        <TextField size="small" value={row.v2} onChange={(e) => onChange({ ...row, v2: e.target.value })} sx={{ width: 120 }}
          InputProps={adorn} inputProps={{ inputMode: 'decimal', 'aria-label': 'upper threshold' }} />
      )}
      <TextField select size="small" value={row.missing} onChange={(e) => onChange({ ...row, missing: e.target.value })} sx={{ width: 160 }}>
        <MenuItem value="fail">Missing fails</MenuItem>
        <MenuItem value="ignore">Ignore if missing</MenuItem>
      </TextField>
      <IconButton size="small" aria-label="Remove criterion" onClick={onDelete}><DeleteIcon fontSize="small" /></IconButton>
    </Box>
  );
}

function Results({ result, rows, catalog, onOpenCompany, show }) {
  const units = Object.fromEntries(catalog.map((m) => [m.metric, m.unit]));
  const name = Object.fromEntries(catalog.map((m) => [m.metric, m.name]));
  const shown = result.rows.filter((r) => show === 'all' || r.passed || (show === 'near' && r.total - r.met <= 1));
  const metricsShown = Array.from(new Set(rows.map((r) => r.metric)));
  return (
    <>
      <Typography variant="body2" sx={{ mb: 1 }}>
        <b>{result.passing}</b> of {result.total} pass · as of {result.asOf}
        {show !== 'all' && shown.length < result.rows.length && <span style={{ color: '#52514e' }}> · {result.rows.length - shown.length} hidden</span>}
      </Typography>
      {shown.length === 0 ? <Typography variant="body2" color="text.secondary">Nothing to show. Loosen a threshold or show all.</Typography> : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Ticker</TableCell>
                <TableCell sx={{ minWidth: 200 }}>Result</TableCell>
                {metricsShown.map((m) => {
                  const r = rows.find((x) => x.metric === m);
                  return <TableCell key={m} align="right">{name[m] || m}<Typography variant="caption" color="text.secondary" component="div">{requirement(r, units[m])}</Typography></TableCell>;
                })}
                <TableCell>
                  At a glance
                  <Typography variant="caption" color="text.secondary" component="div" sx={{ whiteSpace: 'nowrap' }}>
                    Value · Growth · Quality · Estimates · Balance · Risk
                  </Typography>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.map((r) => (
                <TableRow key={r.securityId} hover>
                  <TableCell>
                    <Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(r.securityId)}>{r.ticker}</Link>
                    <Typography variant="caption" color="text.secondary" component="div" noWrap sx={{ maxWidth: 180 }}>{r.industry}</Typography>
                  </TableCell>
                  <TableCell>
                    {r.passed ? <Chip size="small" color="success" label="Pass" />
                      : <Chip size="small" variant="outlined" label={`${r.met} of ${r.total}`} />}
                    {r.failures.map((f) => (
                      <Typography key={f.metric} variant="body2" color="text.secondary" sx={{ fontSize: 12, mt: 0.25 }}>
                        {name[f.metric] || f.metric}: {f.reason}
                      </Typography>
                    ))}
                    {r.ignored.length > 0 && (
                      <Typography variant="caption" color="text.secondary" component="div">ignored (missing): {r.ignored.map((m) => name[m] || m).join(', ')}</Typography>
                    )}
                  </TableCell>
                  {metricsShown.map((m) => <TableCell key={m} align="right"><MetricCell metric={r.values[m]} /></TableCell>)}
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {r.glance.map((a) => (
                        <Tooltip key={a.key} title={`${a.title}: ${a.label}`}>
                          <Chip size="small" variant={a.tone === 'NEUTRAL' ? 'outlined' : 'filled'} color={TONE_COLOR[a.tone]}
                            label={AREA_ABBR[a.key] || a.key} aria-label={`${a.title}: ${a.label}`}
                            sx={{ height: 22, minWidth: 26, fontSize: 11, fontWeight: 700, '& .MuiChip-label': { px: 0.75 } }} />
                        </Tooltip>
                      ))}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </>
  );
}

export default function ScreensPage({ onOpenCompany }) {
  const { data: catalog, error: catErr } = useApi('/api/screens/metrics');
  const { data: list, reload: reloadList } = useApi('/api/screens');
  const [draft, setDraft] = useState(null);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [show, setShow] = useState('near');

  // Open the first preset once everything has loaded.
  useEffect(() => {
    if (!draft && list && catalog) setDraft(toDraft(list.presets[0], catalog));
  }, [list, catalog, draft]);

  const criteria = useMemo(() => (draft && catalog ? toCriteria(draft.rows, catalog) : null), [draft, catalog]);
  const runKey = JSON.stringify([criteria, draft?.sortMetric, draft?.sortDir]);

  // Re-run (debounced) whenever the criteria or sort change.
  useEffect(() => {
    if (!criteria) return undefined;
    const t = setTimeout(async () => {
      setRunning(true);
      try {
        setResult(await api('/api/screens/run', { method: 'POST', body: { criteria, sortMetric: draft.sortMetric, sortDir: draft.sortDir } }));
        setErr(null);
      } catch (e) {
        setErr(e.message);
      } finally {
        setRunning(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [runKey]); // eslint-disable-line react-hooks/exhaustive-deps -- runKey captures criteria and sort

  if (!catalog || !list || !draft) return <Loading loading={!catErr} error={catErr} />;

  const open = (s) => { setDraft(toDraft(s, catalog)); setMsg(null); setErr(null); };
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setRow = (i, row) => set({ rows: draft.rows.map((r, j) => (j === i ? row : r)) });
  const body = () => ({ name: draft.name, description: draft.description, criteria, sortMetric: draft.sortMetric, sortDir: draft.sortDir });

  async function save(asNew) {
    try {
      const saved = asNew || !draft.id
        ? await api('/api/screens', { method: 'POST', body: body() })
        : await api(`/api/screens/${draft.id}`, { method: 'PUT', body: body() });
      reloadList();
      open(saved);
      setMsg(`Saved “${saved.name}”.`);
    } catch (e) {
      setErr(e.message);
    }
  }

  async function remove() {
    try {
      await api(`/api/screens/${draft.id}`, { method: 'DELETE' });
      reloadList();
      open(list.presets[0]);
      setMsg('Screen deleted.');
    } catch (e) {
      setErr(e.message);
    }
  }

  const selectedKey = draft.key;
  return (
    <>
      <PageTitle title="Screens" subtitle="Filter the universe with your own rules. Results update as you edit; near-misses show what almost qualified and why." />
      <Grid container spacing={2}>
        <Grid item xs={12} md={3}>
          <Section>
            <Button fullWidth variant="outlined" startIcon={<AddIcon />} onClick={() => open({ ...BLANK })} sx={{ mb: 1 }}>New screen</Button>
            <List dense disablePadding>
              <ListSubheader disableSticky sx={{ px: 1, lineHeight: '28px' }}>Presets</ListSubheader>
              {list.presets.map((p) => (
                <Tooltip key={p.key} title={p.description} placement="right" describeChild>
                  <ListItemButton selected={selectedKey === p.key} onClick={() => open(p)} sx={{ borderRadius: 1 }}>
                    <ListItemText primary={p.name} />
                  </ListItemButton>
                </Tooltip>
              ))}
              <ListSubheader disableSticky sx={{ px: 1, lineHeight: '28px', mt: 1 }}>My screens</ListSubheader>
              {list.saved.length === 0 && <Typography variant="caption" color="text.secondary" sx={{ px: 1 }}>None yet. Edit a preset and save it.</Typography>}
              {list.saved.map((s) => (
                <ListItemButton key={s.key} selected={selectedKey === s.key} onClick={() => open(s)} sx={{ borderRadius: 1 }}>
                  <ListItemText primary={s.name} />
                </ListItemButton>
              ))}
            </List>
          </Section>
        </Grid>
        <Grid item xs={12} md={9}>
          <Section
            title={draft.builtin ? `${draft.name} (preset)` : draft.id ? draft.name : 'New screen'}
            action={(
              <Box sx={{ display: 'flex', gap: 1 }}>
                {draft.id && <Button size="small" color="error" onClick={remove}>Delete</Button>}
                {draft.id && <Button size="small" disabled={!criteria || !draft.name.trim()} onClick={() => save(true)}>Save as new</Button>}
                <Button size="small" variant="contained" disabled={!criteria || !draft.name.trim()} onClick={() => save(false)}>
                  {draft.builtin ? 'Save as my screen' : draft.id ? 'Save changes' : 'Save'}
                </Button>
              </Box>
            )}
          >
            {draft.builtin && draft.description && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{draft.description}</Typography>}
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              <TextField size="small" label="Name" value={draft.name} onChange={(e) => set({ name: e.target.value })} sx={{ width: 260 }}
                helperText={draft.builtin ? 'Rename to save your own copy' : null} />
              <TextField size="small" label="Description" value={draft.description || ''} onChange={(e) => set({ description: e.target.value })} sx={{ flexGrow: 1, minWidth: 240 }} />
            </Box>
            {draft.rows.map((r, i) => (
              <CriterionRow key={i} row={r} catalog={catalog} onChange={(row) => setRow(i, row)}
                onDelete={() => set({ rows: draft.rows.filter((_, j) => j !== i) })} />
            ))}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', mt: 1 }}>
              <Button size="small" startIcon={<AddIcon />} onClick={() => set({ rows: [...draft.rows, { metric: 'roic', op: 'gte', v1: '15', v2: '', missing: 'fail' }] })}>
                Add criterion
              </Button>
              <Box sx={{ flexGrow: 1 }} />
              <Autocomplete size="small" sx={{ width: 220 }} options={catalog} disableClearable
                value={catalog.find((m) => m.metric === draft.sortMetric) || null}
                getOptionLabel={(m) => m.name} isOptionEqualToValue={(a, b) => a.metric === b.metric}
                onChange={(e, m) => set({ sortMetric: m.metric })} renderInput={(p) => <TextField {...p} label="Sort by" />} />
              <ToggleButtonGroup size="small" exclusive value={draft.sortDir} onChange={(e, v) => v && set({ sortDir: v })}>
                <ToggleButton value="asc">Low → high</ToggleButton>
                <ToggleButton value="desc">High → low</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            {!criteria && <Typography variant="caption" color="warning.main">Fill in every threshold to run.</Typography>}
          </Section>
          {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr(null)}>{err}</Alert>}
          {msg && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMsg(null)}>{msg}</Alert>}
        </Grid>
      </Grid>
      {/* Results take the full width so every criterion column and the glance chips fit without scrolling. */}
      <Section
            title="Results"
            action={(
              <ToggleButtonGroup size="small" exclusive value={show} onChange={(e, v) => v && setShow(v)}>
                <ToggleButton value="pass">Passing</ToggleButton>
                <ToggleButton value="near">+ near misses</ToggleButton>
                <ToggleButton value="all">All</ToggleButton>
              </ToggleButtonGroup>
            )}
          >
            <Loading loading={running} />
            {result && <Results result={result} rows={draft.rows} catalog={catalog} onOpenCompany={onOpenCompany} show={show} />}
      </Section>
      <Disclaimer>
        Preset thresholds are illustrative starting points, not calibrated or backtested. A missing metric fails its rule unless set
        to ignore; it is never treated as zero. Near misses fail exactly one rule. Not a recommendation.
      </Disclaimer>
    </>
  );
}
