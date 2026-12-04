# Marko Petrović: funnel + CRM

- `/` funnel (pitanja jedno po jedno, na kraju ime i prezime, broj, Instagram i dugme "Pošalji prijavu")
- `/crm` CRM (lozinka), vidiš sve prijave, statuse, napomene, SMS status
- Posle prijave: SMS potvrda ide klijentu, a obaveštenje na tvoj broj 063 772 9932 (preko SMS Gateway aplikacije na tvom telefonu)

## Postavljanje na Vercel

1. Uvezi folder kao novi projekat (`vercel` iz foldera, ili GitHub pa Import).
2. Vercel > Storage > Marketplace > **Upstash Redis** > poveži sa projektom (samo dodaje promenljive za bazu, ništa ne podešavaš).
3. Vercel > Settings > Environment Variables:

| Promenljiva | Vrednost |
|---|---|
| `CRM_PASSWORD` | lozinka za /crm (izmisli jaku) |
| `SMSGATE_USER` | korisničko ime iz Android SMS Gateway aplikacije (Cloud server) |
| `SMSGATE_PASS` | lozinka iz iste aplikacije |
| `OWNER_PHONE` | po želji, podrazumevano +381637729932 |

4. Redeploy. Vercel Authentication (Deployment Protection) mora biti isključen da bi klijenti mogli da otvore stranicu.

## SMS Gateway

U aplikaciji Android SMS Gateway uključi **Cloud server** i upiši dobijeni korisnik/lozinku u promenljive iznad. Telefon mora biti uključen i na internetu da bi SMS poruke odlazile.

## Fotografija trenera

Ubaci fotku kao `public/marko.jpg` (kvadratna, bar 400x400). Dok je nema, prikazuje se krug sa inicijalima MP.

## Lokalno testiranje

`SMSGATE_USER=x SMSGATE_PASS=y CRM_PASSWORD=test node dev.js`
