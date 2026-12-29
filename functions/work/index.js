'use strict';
// work: the background job (up to 15 minutes). Milestone 1 does the reasoning only:
// style card in, looks and trace out. No cloth lookup, no prices, no renders yet.
const catalyst = require('zcatalyst-sdk-node');
const { PLAYBOOK, userMessage } = require('./prompt');

const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-6';
const API_URL = 'https://api.anthropic.com/v1/messages';
const TEXT_LIMIT = 9500; // Data Store text columns hold 10,000 characters

function clip(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > TEXT_LIMIT ? text.slice(0, TEXT_LIMIT) : text;
}

// Pull the JSON object out of the model's answer, even if it wrapped it in prose or a code fence.
function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The stylist did not return JSON.');
  return JSON.parse(text.slice(start, end + 1));
}

async function askClaude(profile, fetchImpl) {
  const raw = process.env.ANTHROPIC_API_KEY || '';
  const key = raw.trim().replace(/^["']+|["']+$/g, ''); // forgive pasted spaces and quotes
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set on the work function.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 240000);
  try {
    const response = await fetchImpl(API_URL, {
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
    const data = await response.json();
    if (!response.ok) {
      // On a rejected key, record its shape (never the key itself) so the cause can be seen.
      const shape = response.status === 401
        ? ' (key check: starts with sk-ant- ' + /^sk-ant-/.test(key) + ', length ' + key.length + ', spaces or quotes as pasted ' + (raw !== key) + ')'
        : '';
      throw new Error('Claude API ' + response.status + ': ' + ((data && data.error && data.error.message) || 'request failed') + shape);
    }
    const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    try {
      return extractJson(text);
    } catch (e) {
      // Say what came back instead, so a bad answer can be diagnosed from the runs table.
      throw new Error(e.message + ' (stop_reason ' + data.stop_reason + ', blocks ' +
        (data.content || []).map((c) => c.type).join('+') + ', model ' + data.model +
        ', stop_details ' + JSON.stringify(data.stop_details || null) +
        ', output tokens ' + (data.usage && data.usage.output_tokens) + ', text starts: ' + text.slice(0, 200) + ' ... ends: ' + text.slice(-400) + ')');
    }
  } finally {
    clearTimeout(timer);
  }
}

async function run(app, runRef, fetchImpl) {
  const events = app.datastore().table('run_events');
  const runsTable = app.datastore().table('runs');
  const say = (step, line) => events.insertRow({ run_ref: runRef, kind: 'progress', step, line });

  const found = await app.zcql().executeZCQLQuery(
    "SELECT ROWID, status, profile FROM runs WHERE run_ref = '" + runRef + "'");
  const row = found && found[0] && found[0].runs;
  if (!row) throw new Error('Run not found: ' + runRef);
  if (row.status !== 'queued') return; // already picked up or finished; do not run twice

  await runsTable.updateRow({ ROWID: row.ROWID, status: 'working' });
  try {
    const profile = JSON.parse(row.profile);
    await say('gates', 'Checking the date, the season and anything you ruled out.');
    await say('reasoning', 'Weighing the occasion, your taste and what will flatter you.');
    const answer = await askClaude(profile, fetchImpl);

    await events.insertRow({
      run_ref: runRef, kind: 'reading', step: 'reading',
      detail: clip({ reading: answer.reading || '', gates: answer.gates || [], frame: answer.frame || '' })
    });
    const looks = Array.isArray(answer.looks) ? answer.looks.slice(0, 4) : [];
    if (!looks.length) throw new Error('The stylist returned no looks.');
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
    await runsTable.updateRow({ ROWID: row.ROWID, status: 'done' });
  } catch (e) {
    await runsTable.updateRow({ ROWID: row.ROWID, status: 'failed', error: clip(String((e && e.message) || e)) });
  }
}

module.exports = async (jobData, context) => {
  try {
    const app = catalyst.initialize(context, { scope: 'admin' });
    const params = jobData.getAllJobParams() || {};
    const runRef = String(params.run_ref || '');
    if (!/^[0-9a-f-]{36}$/.test(runRef)) throw new Error('No run_ref in the job.');
    await run(app, runRef, fetch);
    context.closeWithSuccess();
  } catch (e) {
    console.error(e);
    context.closeWithFailure();
  }
};
module.exports.run = run;
module.exports.extractJson = extractJson;
