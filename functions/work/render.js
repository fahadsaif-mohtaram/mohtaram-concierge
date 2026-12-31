'use strict';
// The picture of the look a client chose: one rendered visualisation, drawn by FLORA from the look's own words.
// Settings are one row of the Data Store (table kv, key "render"), so they can change without new code:
//   { "on": true, "workspace_id": "ws_...", "project_id": "prj_...", "model": "...", "params": { ... },
//     "reference": "https://... the picture of the man and the room every render starts from", "max_per_run": 1 }
// The key is the function's FLORA_API_KEY variable. Without the row or the key, nothing is drawn.

const FLORA = 'https://app.flora.ai/api/v1';
const HEAD = 'Fashion lookbook photograph. Same man, face, hair, straight-on standing pose with arms relaxed at his sides, full-length framing, cream plaster wall, pale stone floor and soft daylight as the reference image. Replace all of his clothing and shoes. He now wears ';
const TAIL = ' Each garment is cut from one cloth only. Photorealistic, true-to-life cloth texture, full figure from head to shoes in frame, no text, no logos, no brand marks.';
const plain = (s) => String(s || '').replace(/\s+/g, ' ').replace(/[<>]/g, '').trim();

async function loadRenderSettings(app) {
  try {
    const got = await app.zcql().executeZCQLQuery("SELECT v FROM kv WHERE k = 'render'");
    const v = got && got[0] && got[0].kv && JSON.parse(got[0].kv.v);
    return v && v.on !== false && v.workspace_id && v.project_id && v.model ? v : null;
  } catch (e) { return null; }
}

// The look in one paragraph. Mill and book names are left out on purpose: only what the cloth looks like goes to the model.
function renderPrompt(look) {
  const parts = (Array.isArray(look.pieces) ? look.pieces : []).slice(0, 7).map((p) => {
    const f = p.fabric;
    return plain(p.piece) + ': ' + plain(p.cloth) + (f && f.detail ? ' (' + plain(f.detail) + ')' : '') + (p.cut ? ', ' + plain(p.cut) : '');
  }).filter((t) => t.length > 3);
  return HEAD + parts.join('; ').slice(0, 1400) + '.' + TAIL;
}

// A redraw of a picture already drawn: the same man and garments, one cloth changed. The reference is the earlier picture.
function shiftPrompt(names, cloth, detail) {
  const what = names.map(plain).filter(Boolean).join(' and ') || 'main garment';
  return 'Fashion lookbook photograph. Keep everything from the reference image: the same man, face, hair, pose, framing, wall, floor and daylight, and the same garments with the same cut, length and silhouette. ' +
    'Change only the cloth of the ' + what.slice(0, 160) + ': it is now ' + plain(cloth).slice(0, 200) + (detail ? ' (' + plain(detail).slice(0, 120) + ')' : '') +
    '. Do not add or remove any garment or accessory, and do not change any other garment.' + TAIL;
}

// Starts one image and waits for it. Returns { url, cost } or throws with a short reason.
async function drawWithFlora(key, cfg, prompt, idem, fetchImpl, pause, maxWait) {
  const headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': idem };
  const params = Object.assign({}, cfg.params || {}, cfg.reference ? { image_url: cfg.reference } : {});
  const res = await fetchImpl(FLORA + '/generate', { method: 'POST', headers, body: JSON.stringify({
    type: 'image', prompt, workspace_id: cfg.workspace_id, project_id: cfg.project_id, model: cfg.model, params, add_to_canvas: false
  }) });
  const started = await res.json().catch(() => ({}));
  if (!res.ok || !started.run_id) {
    const why = (started.error && (started.error.code || started.error.message || started.error)) || started.code || started.message || '';
    throw new Error('FLORA ' + res.status + (why ? ': ' + String(why).slice(0, 80) : ''));
  }
  const poll = String(started.poll_url || '').startsWith(FLORA + '/') ? started.poll_url : FLORA + '/runs/' + encodeURIComponent(started.run_id);
  const until = Date.now() + (maxWait === undefined ? 300000 : maxWait);
  for (;;) {
    await new Promise((r) => setTimeout(r, pause === undefined ? 10000 : pause));
    const got = await fetchImpl(poll, { headers: { Authorization: 'Bearer ' + key } });
    const run = await got.json().catch(() => ({}));
    if (run.status === 'completed') {
      const out = (Array.isArray(run.outputs) ? run.outputs : []).find((o) => o && /^https:\/\//.test(String(o.url || '')));
      if (!out) throw new Error('FLORA finished without a picture');
      return { url: String(out.url).slice(0, 900), cost: Number(run.charged_cost !== undefined ? run.charged_cost : started.charged_cost) || 0 };
    }
    if (run.status === 'failed') throw new Error('FLORA run failed' + (run.error_code ? ': ' + String(run.error_code).slice(0, 60) : ''));
    if (Date.now() > until) throw new Error('FLORA took too long');
  }
}

// Draws the chosen look once. Every step is written to run_events (kind "render"), which is what the page reads.
// Returns { text, url }: a short note for the run's record, and the picture's address when one was drawn.
async function renderLook(app, runRef, index, fetchImpl, pause, maxWait) {
  const key = String(process.env.FLORA_API_KEY || '').trim();
  const cfg = await loadRenderSettings(app);
  if (!key || !cfg) return { text: '' };
  const rows = await app.zcql().executeZCQLQuery(
    "SELECT kind, detail, CREATEDTIME FROM run_events WHERE run_ref = '" + runRef + "' ORDER BY CREATEDTIME ASC LIMIT 0, 200");
  const looks = [];
  const state = {};
  for (const r of (rows || [])) {
    const ev = r.run_events;
    if (!ev) continue;
    let v = null;
    try { v = JSON.parse(ev.detail); } catch (e) { v = null; }
    if (ev.kind === 'look' && v) looks.push(v);
    if (ev.kind === 'render' && v) state[v.index] = v.status;
  }
  const look = looks[index];
  if (!look || state[index] === 'done' || state[index] === 'working') return { text: '' };
  const used = Object.keys(state).filter((k) => state[k] === 'done' || state[k] === 'working').length;
  if (used >= (Number(cfg.max_per_run) || 1)) return { text: 'render: limit for this run reached' };
  const events = app.datastore().table('run_events');
  const note = (status, more) => events.insertRow({ run_ref: runRef, kind: 'render', step: status, detail: JSON.stringify(Object.assign({ index, status }, more || {})) });
  await note('working');
  try {
    const done = await drawWithFlora(key, cfg, renderPrompt(look), runRef + '-' + index, fetchImpl, pause, maxWait);
    await note('done', { url: done.url });
    return { text: 'render drawn' + (done.cost ? ' ($' + done.cost.toFixed(2) + ')' : ''), url: done.url };
  } catch (e) {
    const why = String((e && e.message) || e).slice(0, 120);
    await note('failed', { why });
    return { text: 'render failed: ' + why };
  }
}

// A lighter copy of the picture for a link or an email. FLORA's own address takes a size and a format; any other address is used as it is.
function pictureCopy(url, width) {
  return /^https:\/\/media\.flora\.ai\//.test(url) && !url.includes('?') ? url + '?tr=w-' + width + ',f-jpg' : url;
}

module.exports = { renderLook, renderPrompt, loadRenderSettings, pictureCopy, drawWithFlora, shiftPrompt };
