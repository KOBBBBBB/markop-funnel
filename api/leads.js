// CRM API (zasticen lozinkom iz CRM_PASSWORD)
// GET /api/leads            - lista prijava
// PATCH /api/leads          - { id, status?, note? }
// DELETE /api/leads?id=...  - brisanje
const crypto = require('crypto');
const store = require('../lib/store');
const { cleanText } = require('../lib/util');

const STATUSES = ['nova', 'kontaktirana', 'poziv', 'klijent', 'odustala'];

// Lozinka CRM-a: u kodu je samo SHA-256 otisak (lozinka se iz njega ne moze procitati).
// Dodatno vazi i CRM_PASSWORD sa Vercela.
const OWNER_HASH = 'aa8d958d96442df771eadf01c75c9a762b7b7617c5d563351c894be4e84af08b';

function sameHash(a, b) {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
}

// CRM je otvoren: svako ko ima link moze da udje (odluka vlasnika). Za povratak lozinke postavi OPEN_ACCESS na false.
const OPEN_ACCESS = true;

function authorized(req) {
  if (OPEN_ACCESS) return true;
  const given = String(req.headers['x-crm-password'] || '');
  if (!given) return false;
  const digest = crypto.createHash('sha256').update(given).digest();
  if (crypto.timingSafeEqual(digest, Buffer.from(OWNER_HASH, 'hex'))) return true;
  const pass = process.env.CRM_PASSWORD;
  return !!pass && sameHash(given, pass);
}

const ALLOWED_ORIGINS = ['https://kobbbbbb.github.io'];

module.exports = async (req, res) => {
  // CRM stranica sa GitHub Pages kopije poziva ovaj API sa druge domene
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CRM-Password');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!authorized(req)) return res.status(401).json({ ok: false, error: 'Pogrešna lozinka' });
  try {
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, hasDb: store.hasDb, leads: await store.listLeads() });
    }
    if (req.method === 'PATCH') {
      const { id, status, note } = req.body || {};
      const lead = await store.getLead(String(id || ''));
      if (!lead) return res.status(404).json({ ok: false, error: 'Prijava ne postoji' });
      if (status !== undefined) {
        if (!STATUSES.includes(status)) return res.status(400).json({ ok: false, error: 'Nepoznat status' });
        lead.status = status;
      }
      if (note !== undefined) lead.note = cleanText(note, 1000);
      await store.saveLead(lead);
      return res.status(200).json({ ok: true, lead });
    }
    if (req.method === 'DELETE') {
      await store.deleteLead(String(req.query.id || ''));
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ ok: false, error: 'Metoda nije dozvoljena' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Greška na serveru' });
  }
};
