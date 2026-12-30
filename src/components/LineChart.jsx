import React, { useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { VIZ } from '../theme';

/**
 * Lightweight time-series line chart (inline SVG, no chart library).
 *
 * - One y-axis only. 2px lines, recessive grid.
 * - Colors come from VIZ.series by the series' position in `series` — callers keep
 *   that order fixed per entity so a filter never repaints survivors.
 * - >= 2 series: legend row + direct end labels (palette slots 3–4 are below 3:1
 *   contrast, so labels/table views are the required relief).
 * - Crosshair snaps to the nearest date and lists every series; arrow keys move it.
 *
 * series: [{ name, points: [{ x: 'YYYY-MM-DD', y: number|null }] }]
 * yDomain: optional fixed [lo, hi] (e.g. [0, 100] for oscillators)
 * refLines: optional y values drawn as dashed reference lines (e.g. RSI 30/70)
 * bars: optional { name, points } drawn as columns from zero (e.g. MACD histogram); takes the
 *   palette slot after the lines and appears in the legend and tooltip like a series.
 */
export default function LineChart({ series, height = 240, yFormat = (v) => v.toFixed(2), ariaLabel, zeroLine = false,
  yDomain = null, refLines = [], bars = null }) {
  const wrap = useRef(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    if (!wrap.current) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, e.contentRect.width)));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  const all = bars ? [...series, bars] : series;
  const barSlot = series.length;
  const multi = all.length > 1;
  const m = { top: 10, right: multi ? 104 : 16, bottom: 26, left: 60 };
  const iw = width - m.left - m.right;
  const ih = height - m.top - m.bottom;

  const model = useMemo(() => {
    const dates = Array.from(new Set(all.flatMap((s) => s.points.map((p) => p.x)))).sort();
    const ys = all.flatMap((s) => s.points.map((p) => p.y)).filter((v) => v !== null && Number.isFinite(v));
    if (!dates.length || !ys.length) return null;
    let lo, hi;
    if (yDomain) {
      [lo, hi] = yDomain;
    } else {
      lo = Math.min(...ys); hi = Math.max(...ys);
      if (zeroLine || bars) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
      if (lo === hi) { lo -= 1; hi += 1; }
      const pad = (hi - lo) * 0.06;
      lo -= pad; hi += pad;
    }
    const t0 = Date.parse(dates[0]), t1 = Date.parse(dates[dates.length - 1]) || t0 + 1;
    const lookup = all.map((s) => new Map(s.points.map((p) => [p.x, p.y])));
    return { dates, lo, hi, t0, t1: t1 === t0 ? t0 + 1 : t1, lookup };
  }, [series, bars, zeroLine, yDomain]); // eslint-disable-line react-hooks/exhaustive-deps -- `all` derives from series + bars

  if (!model) {
    return <Typography variant="body2" color="text.secondary">No data to chart.</Typography>;
  }
  const x = (d) => m.left + ((Date.parse(d) - model.t0) / (model.t1 - model.t0)) * iw;
  const y = (v) => m.top + (1 - (v - model.lo) / (model.hi - model.lo)) * ih;

  const yTicks = yDomain ? niceTicks(yDomain[0], yDomain[1], 4) : niceTicks(model.lo, model.hi, 5);
  const barW = Math.max(1, (iw / model.dates.length) * 0.7);
  const xTicks = pickDates(model.dates, Math.max(2, Math.floor(iw / 110)));

  const paths = series.map((s) => {
    let d = '', pen = false;
    for (const p of s.points) {
      if (p.y === null || !Number.isFinite(p.y)) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`;
      pen = true;
    }
    return d;
  });

  // Direct end labels, nudged apart vertically so they never overlap.
  const ends = all.map((s, i) => {
    const last = [...s.points].reverse().find((p) => p.y !== null && Number.isFinite(p.y));
    return last ? { i, name: s.name, y: y(last.y) } : null;
  }).filter(Boolean).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 14) ends[k].y = ends[k - 1].y + 14;

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const t = model.t0 + ((px - m.left) / iw) * (model.t1 - model.t0);
    let best = 0, bestDist = Infinity;
    model.dates.forEach((d, idx) => {
      const dist = Math.abs(Date.parse(d) - t);
      if (dist < bestDist) { bestDist = dist; best = idx; }
    });
    setHover(best);
  }

  function onKey(e) {
    if (e.key === 'ArrowRight') setHover((h) => Math.min(model.dates.length - 1, (h ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? model.dates.length) - 1));
    else if (e.key === 'Escape') setHover(null);
    else return;
    e.preventDefault();
  }

  const hd = hover === null ? null : model.dates[hover];
  const tipLeft = hd ? x(hd) : 0;

  return (
    <Box ref={wrap} sx={{ position: 'relative', width: '100%' }}>
      {multi && (
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 0.5 }}>
          {all.map((s, i) => (
            <Box key={s.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: i === barSlot && bars ? 8 : 14, height: i === barSlot && bars ? 8 : 2, bgcolor: VIZ.series[i], opacity: i === barSlot && bars ? 0.5 : 1 }} />
              <Typography variant="caption" sx={{ color: VIZ.textSecondary }}>{s.name}</Typography>
            </Box>
          ))}
        </Box>
      )}
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        style={{ display: 'block', background: VIZ.surface, outline: 'none', touchAction: 'none' }}
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={m.left} x2={m.left + iw} y1={y(t)} y2={y(t)} stroke={VIZ.grid} strokeWidth={1} />
            <text x={m.left - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={VIZ.textSecondary}>{yFormat(t)}</text>
          </g>
        ))}
        {refLines.filter((r) => r > model.lo && r < model.hi).map((r) => (
          <line key={`ref-${r}`} x1={m.left} x2={m.left + iw} y1={y(r)} y2={y(r)} stroke={VIZ.axis} strokeWidth={1} strokeDasharray="4 3" />
        ))}
        {bars && bars.points.map((p) => (p.y === null || !Number.isFinite(p.y) ? null : (
          <rect key={`bar-${p.x}`} x={x(p.x) - barW / 2} width={barW} y={Math.min(y(0), y(p.y))} height={Math.abs(y(p.y) - y(0))}
            fill={VIZ.series[barSlot]} opacity={0.5} />
        )))}
        {(zeroLine || bars) && model.lo < 0 && model.hi > 0 && (
          <line x1={m.left} x2={m.left + iw} y1={y(0)} y2={y(0)} stroke={VIZ.axis} strokeWidth={1} />
        )}
        {xTicks.map((d, i) => (
          <text key={d} x={x(d)} y={height - 8} fontSize={11} fill={VIZ.textSecondary}
            textAnchor={i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle'}>{shortDate(d)}</text>
        ))}
        {paths.map((d, i) => (
          <path key={series[i].name} d={d} fill="none" stroke={VIZ.series[i]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {multi && ends.map((e) => (
          <g key={e.name}>
            <line x1={m.left + iw + 6} x2={m.left + iw + 16} y1={e.y} y2={e.y} stroke={VIZ.series[e.i]} strokeWidth={2} />
            <text x={m.left + iw + 20} y={e.y} dy="0.32em" fontSize={11} fill={VIZ.textSecondary}>{truncate(e.name, 13)}</text>
          </g>
        ))}
        {hd && (
          <g pointerEvents="none">
            <line x1={x(hd)} x2={x(hd)} y1={m.top} y2={m.top + ih} stroke={VIZ.axis} strokeWidth={1} />
            {series.map((s, i) => {
              const v = model.lookup[i].get(hd);
              return v === undefined || v === null ? null : (
                <circle key={s.name} cx={x(hd)} cy={y(v)} r={4} fill={VIZ.series[i]} stroke={VIZ.surface} strokeWidth={2} />
              );
            })}
          </g>
        )}
      </svg>
      {hd && (
        <Box
          sx={{
            position: 'absolute', top: multi ? 28 : 4, pointerEvents: 'none',
            left: tipLeft > width / 2 ? undefined : tipLeft + 12,
            right: tipLeft > width / 2 ? width - tipLeft + 12 : undefined,
            bgcolor: '#fff', border: '1px solid #ddd', borderRadius: 1, px: 1.25, py: 0.75, boxShadow: 2, minWidth: 120,
          }}
        >
          <Typography variant="caption" sx={{ color: VIZ.textSecondary }}>{hd}</Typography>
          {all.map((s, i) => {
            const v = model.lookup[i].get(hd);
            return (
              <Box key={s.name} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box sx={{ width: 10, height: 2, bgcolor: VIZ.series[i] }} />
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{v === undefined || v === null ? '—' : yFormat(v)}</Typography>
                {multi && <Typography variant="caption" sx={{ color: VIZ.textSecondary }}>{s.name}</Typography>}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

function niceTicks(lo, hi, n) {
  const span = hi - lo;
  const step0 = span / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((s) => span / s <= n) || 10 * mag;
  const out = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Number(t.toPrecision(12)));
  return out;
}

function pickDates(dates, n) {
  if (dates.length <= n) return dates;
  const out = [];
  for (let i = 0; i < n; i++) out.push(dates[Math.round((i * (dates.length - 1)) / (n - 1))]);
  return Array.from(new Set(out));
}

function shortDate(d) {
  const [y, mo] = d.split('-');
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(mo) - 1]} ${y.slice(2)}`;
}

function truncate(s, n) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
