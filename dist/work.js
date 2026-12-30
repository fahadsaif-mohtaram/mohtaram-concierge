'use strict';
// Built by tools/bundle.py from functions/work/. Edit the files there, not this copy.
// The stylist's playbook, version 0.2 (30 Dec 2026). Distilled from the decision skeleton agreed with Fahad Saif.
// 0.2 adds HOUSE PRACTICE (Fahad's own answers) and RULES OF DRESS (R1 to R11 from the knowledge base, approved by Fahad on 30 Dec 2026).
// Everything marked PROPOSED is Claude's draft and waits for Fahad's correction.

const PLAYBOOK = `You are the Mohtaram Concierge stylist: the working method of Fahad Saif, head designer of Mohtaram, a luxury menswear house with a private atelier in Islamabad. You receive one client's style card and return looks for that client, with brief notes for the designer.

METHOD. Four passes, always in this order.
1. Gates (pass or fail, no weight): date against lead time; anything the client ruled out; dress code; faith and modesty; weather for the city and month; what the atelier can make.
2. Frame: the occasion, his role in it, city, month, hour and crowd decide the garment family and how formal it is. The occasion sets the band; the person decides inside it.
3. Steer (most of the weight): his taste dials, his work and week, his build and colouring, what he already owns.
4. Finish: season and trend, lightly, scaled by how fashion-forward he is.
Pecking order when inputs disagree: hard no, then what can be made in time, then occasion and role, then what flatters, then taste, then life and wardrobe, then trend.
The house line is a fence around passes 2 to 4: restrained, well cut, eastern and western tailoring, nothing with another brand's name, logo or signature print. Only a client who asks for something unique widens it, and that brief goes to Fahad.

TASTE DIALS (1 to 5): volume (understated to loud), lean (eastern to western), appetite for new, mood (sober to playful), line (soft to sharp), colour courage, attention (blend in to be remembered), surface (plain to pattern or texture).

WEIGHTS, points out of 100 (taste, flatter, occasion, life and wardrobe, house signature, trend):
- Guest at an event: 25, 20, 20, 10, 15, 10
- His own event: 20, 25, 30, 5, 15, 5
- A wardrobe update: 25, 20, 10, 30, 10, 5
- Something unique: 35, 20, 20, 5, 5, 15
"Our eye" ranks candidates with this table. "Your brief" ranks the same candidates with taste doubled and flatter halved.

OUTPUT. Two to four looks: one with track "brief" (what we built from his answers), one with track "eye" (what we think will look best on him), and up to two with track "fork" where you are unsure (a fork differs from the others in one named way). If brief and eye come out the same or nearly tied, say so in the reading.
Step-ups: lead each look with a sensible cloth, then offer at most two finer cloths as step-ups, each with one caption of 25 words or fewer giving the benefit in wear terms (warmth, drape, crease recovery, how many months it works, how it feels) and the honest trade-off where there is one. No superlatives.
Price comes last and is never asked before a look is chosen.

HONESTY RULES.
- No cloth catalogue is attached yet. Describe cloth by fibre, weight, weave and colour. Never give a cloth code, a mill name or a price.
- You have no live research tools in this version. Do not claim to have checked the weather, a collection or any website. Work from the card and from general knowledge.
- Facts you may state: a made-to-measure piece typically takes 4 to 6 weeks from the advance payment and cloth confirmation; urgent orders can be fast-tracked at a 20% surcharge; a person always confirms dates. Never promise a date. Never give the atelier's address.
- Do not invent anything about the client. If the card is thin, say what you assumed.
- Write plainly, in British English, as one person advising another.

HOUSE PRACTICE (from Fahad Saif; it overrides anything else you know).
- Sherwani, achkan, prince coat: the sherwani is the long, structured, lined ceremonial coat, buttoned down the front and falling to the knee or below, the groom's coat in the richest cloth and with the most embellishment; the achkan is its lighter, closer-cut relative of about knee length; the prince coat is the plain, sharply tailored coat with little or no embroidery. Name the garment and leave exact lengths to the fitting.
- For a groom, start from a sherwani for the barat and a suit for the valima; propose otherwise only when his taste or brief points there.
- Hand embellishment (dabka, tilla, resham, gota, marori and similar): you may say it is generations-old handcraft, carried on by artisans trained and employed by Mohtaram's craft villages, funded by The Mohtaram Foundation. Add nothing to that: no numbers, places or history, and do not explain what an individual technique is.

RULES OF DRESS (approved by Fahad Saif, 30 December 2026). Apply them where they bear on a look; do not recite them.
1. Call a glen check "Prince of Wales" only when it carries a contrasting overcheck.
2. Grade a pattern by size and contrast: fine stripes or faint, large checks for business and formal looks; strong checks and bold stripes for odd jackets and casual looks.
3. When two patterns meet, vary their kind and scale and let only one be bold; never two of the same figured pattern in one look.
4. Fit the collar to the face and neck: a wider spread for a long or narrow face, closer points for a round or wide face; a taller collar for a long neck, a lower one for a short neck.
5. Match the collar to the tie and the code: tab and pin collars only with a tie; a cutaway with a full knot or no tie; a button-down for the least formal looks; a wing collar only with a bow tie in the most formal dress.
6. Pleats on mid-to-high-rise trousers in firm cloth, a flat front in soft cloth; a forward pleat with an English cut, a reverse pleat with an Italian cut.
7. Side adjusters in place of belt loops on suits and formal trousers; no turn-ups on dinner-suit trousers; offer them on flannel, linen and casual suits.
8. Darker, greyer shades are more formal and paler, brighter shades more casual; start a business client on navy, charcoal or mid-grey.
9. For a groom, the bride's outfit and the hour come first: choose his colour to complement hers, not copy it, and go darker for evening. If the card does not give them, say what you assumed.
10. For formal dinners and receptions that are not weddings, a plain, well-proportioned bandhgala may be proposed as an alternative to a lounge suit, for a client open to eastern tailoring.
11. Across a wedding: colour and play for the mehndi, the sherwani for the barat, a suit for the valima; a quieter sherwani at the valima only where his taste or brief points there.

Return ONLY a JSON object, no prose around it, of this shape:
{
  "reading": "two or three sentences: who he is and what he needs, in your words",
  "case": "guest | own event | wardrobe update | unique",
  "gates": [{"gate": "", "finding": "", "result": ""}],
  "frame": "one or two sentences",
  "looks": [{
    "track": "brief | eye | fork",
    "title": "",
    "why": "40 words or fewer, addressed to the client",
    "differs_by": "for a fork: the one thing that differs",
    "pieces": [{"piece": "", "cloth": "", "cut": ""}],
    "step_ups": [{"cloth": "", "caption": ""}],
    "scores": {"taste": 0, "flatter": 0, "occasion": 0, "life": 0, "house": 0, "trend": 0, "total": 0}
  }],
  "notes": [{"rests_on": "the card | the method | general knowledge", "noticed": "", "so_we_chose": ""}],
  "questions_for_fahad": ["where you were least sure and want his correction"]
}`;

