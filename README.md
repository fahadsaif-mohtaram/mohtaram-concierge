# Mohtaram Concierge stylist: backend

The backend for the Mohtaram Concierge stylist, on Zoho Catalyst. Milestone 1 does the reasoning only: a client's style card goes in, looks and the reasoning trace come out. No cloth lookup, prices or renders yet.

## How it works

A web function on Catalyst is stopped after 30 seconds, and one stylist run takes longer. So a run is split in three:

| Function | Type | What it does |
|---|---|---|
| `start` | Advanced I/O (web) | `POST {"profile": {...}}`. Saves the run, queues the job, answers at once with `run_ref`. |
| `work` | Job (up to 15 minutes) | Reads the run, asks Claude with the stylist's playbook, writes progress lines, looks and trace. |
| `status` | Advanced I/O (web) | `GET ?run=<run_ref>`. Returns the progress lines so far and, when done, the looks and trace. |

The page calls `start`, then asks `status` every few seconds. Function URLs end in `/execute`:
`https://mohtaram-concierge-953338677.development.catalystserverless.com/server/start/execute`

The playbook the stylist reasons from is `functions/work/prompt.js`. Change the method there.

## What already exists in Catalyst (created 30 Dec 2026)

- Org `953338677`, project `mohtaram-concierge` (id `188489000000014058`), Development environment.
- Data Store tables `runs` (run_ref, status, client_name, profile, error) and `run_events` (run_ref, kind, step, line, detail). A text column holds 10,000 characters, so looks and trace are stored as separate event rows.
- Job pool `stylist` (Function, 256 MB).

## Settings the functions read

| Name | On | Meaning |
|---|---|---|
| `ANTHROPIC_API_KEY` | `work` | The Claude API key. Enter it in the Catalyst console; never commit it. |
| `CLAUDE_MODEL` | `work` | Optional. Defaults to `claude-sonnet-5-6`. |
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
