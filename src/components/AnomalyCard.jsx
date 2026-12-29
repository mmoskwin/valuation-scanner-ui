import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import { api } from '../api';
import { fmtDateTime, RULE_LABELS } from '../format';
import { SeverityChip } from './common';
import ResearchPanel from './ResearchPanel';

const STATES = ['OPEN', 'ACKNOWLEDGED', 'DISMISSED', 'RESOLVED'];

function KV({ title, obj }) {
  return (
    <Box sx={{ flex: 1, minWidth: 260 }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Table size="small">
        <TableBody>
          {Object.entries(obj || {}).map(([k, v]) => (
            <TableRow key={k}>
              <TableCell sx={{ color: 'text.secondary' }}>{k}</TableCell>
              <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{typeof v === 'number' ? Number(v.toPrecision(6)) : String(v)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

/** One anomaly with its exact inputs, thresholds, state control and research. */
export default function AnomalyCard({ a, onOpenCompany, onChanged, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [state, setState] = useState(a.state);

  async function changeState(s) {
    setState(s);
    await api(`/api/anomalies/${a.id}`, { method: 'PATCH', body: { state: s } });
    if (onChanged) onChanged();
  }

  return (
    <Card sx={{ mb: 1.5 }}>
      <CardContent sx={{ pb: '12px !important' }}>
        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
          {onOpenCompany
            ? <Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(a.securityId)}>{a.ticker}</Link>
            : <Typography sx={{ fontWeight: 700 }}>{a.ticker}</Typography>}
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{RULE_LABELS[a.ruleId] || a.ruleId}</Typography>
          <SeverityChip severity={a.severity} />
          <Typography variant="caption" color="text.secondary" sx={{ flexGrow: 1 }}>
            as of {a.asOf} · first detected {fmtDateTime(a.detectedAt)} · seen {a.occurrences}× · rule {a.ruleVersion}
          </Typography>
          <TextField select size="small" value={state} onChange={(e) => changeState(e.target.value)} sx={{ minWidth: 150 }}>
            {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <Button size="small" onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'Details & research'}</Button>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{a.explanation}</Typography>
        <Collapse in={open} unmountOnExit>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', mt: 1.5 }}>
            <KV title="Exact inputs (evidence)" obj={a.evidence} />
            <KV title="Thresholds (illustrative, not backtested)" obj={a.thresholds} />
          </Box>
          <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>AI research</Typography>
          <ResearchPanel anomalyId={a.id} />
        </Collapse>
      </CardContent>
    </Card>
  );
}
