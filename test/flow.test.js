'use strict';
// Runs start -> work -> status against an in-memory stand-in for Catalyst and a stand-in for the Claude API.
// It checks our own logic. It does not prove the functions run on Catalyst; that needs a deploy.
const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const { EventEmitter } = require('events');

// ---- in-memory Catalyst ----
const db = { runs: [], run_events: [] };
const jobs = [];
let rowId = 1;
let clock = 0;
function table(name) {
  return {
    insertRow: async (row) => { const r = { ROWID: String(rowId++), CREATEDTIME: String(++clock).padStart(6, '0'), ...row }; db[name].push(r); return r; },
    updateRow: async (row) => { const r = db[name].find((x) => x.ROWID === row.ROWID); Object.assign(r, row); return r; }
  };
}
async function executeZCQLQuery(q) {
  const from = /FROM (\w+)/.exec(q)[1];
  let rows = db[from].slice();
  const ref = /run_ref = '([^']+)'/.exec(q);
  if (ref) rows = rows.filter((r) => r.run_ref === ref[1]);
  if (/status = 'queued' OR status = 'working'/.test(q)) rows = rows.filter((r) => r.status === 'queued' || r.status === 'working');
  return rows.map((r) => ({ [from]: r }));
}
const app = {
  datastore: () => ({ table }),
  zcql: () => ({ executeZCQLQuery }),
  jobScheduling: () => ({ JOB: { submitJob: async (meta) => { jobs.push(meta); return meta; } } })
};
const realLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request === 'zcatalyst-sdk-node') return { initialize: () => app };
  return realLoad.call(this, request, ...rest);
};

const start = require('../functions/start/index.js');
const status = require('../functions/status/index.js');
const work = require('../functions/work/index.js');

function call(handler, { method, url = '/', body, origin }) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    Object.assign(req, { method, url, headers: { host: 'x.test', origin: origin || '' }, body });
    const res = {
      headers: {}, setHeader(k, v) { this.headers[k] = v; },
      writeHead(code, h) { this.code = code; Object.assign(this.headers, h || {}); },
      end(text) { resolve({ code: this.code, headers: this.headers, json: text ? JSON.parse(text) : null }); }
    };
    handler(req, res);
  });
}
const answer = {
  reading: 'A broad-built man who wants an outdoor look.', case: 'wardrobe update', gates: [{ gate: 'date', finding: 'four weeks', result: 'borderline' }], frame: 'Outdoors, cold.',
  looks: [
    { track: 'brief', title: 'Small-check field jacket', why: 'You chose checks.', pieces: [], step_ups: [], scores: { total: 79 } },
    { track: 'eye', title: 'Olive field jacket', why: 'It lengthens you.', pieces: [], step_ups: [], scores: { total: 85 } }
  ],
  trace: [{ considered: 'build', basis: 'profile', found: 'broad', changed: 'clean chest' }],
  questions_for_fahad: ['Is the plain olive too quiet?']
};
const okFetch = async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'Here you go:\n```json\n' + JSON.stringify(answer) + '\n```' }] }) });

test('start rejects a request without a profile', async () => {
  const r = await call(start, { method: 'POST', body: {} });
  assert.strictEqual(r.code, 400);
});

test('start answers a preflight and only allows our origin', async () => {
  const ok = await call(start, { method: 'OPTIONS', origin: 'https://mohtaram.com' });
  assert.strictEqual(ok.code, 204);
  assert.strictEqual(ok.headers['Access-Control-Allow-Origin'], 'https://mohtaram.com');
  const other = await call(start, { method: 'OPTIONS', origin: 'https://example.com' });
  assert.strictEqual(other.headers['Access-Control-Allow-Origin'], undefined);
});

test('a run goes from queued to done and status returns the looks', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Test', occasion: 'outdoor look' } } });
  assert.strictEqual(s.code, 202);
  const ref = s.json.run_ref;
  assert.strictEqual(jobs.at(-1).target_name, 'work');
  assert.strictEqual(jobs.at(-1).jobpool_name, 'stylist');
  assert.strictEqual(jobs.at(-1).params.run_ref, ref);

  const before = await call(status, { method: 'GET', url: '/?run=' + ref });
  assert.strictEqual(before.json.status, 'queued');
  assert.strictEqual(before.json.progress.length, 1);

  await work.run(app, ref, okFetch);
  const after = await call(status, { method: 'GET', url: '/?run=' + ref });
  assert.strictEqual(after.json.status, 'done');
  assert.strictEqual(after.json.looks.length, 2);
  assert.strictEqual(after.json.looks[1].track, 'eye');
  assert.strictEqual(after.json.trace.length, 1);
  assert.strictEqual(after.json.questions_for_fahad.length, 1);
  assert.ok(after.json.progress.some((p) => p.step === 'done'));

  await work.run(app, ref, okFetch); // a second delivery of the same job must not run it again
  const again = await call(status, { method: 'GET', url: '/?run=' + ref });
  assert.strictEqual(again.json.looks.length, 2);
});

test('a missing key marks the run failed and tells the client nothing technical', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const s = await call(start, { method: 'POST', body: { profile: { name: 'NoKey' } } });
  await work.run(app, s.json.run_ref, okFetch);
  const r = await call(status, { method: 'GET', url: '/?run=' + s.json.run_ref });
  assert.strictEqual(r.json.status, 'failed');
  assert.ok(!JSON.stringify(r.json).includes('ANTHROPIC'));
  assert.ok(db.runs.find((x) => x.run_ref === s.json.run_ref).error.includes('ANTHROPIC_API_KEY'));
});

test('status refuses a malformed run reference', async () => {
  const r = await call(status, { method: 'GET', url: "/?run=x' OR '1'='1" });
  assert.strictEqual(r.code, 400);
});
