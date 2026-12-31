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

// When the cloth book is loaded, the stylist briefs each piece so real cloths can be pulled, and leaves step-ups to the
// second pass. The three replacements below must each find their line in PLAYBOOK (checked in the tests).
const BOOK_SWAPS = [
  ['- No cloth catalogue is attached yet. Describe cloth by fibre, weight, weave and colour. Never give a cloth code, a mill name or a price.',
    '- The atelier\'s cloth book is searched after you answer, from the cloth_brief you give for each piece. Describe each cloth by fibre, weight, weave and colour. Never give a cloth code, a mill name or a price yourself.'],
  ['    "pieces": [{"piece": "", "cloth": "", "cut": ""}],',
    '    "pieces": [{"piece": "", "cloth": "", "cut": "", "garment": "suit2 | suit3 | jacket | trouser | shirt | sherwani | waistcoat | kameez_shalwar | kurta | coat | none", "cloth_brief": {"kind": "suiting | jacketing | shirting", "colours": ["one to three colour words from the cloth book"], "pattern": "one pattern word from the cloth book", "fabric": "one fabric word from the cloth book, or empty", "weight": "light | mid | heavy, or empty"}}],'],
  ['    "step_ups": [{"cloth": "", "caption": ""}],', '    "step_ups": [],']
];
function playbookWithBook(vocab) {
  let text = PLAYBOOK;
  for (const [from, to] of BOOK_SWAPS) {
    if (!text.includes(from)) throw new Error('playbook line not found: ' + from.slice(0, 40));
    text = text.replace(from, to);
  }
  const book = `

CLOTH BOOK. Each piece made of cloth carries a "garment" and a "cloth_brief"; shoes, ties and other accessories carry garment "none" and no brief.
- A suit in one cloth is ONE piece (garment suit2, or suit3 with a waistcoat), not a jacket and a trouser. List jacket and trouser separately only when they are in different cloths.
- kind: suiting for suits, trousers, waistcoats and sherwanis; jacketing for odd jackets and coats; shirting for shirts, kurtas and kameez shalwar.
- colours, use only these words: ${vocab.colours.join(', ')}.
- pattern, use only these words: ${vocab.patterns.join(', ')}.
- fabric, use only these words, or leave empty: ${vocab.fabrics.join(', ')}.
- weight: light is under 240 g, mid is 240 to 300 g, heavy is over 300 g; leave empty when it does not matter.
- Leave "step_ups" empty: finer cloths are chosen from the book after this.
`;
  const marker = '\nReturn ONLY a JSON object, no prose around it, of this shape:';
  if (!text.includes(marker)) throw new Error('playbook marker not found');
  return text.replace(marker, book + marker);
}

// Second pass: choose actual cloths for the looks just designed.
const CHOOSER = `You are the Mohtaram Concierge stylist, the working method of Fahad Saif, choosing actual cloths from the atelier's cloth book for looks you have just designed for one client.
For each piece you are given the cloths that answered your brief. For the main piece of each look you are also given finer cloths.
- Choose one cloth for each piece: the one that best serves the look's idea, the client's card and the colours of the other pieces in that look. Keep the rules of dress: when two patterns meet, vary their kind and scale and let only one be bold; darker, greyer shades are more formal.
- Different looks should not all use the same cloth unless the looks differ only in cut.
- Cloth comes in three ranges, shown in square brackets where known: house, then mill (branded mills), then premium (the premium mills). A step-up may come from the range of the cloth you chose for that piece or from the one range directly above it, never two ranges above: from a house cloth step up to a mill cloth, from a mill cloth to a finer mill cloth or a premium one. A step-up must cost more a metre than the cloth you chose. When you offer two, make the first the smaller step.
- Where a shirt has finer shirtings listed under it, you may also offer one of them as that shirt's step-up, in the same step_ups list, choosing the nearest step in price.
- A finer shirting ([mill] cloth for a shirt, a kurta or a kameez shalwar) comes from one of the great shirting mills: say in its caption that the mill's shirting is among the finest shirting cloth in the world, then what that means in wear. That one sentence of praise is the house's own and is allowed.
- Then offer at most two finer cloths for the main piece of each look as step-ups, each with one caption of 25 words or fewer giving the benefit in wear terms (warmth, drape, crease recovery, how many months it works, how it feels) and the honest trade-off where there is one. No superlatives, and never a price.
- Use only the codes listed for that piece. If nothing listed suits a piece, give "" as its code.
- "cloth" is how you describe the chosen cloth to the client in 12 words or fewer, in plain British English: colour, weave or pattern, fibre. No code and no mill name in it. For a kameez shalwar or a kurta, begin it with \"Fine imported\" (for example \"Fine imported cotton poplin, white\"): the price of these pieces rests on high-quality imported cloth and the client should see that.
Return ONLY a JSON object, no prose around it:
{"choices": [{"look": 0, "piece": 0, "sku": "", "cloth": ""}], "step_ups": [{"look": 0, "sku": "", "caption": ""}]}`;

// A redraw: the client has a look in front of him and asks for it one step quieter or one step bolder.
const SHIFTER = `You are the Mohtaram Concierge stylist, the working method of Fahad Saif. A client has one of your looks in front of him and has asked to see it one step QUIETER or one step BOLDER. You change one thing only: the cloth of the piece named. The cut, the other pieces and the occasion stay as they are.
- You are given the look, the piece and its present cloth, the direction, and the cloths from the atelier's cloth book you may choose from.
- Choose the cloth that is one clear step in that direction from the present cloth, never the extreme of the list: a step he can see at a glance and can still wear to the same occasion. Quieter means plainer, darker or closer in tone. Bolder means more pattern, more contrast or more colour.
- It must still flatter him and still sit with the other pieces of the look: when two patterns meet, vary their kind and scale and let only one be bold.
- Use only a code from the list. If nothing in the list is a true step in that direction, give "" as the code.
- "cloth": how you describe the chosen cloth to him in 12 words or fewer, in plain British English: colour, weave or pattern, fibre. No code and no mill name in it. For a kameez shalwar or a kurta, begin it with "Fine imported".
- "title": the look's new title, 6 words or fewer, in the manner of the present title.
- "why": one or two sentences to him, as "you", on what the look now does for him. No price and no superlatives.
- "changed": one short sentence on what changed from the look he had, for example "The plain grey gives way to a fine chalk stripe."
Return ONLY a JSON object, no prose around it:
{"sku": "", "cloth": "", "title": "", "why": "", "changed": ""}`;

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

// work: the background job (up to 15 minutes).
// 1. A new run: style card in, looks and designer's notes out. Then the atelier is told: a lead in Zoho CRM and an email.
// 2. action "pick": the client chose a look; the lead and the atelier are told.
// 3. action "shift": the client asked to see a look one step quieter or bolder; one cloth is changed, re-priced and redrawn.
// No cloth lookup, no prices, no renders yet.
const catalyst = require('zcatalyst-sdk-node');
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
