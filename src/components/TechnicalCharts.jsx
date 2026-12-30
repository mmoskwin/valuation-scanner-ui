import React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import useApi from '../useApi';
import { Disclaimer, Loading, Section } from './common';
import LineChart from './LineChart';

const OSCILLATOR = [0, 100];

const TONE = { POSITIVE: 'success', NEGATIVE: 'error', NEUTRAL: 'default' };

/** The server's plain-language reading of the latest value (TechnicalInterpretation). */
function Reading({ r }) {
  if (!r) return null;
  return (
    <Box sx={{ mt: 1.5 }}>
      <Divider sx={{ mb: 1.5 }} />
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Chip size="small" variant="outlined" color={TONE[r.tone]} label={r.label} sx={{ flexShrink: 0, mt: '1px' }} />
        <Typography variant="body2">{r.summary}</Typography>
      </Box>
      {r.details.length > 0 && (
        <Box component="ul" sx={{ m: 0, mt: 0.75, pl: 2.5, color: 'text.secondary' }}>
          {r.details.map((d) => <Typography component="li" variant="body2" key={d} sx={{ fontSize: 13 }}>{d}</Typography>)}
        </Box>
      )}
    </Box>
  );
}

function Chart({ title, caption, reading, children }) {
  return (
    <Grid item xs={12} md={6}>
      <Section title={title} sx={{ height: '100%', mb: 0 }}>
        {children}
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>{caption}</Typography>
        <Reading r={reading} />
      </Section>
    </Grid>
  );
}

/** RSI, MACD, stochastic and momentum from /api/securities/{id}/technicals (computed server-side). */
export default function TechnicalCharts({ id }) {
  const { data: t, error, loading } = useApi(`/api/securities/${id}/technicals`);
  if (!t) return <Loading loading={loading} error={error} />;
  const pts = t.points;
  const line = (name, key) => ({ name, points: pts.map((p) => ({ x: p.date, y: p[key] })) });
  const [fast, slow, sig] = t.params.macd;
  const [kPeriod, dPeriod] = t.params.stochastic;
  const read = t.interpretation || {};

  return (
    <>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 1, mb: 1 }}>Technical indicators (1 year, {t.priceBasis})</Typography>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Chart title={`RSI (${t.params.rsi})`} reading={read.rsi}
          caption="Wilder's relative strength index. Dashed lines at 70 and 30 are the conventional overbought / oversold levels.">
          <LineChart series={[line('RSI', 'rsi')]} height={180} yDomain={OSCILLATOR} refLines={[30, 70]}
            yFormat={(v) => v.toFixed(0)} ariaLabel="RSI" />
        </Chart>
        <Chart title={`MACD (${fast}, ${slow}, ${sig})`} reading={read.macd}
          caption={`EMA(${fast}) − EMA(${slow}) of the close, its ${sig}-session EMA signal line, and the difference as columns. In price units ($).`}>
          <LineChart series={[line('MACD', 'macd'), line('Signal', 'signal')]} bars={line('Histogram', 'histogram')}
            height={180} yFormat={(v) => v.toFixed(2)} ariaLabel="MACD" />
        </Chart>
        <Chart title={`Stochastic %K (${kPeriod}) / %D (${dPeriod}), close-only`} reading={read.stochastic}
          caption={`Where the close sits in its ${kPeriod}-session range of closes (only closes are stored, no daily high/low, so this differs from the high/low version). %D is the ${dPeriod}-session average of %K. Dashed lines at 80 and 20.`}>
          <LineChart series={[line('%K', 'stochK'), line('%D', 'stochD')]} height={180} yDomain={OSCILLATOR} refLines={[20, 80]}
            yFormat={(v) => v.toFixed(0)} ariaLabel="Stochastic oscillator" />
        </Chart>
        <Chart title={`Momentum (${t.params.momentum}-session rate of change)`} reading={read.momentum}
          caption={`Close vs. the close ${t.params.momentum} trading sessions earlier.`}>
          <LineChart series={[line('Momentum', 'momentum')]} height={180} zeroLine
            yFormat={(v) => `${(v * 100).toFixed(0)}%`} ariaLabel="Momentum" />
        </Chart>
      </Grid>
      <Disclaimer>
        Readings describe the conventional textbook interpretation of each indicator as of {t.asOf}. They are informational
        chart aids, not scoring components, signals or recommendations, and indicators often disagree with each other.
      </Disclaimer>
    </>
  );
}
