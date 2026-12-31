'use strict';
// status: the page asks this every few seconds with ?run=<run_ref>.
// It returns the progress lines so far (the visible reasoning) and, when the run is done, the looks and the trace.
const catalyst = require('zcatalyst-sdk-node');
const { cors, sendJson } = require('./http');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Queue a background job on the "work" function (see start/index.js for why the fallback exists).
async function submitJob(app, meta) {
  if (typeof app.jobScheduling === 'function') return app.jobScheduling().JOB.submitJob(meta);
  const { AuthorizedHttpClient } = require('zcatalyst-sdk-node/lib/utils/api-request');
  const resp = await new AuthorizedHttpClient(app).send({
    method: 'POST', path: '/job_scheduling/job', data: Object.assign({ source_type: 'API' }, meta),
    type: 'json', catalyst: true, track: true, user: 'admin'
  });
  return resp.data.data;
}

function parse(text) {
  try { return JSON.parse(text); } catch (e) { return null; }
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Use GET.' });
  try {
    const url = new URL(req.url, 'https://' + (req.headers.host || 'localhost'));
    const runRef = String(url.searchParams.get('run') || '').toLowerCase();
    if (!UUID.test(runRef)) return sendJson(res, 400, { error: 'Send ?run=<run_ref>.' });

    const app = catalyst.initialize(req, { scope: 'admin' });
    const zcql = app.zcql();
    const runs = await zcql.executeZCQLQuery(
      "SELECT ROWID, status, error, picked FROM runs WHERE run_ref = '" + runRef + "'");
    const run = runs && runs[0] && runs[0].runs;
    if (!run) return sendJson(res, 404, { error: 'No such run.' });

    const rows = await zcql.executeZCQLQuery(
      "SELECT kind, step, line, detail, CREATEDTIME FROM run_events WHERE run_ref = '" + runRef +
      "' ORDER BY CREATEDTIME ASC LIMIT 0, 200");
    const events = (rows || []).map((r) => r.run_events).filter(Boolean);

    const out = { run_ref: runRef, status: run.status, progress: [], looks: [], trace: [], reading: null, questions_for_fahad: [], renders: {} };
    for (const ev of events) {
      if (ev.kind === 'progress') out.progress.push({ step: ev.step, line: ev.line, at: ev.CREATEDTIME });
      else if (ev.kind === 'look') { const v = parse(ev.detail); if (v) out.looks.push(v); }
      else if (ev.kind === 'trace') { const v = parse(ev.detail); if (v) out.trace = out.trace.concat(v); }
      else if (ev.kind === 'reading') { const v = parse(ev.detail); if (v) { out.reading = v.reading; out.gates = v.gates; out.frame = v.frame; } }
      else if (ev.kind === 'questions') { const v = parse(ev.detail); if (v) out.questions_for_fahad = v; }
      else if (ev.kind === 'render') { const v = parse(ev.detail); if (v && Number.isInteger(v.index)) out.renders[v.index] = v.url ? { status: v.status, url: v.url } : { status: v.status }; }
    }
    if (run.status === 'failed') out.error = 'The stylist could not finish this run.';

    // ?pick=<n>: the client chose look n. Save it once per change and tell the atelier in the background.
    // &rec=1: he did not choose it himself; he asked us to recommend one and this is the look we showed.
    const pickText = url.searchParams.get('pick');
    if (pickText !== null && run.status === 'done') {
      const n = Number(pickText);
      const look = Number.isInteger(n) ? out.looks[n] : null;
      if (look) {
        const rec = url.searchParams.get('rec') === '1';
        const picked = (n + '|' + String(look.track || '') + (rec ? '+rec' : '') + '|' + String(look.title || '')).slice(0, 240);
        if (picked !== run.picked) {
          await app.datastore().table('runs').updateRow({ ROWID: run.ROWID, picked });
          await app.datastore().table('run_events').insertRow({
            run_ref: runRef, kind: 'pick', step: String(look.track || 'look').slice(0, 60),
            detail: JSON.stringify({ index: n, track: look.track || '', title: look.title || '', recommended: rec })
          });
          try {
            await submitJob(app, {
              job_name: 'pick_' + runRef.slice(0, 8) + '_' + n, jobpool_name: 'stylist',
              target_type: 'Function', target_name: 'work', params: { run_ref: runRef, action: 'pick' }
            });
          } catch (ignore) { /* the choice is saved; only the note to the atelier is lost */ }
        }
        out.picked = n;
      }
    }
    return sendJson(res, 200, out);
  } catch (e) {
    return sendJson(res, 500, { error: 'Could not read the run.', detail: String((e && e.message) || e) });
  }
};
