# Mohtaram Concierge stylist: backend

The backend for the Mohtaram Concierge stylist, on Zoho Catalyst. Milestone 1 does the reasoning only: a client's style card goes in, looks and the reasoning trace come out. No cloth lookup, prices or renders yet.

## How it works

A web function on Catalyst is stopped after 30 seconds, and one stylist run takes longer. So a run is split in three:

| Function | Type | What it does |
|---|---|---|
| `start` | Advanced I/O (web) | `POST {"profile": {...}}`. Saves the run, queues the job, answers at once with `run_ref`. |
| `work` | Job (up to 15 minutes) | Reads the run, asks Claude with the stylist's playbook, writes progress lines, looks and trace. |
| `status` | Advanced I/O (web) | `GET ?run=<run_ref>`. Returns the progress lines so far and, when done, the looks and trace. |

Since 30 Dec 2026 (live, link only) the functions also do this:

- `start` takes `{"profile": {...}, "contact": {"whatsapp": "...", "city": "..."}}`. The number is required, tidied to `+<country><number>`, saved on the run and never sent to Claude. Limits: 5 runs at once, 3 runs per number and 80 runs in all in any 24 hours (`MAX_RUNS_PER_NUMBER`, `MAX_RUNS_PER_DAY`).
- `work` asks Claude a second time if the first answer is refused, cut short or unreadable, or the API is busy. It records the tokens used on the run (`tokens`).
- After the looks are saved, `work` tells the atelier: it creates a Lead in Zoho CRM (or adds to the Lead that already has that mobile number) and emails the brief. What happened is written to the run's `follow_up` column. A failure here never reaches the client.
- `status?run=<ref>&pick=<n>` records the look the client chose (`picked` = `n|track|title`) and queues `work` with `action: "pick"`, which notes the choice on the Lead and sends a short second email.

The page calls `start`, then asks `status` every few seconds. Function URLs end in `/execute`:
`https://mohtaram-concierge-953338677.development.catalystserverless.com/server/start/execute`

The playbook the stylist reasons from is `functions/work/prompt.js`. Change the method there.

## What already exists in Catalyst (created 30 Dec 2026)

- Org `953338677`, project `mohtaram-concierge` (id `188489000000014058`), Development environment.
- Data Store tables `runs` (run_ref, status, client_name, profile, error; from 30 Dec also whatsapp, city, picked, lead_id, follow_up, tokens) and `run_events` (run_ref, kind, step, line, detail). A text column holds 10,000 characters, so looks and trace are stored as separate event rows.
- Job pool `stylist` (Function, 256 MB).

## Settings the functions read

| Name | On | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | `work` | The Claude API key. Enter it in the Catalyst console; never commit it. |
| `CLAUDE_MODEL` | `work` | Optional. Defaults to `claude-sonnet-5-6`. |
| `CRM_CONNECTION` | `work` | Optional. Link name of the Zoho CRM connection in Catalyst > Connections. Defaults to `stylistcrm`. Scopes: `ZohoCRM.modules.leads.CREATE`, `.READ`, `.UPDATE` and `ZohoCRM.leads.send_mail.Create`. |
| `NOTIFY_TO`, `NOTIFY_FROM` | `work` | Optional. Who gets the brief, and the sender (must be an address of the CRM user who authorised the connection). Both default to `fahad@mohtaram.com`. |
| `MAX_RUNS_PER_DAY`, `MAX_RUNS_PER_NUMBER` | `start` | Optional. Default 80 and 3. |
| `ALLOWED_ORIGINS` | `start`, `status` | Optional, comma separated. `https://mohtaram.com` and `https://www.mohtaram.com` are always allowed. |

Do not switch on Catalyst's Authorized Domains for these functions as well: the CORS header would be sent twice and browsers refuse that.

## How it was deployed (30 Dec 2026)

The functions were created in the Catalyst console's own editor (Serverless → Functions → Create Function → Editor, Node 24, "Default Template with Catalyst SDK"), each as a single `index.js` with its helper files inlined. Function IDs: `start` 188489000000014095, `status` 188489000000014100, `work` 188489000000014104. When this repository changes, the console copy has to be updated by hand until a CLI token exists for a pipeline.

Two things learned on the way:

- The console template bundles SDK 2.2.1, which has no job scheduling helper. `start` falls back to the same API call the newer SDK makes.
- A browser preflight (OPTIONS) does not get through to the function, so the page must send the POST as a simple request: `Content-Type: text/plain` with the JSON as the body. `start` parses the body as JSON whatever the content type.

Checked on Catalyst from a mohtaram.com page: `start` returned 202 and a run reference, the job ran `work` within a second, `work` wrote its progress lines and then failed because `ANTHROPIC_API_KEY` is not set yet, and `status` reported the failed run with its progress lines.

## Deploying with the CLI (untested)

```
npm install -g zcatalyst-cli
catalyst login
git clone https://github.com/fahadsaif-mohtaram/mohtaram-concierge && cd mohtaram-concierge
catalyst project:use 188489000000014058 --org 953338677
catalyst deploy --only functions -ni
```

Then set `ANTHROPIC_API_KEY` on the `work` function.

## Tests

`npm test` runs start → work → status against an in-memory stand-in for Catalyst and for the Claude API. It checks this code's logic; it does not prove the functions run on Catalyst.

## Limits to know

- The functions are public, because clients are anonymous. `start` refuses new runs while five are in progress; a daily cap and the paid-fee check are still to come.
- This version has no live research and no cloth catalogue, and the playbook tells the stylist to say so rather than invent.

## One-file copies for the console

The console editor holds one `index.js` per function. `python3 tools/bundle.py` writes `dist/start.js`, `dist/status.js` and `dist/work.js` with the helper files pasted in. `BUNDLES=1 npm test` runs the same tests against those copies. To update Catalyst, load each `dist` file into the function's editor and save.
