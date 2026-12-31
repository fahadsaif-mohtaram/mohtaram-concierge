'use strict';
// Runs start -> work -> status against an in-memory stand-in for Catalyst and a stand-in for the Claude API.
// It checks our own logic. It does not prove the functions run on Catalyst; that needs a deploy.
const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const { EventEmitter } = require('events');

// ---- in-memory Catalyst ----
const db = { runs: [], run_events: [], cloths: [], kv: [] };
const jobs = [];
let rowId = 1;
let clock = 0;
function table(name) {
  return {
    insertRow: async (row) => { const r = { ROWID: String(rowId++), CREATEDTIME: String(++clock).padStart(6, '0'), ...row }; db[name].push(r); return r; },
    updateRow: async (row) => { const r = db[name].find((x) => x.ROWID === row.ROWID); Object.assign(r, row); return r; },
    insertRows: async (rows) => rows.map((row) => { const r = { ROWID: String(rowId++), ...row }; db[name].push(r); return r; }),
    updateRows: async (rows) => rows.map((row) => Object.assign(db[name].find((x) => x.ROWID === row.ROWID), row))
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
  if (from === 'kv') { const ks = [...q.matchAll(/k = '([^']+)'/g)].map((m) => m[1]); rows = rows.filter((r) => ks.includes(r.k)); }
  if (from === 'cloths' && /WHERE/.test(q)) {
    const kind = /kind = '(\w+)'/.exec(q); if (kind) rows = rows.filter((r) => r.kind === kind[1]);
    const le = /loose <= (\d+)/.exec(q); if (le) rows = rows.filter((r) => r.loose <= Number(le[1]));
    const gt = /loose > (\d+)/.exec(q); if (gt) rows = rows.filter((r) => r.loose > Number(gt[1]));
    const cols = [...q.matchAll(/colour LIKE '\*([^*]+)\*'/g)].map((m) => m[1]); if (cols.length) rows = rows.filter((r) => cols.some((c) => r.colour.includes(c)));
    const pats = [...q.matchAll(/pattern = '([^']+)'/g)].map((m) => m[1]); if (pats.length) rows = rows.filter((r) => pats.includes(r.pattern));
    const sku = /sku = '([^']+)'/.exec(q); if (sku) rows = rows.filter((r) => r.sku === sku[1]);
    const ge = /loose >= (\d+)/.exec(q); if (ge) rows = rows.filter((r) => r.loose >= Number(ge[1]));
    const wlo = /weight >= (\d+)/.exec(q); if (wlo) rows = rows.filter((r) => r.weight >= Number(wlo[1]));
    const whi = /weight <= (\d+)/.exec(q); if (whi) rows = rows.filter((r) => r.weight <= Number(whi[1]));
    const fab = /fabric = '([^']+)'/.exec(q); if (fab) rows = rows.filter((r) => r.fabric === fab[1]);
    const tier = /tier = '(\w+)'/.exec(q); if (tier) rows = rows.filter((r) => r.tier === tier[1]);
    const lo = /rnd >= (\d+)/.exec(q); if (lo) rows = rows.filter((r) => r.rnd >= Number(lo[1]));
    const hi = /rnd < (\d+)/.exec(q); if (hi) rows = rows.filter((r) => r.rnd < Number(hi[1]));
  }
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

  // the picture of the chosen look: drawn once, written to the run's events, returned by status
  assert.deepStrictEqual((await call(status, { method: 'GET', url: '/?run=' + ref })).json.renders, {}); // no key, no settings: nothing is drawn
  process.env.FLORA_API_KEY = 'sk_live_TEST';
  db.kv.push({ ROWID: 'r1', k: 'render', v: JSON.stringify({ workspace_id: 'ws_1', project_id: 'prj_1', model: 'm1', params: { resolution: '2K' }, reference: 'https://cdn/ref.jpg', max_per_run: 1 }) });
  const flora = [];
  let refuse = false;
  const fetchFlora = async (url, opt) => {
    if (!url.startsWith('https://app.flora.ai/')) return fetchAll(url, opt);
    flora.push({ url, body: opt.body ? JSON.parse(opt.body) : null, auth: opt.headers.Authorization, idem: opt.headers['Idempotency-Key'] });
    if (refuse) return { ok: false, status: 403, json: async () => ({ error: { code: 'forbidden' } }) };
    if (url.endsWith('/generate')) return { ok: true, status: 201, json: async () => ({ run_id: 'run_1', poll_url: 'https://app.flora.ai/api/v1/runs/run_1', charged_cost: 0.18 }) };
    return { ok: true, status: 200, json: async () => (flora.filter((f) => f.url.endsWith('/runs/run_1')).length < 2 ? { status: 'running' } : { status: 'completed', outputs: [{ url: 'https://media.flora.ai/x.png' }] }) };
  };
  await work.runPick(app, ref, fetchFlora, 0);
  const gen = flora[0];
  assert.deepStrictEqual([gen.auth, gen.idem, gen.body.type, gen.body.workspace_id, gen.body.project_id, gen.body.model, gen.body.params.image_url, gen.body.params.resolution, gen.body.add_to_canvas],
    ['Bearer sk_live_TEST', ref + '-1', 'image', 'ws_1', 'prj_1', 'm1', 'https://cdn/ref.jpg', '2K', false]);
  assert.ok(gen.body.prompt.includes('He now wears') && !gen.body.prompt.includes('undefined') && gen.body.prompt.includes('no logos'));
  assert.strictEqual(flora.length, 3); // one start, two polls
  assert.deepStrictEqual((await call(status, { method: 'GET', url: '/?run=' + ref })).json.renders, { 1: { status: 'done', url: 'https://media.flora.ai/x.png' } });
  assert.ok(saved.follow_up.endsWith('render drawn ($0.18); picture on lead; picture mail sent (crm)'), saved.follow_up);
  // the picture goes to the lead and to the inbox too, for a client who has closed the page
  const picLead = crmCalls.filter((c) => c.body && c.body.data && c.body.data[0].Design_Details).at(-1);
  assert.ok(picLead.body.data[0].Design_Details.endsWith('Picture of the chosen look (a rendered visualisation): https://media.flora.ai/x.png?tr=w-1600,f-jpg'), picLead.body.data[0].Design_Details);
  assert.deepStrictEqual(picLead.body.trigger, []);
  const picMail = crmCalls.at(-1);
  assert.ok(picMail.url.endsWith('/Leads/777/actions/send_mail') && picMail.body.data[0].subject.includes('the picture of Ali Raza Khan\'s look "Olive field jacket"'), picMail.body.data[0].subject);
  assert.ok(picMail.body.data[0].content.includes('<img src="https://media.flora.ai/x.png?tr=w-900,f-jpg"') && picMail.body.data[0].content.includes('href="https://media.flora.ai/x.png?tr=w-1600,f-jpg"') && picMail.body.data[0].content.includes('wa.me/923215556667'));
  await work.runPick(app, ref, fetchFlora, 0); // the same look again is not drawn twice
  // he lets us recommend a look instead of choosing one: recorded as that, not as his own choice
  const jobsRec = jobs.length;
  await call(status, { method: 'GET', url: '/?run=' + ref + '&pick=0&rec=1' });
  assert.ok(/^0\|[a-z]+\+rec\|/.test(saved.picked), saved.picked);
  assert.strictEqual(jobs.length, jobsRec + 1);
  await work.runPick(app, ref, fetchFlora, 0); // another look in the same run: the limit of one picture holds
  const recLead = crmCalls.filter((c) => c.body && c.body.data && c.body.data[0].Design_Details).at(-1).body.data[0].Design_Details;
  assert.ok(/\nAsked us to recommend a look; we showed: .+ \(.+\), \d+ \w+ \d{4}\.$/.test(recLead) && !/\+rec/.test(recLead), recLead);
  const recMail = crmCalls.filter((c) => c.url.endsWith('/send_mail')).at(-1).body.data[0];
  assert.ok(recMail.subject.includes('Ali Raza Khan asked us to recommend a look: "') && recMail.content.includes('asked the Concierge stylist to recommend a look, and was shown: <b>') && !recMail.content.includes('+rec'), recMail.subject);
  await call(status, { method: 'GET', url: '/?run=' + ref + '&pick=0' }); // then taps the same look himself: that is a choice, and is noted as one
  assert.ok(/^0\|[a-z]+\|/.test(saved.picked) && jobs.length === jobsRec + 2, saved.picked);
  await work.runPick(app, ref, fetchFlora, 0);
  assert.ok(/\nChose: [^\n]+\.$/.test(crmCalls.filter((c) => c.body && c.body.data && c.body.data[0].Design_Details).at(-1).body.data[0].Design_Details));
  assert.strictEqual(flora.length, 3);
  assert.strictEqual(crmCalls.filter((c) => c.url.endsWith('/send_mail') && c.body.data[0].subject.includes('the picture of')).length, 1); // and its picture is mailed once
  db.kv.find((r) => r.k === 'render').v = JSON.stringify({ workspace_id: 'ws_1', project_id: 'prj_1', model: 'm1', max_per_run: 2 });
  refuse = true;
  await work.runPick(app, ref, fetchFlora, 0); // FLORA says no: recorded, and the client's page is told
  assert.strictEqual((await call(status, { method: 'GET', url: '/?run=' + ref })).json.renders[0].status, 'failed');
  assert.ok(/render failed: FLORA 403: forbidden$/.test(saved.follow_up), saved.follow_up);
  delete process.env.FLORA_API_KEY; db.kv.length = 0;
  delete app.connections;
});

