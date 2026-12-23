// Parts, prices, texts and the link. The total price is only computed here.
export const EN = new URLSearchParams(location.search).get('lang') !== 'uz';
const T = (uz, en) => (EN ? en : uz);

export const BASE = 850000;   // movement and steel case
export const PART = {
  casing: {
    name: T('Korpus', 'Case'),
    kind: [
      { id: 'steel', name: T('Po‘lat', 'Steel'), price: 0, color: 0xb9c0ca, r: .2, hand: 0xdfe5ee, mark: 'linear-gradient(135deg,#f3f6fa,#7d8794 55%,#d5dbe3)' },
      { id: 'gold', name: T('Oltin', 'Gold'), price: 200000, color: 0xf4bb68, r: .20, hand: 0xffcf86, mark: 'linear-gradient(135deg,#ffe9b0,#b87a1f 55%,#f3c566)' },
      { id: 'pink', name: T('Pushti oltin', 'Rose gold'), price: 230000, color: 0xe38a6a, r: .2, hand: 0xf5a583, mark: 'linear-gradient(135deg,#ffd9c8,#a4573c 55%,#eba48a)' },
      { id: 'titanium', name: T('Qora titan', 'Black titanium'), price: 140000, color: 0x656d7a, r: .34, hand: 0xdfe5ee, mark: 'linear-gradient(135deg,#6d7684,#14171c 55%,#454c58)' },
    ],
  },
  dial: {
    name: T('Siferblat', 'Dial'),
    kind: [
      { id: 'emerald', name: T('Zumrad', 'Emerald'), price: 180000, mark: 'radial-gradient(circle at 35% 30%,#3fae7c,#0b4a33 60%,#04251a)' },
      { id: 'lapis', name: T('Lojuvard', 'Lapis'), price: 160000, mark: 'radial-gradient(circle at 35% 30%,#5f86f0,#16307e 60%,#081440)' },
      { id: 'motherOfPearl', name: T('Sadaf', 'Pearl'), price: 130000, mark: 'radial-gradient(circle at 35% 30%,#fff8ee,#cfd6d8 60%,#8fa3ad)' },
      { id: 'night', name: T('Tungi osmon', 'Night sky'), price: 90000, mark: 'radial-gradient(circle at 35% 30%,#3b4660,#0b0f1c 60%,#020308)' },
    ],
  },
  strap: {
    name: T('Tasma', 'Strap'),
    kind: [
      { id: 'brown', name: T('Jigarrang charm', 'Brown leather'), price: 120000, mark: 'linear-gradient(135deg,#8d4a30,#4a2115)' },
      { id: 'black', name: T('Qora charm', 'Black leather'), price: 120000, mark: 'linear-gradient(135deg,#4a4a50,#111114)' },
      { id: 'cloth', name: T('Ko‘k mato', 'Blue canvas'), price: 60000, mark: 'repeating-linear-gradient(45deg,#33527f 0 3px,#223a60 3px 6px)' },
      { id: 'narrow', name: T('Metall to‘r', 'Metal mesh'), price: 190000, mark: 'repeating-linear-gradient(45deg,#c9ced6 0 2px,#7c8591 2px 4px)' },
    ],
  },
};
export const KEY = Object.keys(PART);
export const DEMO = { casing: 'gold', dial: 'emerald', strap: 'brown' };
export const indexOf = (k, id) => PART[k].kind.findIndex((x) => x.id === id);
export const find = (k, id) => PART[k].kind[indexOf(k, id)];
export const total = (t) => KEY.reduce((s, k) => s + (t[k] ? find(k, t[k]).price : 0), BASE);
export const pulse = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0' + T('so‘m', 'UZS');

