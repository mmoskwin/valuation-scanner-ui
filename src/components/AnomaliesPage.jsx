import React, { useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import useApi from '../useApi';
import { RULE_LABELS } from '../format';
import { Disclaimer, Loading, PageTitle } from './common';
import AnomalyCard from './AnomalyCard';

export default function AnomaliesPage({ onOpenCompany }) {
  const [state, setState] = useState('OPEN');
  const [rule, setRule] = useState('');
  const params = new URLSearchParams();
  if (state) params.set('state', state);
  if (rule) params.set('rule', rule);
  const { data, error, loading, reload } = useApi(`/api/anomalies?${params}`);

  return (
    <>
      <PageTitle title="Anomalies" subtitle="Deterministic rule hits, deduplicated per security/rule with a cooldown. Severity is rule-based, not a prediction." />
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
        <TextField select size="small" label="State" value={state} onChange={(e) => setState(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">All</MenuItem>
          {['OPEN', 'ACKNOWLEDGED', 'DISMISSED', 'RESOLVED'].map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Rule" value={rule} onChange={(e) => setRule(e.target.value)} sx={{ minWidth: 240 }}>
          <MenuItem value="">All rules</MenuItem>
          {Object.entries(RULE_LABELS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Box>
      <Loading loading={loading} error={error} />
      {data?.length === 0 && <Typography color="text.secondary">No anomalies match.</Typography>}
      {data?.map((a) => <AnomalyCard key={a.id} a={a} onOpenCompany={onOpenCompany} onChanged={reload} />)}
      <Disclaimer>EPS revisions use calendar-day windows; price returns use trading-session windows.</Disclaimer>
    </>
  );
}
