'use strict';
// The cloth book: reading it from the shop, keeping it in the Data Store, finding candidates for a look, and pricing.
// Source: the shop's own public product list in its Pakistan market (base PKR prices), which the weekly cloth sync keeps current.

const SHOP_LIST = process.env.CLOTH_SOURCE || 'https://mohtaram.com/en-pk/products.json';
const KINDS = { 'Suiting Fabric': 'suiting', 'Jacketing & Overcoating Fabric': 'jacketing', 'Shirting Fabric': 'shirting' };

// ---------- prices ----------
// The house pricing rule is NOT in this code. It is one private row of the Data Store (table kv, key "pricing"), a JSON
// object of this shape, and every number in it is Fahad's:
//   { "cost_per_unit": n,            landed cost a metre for one unit of the mill's list price
//     "loose_multiple": n,           loose price a metre = landed x this, to the nearest "loose_round"
//     "loose_round": n,
//     "margin": { "default": n, "shirting": n, "overrides": [{ "match": "regex on the collection", "margin": n }] },
//     "garments": { "suit2": [metres, tailoring], ... },   only garments listed here are priced
//     "round": { "default": n, "shirt_in_shirting": n },
//     "lead_landed": n }             lead cloths have a landed cost a metre at or under this
// Without that row nothing is priced and there is no lead band.
async function loadPricing(app) {
  try {
    const got = await app.zcql().executeZCQLQuery("SELECT v FROM kv WHERE k = 'pricing'");
    const v = got && got[0] && got[0].kv && JSON.parse(got[0].kv.v);
    return v && v.garments && v.margin ? v : null;
  } catch (e) { return null; }
}
// The shop shows the loose price, which is rounded, so one loose price can come from two neighbouring list prices.
// listPrices gives every whole list price that produces exactly this loose price.
function listPrices(loose, cfg) {
  const L = Math.round(Number(loose) || 0);
  if (L <= 0 || !cfg || !cfg.cost_per_unit || !cfg.loose_multiple) return [];
  const per = cfg.cost_per_unit * cfg.loose_multiple;
  const step = cfg.loose_round || 1;
  const est = L / per;
  const fits = [];
  const span = Math.ceil(step / per) + 1;
  for (let h = Math.floor(est) - span; h <= Math.ceil(est) + span; h += 1) {
    if (h > 0 && Math.floor((h * per) / step + 0.5) * step === L) fits.push(h);
  }
  return fits.length ? fits : [L / per];
}
// Landed cost a metre for the list price nearest the loose price (used for sorting and tests, not for a client price).
function landedFromLoose(loose, cfg) {
  const fits = listPrices(loose, cfg);
  if (!fits.length) return 0;
  const est = Math.round(Number(loose)) / (cfg.cost_per_unit * cfg.loose_multiple);
  return Math.round(fits.slice().sort((a, b) => Math.abs(a - est) - Math.abs(b - est))[0] * cfg.cost_per_unit);
}
function marginFor(cloth, cfg) {
  for (const o of (cfg.margin.overrides || [])) {
    try { if (new RegExp(o.match, 'i').test(String(cloth.collection || ''))) return Number(o.margin); } catch (e) { /* a bad pattern is skipped */ }
  }
  return Number(cfg.margin[cloth.kind] || cfg.margin.default);
}
// Every price one garment in one cloth could have (one per possible list price), lowest first. Empty: no rule.
function garmentPrices(garment, cloth, cfg) {
  const g = cfg && cfg.garments && cfg.garments[garment];
  if (!g) return [];
  const round = (cfg.round && (garment === 'shirt' && cloth.kind === 'shirting' ? cfg.round.shirt_in_shirting : cfg.round.default)) || 1;
  const m = marginFor(cloth, cfg);
  return listPrices(cloth && cloth.loose, cfg).map((h) => Math.ceil((h * cfg.cost_per_unit * m * Number(g[0]) + Number(g[1])) / round - 1e-9) * round).sort((a, b) => a - b);
}
// Price of one garment in one cloth, or 0 when there is no rule for that garment. Where the possible list prices give
// two different garment prices (a rounding edge), the higher is shown, so a client is never quoted under the house price.
function garmentPrice(garment, cloth, cfg) {
  const all = garmentPrices(garment, cloth, cfg);
  return all.length ? all[all.length - 1] : 0;
}
function priceEdge(garment, cloth, cfg) {
  const all = garmentPrices(garment, cloth, cfg);
  return all.length > 1 && all[0] !== all[all.length - 1];
}

