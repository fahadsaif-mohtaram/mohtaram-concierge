'use strict';
// work: the background job (up to 15 minutes).
// 1. A new run: style card in, looks and designer's notes out. Then the atelier is told: a lead in Zoho CRM and an email.
// 2. action "pick": the client chose a look; the lead and the atelier are told.
// 3. action "shift": the client asked to see a look one step quieter or bolder; one cloth is changed, re-priced and redrawn.
// No cloth lookup, no prices, no renders yet.
const catalyst = require('zcatalyst-sdk-node');
const { PLAYBOOK, userMessage, playbookWithBook, CHOOSER, SHIFTER } = require('./prompt');
const { loadPricing, stepAllowed, syncCloth, loadVocab, candidates, clothLine, clothCard, clothBySku, shiftPool } = require('./cloth');
const { renderLook, renderPrompt, loadRenderSettings, pictureCopy, drawWithFlora, shiftPrompt } = require('./render');
const EDGE = ' (at a rounding edge: Zoho may say one step less)';
const RANGE = (t) => ({ house: ' [house cloth]', mill: ' [mill cloth]', premium: ' [premium mill]' }[t] || '');

const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';
const API_URL = 'https://api.anthropic.com/v1/messages';
const TEXT_LIMIT = 9500; // Data Store text columns hold 10,000 characters
const CRM_API = (process.env.CRM_API || 'https://www.zohoapis.com/crm/v8').replace(/\/+$/, '');
const CRM_CONNECTION = process.env.CRM_CONNECTION || 'stylistcrm'; // link name of the connection in Catalyst > Connections
const NOTIFY_TO = process.env.NOTIFY_TO || 'fahad@mohtaram.com';
const NOTIFY_FROM = process.env.NOTIFY_FROM || 'fahad@mohtaram.com';

function clip(value, limit) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const max = limit || TEXT_LIMIT;
  return text.length > max ? text.slice(0, max) : text;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Pull the JSON object out of the model's answer, even if it wrapped it in prose or a code fence.
function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The stylist did not return JSON.');
  return JSON.parse(text.slice(start, end + 1));
}

// One request to Claude. Throws an error with .again = true when a second try is worth making.
async function callClaude(ask, fetchImpl, usage) {
  const raw = process.env.ANTHROPIC_API_KEY || '';
  const key = raw.trim().replace(/^["']+|["']+$/g, ''); // forgive pasted spaces and quotes
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set on the work function.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 240000);
  try {
    let response;
    try {
      response = await fetchImpl(API_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: ask.maxTokens || 6000,
          system: ask.system,
          messages: [{ role: 'user', content: ask.user }]
        })
      });
    } catch (e) {
      const err = new Error('Claude API could not be reached: ' + String((e && e.message) || e));
      err.again = true;
      throw err;
    }
    const data = await response.json();
    if (!response.ok) {
      // On a rejected key, record its shape (never the key itself) so the cause can be seen.
      const shape = response.status === 401
        ? ' (key check: starts with sk-ant- ' + /^sk-ant-/.test(key) + ', length ' + key.length + ', spaces or quotes as pasted ' + (raw !== key) + ')'
        : '';
      const err = new Error('Claude API ' + response.status + ': ' + ((data && data.error && data.error.message) || 'request failed') + shape);
      err.again = response.status === 429 || response.status >= 500;
      throw err;
    }
    if (data.usage) {
      usage.input += Number(data.usage.input_tokens) || 0;
      usage.output += Number(data.usage.output_tokens) || 0;
    }
    const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    try {
      const answer = extractJson(text);
      if (ask.check) ask.check(answer);
      return answer;
    } catch (e) {
      // Say what came back instead, so a bad answer can be diagnosed from the runs table.
      const err = new Error(e.message + ' (stop_reason ' + data.stop_reason + ', blocks ' +
        (data.content || []).map((c) => c.type).join('+') + ', model ' + data.model +
        ', stop_details ' + JSON.stringify(data.stop_details || null) +
        ', output tokens ' + (data.usage && data.usage.output_tokens) + ', text starts: ' + text.slice(0, 200) + ' ... ends: ' + text.slice(-400) + ')');
      err.again = true;
      throw err;
    }
  } finally {
    clearTimeout(timer);
  }
}

// Ask once; if the answer was refused, cut short or unreadable, or the API was busy, ask one more time.
async function askClaude(ask, fetchImpl, usage, wait) {
  let first = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    usage.tries = attempt;
    try {
      return await callClaude(ask, fetchImpl, usage);
    } catch (e) {
      if (!e.again || attempt === 2) {
        if (first) e.message += ' | first try: ' + first.slice(0, 600);
        throw e;
      }
      first = e.message;
      await sleep(wait === undefined ? 4000 : wait);
    }
  }
  throw new Error('unreachable');
}

// ---------- real cloth for the looks ----------
const MAIN = ['suit2', 'suit3', 'sherwani', 'jacket', 'coat', 'kameez_shalwar', 'kurta'];
// Finer shirting spans a very wide price range, so of those that answer a brief only the nearer steps are offered.
const nearer = (list, n) => list.slice().sort((a, b) => a.loose - b.loose).slice(0, n);
const hasCloth = (p) => p && p.garment && p.garment !== 'none' && p.cloth_brief && typeof p.cloth_brief === 'object';

