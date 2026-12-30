import React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import useApi from '../useApi';
import { Disclaimer, RankedChip, Section } from './common';
import { fmtScore } from '../format';

export const TONE_COLOR = { POSITIVE: 'success', NEGATIVE: 'error', NEUTRAL: 'default' };

function Tile({ title, label, tone, summary }) {
  return (
    <Box sx={{ border: '1px solid #e6e5e0', borderRadius: 1, p: 1.25, minWidth: 0 }}>
      <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4, display: 'block' }}>{title}</Typography>
      <Chip size="small" color={TONE_COLOR[tone] || 'default'} variant={tone === 'NEUTRAL' ? 'outlined' : 'filled'} label={label}
        sx={{ fontWeight: 700, mb: 0.75 }} />
      <Typography variant="body2" color="text.secondary" sx={{ fontSize: 12.5, lineHeight: 1.45 }}>{summary}</Typography>
    </Box>
  );
}

function FlagList({ title, items, icon, color, empty }) {
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{title}</Typography>
      {items.length === 0 ? <Typography variant="body2" color="text.secondary">{empty}</Typography> : items.map((s) => (
        <Box key={s} sx={{ display: 'flex', gap: 0.75, alignItems: 'flex-start', mb: 0.5 }}>
          {React.cloneElement(icon, { fontSize: 'small', sx: { color, mt: '1px' } })}
          <Typography variant="body2">{s}</Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Technicals tile: the four indicator readings rolled into one verdict by counting their leans. */
function technicalsTile(t) {
  const r = t?.interpretation;
  if (!r) return null;
  const last = t.points[t.points.length - 1] || {};
  const num = (v, f) => (v == null ? '' : ` ${f(v)}`);
  const parts = [
    [`RSI${num(last.rsi, (v) => v.toFixed(0))}`, r.rsi],
    ['MACD', r.macd],
    [`Stochastic${num(last.stochD, (v) => v.toFixed(0))}`, r.stochastic],
    [`Momentum${num(last.momentum, (v) => `${v > 0 ? '+' : ''}${(v * 100).toFixed(1)}%`)}`, r.momentum],
  ];
  const pos = parts.filter(([, x]) => x.tone === 'POSITIVE').length;
  const neg = parts.filter(([, x]) => x.tone === 'NEGATIVE').length;
  const tone = pos - neg >= 2 ? 'POSITIVE' : neg - pos >= 2 ? 'NEGATIVE' : 'NEUTRAL';
  return {
    label: tone === 'POSITIVE' ? 'Leaning up' : tone === 'NEGATIVE' ? 'Leaning down' : 'Mixed',
    tone,
    summary: parts.map(([n, x]) => `${n}: ${x.label.toLowerCase()}`).join('; ') + '.',
  };
}

/**
 * One-minute summary at the top of the company page: area verdicts, the strongest strengths and
 * concerns, and the technicals. Built from the server's MetricInterpretation (rule-of-thumb bands
 * plus same-day universe percentiles) and TechnicalInterpretation.
 */
export default function AtAGlance({ d }) {
  const { data: tech } = useApi(`/api/securities/${d.security.id}/technicals`);
  const i = d.interpretation;
  if (!i) return null;
  const techTile = technicalsTile(tech);
  return (
    <Section
      title={`At a glance · ${d.asOf}`}
      action={d.score && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary">Score <b>{fmtScore(d.score.score)}</b></Typography>
          <RankedChip ranked={d.score.ranked} rank={d.score.rank} />
        </Box>
      )}
    >
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', mb: 2 }}>
        {i.areas.map((a) => <Tile key={a.key} title={a.title} label={a.label} tone={a.tone} summary={a.summary} />)}
        {techTile && <Tile title="Technicals" {...techTile} />}
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <FlagList title="Strengths" items={i.strengths} icon={<CheckCircleOutlineIcon />} color="success.main" empty="None stand out." />
        </Grid>
        <Grid item xs={12} md={6}>
          <FlagList title="Concerns" items={i.concerns} icon={<ErrorOutlineIcon />} color="error.main" empty="None stand out." />
        </Grid>
      </Grid>
      <Disclaimer>
        Each metric is read against an illustrative rule-of-thumb band for large-cap tech and ranked against the same-day
        universe ("peers"). Descriptive only: not a recommendation, fair value or forecast. Missing data is shown as missing.
      </Disclaimer>
    </Section>
  );
}
