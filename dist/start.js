'use strict';
// Built by tools/bundle.py from functions/start/. Edit the files there, not this copy.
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

// start: receives the client's style card, saves a run, queues the stylist job, answers at once.
// Web functions on Catalyst stop at 30 seconds, so the real work happens in the "work" job function.
const catalyst = require('zcatalyst-sdk-node');
const crypto = require('crypto');

const MAX_PROFILE_CHARS = 9000; // a Data Store text column holds 10,000 characters
const MAX_ACTIVE_RUNS = 5;      // stops a flood of requests from spending the Claude key
const MAX_RUNS_PER_DAY = Number(process.env.MAX_RUNS_PER_DAY) || 80;   // all clients together, in any 24 hours
const MAX_RUNS_PER_NUMBER = Number(process.env.MAX_RUNS_PER_NUMBER) || 3; // one WhatsApp number, in any 24 hours

// A WhatsApp number as the client typed it, tidied to +<country><number>. Returns '' when it cannot be a phone number.
// A number typed the Pakistani way (03xx xxxxxxx or 3xx xxxxxxx) is read as +92.
function cleanPhone(value) {
  let t = String(value == null ? '' : value).trim();
  const plus = t.startsWith('+') || t.startsWith('00');
  let d = t.replace(/\D/g, '');
  if (t.startsWith('00')) d = d.slice(2);
  if (!plus && d.length === 11 && d.startsWith('03')) d = '92' + d.slice(1);
  else if (!plus && d.length === 10 && d.startsWith('3')) d = '92' + d;
  if (d.length < 9 || d.length > 15 || /^(\d)\1+$/.test(d)) return '';
  return '+' + d;
}
function cleanCity(value) {
  return String(value == null ? '' : value).replace(/[^\p{L} .,'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

// Rows of runs made in the last 24 hours. For one number, failed runs are left out: a client is not charged a
// consultation for a run that gave him nothing. Data Store times are in the project's time zone.
async function recentRuns(app, phone) {
  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000)
      .toLocaleString('sv-SE', { timeZone: process.env.PROJECT_TZ || 'Asia/Karachi' });
    const rows = await app.zcql().executeZCQLQuery(
      "SELECT ROWID FROM runs WHERE CREATEDTIME >= '" + since + "'" +
      (phone ? " AND whatsapp = '" + phone + "' AND status != 'failed'" : '') + ' LIMIT 0, 200');
    return Array.isArray(rows) ? rows.length : 0;
  } catch (e) {
    return 0; // if the count cannot be read, do not block a real client
  }
}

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

const handler = async (req, res) => {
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
    const contact = (body && body.contact && typeof body.contact === 'object') ? body.contact : {};
    const phone = cleanPhone(contact.whatsapp);
    if (!phone) return sendJson(res, 400, { error: 'Please give a WhatsApp number we can reach you on.', field: 'whatsapp' });
    const city = cleanCity(contact.city);
    delete profile.whatsapp; delete profile.phone; delete profile.contact; // the number never goes to the stylist
    if (city) profile.city = city;
    const text = JSON.stringify(profile);
    if (text.length > MAX_PROFILE_CHARS) {
      return sendJson(res, 413, { error: 'The profile is too long.' });
    }
    app = catalyst.initialize(req, { scope: 'admin' });
    if ((await activeRuns(app)) >= MAX_ACTIVE_RUNS) {
      return sendJson(res, 429, { error: 'The stylist is busy. Try again in a minute.' });
    }
    if ((await recentRuns(app, phone)) >= MAX_RUNS_PER_NUMBER) {
      return sendJson(res, 429, { error: 'You have had ' + MAX_RUNS_PER_NUMBER + ' consultations today. Book an appointment and we will take it from there.', limit: 'number' });
    }
    if ((await recentRuns(app, '')) >= MAX_RUNS_PER_DAY) {
      return sendJson(res, 429, { error: 'The stylist has reached today\'s limit. Please try tomorrow, or book an appointment.', limit: 'day' });
    }
    runRef = crypto.randomUUID();
    await app.datastore().table('runs').insertRow({
      run_ref: runRef,
      status: 'queued',
      client_name: String(profile.name || '').slice(0, 100),
      whatsapp: phone,
      city,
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
module.exports = handler;
module.exports.cleanPhone = cleanPhone;
module.exports.cleanCity = cleanCity;