// Pull candidates for every piece, let the stylist choose, and write the chosen cloth, its picture and its price onto the looks.
async function chooseCloth(app, fetchImpl, usage, vocab, profile, answer) {
  const cfg = await loadPricing(app); // null: nothing is priced and there is no lead band
  const leadLoose = cfg && cfg.lead_landed && cfg.loose_multiple ? cfg.lead_landed * cfg.loose_multiple : 0;
  const pools = []; // one entry per piece that takes cloth: {look, piece, lead:[...], finer:[...]}
  for (let li = 0; li < answer.looks.length; li += 1) {
    const pieces = Array.isArray(answer.looks[li].pieces) ? answer.looks[li].pieces : [];
    let main = pieces.findIndex((p) => hasCloth(p) && MAIN.includes(p.garment));
    if (main < 0) main = pieces.findIndex(hasCloth);
    answer.looks[li].main_piece = main;
    for (let pi = 0; pi < pieces.length; pi += 1) {
      if (!hasCloth(pieces[pi])) continue;
      const lead = await candidates(app, pieces[pi].cloth_brief, vocab, 'lead', 14, leadLoose);
      let finer = [];
      if (pi !== main && pieces[pi].garment === 'shirt' && pieces[pi].cloth_brief.kind === 'shirting') {
        finer = nearer(await candidates(app, pieces[pi].cloth_brief, vocab, 'mill', 10, leadLoose), 4); // a finer shirting, offered as the shirt's own step-up
      }
      if (pi === main) {
        finer = vocab.tiers
          ? (pieces[pi].cloth_brief.kind === 'shirting'
            ? nearer(await candidates(app, pieces[pi].cloth_brief, vocab, 'mill', 10, leadLoose), 4)
            : (await candidates(app, pieces[pi].cloth_brief, vocab, 'mill', 7, leadLoose)).concat(await candidates(app, pieces[pi].cloth_brief, vocab, 'premium', 5, leadLoose)))
          : await candidates(app, pieces[pi].cloth_brief, vocab, 'finer', 8, leadLoose);
      }
      if (lead.length || finer.length) pools.push({ look: li, piece: pi, lead: lead.length ? lead : finer, finer: lead.length ? finer : [] });
    }
  }
  if (!pools.length) throw new Error('no cloth in the book answered the briefs');
  const lines = ['The client, in your words: ' + (answer.reading || ''), ''];
  answer.looks.forEach((l, li) => {
    lines.push('LOOK ' + li + ': ' + (l.title || '') + ' (' + (l.track || '') + '). ' + (l.why || ''));
    for (const pool of pools.filter((x) => x.look === li)) {
      const p = l.pieces[pool.piece];
      lines.push('  PIECE ' + pool.piece + ': ' + (p.piece || '') + '. You asked for: ' + (p.cloth || '') + (p.cut ? '. Cut: ' + p.cut : ''));
      pool.lead.forEach((c) => lines.push('    ' + clothLine(c)));
      if (pool.finer.length) { lines.push('    Finer cloths for this piece (step-ups only' + (vocab.tiers ? '; the range is in square brackets' : '') + '):'); pool.finer.forEach((c) => lines.push('    ' + clothLine(c))); }
    }
    lines.push('');
  });
  const pick = await askClaude({
    system: CHOOSER, user: lines.join('\n') + '\nReturn the JSON object only.', maxTokens: 3000,
    check: (a) => { if (!Array.isArray(a.choices) || !a.choices.length) throw new Error('The stylist chose no cloth.'); }
  }, fetchImpl, usage, 2000);
  let chosen = 0;
  const picked = new Map(); // 'look:piece' -> the cloth chosen for it
  for (const ch of pick.choices) {
    const pool = pools.find((x) => x.look === Number(ch.look) && x.piece === Number(ch.piece));
    const c = pool && pool.lead.find((x) => x.sku === String(ch.sku || ''));
    if (!c) continue;
    const p = answer.looks[pool.look].pieces[pool.piece];
    if (ch.cloth) p.cloth = String(ch.cloth).slice(0, 160);
    p.fabric = clothCard(c, p.garment, cfg);
    picked.set(pool.look + ':' + pool.piece, c);
    chosen += 1;
  }
  if (!chosen) throw new Error('none of the chosen codes were in the lists given');
  answer.looks.forEach((l, li) => {
    const main = l.pieces && l.pieces[l.main_piece];
    const pool = pools.find((x) => x.look === li && x.piece === l.main_piece);
    const ups = [];
    const shirtUps = []; // at most one: a finer shirting for a shirt that is not the look's main piece
    for (const u of (Array.isArray(pick.step_ups) ? pick.step_ups : [])) {
      if (Number(u.look) !== li) continue;
      const sku = String(u.sku || '');
      const home = pools.find((x) => x.look === li && x.finer.some((c) => c.sku === sku));
      if (!home) continue;
      const c = home.finer.find((x) => x.sku === sku);
      const piece = l.pieces[home.piece];
      const from = picked.get(li + ':' + home.piece);
      const isMain = pool && home.piece === pool.piece;
      const list = isMain ? ups : shirtUps;
      // a step-up stays within one range of the chosen cloth, and must cost more than it
      if (piece && from && list.length < (isMain ? 2 : 1) && from.sku !== c.sku && stepAllowed(from, c) && c.loose > from.loose) {
        const card = clothCard(c, piece.garment, cfg);
        list.push(Object.assign({ cloth: (isMain ? '' : String(piece.piece || 'Shirt').slice(0, 30) + ': ') + card.name, caption: String(u.caption || '').slice(0, 220), sku: card.sku, image: card.image, url: card.url, price: card.price, loose: c.loose }, card.edge ? { edge: true } : {}, card.tier ? { tier: card.tier } : {}));
      }
    }
    ups.sort((a, b) => a.loose - b.loose);
    l.step_ups = ups.concat(shirtUps);
    l.step_ups.forEach((u) => { delete u.loose; });
    const priced = (l.pieces || []).filter((p) => p.fabric && p.fabric.price > 0);
    l.total = priced.reduce((t, p) => t + p.fabric.price, 0);
    l.unpriced = (l.pieces || []).filter((p) => p.fabric && !(p.fabric.price > 0)).length;
    (l.pieces || []).forEach((p) => { delete p.cloth_brief; });
  });
}

