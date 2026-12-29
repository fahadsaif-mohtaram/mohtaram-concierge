'use strict';
// status: the page asks this every few seconds with ?run=<run_ref>.
// It returns the progress lines so far (the visible reasoning) and, when the run is done, the looks and the trace.
const catalyst = require('zcatalyst-sdk-node');
const { cors, sendJson } = require('./http');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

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
      "SELECT ROWID, status, error FROM runs WHERE run_ref = '" + runRef + "'");
    const run = runs && runs[0] && runs[0].runs;
    if (!run) return sendJson(res, 404, { error: 'No such run.' });

    const rows = await zcql.executeZCQLQuery(
      "SELECT kind, step, line, detail, CREATEDTIME FROM run_events WHERE run_ref = '" + runRef +
      "' ORDER BY CREATEDTIME ASC LIMIT 0, 200");
    const events = (rows || []).map((r) => r.run_events).filter(Boolean);

    const out = { run_ref: runRef, status: run.status, progress: [], looks: [], trace: [], reading: null, questions_for_fahad: [] };
    for (const ev of events) {
      if (ev.kind === 'progress') out.progress.push({ step: ev.step, line: ev.line, at: ev.CREATEDTIME });
      else if (ev.kind === 'look') { const v = parse(ev.detail); if (v) out.looks.push(v); }
      else if (ev.kind === 'trace') { const v = parse(ev.detail); if (v) out.trace = out.trace.concat(v); }
      else if (ev.kind === 'reading') { const v = parse(ev.detail); if (v) { out.reading = v.reading; out.gates = v.gates; out.frame = v.frame; } }
      else if (ev.kind === 'questions') { const v = parse(ev.detail); if (v) out.questions_for_fahad = v; }
    }
    if (run.status === 'failed') out.error = 'The stylist could not finish this run.';
    return sendJson(res, 200, out);
  } catch (e) {
    return sendJson(res, 500, { error: 'Could not read the run.', detail: String((e && e.message) || e) });
  }
};
