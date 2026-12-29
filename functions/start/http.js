'use strict';
// Small HTTP helpers shared by the web functions (each function is deployed on its own, so this file is copied into each).

// Origins allowed to call the functions from a browser. Add more with the ALLOWED_ORIGINS
// environment variable (comma separated). Do not also switch on Catalyst's Authorized Domains
// for these functions: the two together send the header twice and browsers refuse it.
function allowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return ['https://mohtaram.com', 'https://www.mohtaram.com'].concat(extra);
}

// Returns true when the request was a preflight and has been answered.
function cors(req, res) {
  const origin = req.headers.origin || '';
  if (allowedOrigins().includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return true;
  }
  return false;
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    if (req.body && typeof req.body === 'string') {
      try { return resolve(JSON.parse(req.body)); } catch (e) { return resolve({}); }
    }
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 20000) { req.destroy(); resolve({}); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

module.exports = { cors, sendJson, getBody };