test('failed runs do not count towards a number\'s three runs a day', async () => {
  for (let i = 0; i < 4; i += 1) {
    const r = await call(start, { method: 'POST', body: { profile: { name: 'Unlucky' }, contact: { whatsapp: '+923007778889' } } });
    assert.strictEqual(r.code, 202, 'run ' + (i + 1) + ' is accepted');
    db.runs.find((x) => x.run_ref === r.json.run_ref).status = 'failed';
  }
});

// ---------- the cloth book ----------
// The real pricing numbers live in a private settings row, not in this repository. These are invented for the tests.
const cloth = require('../functions/work/cloth.js');
const prompt = require('../functions/work/prompt.js');
const CFG = { cost_per_unit: 10, loose_multiple: 2, loose_round: 20, margin: { default: 2, shirting: 1, overrides: [{ match: 'special', margin: 1 }] },
  garments: { suit2: [3, 1000], shirt: [1, 100] }, round: { default: 1000, shirt_in_shirting: 100 }, lead_landed: 1500 };

test('prices follow the settings row, and nothing is priced without it', () => {
  assert.strictEqual(cloth.landedFromLoose(3000, CFG), 1500);
  assert.strictEqual(cloth.landedFromLoose(3100, CFG), 1550); // list price 155: the only round figure that gives 3,100
  const suiting = { kind: 'suiting', collection: 'Mill Book', loose: 3000 };
  assert.strictEqual(cloth.garmentPrice('suit2', suiting, CFG), 10000);                                   // 1,500 x 2 x 3 + 1,000
  assert.strictEqual(cloth.garmentPrice('suit2', { kind: 'suiting', collection: 'A Special Book', loose: 3000 }, CFG), 6000); // override: 5,500 rounded up
  assert.strictEqual(cloth.garmentPrice('shirt', { kind: 'shirting', collection: 'x', loose: 2000 }, CFG), 1100);
  assert.strictEqual(cloth.garmentPrice('waistcoat', suiting, CFG), 0); // no rule for this garment
  assert.strictEqual(cloth.garmentPrice('suit2', suiting, null), 0);
  // a loose price can come from more than one list price; where the suits then differ, the higher is shown and flagged
  assert.strictEqual(cloth.priceEdge('suit2', suiting, CFG), false);
  const wide = Object.assign({}, CFG, { loose_round: 1000 });
  assert.strictEqual(cloth.priceEdge('suit2', { kind: 'suiting', collection: 'x', loose: 3000 }, wide), true);
  assert.strictEqual(cloth.garmentPrice('suit2', { kind: 'suiting', collection: 'x', loose: 3000 }, wide), 12000); // list prices 125 to 174 fit; the top one prices the suit
});