// ---------- telling the atelier ----------

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TRACK = { brief: 'from the client\'s answers', eye: 'our eye', fork: 'a fork' };
const rupees = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-US');
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: process.env.PROJECT_TZ || 'Asia/Karachi' });

// The facts of a run as label and value pairs, used for the CRM text and for the email.
function cardLines(row, profile) {
  const p = profile || {};
  const dials = p.taste_dials_1_to_5 && typeof p.taste_dials_1_to_5 === 'object'
    ? Object.keys(p.taste_dials_1_to_5).map((k) => k + ' ' + p.taste_dials_1_to_5[k]).join(', ') : '';
  const list = (v) => (Array.isArray(v) ? v.join(', ') : String(v || ''));
  return [
    ['Client', [row.client_name || p.name || 'No name given', row.whatsapp, row.city].filter(Boolean).join(' · ')],
    ['Occasion', [p.occasion, p.occasion_detail].filter(Boolean).join(': ')],
    ['Piece', (p.piece || '') + (p.unsure_of_piece ? ' (was unsure)' : '')],
    ['Style world', (p.style_world_chosen || '') + (p.style_world_never ? '; never: ' + p.style_world_never : '')],
    ['Quiet to loud', p.quiet_to_loud],
    ['Their week', p.weekday], ['Wants', p.wants], ['Will not wear', list(p.will_not_wear)], ['Needed', p.needed],
    ['Build', [p.age_band, p.height, p.build].filter(Boolean).join(', ')],
    ['Dials (1 to 5)', dials + (list(p.dials_he_set_himself) ? '; set by the client: ' + list(p.dials_he_set_himself) : '')]
  ].filter((x) => x[1]);
}

function briefText(row, profile, answer, runRef) {
  const out = ['Concierge stylist consultation, ' + today() + ' (run ' + runRef.slice(0, 8) + ')'];
  for (const [k, v] of cardLines(row, profile)) out.push(k + ': ' + v);
  if (answer.reading) out.push('', "Stylist's reading: " + answer.reading);
  out.push('', 'Looks shown:');
  (answer.looks || []).slice(0, 4).forEach((l, i) => {
    out.push((i + 1) + '. ' + (l.title || '') + ' (' + (TRACK[l.track] || l.track || '') + (l.differs_by ? ': ' + l.differs_by : '') + ')' + (l.why ? ': ' + l.why : ''));
    (l.pieces || []).forEach((x) => out.push('   - ' + [x.piece, x.cloth, x.fabric ? x.fabric.sku + ' ' + x.fabric.name + RANGE(x.fabric.tier) + (x.fabric.price ? ', ' + rupees(x.fabric.price) + (x.fabric.edge ? EDGE : '') : ', price at consultation') : '', x.cut].filter(Boolean).join('; ')));
    if (l.total) out.push('   priced pieces come to ' + rupees(l.total));
    (l.step_ups || []).forEach((x) => out.push('   step up: ' + [(x.sku ? x.sku + ' ' : '') + x.cloth + RANGE(x.tier) + (x.price ? ', ' + rupees(x.price) + (x.edge ? EDGE : '') : ''), x.caption].filter(Boolean).join(': ')));
  });
  const q = Array.isArray(answer.questions_for_fahad) ? answer.questions_for_fahad : [];
  if (q.length) { out.push('', 'Where the stylist was least sure:'); q.forEach((x) => out.push('- ' + x)); }
  return out.join('\n');
}

