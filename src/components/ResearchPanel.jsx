import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import Tooltip from '@mui/material/Tooltip';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PsychologyIcon from '@mui/icons-material/Psychology';
import { api, waitForJob } from '../api';
import useApi from '../useApi';
import { fmtDateTime } from '../format';

const STATUS_COLOR = { VALID: 'success', REJECTED: 'error', UNAVAILABLE: 'warning', ERROR: 'error' };

/** Evidence citation chip: hover shows the excerpt the model was given. */
function Cite({ id, evidence }) {
  const e = evidence.find((x) => x.id === id);
  return (
    <Tooltip title={e ? <span style={{ whiteSpace: 'pre-wrap' }}>{`${e.docTitle} — ${e.section}\n\n${e.text.slice(0, 600)}`}</span> : 'unknown'}>
      <Chip size="small" variant="outlined" label={id.split('#')[1] || id} sx={{ height: 18, fontSize: 10, mr: 0.5 }} />
    </Tooltip>
  );
}

function Claims({ title, items, textKey = 'claim', evidence }) {
  if (!items?.length) return null;
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="subtitle2">{title}</Typography>
      {items.map((c, i) => (
        <Box key={i} sx={{ pl: 1, py: 0.25 }}>
          <Typography variant="body2" component="span">
            {typeof c === 'string' ? c : c[textKey]}
            {c.confidence && <Chip size="small" label={`evidence: ${c.confidence}`} sx={{ ml: 1, height: 18, fontSize: 10 }} />}
            {c.evidenceIds && c.evidenceIds.length === 0 && <Chip size="small" color="warning" label="unverified" sx={{ ml: 1, height: 18, fontSize: 10 }} />}
          </Typography>
          <Box component="span" sx={{ ml: 1 }}>{(c.evidenceIds || []).map((id) => <Cite key={id} id={id} evidence={evidence} />)}</Box>
        </Box>
      ))}
    </Box>
  );
}

function Report({ r, isAi }) {
  const rep = r.report;
  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1, flexWrap: 'wrap' }}>
        <Chip size="small" color={STATUS_COLOR[r.status] || 'default'} label={r.status} />
        <Typography variant="caption" color="text.secondary">
          {r.model} · prompt {r.promptVersion} · {fmtDateTime(r.generatedAt)} · {r.durationMs} ms · tokens {r.promptTokens}/{r.completionTokens} · attempts {r.attempts}
        </Typography>
      </Box>
      {!isAi && rep && <Alert severity="info" sx={{ mb: 1 }}>Fixture template — not AI analysis. Configure the local llama.cpp client for real research.</Alert>}
      {r.error && <Alert severity="warning" sx={{ mb: 1 }}>{r.error}. Quantitative results above are unaffected.</Alert>}
      {r.validationErrors?.length > 0 && (
        <Alert severity="error" sx={{ mb: 1 }}>
          Report rejected by validation: {r.validationErrors.join('; ')}
        </Alert>
      )}
      {rep && (
        <>
          <Typography variant="body2" sx={{ mb: 1.5 }}>{rep.summary}</Typography>
          <Claims title="Hypotheses" items={rep.hypotheses} textKey="explanation" evidence={r.evidence || []} />
          <Claims title="Supporting factors" items={rep.supportingFactors} evidence={r.evidence || []} />
          <Claims title="Risk factors" items={rep.riskFactors} evidence={r.evidence || []} />
          <Claims title="Contradictory evidence" items={rep.contradictoryEvidence} evidence={r.evidence || []} />
          <Claims title="Unknowns" items={rep.unknowns} evidence={[]} />
          <Claims title="Follow-up questions" items={rep.followUpQuestions} evidence={[]} />
        </>
      )}
      {r.evidence?.length > 0 && (
        <Accordion disableGutters variant="outlined" sx={{ mt: 1 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="body2">Evidence given to the model ({r.evidence.length} excerpts, treated as untrusted)</Typography>
          </AccordionSummary>
          <AccordionDetails>
            {r.evidence.map((e) => (
              <Box key={e.id} sx={{ mb: 1.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>{e.id}</Typography>
                <Typography variant="caption" color="text.secondary"> — {e.docTitle}, published {e.publishedAt?.slice(0, 10)}</Typography>
                {e.sourceUrl && <Typography variant="caption" component="div"><a href={e.sourceUrl} target="_blank" rel="noreferrer">{e.sourceUrl}</a></Typography>}
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', bgcolor: '#fafaf8', p: 1, borderRadius: 1 }}>{e.text}</Typography>
              </Box>
            ))}
          </AccordionDetails>
        </Accordion>
      )}
    </Box>
  );
}

export default function ResearchPanel({ anomalyId }) {
  const { data: reports, reload } = useApi(`/api/research/${anomalyId}`);
  const { data: status } = useApi('/api/research/status');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const job = await api(`/api/research/${anomalyId}/run`, { method: 'POST' });
      const done = await waitForJob(job.id, null, 1500);
      if (done.state === 'FAILED') setErr(done.message);
      reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const latest = reports?.[0];
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Button size="small" variant="contained" startIcon={<PsychologyIcon />} disabled={busy} onClick={run}>
          {busy ? 'Researching…' : latest ? 'Re-run research' : 'Run research'}
        </Button>
        {status && (
          <Typography variant="caption" color="text.secondary">
            {status.isAi ? `Local LLM ${status.model}` : 'Fixture template client (not AI)'} · {status.available ? 'available' : 'unavailable'}
          </Typography>
        )}
      </Box>
      {err && <Alert severity="error" sx={{ mb: 1 }}>{err}</Alert>}
      {latest ? <Report r={latest} isAi={status?.isAi} /> : <Typography variant="body2" color="text.secondary">No research yet for this anomaly.</Typography>}
      {reports?.length > 1 && (
        <Typography variant="caption" color="text.secondary">{reports.length - 1} earlier report(s) stored.</Typography>
      )}
    </Box>
  );
}