test('a shop product becomes a row of the cloth book', () => {
  const row = cloth.clothRow({
    title: "Guabello Super 130's Wool Suiting in Light Grey (103450)", handle: 'cloth-103450-guabello-super-130-s', vendor: 'Guabello', product_type: 'Suiting Fabric',
    body_html: "<p>x</p><ul>\n<li>\n<strong>Cloth reference:</strong> 103450</li>\n<li>\n<strong>Collection:</strong> Guabello Super 130's</li>\n<li>\n<strong>Composition:</strong> 100% Wool</li>\n<li>\n<strong>Fabric:</strong> Wool</li>\n<li>\n<strong>Weight:</strong> 255 g</li>\n<li>\n<strong>Pattern:</strong> Plain</li>\n<li>\n<strong>Colour:</strong> Grey</li>\n</ul>",
    variants: [{ sku: '103450', price: '1500.00' }], images: [{ src: 'https://cdn.shopify.com/s/files/1/2151/6835/files/103450.jpg?v=1' }]
  });
  assert.deepStrictEqual([row.sku, row.kind, row.collection, row.fabric, row.pattern, row.colour, row.shade, row.weight, row.loose, row.image],
    ['103450', 'suiting', "Guabello Super 130's", 'Wool', 'Plain', 'Grey', 'Light Grey', 255, 3000, 'https://cdn.shopify.com/s/files/1/2151/6835/files/103450.jpg']);
  assert.strictEqual(cloth.clothRow({ product_type: 'Lining Fabric', variants: [{ sku: '1', price: '1' }] }), null);
});

test('the playbook takes the cloth book', () => {
  const text = prompt.playbookWithBook({ colours: ['Grey', 'Navy'], patterns: ['Plain', 'Check'], fabrics: ['Wool'] });
  assert.ok(text.includes('CLOTH BOOK') && text.includes('Grey, Navy') && text.includes('"cloth_brief"') && !text.includes('No cloth catalogue'));
});