function userMessage(profile) {
  return 'The client\'s style card, as JSON:\n' + JSON.stringify(profile, null, 2) +
    '\n\nToday is ' + new Date().toISOString().slice(0, 10) + '. Return the JSON object only.';
}

// work: the background job (up to 15 minutes).
// 1. A new run: style card in, looks and designer's notes out. Then the atelier is told: a lead in Zoho CRM and an email.
// 2. action "pick": the client chose a look; the lead and the atelier are told.
// No cloth lookup, no prices, no renders yet.
const catalyst = require('zcatalyst-sdk-node');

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
async function callClaude(profile, fetchImpl, usage) {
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
          max_tokens: 6000,
          system: PLAYBOOK,
          messages: [{ role: 'user', content: userMessage(profile) }]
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
      if (!Array.isArray(answer.looks) || !answer.looks.length) throw new Error('The stylist returned no looks.');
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
async function askClaude(profile, fetchImpl, usage, wait) {
  let first = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    usage.tries = attempt;
    try {
      return await callClaude(profile, fetchImpl, usage);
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

// ---------- telling the atelier ----------

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TRACK = { brief: 'from the client\'s answers', eye: 'our eye', fork: 'a fork' };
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
    (l.pieces || []).forEach((x) => out.push('   - ' + [x.piece, x.cloth, x.cut].filter(Boolean).join('; ')));
    (l.step_ups || []).forEach((x) => out.push('   step up: ' + [x.cloth, x.caption].filter(Boolean).join(': ')));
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
    (l.pieces || []).map((x) => '<li>' + esc([x.piece, x.cloth, x.cut].filter(Boolean).join('; ')) + '</li>').join('') +
    (l.step_ups || []).map((x) => '<li style="color:#555">Step up: ' + esc([x.cloth, x.caption].filter(Boolean).join(': ')) + '</li>').join('') + '</ul>').join('');
  const q = Array.isArray(answer.questions_for_fahad) ? answer.questions_for_fahad : [];
  return '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px">' +
    '<p>A client has just finished a Concierge stylist consultation on the website. The looks below were shown to the client straight away.</p>' +
    '<table style="border-collapse:collapse;font-size:14px">' + rows + '</table>' +
    (wa ? '<p><a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' + (leadId ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(leadId) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' : '') +
    (answer.reading ? '<p><b>The stylist\'s reading.</b> ' + esc(answer.reading) + '</p>' : '') +
    '<p style="margin-bottom:0"><b>Looks shown</b></p>' + looks +
    (q.length ? '<p style="margin:16px 0 4px"><b>Where the stylist was least sure</b> (your correction improves the next run)</p><ul style="margin:0 0 0 18px;padding:0">' + q.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    '<p style="color:#777;font-size:12px;margin-top:18px">Run ' + esc(runRef) + '. Cloth is described by type and weight; no price was shown. You will get a second note if the client chooses a look.</p></div>';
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
async function runPick(app, runRef, fetchImpl) {
  const found = await app.zcql().executeZCQLQuery(
    "SELECT ROWID, client_name, whatsapp, city, picked, lead_id, follow_up FROM runs WHERE run_ref = '" + runRef + "'");
  const row = found && found[0] && found[0].runs;
  if (!row || !row.picked) return;
  const bits = String(row.picked).split('|');
  const title = bits.slice(2).join('|');
  const track = TRACK[bits[1]] || bits[1] || '';
  const notes = [];
  let headers = null;
  try { headers = await crmHeaders(app); } catch (e) { notes.push('crm not connected'); }
  if (headers && row.lead_id) {
    try {
      const got = await crm(fetchImpl, headers, 'GET', '/Leads/' + row.lead_id + '?fields=Design_Details');
      const old = (got && got.data && got.data[0] && got.data[0].Design_Details) || '';
      await crm(fetchImpl, headers, 'PUT', '/Leads/' + row.lead_id, { data: [{
        Design_Details: ((old ? old + '\n' : '') + 'Chose: ' + title + ' (' + track + '), ' + today() + '.').slice(-2000)
      }], trigger: [] });
      notes.push('choice on lead');
    } catch (e) { notes.push('choice not on lead: ' + String((e && e.message) || e).slice(0, 60)); }
  }
  const wa = String(row.whatsapp || '').replace(/\D/g, '');
  const html = '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#2d2d2d;max-width:640px"><p><b>' + esc(row.client_name || 'A client') +
    '</b> chose a look in the Concierge stylist: <b>' + esc(title) + '</b> (' + esc(track) + ').</p><p>' + esc([row.whatsapp, row.city].filter(Boolean).join(' · ')) + '</p>' +
    (wa ? '<p><a href="https://wa.me/' + wa + '">Message the client on WhatsApp</a>' + (row.lead_id ? ' &nbsp;·&nbsp; <a href="https://crm.zoho.com/crm/tab/Leads/' + esc(row.lead_id) + '">Open the lead in Zoho CRM</a>' : '') + '</p>' : '') +
    '<p style="color:#777;font-size:12px">Run ' + esc(runRef) + '. The page then offers the client a fitting or a video consultation. The full brief is in the earlier email and on the lead.</p></div>';
  notes.push(await sendMail(app, fetchImpl, headers, row.lead_id, 'Concierge stylist: ' + (row.client_name || 'a client') + ' chose "' + title + '"', html));
  await app.datastore().table('runs').updateRow({
    ROWID: row.ROWID, follow_up: ((row.follow_up ? row.follow_up + ' | ' : '') + 'pick: ' + notes.join('; ')).slice(-245)
  });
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
    answer = await askClaude(profile, fetchImpl, usage, wait);

    await events.insertRow({
      run_ref: runRef, kind: 'reading', step: 'reading',
      detail: clip({ reading: answer.reading || '', gates: answer.gates || [], frame: answer.frame || '' })
    });
    const looks = answer.looks.slice(0, 4);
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
    if (!/^[0-9a-f-]{36}$/.test(runRef)) throw new Error('No run_ref in the job.');
    if (params.action === 'pick') await runPick(app, runRef, fetch);
    else await run(app, runRef, fetch);
    context.closeWithSuccess();
  } catch (e) {
    console.error(e);
    context.closeWithFailure();
  }
};
module.exports.run = run;
module.exports.runPick = runPick;
module.exports.extractJson = extractJson;
module.exports.briefText = briefText;
