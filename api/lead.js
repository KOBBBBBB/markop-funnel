// POST /api/lead  - prijava iz funnela: cuva u CRM, salje potvrdu klijentu i obavestenje vlasniku
const crypto = require('crypto');
const { normalizePhone, normalizeIg, ascii, cleanText } = require('../lib/util');
const store = require('../lib/store');
const { sendSms } = require('../lib/sms');

const OWNER_PHONE = process.env.OWNER_PHONE || '+381637729932';
const TRAINER = process.env.TRAINER_NAME || 'Marko Petrovic';

const GOALS = ['Da smršam', 'Da izgradim mišiće', 'Da oblikujem telo', 'Da budem zdraviji i u boljoj formi'];
const EXPERIENCE = ['Tek počinjem', 'Manje od godinu dana', 'Duže od godinu dana'];
const OBSTACLES = ['Ne znam kako da treniram', 'Ne znam kako da se hranim', 'Nedostaje mi disciplina', 'Nemam dovoljno vremena'];
const READY = ['Da, spreman sam', 'Spreman sam, ali prvo želim više informacija'];
const pick = (v, list) => (list.includes(v) ? v : '');

const ALLOWED_ORIGINS = ['https://kobbbbbb.github.io'];

module.exports = async (req, res) => {
  // GitHub Pages kopija funnela salje prijave ovde (druga domena)
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metoda nije dozvoljena' });
  const b = req.body || {};

  // honeypot: botovi popunjavaju skriveno polje
  if (b.website) return res.status(200).json({ ok: true });

  const firstName = cleanText(b.firstName, 40);
  const lastName = cleanText(b.lastName, 60);
  const phone = normalizePhone(b.phone);
  const ig = normalizeIg(b.ig);
  if (!firstName || !lastName) return res.status(400).json({ ok: false, error: 'Upiši ime i prezime.' });
  if (!phone) return res.status(400).json({ ok: false, error: 'Proveri broj telefona.' });
  if (!ig) return res.status(400).json({ ok: false, error: 'Proveri Instagram korisničko ime.' });

  const lead = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    name: `${firstName} ${lastName}`,
    phone,
    ig,
    answers: {
      goal: pick(b.goal, GOALS),
      experience: pick(b.experience, EXPERIENCE),
      obstacle: pick(b.obstacle, OBSTACLES),
      ready: pick(b.ready, READY),
    },
    status: 'nova',
    note: '',
    sms: { client: null, owner: null },
  };

  // sprecava duplu prijavu istog broja u poslednja 2 minuta
  try {
    const recent = (await store.listLeads()).find(
      (l) => l.phone === phone && Date.now() - Date.parse(l.createdAt) < 120000
    );
    if (recent) return res.status(200).json({ ok: true });
  } catch { /* nastavi */ }

  let saved = true;
  try { await store.saveLead(lead); } catch (e) { saved = false; console.error('store', e.message); }

  const clientMsg =
    `Pozdrav! Tvoja prijava je primljena. ${TRAINER} ce ti se javiti u najkracem roku. Hvala na poverenju!`;
  const ownerMsg =
    `Nova prijava: ${ascii(lead.name)}, ${phone}, IG @${ig}. Cilj: ${ascii(lead.answers.goal) || '-'}.`;

  const [c, o] = await Promise.all([sendSms(phone, clientMsg), sendSms(OWNER_PHONE, ownerMsg)]);
  lead.sms = { client: c.ok ? 'poslato' : c.error, owner: o.ok ? 'poslato' : o.error };
  if (saved) { try { await store.saveLead(lead); } catch { /* nije kritično */ } }

  if (!saved && !o.ok) {
    return res.status(500).json({ ok: false, error: 'Došlo je do greške. Pokušaj ponovo.' });
  }
  return res.status(200).json({ ok: true });
};