test('the sync reads the shop into the book and notes the words it found', async () => {
  process.env.CLOTH_MIN = '2';
  const product = (sku, colour, pattern) => ({ title: 'Book Wool Suiting in ' + colour + ' (' + sku + ')', handle: 'cloth-' + sku, vendor: 'Mill', product_type: 'Suiting Fabric',
    body_html: '<ul><li><strong>Collection:</strong> Book</li><li><strong>Fabric:</strong> Wool</li><li><strong>Pattern:</strong> ' + pattern + '</li><li><strong>Colour:</strong> ' + colour + '</li></ul>',
    variants: [{ sku, price: '1000.00' }], images: [{ src: 'https://cdn/' + sku + '.jpg' }] });
  const pages = [[product('1', 'Grey', 'Plain'), product('2', 'Grey', 'Plain'), product('3', 'Grey', 'Plain'), { product_type: 'Shoes', variants: [{ sku: 'x', price: '1' }] }], []];
  db.cloths.push({ ROWID: 'old', sku: '9', loose: 500, kind: 'suiting' }, { ROWID: 'keep', sku: '1', loose: 1, kind: 'suiting' });
  db.kv.push({ ROWID: 't1', k: 'tiers', v: JSON.stringify({ house: ['mill'], premium: ['Grand Mill'] }) });
  const out = await cloth.syncCloth(app, async (url) => ({ ok: true, status: 200, json: async () => ({ products: pages[Number(/page=(\d+)/.exec(url)[1]) - 1] }) }));
  assert.deepStrictEqual(out, { read: 3, added: 2, updated: 1, gone: 1 });
  assert.strictEqual(db.cloths.find((c) => c.sku === '9').loose, 0);      // no longer in the shop: cannot be chosen
  assert.strictEqual(db.cloths.find((c) => c.sku === '1').loose, 2000);   // price brought up to date
  const vocab = await cloth.loadVocab(app);
  assert.deepStrictEqual([vocab.colours, vocab.patterns, vocab.fabrics, vocab.count, vocab.tiers], [['Grey'], ['Plain'], ['Wool'], 3, true]);
  assert.strictEqual(db.cloths.find((c) => c.sku === '2').tier, 'house'); // the vendor 'Mill' is on the house list
  assert.deepStrictEqual(['Grand Mill', 'Some Other Mill', 'mill'].map((m) => cloth.tierOf(m, { house: ['mill'], premium: ['Grand Mill'] })), ['premium', 'mill', 'house']);
  assert.deepStrictEqual([cloth.stepAllowed({ tier: 'house' }, { tier: 'mill' }), cloth.stepAllowed({ tier: 'house' }, { tier: 'premium' }), cloth.stepAllowed({ tier: 'mill' }, { tier: 'premium' }), cloth.stepAllowed({ tier: 'mill' }, { tier: 'house' }), cloth.stepAllowed({}, { tier: 'premium' })], [true, false, true, false, true]);
  db.cloths.length = 0; db.kv.length = 0; delete process.env.CLOTH_MIN;
});