function briefHtml(row, profile, answer, runRef, leadId) {
  const wa = String(row.whatsapp || '').replace(/\D/g, '');
  const rows = cardLines(row, profile).map(([k, v]) => '<tr><td style="padding:2px 14px 2px 0;color:#777;vertical-align:top;white-space:nowrap">' + esc(k) + '</td><td style="padding:2px 0">' + esc(v) + '</td></tr>').join('');
  const looks = (answer.looks || []).slice(0, 4).map((l, i) =>
    '<p style="margin:14px 0 4px"><b>' + (i + 1) + '. ' + esc(l.title) + '</b> <span style="color:#777">(' + esc(TRACK[l.track] || l.track || '') + (l.differs_by ? ': ' + esc(l.differs_by) : '') + ')</span><br>' + esc(l.why) + '</p><ul style="margin:0 0 0 18px;padding:0">' +
    (l.pieces || []).map((x) => '<li>' + esc([x.piece, x.cloth, x.fabric ? x.fabric.sku + ' ' + x.fabric.name + RANGE(x.fabric.tier) + (x.fabric.price ? ', ' + rupees(x.fabric.price) + (x.fabric.edge ? EDGE : '') : ', price at consultation') : '', x.cut].filter(Boolean).join('; ')) + '</li>').join('') +
    (l.step_ups || []).map((x) => '<li style="color:#555">Step up: ' + esc([(x.sku ? x.sku + ' ' : '') + x.cloth + RANGE(x.tier) + (x.price ? ', ' + rupees(x.price) + (x.edge ? EDGE : '') : ''), x.caption].filter(Boolean).join(': ')) + '</li>').join('') + '</ul>' +
    (l.total ? '<p style="margin:4px 0 0;color:#555">Priced pieces come to ' + rupees(l.total) + (l.unpriced ? '; ' + l.unpriced + ' more priced at the consultation' : '') + '.</p>' : '')).join('');
  const q = Array.isArray(answer.questions_for_fahad) ? answer.questions_for_fahad : [];
  return '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px">' +
    '<p>A client has just finished a Concierge stylist consultation on the website. The looks below were shown to the client straight away.</p>' +
    '<table style="border-collapse:collapse;font-size:14px">' + rows + '</table>' +
    (wa ? '<p><a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' + (leadId ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(leadId) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' : '') +
    (answer.reading ? '<p><b>The stylist\'s reading.</b> ' + esc(answer.reading) + '</p>' : '') +
    '<p style="margin-bottom:0"><b>Looks shown</b></p>' + looks +
    (q.length ? '<p style="margin:16px 0 4px"><b>Where the stylist was least sure</b> (your correction improves the next run)</p><ul style="margin:0 0 0 18px;padding:0">' + q.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<p style="color:#777;font-size:12px;margin-top:18px">Run ' + esc(runRef) + '. Prices are by the house formula and are shown to the client only for the look chosen. You will get a second note if the client chooses a look.</p></div>';
}

// Sign-in headers for Zoho CRM from the Catalyst connection. The console's bundled SDK has no helper for this.
async function crmHeaders(app) {
  let cred;
  if (typeof app.connections === 'function') {
    cred = await app.connections().getConnectionCredentials(CRM_CONNECTION);
  } else {
    const { AuthorizedHttpClient } = require('zcatalyst-sdk-node/lib/utils/api-request');
    const resp = await new AuthorizedHttpClient(app).send({
      method: 'GET', path: '/connection-details', qs: { 'connection-link-name': CRM_CONNECTION },
      type: 'json', expecting: 'json', catalyst: true, track: true, user: 'admin'
    });
    cred = resp.data.data;
  }
  const headers = cred && cred.headers;
  if (!headers || !Object.keys(headers).length) throw new Error('the connection gave no sign-in headers');
  return Object.assign({ 'Content-Type': 'application/json' }, headers);
}

async function crm(fetchImpl, headers, method, path, body) {
  const response = await fetchImpl(CRM_API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = response.status === 204 ? '' : await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!response.ok) throw new Error('CRM ' + method + ' ' + path.split('?')[0] + ' ' + response.status + ': ' + text.slice(0, 160));
  const first = data && Array.isArray(data.data) ? data.data[0] : null;
  if (first && first.status === 'error') throw new Error('CRM ' + method + ' ' + path.split('?')[0] + ': ' + (first.code || '') + ' ' + JSON.stringify(first.details || {}).slice(0, 120));
  return data;
}

// Create the lead, or add to the lead that already has this WhatsApp number. Returns its id.
async function saveLead(fetchImpl, headers, row, profile, answer, runRef) {
  const p = profile || {};
  const summary = 'Concierge stylist, ' + today() + '. Piece: ' + (p.piece || 'not given') + '. Occasion: ' + (p.occasion || 'not given') +
    '. Looks shown: ' + (answer.looks || []).slice(0, 4).map((l) => (l.title || '') + ' (' + (TRACK[l.track] || l.track || '') + ')').join('; ') + '.';
  const brief = briefText(row, profile, answer, runRef);
  const found = await crm(fetchImpl, headers, 'GET', '/Leads/search?phone=' + encodeURIComponent(row.whatsapp) + '&fields=id,Design_Details,Description&per_page=1');
  const old = found && Array.isArray(found.data) ? found.data[0] : null;
  if (old && old.id) {
    await crm(fetchImpl, headers, 'PUT', '/Leads/' + old.id, { data: [{
      Design_Details: ((old.Design_Details ? old.Design_Details + '\n\n' : '') + summary).slice(-2000),
      Description: ((old.Description ? old.Description + '\n\n----------\n' : '') + brief).slice(-31000)
    }], trigger: [] });
    return { id: String(old.id), was: 'updated' };
  }
  const name = String(row.client_name || p.name || '').trim();
  const parts = name.split(/\s+/).filter(Boolean);
  const lead = {
    Last_Name: parts.length > 1 ? parts.slice(1).join(' ').slice(0, 80) : (name.slice(0, 80) || 'Stylist client'),
    Mobile: row.whatsapp, Lead_Source: 'Website', Lead_Status: 'Not Contacted',
    Design_Details: summary.slice(0, 2000), Description: brief.slice(0, 31000)
  };
  if (parts.length > 1) lead.First_Name = parts[0].slice(0, 40);
  if (row.city) lead.City = String(row.city).slice(0, 100);
  const made = await crm(fetchImpl, headers, 'POST', '/Leads', { data: [lead], trigger: [] });
  const id = made && made.data && made.data[0] && made.data[0].details && made.data[0].details.id;
  if (!id) throw new Error('CRM gave no lead id');
  return { id: String(id), was: 'created' };
}

// The email to the atelier: through Zoho CRM (it is then filed on the lead); if that fails, through Catalyst Mail.
async function sendMail(app, fetchImpl, headers, leadId, subject, html) {
  let why = '';
  if (headers && leadId) {
    try {
      await crm(fetchImpl, headers, 'POST', '/Leads/' + leadId + '/actions/send_mail', { data: [{
        from: { user_name: 'Mohtaram Concierge', email: NOTIFY_FROM },
        to: [{ user_name: 'Mohtaram', email: NOTIFY_TO }],
        subject: subject.slice(0, 200), content: html, mail_format: 'html'
      }] });
      return 'mail sent (crm)';
    } catch (e) { why = String((e && e.message) || e).slice(0, 90); }
  }
  if (typeof app.email === 'function') {
    try {
      await app.email().sendMail({ from_email: NOTIFY_FROM, to_email: [NOTIFY_TO], subject: subject.slice(0, 200), content: html, html_mode: true });
      return 'mail sent (catalyst)';
    } catch (e) { why = (why ? why + ' / ' : '') + String((e && e.message) || e).slice(0, 90); }
  }
  return 'mail not sent: ' + (why || 'no route');
}

// After the looks are saved. Never throws: the client already has his looks.
async function followUp(app, fetchImpl, row, profile, answer, runRef) {
  const notes = [];
  let headers = null;
  let leadId = '';
  if (!row.whatsapp) notes.push('no number, no lead');
  else {
    try { headers = await crmHeaders(app); } catch (e) { notes.push('crm not connected: ' + String((e && e.message) || e).slice(0, 70)); }
    if (headers) {
      try {
        const lead = await saveLead(fetchImpl, headers, row, profile, answer, runRef);
        leadId = lead.id;
        notes.push('lead ' + lead.was + ' ' + lead.id);
      } catch (e) { notes.push('lead failed: ' + String((e && e.message) || e).slice(0, 90)); }
    }
  }
  const p = profile || {};
  const subject = 'Concierge stylist: ' + (row.client_name || 'a client') + ', ' + (p.piece || 'a look') + (p.occasion ? ', ' + p.occasion : '');
  notes.push(await sendMail(app, fetchImpl, headers, leadId, subject, briefHtml(row, profile, answer, runRef, leadId)));
  return { leadId, note: notes.join('; ').slice(0, 245) };
}

// The client chose a look: note it on the lead and tell the atelier.
async function runPick(app, runRef, fetchImpl, pause, maxWait) {
  const found = await app.zcql().executeZCQLQuery(
    "SELECT ROWID, client_name, whatsapp, city, picked, lead_id, follow_up FROM runs WHERE run_ref = '" + runRef + "'");
  const row = found && found[0] && found[0].runs;
  if (!row || !row.picked) return;
  const bits = String(row.picked).split('|');
  const title = bits.slice(2).join('|');
  // "+rec" on the track: he asked us to recommend a look and this is the one we showed; he did not pick it out himself.
  const rec = /\+rec$/.test(bits[1] || '');
  const trackKey = String(bits[1] || '').replace(/\+rec$/, '');
  const track = TRACK[trackKey] || trackKey || '';
  const notes = [];
  let headers = null;
  try { headers = await crmHeaders(app); } catch (e) { notes.push('crm not connected'); }
  if (headers && row.lead_id) {
    try {
      const got = await crm(fetchImpl, headers, 'GET', '/Leads/' + row.lead_id + '?fields=Design_Details');
      const old = (got && got.data && got.data[0] && got.data[0].Design_Details) || '';
      await crm(fetchImpl, headers, 'PUT', '/Leads/' + row.lead_id, { data: [{
        Design_Details: ((old ? old + '\n' : '') + (rec ? 'Asked us to recommend a look; we showed: ' : 'Chose: ') + title + ' (' + track + '), ' + today() + '.').slice(-2000)
      }], trigger: [] });
      notes.push('choice on lead');
    } catch (e) { notes.push('choice not on lead: ' + String((e && e.message) || e).slice(0, 60)); }
  }
  const wa = String(row.whatsapp || '').replace(/\D/g, '');
  const html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px"><p><b>' + esc(row.client_name || 'A client') +
    (rec ? '</b> asked the Concierge stylist to recommend a look, and was shown: <b>' : '</b> chose a look in the Concierge stylist: <b>') + esc(title) + '</b> (' + esc(track) + ').</p><p>' + esc([row.whatsapp, row.city].filter(Boolean).join(' · ')) + '</p>' +
    (wa ? '<p><a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' + (row.lead_id ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(row.lead_id) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' : '') +
    '<p style="color:#777;font-size:12px">Run ' + esc(runRef) + '. The page then offers the client a fitting or a video consultation. The full brief is in the earlier email and on the lead.</p></div>';
  notes.push(await sendMail(app, fetchImpl, headers, row.lead_id, 'Concierge stylist: ' + (row.client_name || 'a client') + (rec ? ' asked us to recommend a look: "' : ' chose "') + title + '"', html));
  const follow = () => ((row.follow_up ? row.follow_up + ' | ' : '') + 'pick: ' + notes.join('; ')).slice(-245);
  await app.datastore().table('runs').updateRow({ ROWID: row.ROWID, follow_up: follow() });
  // Last, because it takes a minute or two: the picture of the look he chose.
  let drawn = { text: '' };
  try { drawn = await renderLook(app, runRef, Number(bits[0]), fetchImpl, pause, maxWait); } catch (e) { drawn = { text: 'render failed: ' + String((e && e.message) || e).slice(0, 80) }; }
  if (drawn.text) { notes.push(drawn.text); await app.datastore().table('runs').updateRow({ ROWID: row.ROWID, follow_up: follow() }); }
  // The picture also goes to the lead and to the atelier's inbox, so it can be sent on to a client who has closed the page.
  if (drawn.url) {
    const full = pictureCopy(drawn.url, 1600);
    if (headers && row.lead_id) {
      try {
        const got = await crm(fetchImpl, headers, 'GET', '/Leads/' + row.lead_id + '?fields=Design_Details');
        const old = (got && got.data && got.data[0] && got.data[0].Design_Details) || '';
        await crm(fetchImpl, headers, 'PUT', '/Leads/' + row.lead_id, { data: [{
          Design_Details: ((old ? old + '\n' : '') + 'Picture of the ' + (rec ? 'recommended' : 'chosen') + ' look (a rendered visualisation): ' + full).slice(-2000)
        }], trigger: [] });
        notes.push('picture on lead');
      } catch (e) { notes.push('picture not on lead: ' + String((e && e.message) || e).slice(0, 60)); }
    }
    const pic = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px"><p>' + (rec ? 'The look the Concierge stylist recommended to <b>' : 'The look <b>') + esc(row.client_name || 'a client') +
      (rec ? '</b> at his request, drawn: <b>' : '</b> chose in the Concierge stylist, drawn: <b>') + esc(title) + '</b>.</p><p><a href="' + esc(full) + '"><img src="' + esc(pictureCopy(drawn.url, 900)) +
      '" width="420" alt="The look, drawn" style="max-width:100%;height:auto;border:0"></a></p><p><a href="' + esc(full) + '">Open the picture</a>' +
      (wa ? ' &nbsp;·&nbsp; <a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' : '') +
      (row.lead_id ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(row.lead_id) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' +
      '<p>To send it to the client: open the picture, save it, and attach it in the chat. It is a rendered visualisation of the look, not a photograph; the client saw the same picture on the page if the page was still open.</p>' +
      '<p style="color:#777;font-size:12px">' + esc([row.whatsapp, row.city].filter(Boolean).join(' · ')) + ' · Run ' + esc(runRef) + '. The picture\'s link is also on the lead, under Design Details.</p></div>';
    notes.push('picture ' + await sendMail(app, fetchImpl, headers, row.lead_id, 'Concierge stylist: the picture of ' + (row.client_name || 'a client') + '\'s look "' + title + '"', pic));
    await app.datastore().table('runs').updateRow({ ROWID: row.ROWID, follow_up: follow() });
  }
}

// ---------- a redraw: the same look, one step quieter or bolder ----------
// The piece whose cloth carries the look, in this order of preference.
const SHIFT_ORDER = ['sherwani', 'suit3', 'suit2', 'coat', 'jacket', 'waistcoat', 'kameez_shalwar', 'kurta', 'shirt', 'trouser'];

// status queued the redraw as a run_events row (kind "shift", number n). Each step is written as another row, which the page reads:
// working, then drawing (the new look is ready, its picture is not), then done; or failed, with code "none" when the book
// holds nothing in that direction. A failed redraw does not count towards the client's two.
async function runShift(app, runRef, n, fetchImpl, pause, maxWait) {
  const zcql = app.zcql();
  const rows = await zcql.executeZCQLQuery(
    "SELECT kind, detail, CREATEDTIME FROM run_events WHERE run_ref = '" + runRef + "' ORDER BY CREATEDTIME ASC LIMIT 0, 200");
  const looks = [];
  const shifts = {};
  const pics = {};
  let reading = '';
  for (const r of (rows || [])) {
    const ev = r.run_events;
    if (!ev) continue;
    let v = null;
    try { v = JSON.parse(ev.detail); } catch (e) { v = null; }
    if (!v) continue;
    if (ev.kind === 'look') looks.push(v);
    else if (ev.kind === 'render' && v.url) pics[v.index] = v.url;
    else if (ev.kind === 'reading') reading = String(v.reading || '');
    else if (ev.kind === 'shift' && Number.isInteger(v.n)) shifts[v.n] = Object.assign(shifts[v.n] || {}, v);
  }
  const me = shifts[n];
  if (!me || me.status !== 'queued') return; // unknown, or already taken up
  const from = Number(me.from) || 0;
  const events = app.datastore().table('run_events');
  const note = (status, more) => events.insertRow({ run_ref: runRef, kind: 'shift', step: status,
    detail: clip(JSON.stringify(Object.assign({ n, index: me.index, dir: me.dir, from, status, t: Date.now() }, more || {}))) });
  const fail = async (why, code) => { await note('failed', { why: String(why).slice(0, 160), code: code || 'error' }); };
  const word = me.dir === 'bold' ? 'bolder' : 'more conservative';
  const ord = Object.keys(shifts).filter((k) => Number(k) < n && shifts[k].status === 'done').length + 1; // failed ones are not counted
  await note('working');
  let look = null;
  let base = null;
  let ti = -1;
  let url = '';
  const notes = [];
  try {
    base = from ? (shifts[from] && shifts[from].look) : looks[me.index];
    if (!base) return await fail('no look to start from');
    const cfg = await loadPricing(app);
    const vocab = await loadVocab(app);
    if (!vocab) return await fail('no cloth book', 'none');
    const pieces = Array.isArray(base.pieces) ? base.pieces : [];
    for (const g of SHIFT_ORDER) { ti = pieces.findIndex((p) => p && p.fabric && p.fabric.sku && p.garment === g); if (ti >= 0) break; }
    if (ti < 0) ti = pieces.findIndex((p) => p && p.fabric && p.fabric.sku);
    if (ti < 0) return await fail('no cloth to change', 'none');
    const target = pieces[ti];
    const cur = await clothBySku(app, target.fabric.sku, vocab);
    if (!cur) return await fail('the present cloth is no longer in the book', 'none');
    const leadLoose = cfg && cfg.lead_landed && cfg.loose_multiple ? cfg.lead_landed * cfg.loose_multiple : 0;
    const pool = await shiftPool(app, cur, me.dir, vocab, leadLoose, 16);
    if (!pool.length) return await fail('nothing ' + word + ' in the book for this piece', 'none');
    const lines = ['The client, in your words: ' + reading, '',
      'THE LOOK: ' + (base.title || '') + '. ' + (base.why || ''),
      pieces.map((p, i) => '  ' + (i === ti ? 'PIECE TO CHANGE: ' : 'Piece: ') + (p.piece || '') + ': ' + (p.cloth || '') + (p.cut ? '. Cut: ' + p.cut : '')).join('\n'), '',
      'ITS PRESENT CLOTH: ' + clothLine(cur), '',
      'HE ASKS FOR: one step ' + (me.dir === 'bold' ? 'BOLDER' : 'QUIETER') + '.', '',
      'CLOTHS YOU MAY CHOOSE FROM:'].concat(pool.map((c) => '  ' + clothLine(c)));
    const usage = { input: 0, output: 0, tries: 0 };
    const pick = await askClaude({ system: SHIFTER, user: lines.join('\n') + '\nReturn the JSON object only.', maxTokens: 800,
      check: (a) => { if (typeof a.sku !== 'string') throw new Error('The stylist named no cloth.'); } }, fetchImpl, usage, 2000);
    const c = pool.find((x) => x.sku === String(pick.sku || ''));
    if (!c) return await fail('the stylist found no true step ' + word + ' among ' + pool.length + ' cloths', 'none');

    look = JSON.parse(JSON.stringify(base));
    const oldSku = target.fabric.sku;
    const names = [];
    look.pieces.forEach((p, i) => {
      if (!(p && p.fabric && p.fabric.sku === oldSku)) return;
      p.fabric = clothCard(c, p.garment, cfg);
      if (i === ti) p.cloth = String(pick.cloth || p.fabric.name || '').slice(0, 160);
      names.push(String(p.piece || '').slice(0, 40));
    });
    look.title = String(pick.title || base.title || '').slice(0, 80);
    look.why = String(pick.why || base.why || '').slice(0, 400);
    look.step_ups = [];
    look.total = look.pieces.filter((p) => p.fabric && p.fabric.price > 0).reduce((t, p) => t + p.fabric.price, 0);
    look.unpriced = look.pieces.filter((p) => p.fabric && !(p.fabric.price > 0)).length;
    look.shift = { n, dir: me.dir, from, changed: String(pick.changed || '').slice(0, 200) };
    await note('drawing', { look });
    notes.push('cloth ' + oldSku + ' to ' + c.sku + ' (in ' + usage.input + ', out ' + usage.output + ')');

    const key = String(process.env.FLORA_API_KEY || '').trim();
    const rcfg = await loadRenderSettings(app);
    if (key && rcfg) {
      const before = from ? shifts[from].url : pics[me.index];
      try {
        const done = before
          ? await drawWithFlora(key, Object.assign({}, rcfg, { reference: before }), shiftPrompt(names, look.pieces[ti].cloth, look.pieces[ti].fabric.detail), runRef + '-s' + n, fetchImpl, pause, maxWait)
          : await drawWithFlora(key, rcfg, renderPrompt(look), runRef + '-s' + n, fetchImpl, pause, maxWait);
        url = done.url;
        notes.push('drawn' + (done.cost ? ' ($' + done.cost.toFixed(2) + ')' : ''));
      } catch (e) { notes.push('picture failed: ' + String((e && e.message) || e).slice(0, 80)); }
    }
    await note('done', url ? { look, url } : { look });
  } catch (e) {
    if (!look) return await fail(String((e && e.message) || e));
    await note('done', { look }); // the look stands; only its picture is missing
    notes.push('picture failed: ' + String((e && e.message) || e).slice(0, 80));
  }

  // Tell the atelier. A failure here is recorded on the run, never shown to the client.
  try {
    const found = await zcql.executeZCQLQuery(
      "SELECT ROWID, client_name, whatsapp, city, lead_id, follow_up FROM runs WHERE run_ref = '" + runRef + "'");
    const row = found && found[0] && found[0].runs;
    if (!row) return;
    const piece = look.pieces[ti];
    const f = piece.fabric;
    const full = url ? pictureCopy(url, 1600) : '';
    let headers = null;
    try { headers = await crmHeaders(app); } catch (e) { notes.push('crm not connected'); }
    if (headers && row.lead_id) {
      try {
        const got = await crm(fetchImpl, headers, 'GET', '/Leads/' + row.lead_id + '?fields=Design_Details');
        const old = (got && got.data && got.data[0] && got.data[0].Design_Details) || '';
        await crm(fetchImpl, headers, 'PUT', '/Leads/' + row.lead_id, { data: [{
          Design_Details: ((old ? old + '\n' : '') + 'Asked for a ' + word + ' version of "' + (base.title || '') + '"; shown: ' + look.title + ' (' + (piece.piece || '') + ' in ' +
            (piece.cloth || '') + ', cloth ' + f.sku + (f.price ? ', ' + rupees(f.price) : '') + '), ' + today() + '.' + (full ? ' Picture: ' + full : '')).slice(-2000)
        }], trigger: [] });
        notes.push('on lead');
      } catch (e) { notes.push('not on lead: ' + String((e && e.message) || e).slice(0, 60)); }
    }
    const wa = String(row.whatsapp || '').replace(/\D/g, '');
    const html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px"><p><b>' + esc(row.client_name || 'A client') +
      '</b> asked the Concierge stylist for a ' + word + ' version of <b>' + esc(base.title || 'his look') + '</b>, and was shown: <b>' + esc(look.title) + '</b>.</p>' +
      (look.shift.changed ? '<p>' + esc(look.shift.changed) + '</p>' : '') +
      '<p>' + esc(piece.piece || '') + ': ' + esc(piece.cloth || '') + '<br>Cloth <a href="' + esc(f.url) + '">' + esc(f.sku) + '</a>, ' + esc(f.name) + RANGE(f.tier) +
      (f.price ? '<br>' + rupees(f.price) + (f.edge ? EDGE : '') : '') + (look.total ? '<br>The look, made to measure: ' + rupees(look.total) + (look.unpriced ? ' (' + look.unpriced + ' more priced at consultation)' : '') : '') + '</p>' +
      (url ? '<p><a href="' + esc(full) + '"><img src="' + esc(pictureCopy(url, 900)) + '" width="420" alt="The look, redrawn" style="max-width:100%;height:auto;border:0"></a></p><p><a href="' + esc(full) + '">Open the picture</a>' : '<p>No picture was drawn for this version.') +
      (wa ? ' &nbsp;·&nbsp; <a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' : '') +
      (row.lead_id ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(row.lead_id) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' +
      '<p style="color:#777;font-size:12px">' + esc([row.whatsapp, row.city].filter(Boolean).join(' · ')) + ' · Run ' + esc(runRef) + ' · redraw ' + ord + ' of 2. A rendered visualisation, not a photograph.</p></div>';
    notes.push(await sendMail(app, fetchImpl, headers, row.lead_id, 'Concierge stylist: ' + (row.client_name || 'a client') + ' asked for a ' + word + ' version: "' + look.title + '"', html));
    await app.datastore().table('runs').updateRow({ ROWID: row.ROWID, follow_up: ((row.follow_up ? row.follow_up + ' | ' : '') + 'redraw ' + n + ' ' + me.dir + ': ' + notes.join('; ')).slice(-245) });
  } catch (ignore) { /* the client has his redraw; only the note to the atelier is lost */ }
}

async function run(app, runRef, fetchImpl, wait) {
  const events = app.datastore().table('run_events');
  const runsTable = app.datastore().table('runs');
  const say = (step, line) => events.insertRow({ run_ref: runRef, kind: 'progress', step, line });

  const found = await app.zcql().executeZCQLQuery(
    "SELECT ROWID, status, profile, client_name, whatsapp, city FROM runs WHERE run_ref = '" + runRef + "'");
  const row = found && found[0] && found[0].runs;
  if (!row) throw new Error('Run not found: ' + runRef);
  if (row.status !== 'queued') return; // already picked up or finished; do not run twice

  await runsTable.updateRow({ ROWID: row.ROWID, status: 'working' });
  const usage = { input: 0, output: 0, tries: 0 };
  const tokens = () => ('in ' + usage.input + ', out ' + usage.output + ', tries ' + usage.tries).slice(0, 78);
  let profile = null;
  let answer = null;
  try {
    profile = JSON.parse(row.profile);
    await say('gates', 'Checking the date, the season and anything you ruled out.');
    await say('reasoning', 'Weighing the occasion, your taste and what will flatter you.');
    // The cloth book is used once it has been synced AND switched on (kv row cloth_live = 1). Before that, only runs
    // from a test number (+1 555 010 xxxx, numbers that cannot belong to anyone) use it, so it can be tried on the live system.
    const book = await loadVocab(app);
    const vocab = book && (book.live || /^\+1555010\d{4}$/.test(String(row.whatsapp || ''))) ? book : null;
    answer = await askClaude({
      system: vocab ? playbookWithBook(vocab) : PLAYBOOK, user: userMessage(profile), maxTokens: vocab ? 8000 : 6000,
      check: (a) => { if (!Array.isArray(a.looks) || !a.looks.length) throw new Error('The stylist returned no looks.'); }
    }, fetchImpl, usage, wait);
    answer.looks = answer.looks.slice(0, 4);
    if (vocab) {
      await say('cloth', 'Pulling cloth from our book for each piece.');
      try { await chooseCloth(app, fetchImpl, usage, vocab, profile, answer); } catch (e) {
        answer.cloth_note = ('cloth not chosen: ' + String((e && e.message) || e)).slice(0, 200); // the looks still stand, described in words
      }
    }

    await events.insertRow({
      run_ref: runRef, kind: 'reading', step: 'reading',
      detail: clip({ reading: answer.reading || '', gates: answer.gates || [], frame: answer.frame || '' })
    });
    const looks = answer.looks;
    for (const look of looks) {
      await events.insertRow({ run_ref: runRef, kind: 'look', step: String(look.track || 'look').slice(0, 60), detail: clip(look) });
    }
    const trace = Array.isArray(answer.notes) ? answer.notes : (Array.isArray(answer.trace) ? answer.trace : []);
    for (let i = 0; i < trace.length; i += 8) {
      await events.insertRow({ run_ref: runRef, kind: 'trace', step: 'trace', detail: clip(trace.slice(i, i + 8)) });
    }
    if (Array.isArray(answer.questions_for_fahad) && answer.questions_for_fahad.length) {
      await events.insertRow({ run_ref: runRef, kind: 'questions', step: 'questions', detail: clip(answer.questions_for_fahad) });
    }
    await say('done', 'Your looks are ready.');
    await runsTable.updateRow({ ROWID: row.ROWID, status: 'done', tokens: tokens() });
  } catch (e) {
    await runsTable.updateRow({ ROWID: row.ROWID, status: 'failed', tokens: tokens(), error: clip(String((e && e.message) || e)) });
    return;
  }
  // The client has his looks. Now tell the atelier; a failure here is recorded, never shown to the client.
  try {
    const told = await followUp(app, fetchImpl, row, profile, answer, runRef);
    await runsTable.updateRow({ ROWID: row.ROWID, lead_id: told.leadId, follow_up: told.note });
  } catch (e) {
    try { await runsTable.updateRow({ ROWID: row.ROWID, follow_up: ('follow-up failed: ' + String((e && e.message) || e)).slice(0, 245) }); } catch (ignore) { /* nothing more to do */ }
  }
}

module.exports = async (jobData, context) => {
  try {
    const app = catalyst.initialize(context, { scope: 'admin' });
    const params = jobData.getAllJobParams() || {};
    const runRef = String(params.run_ref || '');
    if (params.action !== 'clothsync' && !/^[0-9a-f-]{36}$/.test(runRef)) throw new Error('No run_ref in the job.');
    if (params.action === 'clothsync') {
      const done = await syncCloth(app, fetch);
      console.log('cloth sync', JSON.stringify(done));
      return context.closeWithSuccess();
    }
    if (params.action === 'pick') await runPick(app, runRef, fetch);
    else if (params.action === 'shift') await runShift(app, runRef, Number(params.n), fetch);
    else await run(app, runRef, fetch);
    context.closeWithSuccess();
  } catch (e) {
    console.error(e);
    context.closeWithFailure();
  }
};
module.exports.run = run;
module.exports.runPick = runPick;
module.exports.runShift = runShift;
module.exports.renderPrompt = renderPrompt;
module.exports.loadRenderSettings = loadRenderSettings;
module.exports.extractJson = extractJson;
module.exports.briefText = briefText;
module.exports.chooseCloth = chooseCloth;
