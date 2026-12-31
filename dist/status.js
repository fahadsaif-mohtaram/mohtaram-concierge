'use strict';
// Built by tools/bundle.py from functions/status/. Edit the files there, not this copy.
// Small HTTP helpers shared by the web functions (each function is deployed on its own, so this file is copied into each).

// Origins allowed to call the functions from a browser. Add more with the ALLOWED_ORIGINS
// environment variable (comma separated). Do not also switch on Catalyst's Authorized Domains
// for these functions: the two together send the header twice and browsers refuse it.
function allowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return ['https://mohtaram.com', 'https://www.mohtaram.com'].concat(extra);
}

// Returns true when the request was a preflight and has been answered.
function cors(req, res) {
  const origin = req.headers.origin || '';
  if (allowedOrigins().includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return true;
  }
  return false;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    if (req.body && typeof req.body === 'string') {
      try { return resolve(JSON.parse(req.body)); } catch (e) { return resolve({}); }
    }
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 20000) { req.destroy(); resolve({}); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

// status: the page asks this every few seconds with ?run=<run_ref>.
// It returns the progress lines so far (the visible reasoning) and, when the run is done, the looks and the trace.
const catalyst = require('zcatalyst-sdk-node');

// A client may ask to see a look one step quieter or bolder; this many redraws per consultation (a failed one does not count).
const SHIFT_MAX = 2;
const SHIFT_STALE = 6 * 60 * 1000; // a redraw silent for this long has died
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
    const shiftBy = {};
    for (const ev of events) {
      if (ev.kind === 'progress') out.progress.push({ step: ev.step, line: ev.line, at: ev.CREATEDTIME });
      else if (ev.kind === 'look') { const v = parse(ev.detail); if (v) out.looks.push(v); }
      else if (ev.kind === 'trace') { const v = parse(ev.detail); if (v) out.trace = out.trace.concat(v); }
      else if (ev.kind === 'reading') { const v = parse(ev.detail); if (v) { out.reading = v.reading; out.gates = v.gates; out.frame = v.frame; } }
      else if (ev.kind === 'questions') { const v = parse(ev.detail); if (v) out.questions_for_fahad = v; }
      else if (ev.kind === 'shift') { const v = parse(ev.detail); if (v && Number.isInteger(v.n)) shiftBy[v.n] = Object.assign(shiftBy[v.n] || {}, v); }
      else if (ev.kind === 'render') { const v = parse(ev.detail); if (v && Number.isInteger(v.index)) out.renders[v.index] = v.url ? { status: v.status, url: v.url } : { status: v.status }; }
    }
    if (run.status === 'failed') out.error = 'The stylist could not finish this run.';

    // Redraws so far, oldest first. The page shows them as versions of the look.
    const list = Object.keys(shiftBy).map(Number).sort((a, b) => a - b).map((k) => {
      const s = shiftBy[k];
      const stale = s.t && Date.now() - s.t > SHIFT_STALE;
      let st = s.status;
      if (stale && (st === 'queued' || st === 'working')) st = 'failed';
      if (stale && st === 'drawing') st = 'done';
      const o = { n: s.n, index: s.index, dir: s.dir, from: s.from || 0, status: st };
      if ((st === 'drawing' || st === 'done') && s.look) { o.look = s.look; if (st === 'done' && s.url) o.url = s.url; }
      if (st === 'failed') o.code = s.code || 'error';
      return o;
    });
    const busy = list.some((s) => s.status === 'queued' || s.status === 'working' || s.status === 'drawing');
    const left = Math.max(0, SHIFT_MAX - list.filter((s) => s.status !== 'failed').length);
    out.shifts = { max: SHIFT_MAX, left, list };

    // ?shift=<look>&dir=quiet|bold&from=<n>: redraw look <look> one step quieter or bolder, starting from version n (0 = as first shown).
    const shiftText = url.searchParams.get('shift');
    if (shiftText !== null && run.status === 'done') {
      const idx = Number(shiftText);
      const dir = url.searchParams.get('dir');
      const from = Number(url.searchParams.get('from') || 0);
      const baseOk = Number.isInteger(idx) && !!out.looks[idx] && Number.isInteger(from) &&
        (from === 0 || list.some((s) => s.n === from && s.index === idx && s.look));
      if (!baseOk || (dir !== 'quiet' && dir !== 'bold')) out.shift_error = 'bad';
      else if (busy) out.shift_error = 'busy';
      else if (left < 1) out.shift_error = 'limit';
      else {
        const n = list.length ? list[list.length - 1].n + 1 : 1;
        const events = app.datastore().table('run_events');
        const row = (status, more) => events.insertRow({ run_ref: runRef, kind: 'shift', step: status,
          detail: JSON.stringify(Object.assign({ n, index: idx, dir, from, status, t: Date.now() }, more || {})) });
        await row('queued');
        try {
          await submitJob(app, {
            job_name: 'shift_' + runRef.slice(0, 8) + '_' + n, jobpool_name: 'stylist',
            target_type: 'Function', target_name: 'work', params: { run_ref: runRef, action: 'shift', n: String(n) }
          });
          list.push({ n, index: idx, dir, from, status: 'queued' });
          out.shifts.left = left - 1;
          out.shift = n;
        } catch (e) {
          await row('failed', { code: 'error', why: 'the job could not be queued' });
          out.shift_error = 'error';
        }
      }
    }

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
