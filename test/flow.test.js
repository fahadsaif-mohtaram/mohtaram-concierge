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
  const wa = /whatsapp = '([^']+)'/.exec(q);
  if (wa) rows = rows.filter((r) => r.whatsapp === wa[1]);
  if (/status != 'failed'/.test(q)) rows = rows.filter((r) => r.status !== 'failed');
  return rows.map((r) => ({ [from]: r }));
}
const crmCalls = [];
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

const start = require(process.env.BUNDLES ? '../dist/start.js' : '../functions/start/index.js');
const status = require(process.env.BUNDLES ? '../dist/status.js' : '../functions/status/index.js');
const work = require(process.env.BUNDLES ? '../dist/work.js' : '../functions/work/index.js');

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
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Test', occasion: 'outdoor look', whatsapp: 'must not be kept' }, contact: { whatsapp: '0300 1234567', city: 'Lahore' } } });
  assert.strictEqual(s.code, 202);
  const ref = s.json.run_ref;
  assert.strictEqual(jobs.at(-1).target_name, 'work');
  assert.strictEqual(jobs.at(-1).jobpool_name, 'stylist');
  assert.strictEqual(jobs.at(-1).params.run_ref, ref);

  const before = await call(status, { method: 'GET', url: '/?run=' + ref });
  assert.strictEqual(before.json.status, 'queued');
  assert.strictEqual(before.json.progress.length, 1);

  const saved = db.runs.find((x) => x.run_ref === ref);
  assert.strictEqual(saved.whatsapp, '+923001234567');
  assert.strictEqual(saved.city, 'Lahore');
  assert.ok(!saved.profile.includes('must not be kept') && !saved.profile.includes('3001234567'), 'the number is not in the card sent to the stylist');
  assert.ok(JSON.parse(saved.profile).city === 'Lahore');

  await work.run(app, ref, okFetch);
  assert.ok(/crm not connected/.test(saved.follow_up) && /mail not sent/.test(saved.follow_up), saved.follow_up);
  assert.ok(/^in \d+, out \d+, tries 1$/.test(saved.tokens), saved.tokens);
  const after = await call(status, { method: 'GET', url: '/?run=' + ref });
  assert.ok(!JSON.stringify(after.json).includes('3001234567'), 'status never returns the number');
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
  const s = await call(start, { method: 'POST', body: { profile: { name: 'NoKey' }, contact: { whatsapp: '+923001112223' } } });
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

test('start asks for a WhatsApp number and limits one number to three runs a day', async () => {
  const none = await call(start, { method: 'POST', body: { profile: { name: 'NoPhone' } } });
  assert.strictEqual(none.code, 400);
  assert.strictEqual(none.json.field, 'whatsapp');
  const bad = await call(start, { method: 'POST', body: { profile: { name: 'Bad' }, contact: { whatsapp: '12345' } } });
  assert.strictEqual(bad.code, 400);
  for (let i = 0; i < 3; i += 1) {
    const ok = await call(start, { method: 'POST', body: { profile: { name: 'Thrice' }, contact: { whatsapp: '+44 7911 123456' } } });
    assert.strictEqual(ok.code, 202);
    db.runs.find((x) => x.run_ref === ok.json.run_ref).status = 'done'; // so the "busy" limit is not what stops the fourth
  }
  const fourth = await call(start, { method: 'POST', body: { profile: { name: 'Thrice' }, contact: { whatsapp: '00447911123456' } } });
  assert.strictEqual(fourth.code, 429);
  assert.strictEqual(fourth.json.limit, 'number');
});

test('a refused or unreadable answer is asked for once more', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  let n = 0;
  const flaky = async () => { n += 1; return n === 1
    ? { ok: true, status: 200, json: async () => ({ stop_reason: 'refusal', content: [], usage: { input_tokens: 10, output_tokens: 0 } }) }
    : { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: JSON.stringify(answer) }], usage: { input_tokens: 10, output_tokens: 20 } }) }; };
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Retry' }, contact: { whatsapp: '+923004445556' } } });
  await work.run(app, s.json.run_ref, flaky, 0);
  const saved = db.runs.find((x) => x.run_ref === s.json.run_ref);
  assert.strictEqual(saved.status, 'done');
  assert.strictEqual(saved.tokens, 'in 20, out 20, tries 2');
});