test('with a cloth book: real cloth is chosen, pictured and priced, and a failed choice leaves the looks standing', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  const mk = (sku, kind, colour, pattern, loose, extra) => db.cloths.push(Object.assign({ ROWID: 'c' + sku, sku, title: 'Mill Book Wool Suiting in ' + colour + ' (' + sku + ')', kind, collection: 'Mill Book', fabric: 'Wool', pattern, colour, shade: colour, weight: 260, composition: '100% Wool', loose, tier: 'house', mill: 'Mill', image: 'https://cdn.shopify.com/' + sku + '.jpg', handle: 'cloth-' + sku, rnd: Number(sku) % 1000 }, extra || {}));
  mk('100001', 'suiting', 'Grey', 'Plain', 2000); mk('100002', 'suiting', 'Grey', 'Plain', 3000); mk('100003', 'suiting', 'Grey', 'Plain', 6000, { tier: 'mill' }); mk('100004', 'suiting', 'Navy', 'Check', 2000); mk('100005', 'suiting', 'Grey', 'Plain', 9000, { tier: 'premium' });
  mk('500001', 'shirting', 'White', 'Plain', 2000, { fabric: 'Cotton' }); mk('500002', 'shirting', 'White', 'Plain', 5000, { fabric: 'Cotton', tier: 'mill', title: 'Great Mill Cotton Shirting in White (500002)' });
  db.kv.push({ ROWID: 'k1', k: 'cloth_vocab', v: JSON.stringify({ colours: ['Grey', 'Navy', 'White'], patterns: ['Plain', 'Check'], fabrics: ['Wool', 'Cotton'], count: 6, tiers: true }) });
  db.kv.push({ ROWID: 'k2', k: 'pricing', v: JSON.stringify(CFG) });
  db.kv.push({ ROWID: 'k3', k: 'cloth_live', v: '1' });
  const first = { reading: 'A man who wants a grey suit.', looks: [{ track: 'brief', title: 'Grey suit', why: 'Plain and useful.', step_ups: [], pieces: [
    { piece: 'Two-piece suit', cloth: 'mid-grey plain wool', cut: 'two-button', garment: 'suit2', cloth_brief: { kind: 'suiting', colours: ['Grey'], pattern: 'Plain', fabric: 'Wool', weight: 'mid' } },
    { piece: 'Shirt', cloth: 'white cotton', garment: 'shirt', cloth_brief: { kind: 'shirting', colours: ['White'], pattern: 'Plain', fabric: 'Cotton', weight: '' } },
    { piece: 'Oxford shoes', cloth: 'black calf', garment: 'none' }] }] };
  const second = { choices: [{ look: 0, piece: 0, sku: '100002', cloth: 'Mid-grey plain wool' }, { look: 0, piece: 1, sku: '500001', cloth: 'White cotton' }, { look: 0, piece: 2, sku: '999', cloth: 'x' }],
    step_ups: [{ look: 0, sku: '100005', caption: 'Two ranges above a house cloth: not allowed.' }, { look: 0, sku: '100003', caption: 'Finer yarn; drapes more softly but creases sooner.' }, { look: 0, sku: '100001', caption: 'not a finer cloth' }, { look: 0, sku: '500002', caption: 'Among the finest shirting cloth in the world.' }] };
  const seen = [];
  const reply = (obj) => ({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: JSON.stringify(obj) }], usage: { input_tokens: 1, output_tokens: 1 } }) });
  const fetchTwo = async (url, opt) => { const body = JSON.parse(opt.body); seen.push(body); return reply(body.system.includes('choosing actual cloths') ? second : first); };
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Cloth' }, contact: { whatsapp: '+923011112223' } } });
  await work.run(app, s.json.run_ref, fetchTwo);
  assert.ok(seen[0].system.includes('CLOTH BOOK'));
  const asked = seen[1].messages[0].content;
  assert.ok(asked.includes('100002 | [house] Mill Book, Wool, Plain, Grey, 260 g, 100% Wool | Rs 3000 a metre') && asked.includes('Finer cloths for this piece'));
  assert.ok(!asked.includes('100004'), 'a navy check does not answer a grey plain brief');
  assert.ok(asked.indexOf('100003') > asked.indexOf('Finer cloths'), 'the cloth above the lead band is offered only as a step-up');
  assert.ok(asked.includes('100003 | [mill] ') && asked.includes('100005 | [premium] ') && asked.includes('100002 | [house] '));
  const st = await call(status, { method: 'GET', url: '/?run=' + s.json.run_ref });
  const look = st.json.looks[0];
  assert.deepStrictEqual([look.pieces[0].fabric.sku, look.pieces[0].fabric.price, look.pieces[0].fabric.url], ['100002', 10000, 'https://mohtaram.com/products/cloth-100002']);
  assert.strictEqual(look.pieces[1].fabric.price, 1100);
  assert.strictEqual(look.pieces[2].fabric, undefined);
  assert.strictEqual(look.pieces[0].cloth_brief, undefined);
  assert.deepStrictEqual(look.step_ups.map((u) => [u.sku, u.price, u.tier, u.cloth]), [['100003', 19000, 'mill', 'Mill Book Wool Suiting in Grey'], ['500002', 2600, 'mill', 'Shirt: Great Mill Cotton Shirting in White']]); // one range up only: the premium cloth is dropped; the shirt gets its own step-up
  assert.ok(!asked.split('PIECE 1')[1].split('Finer cloths')[0].includes('500002'), 'a mill shirting is not offered as the shirt itself');
  assert.strictEqual(look.pieces[0].fabric.tier, 'house');
  assert.strictEqual(look.total, 11100);
  assert.ok(st.json.progress.some((p) => p.step === 'cloth'));
  assert.ok(db.runs.find((x) => x.run_ref === s.json.run_ref).tokens.startsWith('in 2, out 2'));

  // the second answer is rubbish twice: the looks still arrive, in words
  const bad = async (url, opt) => reply(JSON.parse(opt.body).system.includes('choosing actual cloths') ? { nothing: true } : first);
  const s2 = await call(start, { method: 'POST', body: { profile: { name: 'Cloth2' }, contact: { whatsapp: '+923011112224' } } });
  await work.run(app, s2.json.run_ref, bad, 0);
  const st2 = await call(status, { method: 'GET', url: '/?run=' + s2.json.run_ref });
  assert.strictEqual(st2.json.status, 'done');
  assert.strictEqual(st2.json.looks[0].pieces[0].fabric, undefined);

  // switched off: a client's run is designed without the book, while a test number still gets it
  db.kv.splice(db.kv.findIndex((r) => r.k === 'cloth_live'), 1);
  seen.length = 0;
  const s3 = await call(start, { method: 'POST', body: { profile: { name: 'Cloth3' }, contact: { whatsapp: '+923011112225' } } });
  await work.run(app, s3.json.run_ref, fetchTwo);
  assert.ok(seen.length === 1 && !seen[0].system.includes('CLOTH BOOK'));
  seen.length = 0;
  const s4 = await call(start, { method: 'POST', body: { profile: { name: 'Cloth4' }, contact: { whatsapp: '+15550100123' } } });
  await work.run(app, s4.json.run_ref, fetchTwo);
  assert.ok(seen.length === 2 && seen[0].system.includes('CLOTH BOOK') && seen[0].max_tokens === 8000);
  db.cloths.length = 0; db.kv.length = 0;
});