// one link holds the whole model: every part and its choice after the # sign
export const link = (t) => location.href.split('#')[0] + '#' + KEY.map((k) => `${k}=${t[k]}`).join('&');
export function fromLink(h = location.hash) {
  const p = new URLSearchParams(h.replace(/^#/, '')), t = {};
  for (const k of KEY) { const id = p.get(k); if (indexOf(k, id) < 0) return null; t[k] = id; }
  return t;
}

export const M = {
  title: T('Bilakdagi koinot: soat konfiguratori', 'A universe on your wrist: watch configurator'),
  name: T('Bilakdagi koinot', 'A universe on your wrist'),
  path: T('Soatlar / O‘z soatingizni yig‘ing', 'Watches / Build your own'),
  stage: T('Soatning 3D ko‘rinishi. Sudrab burang yoki strelka tugmalaridan foydalaning.', '3D view of the watch. Drag to turn it, or use the arrow keys.'),
  panel: T('Soat tanlovi', 'Watch options'),
  sample: T('Namunaviy ma’lumot', 'Sample data'),
  base: T('Mexanizm va po‘lat korpus', 'Movement and steel case'),
  total: T('Jami', 'Total'),
  unselected: T('tanlanmagan', 'not chosen'),
  included: T('narxga kirgan', 'included'),
  breakdown: T('Narx tarkibi', 'Price breakdown'),
  mechanism: T('Mexanizmni yig‘ish', 'Assemble the movement'),
  pulling: T('Tasmani tortish', 'Pull the strap'),
  real: T('Qurilmangiz vaqti', 'Your device time'),
  demoTime: T('Namoyish vaqti', 'Demo time'),
  duplicate: T('Havolani nusxalash', 'Copy link'),
  copied: T('Nusxa olindi', 'Link copied'),
  byHand: T('Havola belgilandi, o‘zingiz nusxa oling', 'Link selected, copy it yourself'),
  link: T('Saqlangan model havolasi', 'Link to your saved model'),
  startOver: T('Boshidan', 'Start over'),
  next: T('Keyingi bosqich', 'Next step'),
  stepWord: T('Bosqich', 'Step'),
};
// every step: start, heading, note, main button, hint
export const PHASE = [
  { t: 0, name: T('Korpusni oching', 'Open the case'), note: T('Metall halqaning ichida galaktika aylanadi.', 'A galaxy turns inside the metal ring.'), mainButton: T('Korpusni ochish', 'Open the case'), cue: T('Soatni bosing, korpus ochiladi', 'Tap the watch to open its case') },
  { t: 4.4, name: T('Mexanizmni suring', 'Move the mechanism'), note: T('Har bir orbita o‘z tishli g‘ildiragini joyiga olib boradi.', 'Each orbit carries its gear into place.'), mainButton: T('O‘zi yig‘ilsin', 'Assemble it for me'), cue: T('Sayyoralarni o‘ngga suring', 'Drag the planets to the right') },
  { t: 9.2, name: T('Oltinni tanlang', 'Choose gold'), note: T('Quyoshdan erigan metall oqib, soat chetini o‘raydi.', 'Molten metal flows from the sun and wraps the case.'), mainButton: T('Oltinni tanlash', 'Choose gold'), cue: T('Metallni tanlang yoki quyoshni bosing', 'Choose a metal or tap the sun') },
  { t: 14.8, name: T('Zumradni tanlang', 'Choose emerald'), note: T('Sayyora yupqa siferblatga aylanadi.', 'A planet becomes a thin dial.'), mainButton: T('Zumradni tanlash', 'Choose emerald'), cue: T('Siferblatni tanlang yoki sayyorani bosing', 'Choose a dial or tap the planet') },
  { t: 21.2, name: T('Tasmani torting', 'Pull the strap'), note: T('Ikki tasma havoda aylanib, ilgaklarga tutashadi.', 'Two straps spiral in and meet the lugs.'), mainButton: T('O‘zi taqilsin', 'Attach it for me'), cue: T('Tasmani pastga yoki o‘ngga torting', 'Pull the strap down or to the right') },
  { t: 28.2, name: T('Vaqtni ishga tushiring', 'Start the time'), note: T('Oycha soat mili atrofida aylanadi.', 'A small moon circles the hands.'), mainButton: T('Vaqtni ishga tushirish', 'Start the time'), cue: T('Soat boshchasini bosing', 'Tap the crown') },
];
export const READY = { name: T('Modelni saqlang', 'Save your model'), cue: T('Soatni sudrab burang', 'Drag to turn the watch') };
