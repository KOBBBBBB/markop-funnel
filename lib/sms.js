// Slanje SMS-a preko Android SMS Gateway aplikacije na Jovanovom telefonu (063 772 9932).
// Poruke odlaze sa SIM kartice tog telefona, pa klijent vidi tvoj broj.
// Cloud server: https://api.sms-gate.app  (korisnik i lozinka iz aplikacije)
const SMS_URL = process.env.SMSGATE_URL || 'https://api.sms-gate.app/3rdparty/v1/message';
const USER = process.env.SMSGATE_USER;
const PASS = process.env.SMSGATE_PASS;

async function sendSms(phone, message) {
  if (!USER || !PASS) return { ok: false, error: 'SMS gateway nije podesen' };
  try {
    const r = await fetch(SMS_URL, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, phoneNumbers: [phone] }),
    });
    if (!r.ok) return { ok: false, error: `HTTP ${r.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

module.exports = { sendSms };
