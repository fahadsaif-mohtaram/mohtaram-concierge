'use strict';
// start: receives the client's style card, saves a run, queues the stylist job, answers at once.
// Web functions on Catalyst stop at 30 seconds, so the real work happens in the "work" job function.
const catalyst = require('zcatalyst-sdk-node');
const crypto = require('crypto');
const { cors, sendJson, getBody } = require('./http');

const MAX_PROFILE_CHARS = 9000; // a Data Store text column holds 10,000 characters
const MAX_ACTIVE_RUNS = 5;      // stops a flood of requests from spending the Claude key

async function activeRuns(app) {
  try {
    const rows = await app.zcql().executeZCQLQuery(
      "SELECT ROWID FROM runs WHERE status = 'queued' OR status = 'working' LIMIT 0, 50");
    return Array.isArray(rows) ? rows.length : 0;
  } catch (e) {
    return 0; // if the count cannot be read, do not block a real client
  }
}

// Queue the background job. The SDK bundled by the Catalyst console (2.2.1) has no job scheduling
// helper, so fall back to the same API call the newer SDK makes.
async function submitJob(app, meta) {
  if (typeof app.jobScheduling === 'function') return app.jobScheduling().JOB.submitJob(meta);
  const { AuthorizedHttpClient } = require('zcatalyst-sdk-node/lib/utils/api-request');
  const resp = await new AuthorizedHttpClient(app).send({
    method: 'POST', path: '/job_scheduling/job', data: Object.assign({ source_type: 'API' }, meta),
    type: 'json', catalyst: true, track: true, user: 'admin'
  });
  return resp.data.data;
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Use POST.' });
  let runRef = null;
  let app = null;
  try {
    const body = await getBody(req);
    const profile = body && body.profile;
    if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
      return sendJson(res, 400, { error: 'Send JSON of the form {"profile": {...}}.' });
    }
    const text = JSON.stringify(profile);
    if (text.length > MAX_PROFILE_CHARS) {
      return sendJson(res, 413, { error: 'The profile is too long.' });
    }
    app = catalyst.initialize(req, { scope: 'admin' });
    if ((await activeRuns(app)) >= MAX_ACTIVE_RUNS) {
      return sendJson(res, 429, { error: 'The stylist is busy. Try again in a minute.' });
    }
    runRef = crypto.randomUUID();
    await app.datastore().table('runs').insertRow({
      run_ref: runRef,
      status: 'queued',
      client_name: String(profile.name || '').slice(0, 100),
      profile: text
    });
    await app.datastore().table('run_events').insertRow({
      run_ref: runRef, kind: 'progress', step: 'received',
      line: 'Your answers are in. The stylist is starting.'
    });
    await submitJob(app, {
      job_name: 'run_' + runRef.slice(0, 8),
      jobpool_name: 'stylist',
      target_type: 'Function',
      target_name: 'work',
      params: { run_ref: runRef }
    });
    return sendJson(res, 202, { run_ref: runRef, status: 'queued' });
  } catch (e) {
    const detail = String((e && e.message) || e);
    if (app && runRef) {
      try {
        const rows = await app.zcql().executeZCQLQuery(
          "SELECT ROWID FROM runs WHERE run_ref = '" + runRef + "'");
        const row = rows && rows[0] && rows[0].runs;
        if (row) {
          await app.datastore().table('runs').updateRow({
            ROWID: row.ROWID, status: 'failed', error: ('Could not queue the job: ' + detail).slice(0, 9000)
          });
        }
      } catch (ignore) { /* the first error is the one to report */ }
    }
    return sendJson(res, 500, { error: 'Could not start the run.', detail });
  }
};