test('with CRM connected: a lead is made, the brief is mailed, and a choice is noted', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  app.connections = () => ({ getConnectionCredentials: async (name) => { assert.strictEqual(name, 'stylistcrm'); return { headers: { Authorization: 'Zoho-oauthtoken TEST' }, parameters: {} }; } });
  const fetchAll = async (url, opt) => {
    if (url.startsWith('https://api.anthropic.com')) return okFetch();
    const body = opt.body ? JSON.parse(opt.body) : null;
    crmCalls.push({ method: opt.method, url, body, auth: opt.headers.Authorization });
    const reply = (status, data) => ({ ok: status < 400, status, text: async () => (data ? JSON.stringify(data) : '') });
    if (opt.method === 'GET' && url.includes('/Leads/search')) return reply(204, null);
    if (opt.method === 'POST' && url.endsWith('/Leads')) return reply(201, { data: [{ status: 'success', details: { id: '777' } }] });
    if (opt.method === 'GET' && url.includes('/Leads/777')) return reply(200, { data: [{ id: '777', Design_Details: 'Concierge stylist, earlier.' }] });
    return reply(200, { data: [{ status: 'success', details: {} }] });
  };
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Ali Raza Khan', occasion: 'A wedding', piece: 'Sherwani' }, contact: { whatsapp: '0321 5556667', city: 'Islamabad' } } });
  const ref = s.json.run_ref;
  await work.run(app, ref, fetchAll);
  const saved = db.runs.find((x) => x.run_ref === ref);
  assert.strictEqual(saved.lead_id, '777');
  assert.strictEqual(saved.follow_up, 'lead created 777; mail sent (crm)');
  assert.ok(crmCalls[0].url.includes('/Leads/search?phone=%2B923215556667'));
  assert.ok(crmCalls.every((c) => c.auth === 'Zoho-oauthtoken TEST'));
  const lead = crmCalls[1].body.data[0];
  assert.strictEqual(lead.First_Name, 'Ali');
  assert.strictEqual(lead.Last_Name, 'Raza Khan');
  assert.strictEqual(lead.Mobile, '+923215556667');
  assert.strictEqual(lead.City, 'Islamabad');
  assert.ok(lead.Description.includes('Olive field jacket') && lead.Description.includes('+923215556667'));
  assert.deepStrictEqual(crmCalls[1].body.trigger, []);
  const mail = crmCalls[2];
  assert.ok(mail.url.endsWith('/Leads/777/actions/send_mail'));
  assert.ok(mail.body.data[0].content.includes('wa.me/923215556667') && mail.body.data[0].subject.includes('Ali Raza Khan'));

  // the client picks the second look
  const pick = await call(status, { method: 'GET', url: '/?run=' + ref + '&pick=1' });
  assert.strictEqual(pick.json.picked, 1);
  assert.strictEqual(saved.picked, '1|eye|Olive field jacket');
  assert.strictEqual(jobs.at(-1).params.action, 'pick');
  const jobsBefore = jobs.length;
  await call(status, { method: 'GET', url: '/?run=' + ref + '&pick=1' }); // the same choice again makes no second job
  assert.strictEqual(jobs.length, jobsBefore);
  const bad = await call(status, { method: 'GET', url: '/?run=' + ref + '&pick=9' });
  assert.strictEqual(bad.json.picked, undefined);
  crmCalls.length = 0;
  await work.runPick(app, ref, fetchAll);
  assert.ok(crmCalls[1].body.data[0].Design_Details.includes('Chose: Olive field jacket (our eye)'));
  assert.ok(crmCalls[2].body.data[0].subject.includes('chose "Olive field jacket"'));
  assert.ok(/pick: choice on lead; mail sent \(crm\)/.test(saved.follow_up), saved.follow_up);
  delete app.connections;
});

test('failed runs do not count towards a number\'s three runs a day', async () => {
  for (let i = 0; i < 4; i += 1) {
    const r = await call(start, { method: 'POST', body: { profile: { name: 'Unlucky' }, contact: { whatsapp: '+923007778889' } } });
    assert.strictEqual(r.code, 202, 'run ' + (i + 1) + ' is accepted');
    db.runs.find((x) => x.run_ref === r.json.run_ref).status = 'failed';
  }
});