// ---------- reading one product of the shop into one row of the cloth book ----------
const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
function field(html, label) {
  const m = new RegExp('<strong>\\s*' + label + ':\\s*</strong>\\s*([^<]*)', 'i').exec(String(html || ''));
  return m ? strip(m[1]) : '';
}
function clothRow(p) {
  const kind = KINDS[p.product_type];
  const v = p.variants && p.variants[0];
  if (!kind || !v || !v.sku) return null;
  const loose = Math.round(Number(v.price) * 2); // the shop sells by the half metre
  if (!(loose > 0)) return null;
  const title = String(p.title || '');
  const shade = (/ in (.+?) \(\d+\)\s*$/.exec(title) || [])[1] || '';
  const img = (p.images && p.images[0] && p.images[0].src) || '';
  return {
    sku: String(v.sku).slice(0, 20), title: title.slice(0, 250), kind,
    mill: String(p.vendor || '').slice(0, 80),
    collection: field(p.body_html, 'Collection').slice(0, 150),
    fabric: field(p.body_html, 'Fabric').slice(0, 80),
    pattern: field(p.body_html, 'Pattern').slice(0, 80),
    colour: field(p.body_html, 'Colour').slice(0, 150),
    shade: shade.slice(0, 80),
    weight: parseInt(field(p.body_html, 'Weight'), 10) || 0,
    composition: field(p.body_html, 'Composition').slice(0, 200),
    loose,
    image: img.split('?')[0].slice(0, 250), handle: String(p.handle || '').slice(0, 200),
    rnd: Math.floor(Math.random() * 1000)
  };
}

// ---------- the sync: shop -> Data Store ----------
// ---------- the three ranges of cloth ----------
// Fahad, 30 Dec 2026: house cloths, branded mill cloths, premium mill cloths. Which mill sits where is one settings row
// (table kv, key "tiers"): {"house": ["..."], "premium": ["..."]}; every other mill is a branded mill ("mill").
const TIER_RANK = { house: 0, mill: 1, premium: 2 };
async function loadTiers(app) {
  try {
    const got = await app.zcql().executeZCQLQuery("SELECT v FROM kv WHERE k = 'tiers'");
    const v = got && got[0] && got[0].kv && JSON.parse(got[0].kv.v);
    return v && Array.isArray(v.house) && Array.isArray(v.premium) ? v : null;
  } catch (e) { return null; }
}
function tierOf(mill, tiers) {
  if (!tiers) return '';
  const m = String(mill || '').trim().toLowerCase();
  const has = (list) => list.some((x) => String(x).trim().toLowerCase() === m);
  return has(tiers.premium) ? 'premium' : (has(tiers.house) ? 'house' : 'mill');
}
// May cloth `up` be offered as a step-up from cloth `from`? Its own range or the one directly above, never two above.
function stepAllowed(from, up) {
  const a = TIER_RANK[from && from.tier], b = TIER_RANK[up && up.tier];
  if (a === undefined || b === undefined) return true; // ranges not set: no ceiling
  return b >= a && b <= a + 1;
}

