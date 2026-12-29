import React from 'react';
import Chip from '@mui/material/Chip';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Tooltip from '@mui/material/Tooltip';
import { fmtValue } from '../format';

export function PageTitle({ title, subtitle, actions }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, mb: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="h5">{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
      </Box>
      {actions}
    </Box>
  );
}

export function Section({ title, children, action, sx }) {
  return (
    <Card sx={{ mb: 2, ...sx }}>
      <CardContent>
        {(title || action) && (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, flexGrow: 1 }}>{title}</Typography>
            {action}
          </Box>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

export function Loading({ loading, error }) {
  return (
    <>
      {loading && <LinearProgress sx={{ mb: 1 }} />}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    </>
  );
}

const STATUS_STYLE = {
  VALID: null,
  STALE: { label: 'stale', color: 'warning' },
  MISSING: { label: 'missing', color: 'default' },
  INVALID: { label: 'invalid', color: 'error' },
  NOT_APPLICABLE: { label: 'n/a', color: 'default' },
};

/** A metric value with an explicit label whenever it is not VALID — missing is never shown as zero. */
export function MetricCell({ metric, note }) {
  if (!metric) return <Typography variant="body2" color="text.secondary">—</Typography>;
  const st = STATUS_STYLE[metric.status];
  const hasValue = metric.value !== '' && metric.value !== null && metric.value !== undefined;
  return (
    <Tooltip title={note || metric.note || ''} disableHoverListener={!(note || metric.note)}>
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
        {hasValue && <span>{fmtValue(metric.value, metric.unit)}</span>}
        {st && <Chip size="small" variant="outlined" color={st.color} label={st.label} sx={{ height: 18, fontSize: 10 }} />}
      </Box>
    </Tooltip>
  );
}

const SEVERITY = {
  HIGH: { color: 'error', label: 'High' },
  MEDIUM: { color: 'warning', label: 'Medium' },
  RISK: { color: 'secondary', label: 'Risk' },
  INFO: { color: 'info', label: 'Info' },
};

export function SeverityChip({ severity }) {
  const s = SEVERITY[severity] || { color: 'default', label: severity };
  return <Chip size="small" color={s.color} variant="outlined" label={s.label} />;
}

export function RankedChip({ ranked, rank }) {
  return ranked
    ? <Chip size="small" color="primary" label={`#${rank}`} sx={{ minWidth: 44 }} />
    : <Chip size="small" variant="outlined" label="unranked" />;
}

export function Disclaimer({ children }) {
  return (
    <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
      {children || 'Weights and thresholds are illustrative hypotheses, not backtested. Scores are same-date peer percentile ranks.'}
    </Typography>
  );
}