test('a redraw: one step bolder or quieter swaps one cloth, re-prices it, redraws it and tells the atelier; two per consultation', async () => {
  process.env.ANTHROPIC_API_KEY = 'test-key';
  process.env.FLORA_API_KEY = 'sk_live_TEST';
  app.connections = () => ({ getConnectionCredentials: async () => ({ headers: { Authorization: 'Zoho-oauthtoken TEST' }, parameters: {} }) });
  const mk = (sku, kind, colour, pattern, loose, extra) => db.cloths.push(Object.assign({ ROWID: 'c' + sku, sku, title: 'Mill Book Wool Suiting in ' + colour + ' ' + pattern + ' (' + sku + ')', kind, collection: 'Mill Book', fabric: 'Wool', pattern, colour, shade: colour + ' ' + pattern, weight: 260, composition: '100% Wool', loose, tier: 'house', mill: 'Mill', handle: 'cloth-' + sku, image: 'https://cdn/' + sku + '.jpg', rnd: Number(sku) % 1000 }, extra || {}));
  mk('100002', 'suiting', 'Grey', 'Plain', 3000); mk('100010', 'suiting', 'Grey', 'Check', 2900); mk('100011', 'suiting', 'Navy', 'Stripe', 2800); mk('100012', 'suiting', 'Navy', 'Plain', 2950);
  mk('100013', 'suiting', 'Green', 'Check', 9000); // above the lead band: never offered
  mk('100014', 'suiting', 'Grey', 'Check', 3000, { weight: 400 }); // far heavier: offered only if the nearer weights run short
  mk('500001', 'shirting', 'White', 'Plain', 2000, { fabric: 'Cotton' });
  db.kv.push({ ROWID: 'k1', k: 'cloth_vocab', v: JSON.stringify({ colours: ['Grey', 'Navy', 'White', 'Green'], patterns: ['Plain', 'Check', 'Stripe'], fabrics: ['Wool', 'Cotton'], count: 7, tiers: true }) });
  db.kv.push({ ROWID: 'k2', k: 'pricing', v: JSON.stringify(CFG) }, { ROWID: 'k3', k: 'cloth_live', v: '1' });
  db.kv.push({ ROWID: 'k4', k: 'render', v: JSON.stringify({ workspace_id: 'ws_1', project_id: 'prj_1', model: 'm1', params: { resolution: '2K' }, reference: 'https://cdn/ref.jpg', max_per_run: 1 }) });
  const first = { reading: 'A man who wants a grey suit.', looks: [{ track: 'eye', title: 'Grey suit', why: 'Plain and useful.', step_ups: [], pieces: [
    { piece: 'Two-piece suit', cloth: 'mid-grey plain wool', cut: 'two-button', garment: 'suit2', cloth_brief: { kind: 'suiting', colours: ['Grey'], pattern: 'Plain', fabric: 'Wool', weight: 'mid' } },
    { piece: 'Shirt', cloth: 'white cotton', garment: 'shirt', cloth_brief: { kind: 'shirting', colours: ['White'], pattern: 'Plain', fabric: 'Cotton', weight: '' } },
    { piece: 'Oxford shoes', cloth: 'black calf', garment: 'none' }] }] };
  const second = { choices: [{ look: 0, piece: 0, sku: '100002', cloth: 'Mid-grey plain wool' }, { look: 0, piece: 1, sku: '500001', cloth: 'White cotton' }], step_ups: [] };
  let shiftAnswer = { sku: '100010', cloth: 'Mid-grey glen check wool', title: 'Grey check suit', why: 'You keep the grey and gain a pattern.', changed: 'The plain grey gives way to a check.' };
  const asked = []; const flora = []; const crm = []; let lead = 'Concierge stylist, earlier.'; let pic = 0;
  const fetchAll = async (url, opt) => {
    if (url.startsWith('https://api.anthropic.com')) {
      const body = JSON.parse(opt.body); asked.push(body);
      const obj = body.system.includes('one step QUIETER or one step BOLDER') ? shiftAnswer : (body.system.includes('choosing actual cloths') ? second : first);
      return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: JSON.stringify(obj) }], usage: { input_tokens: 1, output_tokens: 1 } }) };
    }
    if (url.startsWith('https://app.flora.ai/')) {
      flora.push({ url, body: opt.body ? JSON.parse(opt.body) : null, idem: opt.headers['Idempotency-Key'] });
      if (url.endsWith('/generate')) { pic += 1; return { ok: true, status: 201, json: async () => ({ run_id: 'run_' + pic, poll_url: 'https://app.flora.ai/api/v1/runs/run_' + pic, charged_cost: 0.18 }) }; }
      return { ok: true, status: 200, json: async () => ({ status: 'completed', outputs: [{ url: 'https://media.flora.ai/p' + pic + '.png' }] }) };
    }
    const body = opt.body ? JSON.parse(opt.body) : null;
    crm.push({ method: opt.method, url, body });
    const reply = (status, data) => ({ ok: status < 400, status, text: async () => (data ? JSON.stringify(data) : '') });
    if (opt.method === 'GET' && url.includes('/Leads/search')) return reply(204, null);
    if (opt.method === 'POST' && url.endsWith('/Leads')) return reply(201, { data: [{ status: 'success', details: { id: '888' } }] });
    if (opt.method === 'GET' && url.includes('/Leads/888')) return reply(200, { data: [{ id: '888', Design_Details: lead }] });
    if (opt.method === 'PUT' && body.data[0].Design_Details) lead = body.data[0].Design_Details;
    return reply(200, { data: [{ status: 'success', details: {} }] });
  };
  const s = await call(start, { method: 'POST', body: { profile: { name: 'Bilal Shah' }, contact: { whatsapp: '0333 1112223', city: 'Lahore' } } });
  const ref = s.json.run_ref;
  const get = async (q) => (await call(status, { method: 'GET', url: '/?run=' + ref + (q || '') })).json;
  await work.run(app, ref, fetchAll);
  assert.deepStrictEqual((await get()).shifts, { max: 2, left: 2, list: [] });
  await get('&pick=0');
  await work.runPick(app, ref, fetchAll, 0);
  assert.strictEqual((await get()).renders[0].url, 'https://media.flora.ai/p1.png');

  // what cannot be asked for
  assert.strictEqual((await get('&shift=0&dir=louder')).shift_error, 'bad');
  assert.strictEqual((await get('&shift=5&dir=bold')).shift_error, 'bad');
  assert.strictEqual((await get('&shift=0&dir=bold&from=3')).shift_error, 'bad');
  assert.strictEqual(db.run_events.filter((e) => e.run_ref === ref && e.kind === 'shift').length, 0);

  // one step bolder, from the look as first shown
  const jobsBefore = jobs.length;
  const a1 = await get('&shift=0&dir=bold');
  assert.deepStrictEqual([a1.shift, a1.shifts.left, a1.shifts.list.map((x) => x.status).join()], [1, 1, 'queued']);
  assert.deepStrictEqual(jobs.at(-1).params, { run_ref: ref, action: 'shift', n: '1' });
  assert.strictEqual((await get('&shift=0&dir=quiet')).shift_error, 'busy'); // one at a time
  assert.strictEqual(jobs.length, jobsBefore + 1);
  await work.runShift(app, ref, 1, fetchAll, 0);
  const said = asked.at(-1).messages[0].content;
  assert.ok(said.includes('PIECE TO CHANGE: Two-piece suit') && said.includes('ITS PRESENT CLOTH: 100002 | [house] ') && said.includes('one step BOLDER'), said);
  assert.ok(said.includes('  100010 | ') && said.includes('  100011 | '), 'a check and a stripe are bolder than a plain');
  assert.ok(!said.includes('  100012 | ') && !said.includes('  100013 | ') && !said.includes('  100002 | '), 'not another plain, not above the band, not the same cloth');
  assert.ok(said.indexOf('  100014 | ') > said.indexOf('  100010 | ') && said.indexOf('  100014 | ') > said.indexOf('  100011 | '), 'a far heavier cloth comes only after the nearer weights, when they run short');
  const b1 = await get();
  const v1 = b1.shifts.list[0];
  assert.deepStrictEqual([v1.n, v1.index, v1.dir, v1.from, v1.status, v1.url], [1, 0, 'bold', 0, 'done', 'https://media.flora.ai/p2.png']);
  assert.deepStrictEqual([v1.look.title, v1.look.why, v1.look.pieces[0].cloth, v1.look.pieces[0].fabric.sku, v1.look.pieces[0].fabric.url, v1.look.pieces[1].fabric.sku, v1.look.step_ups.length, v1.look.shift.changed],
    ['Grey check suit', 'You keep the grey and gain a pattern.', 'Mid-grey glen check wool', '100010', 'https://mohtaram.com/products/cloth-100010', '500001', 0, 'The plain grey gives way to a check.']);
  assert.ok(v1.look.pieces[0].fabric.price > 0 && v1.look.total === v1.look.pieces[0].fabric.price + v1.look.pieces[1].fabric.price);
  assert.strictEqual(b1.looks[0].pieces[0].fabric.sku, '100002'); // the look as first shown is untouched
  const redraw = flora.filter((f) => f.url.endsWith('/generate')).at(-1);
  assert.deepStrictEqual([redraw.body.params.image_url, redraw.idem], ['https://media.flora.ai/p1.png', ref + '-s1']); // drawn from his first picture
  assert.ok(redraw.body.prompt.includes('Change only the cloth of the Two-piece suit: it is now Mid-grey glen check wool') && redraw.body.prompt.includes('no logos'));
  assert.ok(lead.endsWith('Asked for a bolder version of "Grey suit"; shown: Grey check suit (Two-piece suit in Mid-grey glen check wool, cloth 100010, Rs ' + v1.look.pieces[0].fabric.price.toLocaleString('en-US') + '), ' +
    new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' }) + '. Picture: https://media.flora.ai/p2.png?tr=w-1600,f-jpg'), lead);
  const mail = crm.filter((c) => c.url.endsWith('/send_mail')).at(-1).body.data[0];
  assert.ok(mail.subject === 'Concierge stylist: Bilal Shah asked for a bolder version: "Grey check suit"' && mail.content.includes('The plain grey gives way to a check.') && mail.content.includes('p2.png?tr=w-900,f-jpg') && mail.content.includes('redraw 1 of 2'), mail.subject);
  assert.ok(/redraw 1 bold: cloth 100002 to 100010 .*drawn \(\$0\.18\); on lead; mail sent \(crm\)$/.test(db.runs.find((x) => x.run_ref === ref).follow_up));
  await work.runShift(app, ref, 1, fetchAll, 0); // the same job again does nothing
  assert.strictEqual(flora.filter((f) => f.url.endsWith('/generate')).length, 2);

  // the book has nothing in that direction: said so, and it does not count
  shiftAnswer = { sku: '', cloth: '', title: '', why: '', changed: '' };
  assert.strictEqual((await get('&shift=0&dir=bold&from=1')).shift, 2);
  await work.runShift(app, ref, 2, fetchAll, 0);
  const c2 = await get();
  assert.deepStrictEqual([c2.shifts.list[1].status, c2.shifts.list[1].code, c2.shifts.list[1].look, c2.shifts.left], ['failed', 'none', undefined, 1]);

  // one step quieter, from the bolder version: back to a plain, drawn from the bolder picture
  shiftAnswer = { sku: '100012', cloth: 'Navy plain wool', title: 'Navy suit', why: 'You go darker and plainer.', changed: 'The check gives way to a plain navy.' };
  assert.strictEqual((await get('&shift=0&dir=quiet&from=1')).shift, 3);
  await work.runShift(app, ref, 3, fetchAll, 0);
  const d3 = await get();
  assert.deepStrictEqual([d3.shifts.list[2].status, d3.shifts.list[2].from, d3.shifts.list[2].look.pieces[0].fabric.sku, d3.shifts.left], ['done', 1, '100012', 0]);
  assert.ok(asked.at(-1).messages[0].content.includes('ITS PRESENT CLOTH: 100010 | ') && asked.at(-1).messages[0].content.includes('one step QUIETER') && !asked.at(-1).messages[0].content.includes('  100011 | '));
  assert.strictEqual(flora.filter((f) => f.url.endsWith('/generate')).at(-1).body.params.image_url, 'https://media.flora.ai/p2.png');
  assert.ok(lead.includes('Asked for a more conservative version of "Grey check suit"; shown: Navy suit'));
  assert.ok(crm.filter((c) => c.url.endsWith('/send_mail')).at(-1).body.data[0].content.includes('redraw 2 of 2'), 'the failed redraw is not counted in the note to the atelier');
  assert.strictEqual((await get('&shift=0&dir=bold')).shift_error, 'limit'); // two redraws, and no more

  // a redraw that never reports back is given up on after six minutes and does not count
  const dead = db.run_events.filter((e) => e.run_ref === ref && e.kind === 'shift').at(-1);
  const was = dead.detail;
  dead.detail = JSON.stringify(Object.assign(JSON.parse(was), { status: 'working', look: undefined, url: undefined, t: Date.now() - 7 * 60 * 1000 }));
  const e4 = await get();
  assert.deepStrictEqual([e4.shifts.list[2].status, e4.shifts.left], ['failed', 1]);
  dead.detail = was;
  db.cloths.length = 0; db.kv.length = 0; delete process.env.FLORA_API_KEY;
});