async function syncCloth(app, fetchImpl) {
  const rows = new Map();
  for (let page = 1; page <= 80; page += 1) {
    const res = await fetchImpl(SHOP_LIST + '?limit=250&page=' + page, { headers: { 'User-Agent': 'MohtaramConciergeClothSync/1.0', Accept: 'application/json' } });
    if (!res.ok) throw new Error('shop list page ' + page + ': HTTP ' + res.status);
    const list = (await res.json()).products || [];
    if (!list.length) break;
    for (const p of list) { const row = clothRow(p); if (row) rows.set(row.sku, row); }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (rows.size < (Number(process.env.CLOTH_MIN) || 3000)) throw new Error('only ' + rows.size + ' cloths read from the shop; nothing was changed');
  const tiers = await loadTiers(app);
  if (tiers) for (const row of rows.values()) row.tier = tierOf(row.mill, tiers);

  const table = app.datastore().table('cloths');
  const zcql = app.zcql();
  const have = new Map();
  for (let off = 0; off < 40000; off += 300) {
    const got = await zcql.executeZCQLQuery('SELECT ROWID, sku FROM cloths LIMIT ' + off + ', 300');
    if (!Array.isArray(got) || !got.length) break;
    for (const g of got) have.set(String(g.cloths.sku), g.cloths.ROWID);
    if (got.length < 300) break;
  }
  const inserts = [];
  const updates = [];
  for (const row of rows.values()) {
    if (have.has(row.sku)) updates.push(Object.assign({ ROWID: have.get(row.sku) }, row));
    else inserts.push(row);
  }
  let gone = 0; // a cloth no longer in the shop stays in the book but can no longer be chosen
  for (const [sku, id] of have) if (!rows.has(sku)) { updates.push({ ROWID: id, loose: 0 }); gone += 1; }
  for (let i = 0; i < inserts.length; i += 100) await table.insertRows(inserts.slice(i, i + 100));
  for (let i = 0; i < updates.length; i += 100) await table.updateRows(updates.slice(i, i + 100));

  // The words the stylist may ask for, with how many cloths answer to each.
  const count = (key, split) => {
    const c = {};
    for (const row of rows.values()) for (const v of (split ? String(row[key]).split(/\s*,\s*/) : [row[key]])) if (v) c[v] = (c[v] || 0) + 1;
    return Object.keys(c).sort((a, b) => c[b] - c[a]).filter((k) => c[k] >= 3).slice(0, 40);
  };
  const vocab = { colours: count('colour', true), patterns: count('pattern'), fabrics: count('fabric'), count: rows.size, tiers: !!tiers, at: new Date().toISOString() };
  const kv = app.datastore().table('kv');
  const old = await zcql.executeZCQLQuery("SELECT ROWID FROM kv WHERE k = 'cloth_vocab'");
  const text = JSON.stringify(vocab).slice(0, 9500);
  if (old && old[0] && old[0].kv) await kv.updateRow({ ROWID: old[0].kv.ROWID, v: text });
  else await kv.insertRow({ k: 'cloth_vocab', v: text });
  return { read: rows.size, added: inserts.length, updated: updates.length - gone, gone };
}

async function loadVocab(app) {
  try {
    const got = await app.zcql().executeZCQLQuery("SELECT k, v FROM kv WHERE k = 'cloth_vocab' OR k = 'cloth_live'");
    const val = (k) => { const r = (got || []).find((x) => x.kv && x.kv.k === k); return r ? r.kv.v : null; };
    const v = JSON.parse(val('cloth_vocab'));
    if (!(v && Array.isArray(v.colours) && v.colours.length)) return null;
    v.live = String(val('cloth_live') || '').trim() === '1';
    return v;
  } catch (e) { return null; }
}

// ---------- candidates for one piece ----------
const safe = (s) => String(s || '').replace(/[^A-Za-z0-9 &'-]/g, '').replace(/'/g, "''").trim().slice(0, 40);
const COLS = 'sku, title, kind, mill, collection, fabric, pattern, colour, shade, weight, composition, loose, image, handle';
// brief: {kind, colours:[...], pattern, fabric, weight:'light|mid|heavy'}. band: 'lead' (inside the lead price), 'finer' (above it), or
// 'mill' / 'premium' (above it and in that range of cloth; the book must carry the tier column);
// leadLoose is the loose price a metre that divides the two (0 = no band).
// Asks the book with every wish first, then drops wishes one at a time (fabric, weight, pattern) until enough cloths answer.
async function candidates(app, brief, vocab, band, want, leadLoose) {
  const kind = ['suiting', 'jacketing', 'shirting'].includes(brief && brief.kind) ? brief.kind : 'suiting';
  const colours = (Array.isArray(brief.colours) ? brief.colours : [brief.colours]).map(safe).filter((c) => vocab.colours.includes(c)).slice(0, 4);
  const pattern = vocab.patterns.includes(brief.pattern) ? safe(brief.pattern) : '';
  const fabric = vocab.fabrics.includes(brief.fabric) ? safe(brief.fabric) : '';
  const weight = { light: 'weight > 0 AND weight < 240', mid: 'weight >= 240 AND weight <= 300', heavy: 'weight > 300' }[brief.weight] || '';
  const lead = Math.round(Number(leadLoose) || 0);
  const ranged = band === 'mill' || band === 'premium';
  let price;
  if (kind === 'shirting') {
    // Shirting has no price band. With ranges, a shirt leads in house shirting and steps up to a branded mill's.
    if (band === 'lead') price = 'loose > 0' + (vocab.tiers ? " AND tier = 'house'" : '');
    else if (band === 'mill' && vocab.tiers) price = "loose > 0 AND tier = 'mill'";
    else return [];
  } else {
    if (band !== 'lead' && !lead) return [];
    price = !lead ? 'loose > 0' : (band === 'lead' ? 'loose > 0 AND loose <= ' + lead : 'loose > ' + lead + (ranged ? " AND tier = '" + band + "'" : ''));
  }
  const cols = COLS + (vocab.tiers ? ', tier' : '');
  const tries = [[fabric, weight, pattern], [fabric, '', pattern], ['', '', pattern], ['', '', '']];
  const seen = new Map();
  for (const [f, w, p] of tries) {
    const where = ["kind = '" + kind + "'", price];
    if (colours.length) where.push('(' + colours.map((c) => "colour LIKE '*" + c + "*'").join(' OR ') + ')');
    if (p) where.push("pattern = '" + p + "'");
    if (f) where.push("fabric = '" + f + "'");
    if (w) where.push(w);
    const pivot = Math.floor(Math.random() * 1000);
    for (const side of ["rnd >= " + pivot, "rnd < " + pivot]) {
      if (seen.size >= want) break;
      let got = [];
      try {
        got = await app.zcql().executeZCQLQuery('SELECT ' + cols + ' FROM cloths WHERE ' + where.concat(side).join(' AND ') + ' ORDER BY rnd LIMIT 0, ' + want);
      } catch (e) { got = []; }
      for (const g of (Array.isArray(got) ? got : [])) if (g.cloths && seen.size < want) seen.set(String(g.cloths.sku), g.cloths);
    }
    if (seen.size >= Math.min(want, 8)) break;
  }
  return Array.from(seen.values()).map((c) => Object.assign(c, { loose: Number(c.loose) || 0, weight: Number(c.weight) || 0 }));
}

// ---------- a quieter or a bolder cloth for a piece already chosen ----------
// How loud a pattern reads, from none to most. A pattern word not listed here counts as 1.
const LADDER = { Plain: 0, Textured: 1, Herringbone: 1, Stripe: 2, Check: 2, Houndstooth: 2, 'Jacquard & Dobby': 2, Print: 3 };
const SOBER = ['Navy', 'Grey', 'Black', 'Blue', 'Brown'];
const num = (c) => Object.assign(c, { loose: Number(c.loose) || 0, weight: Number(c.weight) || 0 });

async function clothBySku(app, sku, vocab) {
  const s = safe(sku);
  if (!s) return null;
  try {
    const got = await app.zcql().executeZCQLQuery('SELECT ' + COLS + (vocab && vocab.tiers ? ', tier' : '') + " FROM cloths WHERE sku = '" + s + "'");
    const c = got && got[0] && got[0].cloths;
    return c ? num(c) : null;
  } catch (e) { return null; }
}

// Cloths one could step to from `cur` in direction dir ('quiet' or 'bold'): the same kind of cloth, the same price band,
// a quieter or a louder kind of pattern. Quieter keeps to his own colours and the sober ones; bolder is half in his own colours, half in any.
async function shiftPool(app, cur, dir, vocab, leadLoose, want) {
  const level = LADDER[cur.pattern] === undefined ? 1 : LADDER[cur.pattern];
  const rank = (p) => (LADDER[p] === undefined ? 1 : LADDER[p]);
  const patterns = vocab.patterns.filter((p) => (dir === 'bold' ? (level >= 2 ? rank(p) >= 2 : rank(p) > level) : (level === 0 ? rank(p) === 0 : rank(p) < level)));
  if (!patterns.length) return [];
  const lead = Math.round(Number(leadLoose) || 0);
  let price;
  if (cur.kind === 'shirting') price = 'loose > 0' + (vocab.tiers && cur.tier ? " AND tier = '" + safe(cur.tier) + "'" : '');
  else if (lead && cur.loose <= lead) price = 'loose > 0 AND loose <= ' + lead;
  else price = 'loose >= ' + Math.round(cur.loose * 0.7) + ' AND loose <= ' + Math.round(cur.loose * 1.3);
  const base = ["kind = '" + safe(cur.kind) + "'", price, '(' + patterns.map((p) => "pattern = '" + safe(p) + "'").join(' OR ') + ')'];
  const own = String(cur.colour || '').split(/\s*,\s*/).map(safe).filter((c) => vocab.colours.includes(c));
  const sets = dir === 'bold' ? [own, []] : [Array.from(new Set(own.concat(SOBER.filter((c) => vocab.colours.includes(c)))))];
  const near = cur.weight ? 'weight >= ' + (cur.weight - 60) + ' AND weight <= ' + (cur.weight + 60) : '';
  const cols = COLS + (vocab.tiers ? ', tier' : '');
  const seen = new Map();
  for (const w of (near ? [near, ''] : [''])) {
    for (const set of sets) {
      const where = base.slice();
      if (set.length) where.push('(' + set.map((c) => "colour LIKE '*" + c + "*'").join(' OR ') + ')');
      if (w) where.push(w);
      const share = Math.ceil(want / sets.length);
      const pivot = Math.floor(Math.random() * 1000);
      let took = 0;
      for (const side of ['rnd >= ' + pivot, 'rnd < ' + pivot]) {
        if (took >= share) break;
        let got = [];
        try {
          got = await app.zcql().executeZCQLQuery('SELECT ' + cols + ' FROM cloths WHERE ' + where.concat(side).join(' AND ') + ' ORDER BY rnd LIMIT 0, ' + share);
        } catch (e) { got = []; }
        for (const g of (Array.isArray(got) ? got : [])) {
          if (!g.cloths || took >= share || String(g.cloths.sku) === String(cur.sku) || seen.has(String(g.cloths.sku))) continue;
          seen.set(String(g.cloths.sku), g.cloths); took += 1;
        }
      }
    }
    if (seen.size >= Math.min(want, 6)) break;
  }
  return Array.from(seen.values()).slice(0, want).map(num);
}

// One line a model can read: code, what it is, and the price per metre.
const clothLine = (c) => c.sku + ' | ' + (c.tier ? '[' + c.tier + '] ' : '') + [c.collection, c.fabric, c.pattern, c.shade || c.colour, c.weight ? c.weight + ' g' : '', c.composition].filter(Boolean).join(', ') + ' | Rs ' + c.loose + ' a metre';
// What the client and the atelier see for a chosen cloth.
function clothCard(c, garment, cfg) {
  const card = {
    sku: c.sku, name: String(c.title || '').replace(/\s*\(\d+\)\s*$/, ''), image: c.image, url: 'https://mohtaram.com/products/' + c.handle,
    detail: [c.pattern, c.weight ? c.weight + ' g' : '', c.composition].filter(Boolean).join(', '),
    price: garmentPrice(garment, c, cfg)
  };
  if (c.tier) card.tier = c.tier;
  if (priceEdge(garment, c, cfg)) card.edge = true; // for the atelier's eyes: the true price may be one rounding step lower
  return card;
}

module.exports = { loadPricing, loadTiers, tierOf, stepAllowed, landedFromLoose, garmentPrice, priceEdge, clothRow, syncCloth, loadVocab, candidates, clothLine, clothCard, clothBySku, shiftPool };
