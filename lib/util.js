// Zajednicke pomocne funkcije (telefon, Instagram, ASCII za SMS)

// Pretvara broj u medjunarodni format. 063 772 9932 -> +381637729932
function normalizePhone(raw) {
  let s = String(raw || '').trim().replace(/[\s().\-/]/g, '');
  if (!s) return null;
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('+')) {
    s = '+' + s.slice(1).replace(/\D/g, '');
  } else {
    s = s.replace(/\D/g, '');
    if (s.startsWith('0')) s = '+381' + s.slice(1); // domaci broj (Srbija)
    else if (s.startsWith('381')) s = '+' + s;
    else return null;
  }
  const digits = s.slice(1);
  if (digits.length < 9 || digits.length > 15) return null;
  return s;
}

// @korisnik, instagram.com/korisnik/ ili korisnik -> korisnik
function normalizeIg(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '');
  s = s.split(/[/?#]/)[0].trim();
  return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s : null;
}

// SMS saljemo bez dijakritika (jedan segment, bez problema sa kodiranjem)
function ascii(s) {
  return String(s || '')
    .replace(/đ/g, 'dj').replace(/Đ/g, 'Dj')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function cleanText(s, max) {
  return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

module.exports = { normalizePhone, normalizeIg, ascii, cleanText };
