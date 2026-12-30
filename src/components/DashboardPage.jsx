import React from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Link from '@mui/material/Link';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import useApi from '../useApi';
import QuickLookup from './QuickLookup';
import { fmtDateTime, fmtPct, fmtScore, RULE_LABELS } from '../format';
import { Disclaimer, Loading, MetricCell, PageTitle, Section, SeverityChip } from './common';

function Tile({ label, value, sub }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</Typography>
        <Typography variant="h5" sx={{ mt: 0.5 }}>{value}</Typography>
        {sub && <Typography variant="body2" color="text.secondary">{sub}</Typography>}
      </CardContent>
    </Card>
  );
}

function AnomalyList({ items, onOpenCompany, empty }) {
  if (!items?.length) return <Typography variant="body2" color="text.secondary">{empty}</Typography>;
  return items.map((a) => (
    <Box key={a.id} sx={{ py: 1, borderBottom: '1px solid #f0efec', '&:last-child': { borderBottom: 0 } }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <Link component="button" variant="body2" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(a.securityId)}>{a.ticker}</Link>
        <Typography variant="body2" sx={{ flexGrow: 1 }}>{RULE_LABELS[a.ruleId] || a.ruleId}</Typography>
        <SeverityChip severity={a.severity} />
      </Box>
      <Typography variant="body2" color="text.secondary">{a.explanation}</Typography>
    </Box>
  ));
}

export default function DashboardPage({ onOpenCompany, onNavigate }) {
  const { data: d, error, loading } = useApi('/api/dashboard');
  const run = d?.lastRun;
  const f = d?.freshness;
  return (
    <>
      <PageTitle title="Dashboard" subtitle={d?.strategy ? `Strategy ${d.strategy.name} v${d.strategy.version}` : null}
        actions={d?.asOf ? <QuickLookup onOpenCompany={onOpenCompany} /> : null} />
      <Loading loading={loading && !d} error={error} />
      {d && !d.asOf && (
        <Alert severity="info" sx={{ mb: 2 }}>No scores yet. Use “Run ingestion” in the header to load data.</Alert>
      )}
      {d?.asOf && (
        <>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={6} md={3}><Tile label="Data as of" value={d.asOf} sub={f ? `latest session ${f.latestSession}` : null} /></Grid>
            <Grid item xs={6} md={3}><Tile label="Ranked / unranked" value={`${d.rankedCount} / ${d.unrankedCount}`} sub="unranked = missing required metrics or coverage" /></Grid>
            <Grid item xs={6} md={3}><Tile label="Open anomalies" value={d.openAnomalies} sub={`${d.recentAnomalies.length + d.risks.length} detected this session`} /></Grid>
            <Grid item xs={6} md={3}><Tile label="Last run" value={run?.status ?? '—'} sub={run ? `${run.trigger} · ${fmtDateTime(run.finishedAt || run.startedAt)}` : null} /></Grid>
          </Grid>
          {f && (f.stalePriceSecurities > 0 || f.staleEstimateSecurities > 0) && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Stale data: {f.stalePriceSecurities} securities with prices older than 7 days, {f.staleEstimateSecurities} with
              consensus older than 45 days. Affected metrics are labelled “stale” and excluded from scoring.
            </Alert>
          )}
          <Grid container spacing={2}>
            <Grid item xs={12} lg={7}>
              <Section title="Top ranked opportunities" action={<Button size="small" onClick={() => onNavigate('Screener')}>Open screener</Button>}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell><TableCell>Ticker</TableCell><TableCell align="right">Score</TableCell>
                      <TableCell align="right">Fwd PEG</TableCell><TableCell align="right">ROIC</TableCell>
                      <TableCell align="right">EPS rev 90d</TableCell><TableCell align="right">Coverage</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.topRanked.map((r) => (
                      <TableRow key={r.securityId} hover>
                        <TableCell>{r.rank}</TableCell>
                        <TableCell>
                          <Link component="button" sx={{ fontWeight: 700 }} onClick={() => onOpenCompany(r.securityId)}>{r.ticker}</Link>
                          <Typography variant="caption" color="text.secondary" component="div">{r.name}</Typography>
                        </TableCell>
                        <TableCell align="right"><b>{fmtScore(r.score)}</b></TableCell>
                        <TableCell align="right"><MetricCell metric={r.metrics.forward_peg} /></TableCell>
                        <TableCell align="right"><MetricCell metric={r.metrics.roic} /></TableCell>
                        <TableCell align="right"><MetricCell metric={r.metrics.eps_revision_90d} /></TableCell>
                        <TableCell align="right">{fmtPct(r.coverage, 0)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Disclaimer />
              </Section>
            </Grid>
            <Grid item xs={12} lg={5}>
              <Section title="Anomalies this session" action={<Button size="small" onClick={() => onNavigate('Anomalies')}>All anomalies</Button>}>
                <AnomalyList items={d.recentAnomalies} onOpenCompany={onOpenCompany} empty="None detected." />
              </Section>
              <Section title="Risks — possible value traps">
                <AnomalyList items={d.risks} onOpenCompany={onOpenCompany} empty="None flagged." />
                <Disclaimer>Cheap-looking names with deteriorating estimates or margins are flagged separately, never ranked as attractive by this rule.</Disclaimer>
              </Section>
            </Grid>
          </Grid>
        </>
      )}
    </>
  );
}
