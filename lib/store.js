// Skladiste prijava.
// Produkcija: Upstash Redis (Vercel Marketplace -> Upstash Redis), REST promenljive.
// Lokalno / bez baze: fajl u /tmp (samo za testiranje).
const fs = require('fs');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = process.env.LEADS_FILE || '/tmp/markop-leads.json';
const KEY = 'markop:leads';

const hasDb = Boolean(URL_ && TOKEN);

async function cmd(args) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

function readFile() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; }
}
function writeFile(o) { fs.writeFileSync(FILE, JSON.stringify(o)); }

async function listLeads() {
  let leads;
  if (hasDb) {
    const flat = (await cmd(['HGETALL', KEY])) || [];
    leads = [];
    for (let i = 1; i < flat.length; i += 2) {
      try { leads.push(JSON.parse(flat[i])); } catch { /* preskoci */ }
    }
  } else {
    leads = Object.values(readFile());
  }
  return leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function getLead(id) {
  if (hasDb) {
    const v = await cmd(['HGET', KEY, id]);
    return v ? JSON.parse(v) : null;
  }
  return readFile()[id] || null;
}

async function saveLead(lead) {
  if (hasDb) { await cmd(['HSET', KEY, lead.id, JSON.stringify(lead)]); return; }
  const o = readFile(); o[lead.id] = lead; writeFile(o);
}

async function deleteLead(id) {
  if (hasDb) { await cmd(['HDEL', KEY, id]); return; }
  const o = readFile(); delete o[id]; writeFile(o);
}

module.exports = { hasDb, listLeads, getLead, saveLead, deleteLead };
