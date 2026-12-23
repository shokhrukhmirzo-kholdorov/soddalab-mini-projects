// The order: choices, sample prices and texts. Every number is computed here.
export const LIMITS = { min: 80, max: 130, usual: 100 };
export const CATALOG = {
  cloth: {
    navy: { uz: ['To‘q ko‘k', 'sarja jun'], en: ['Navy', 'wool twill'], price: 480000 },
    grey: { uz: ['Kulrang', 'yo‘l-yo‘l jun'], en: ['Grey', 'pinstripe wool'], price: 440000 },
    tweed: { uz: ['Jigarrang', 'archa tvid'], en: ['Brown', 'herringbone tweed'], price: 520000 },
    green: { uz: ['To‘q yashil', 'katak jun'], en: ['Green', 'checked wool'], price: 500000 },
  },
  cut: {   // price: sewing; w waist, l length (in scene units, 1 = 25 cm); metres: extra cloth
    slim: { uz: ['Tor', 'bel yig‘iq, 74\u00a0sm'], en: ['Slim', 'nipped waist, 74\u00a0cm'], price: 1150000, w: -.075, l: -.08, metres: -.05, cm: 74 },
    classic: { uz: ['Klassik', 'to‘g‘ri qomat, 76\u00a0sm'], en: ['Classic', 'balanced, 76\u00a0cm'], price: 1050000, w: 0, l: 0, metres: 0, cm: 76 },
    relaxed: { uz: ['Erkin', 'keng bel, 80\u00a0sm'], en: ['Relaxed', 'roomy waist, 80\u00a0cm'], price: 1100000, w: .11, l: .16, metres: .15, cm: 80 },
  },
  lapel: {
    notch: { uz: ['Kertikli', 'kundalik'], en: ['Notch', 'everyday'], price: 90000 },
    peak: { uz: ['Uchli', 'tantanali'], en: ['Peak', 'formal'], price: 140000 },
    shawl: { uz: ['Shol', 'kechki'], en: ['Shawl', 'evening'], price: 160000 },
  },
  buttons: {   // price: one button
    horn: { uz: ['Shox', 'jigarrang'], en: ['Horn', 'brown'], price: 12000 },
    pearl: { uz: ['Sadaf', 'oq, tovlanuvchi'], en: ['Pearl', 'white, iridescent'], price: 18000 },
    brass: { uz: ['Jez', 'tilla rang'], en: ['Brass', 'golden'], price: 15000 },
    black: { uz: ['Qora', 'yaltiroq'], en: ['Black', 'polished'], price: 8000 },
  },
};
export const BUTTON_QUANTITY = 8, POCKET_SQUARE = 60000;
export const metres = (chest, cut) => Math.round((1.8 + (chest - 100) * .012 + (cut ? CATALOG.cut[cut].metres : 0)) * 20) / 20;
export const sizeNumber = (chest) => Math.round(chest / 4) * 2;
// t: { chest, cloth, cut, lapel, button }, null when not chosen
export function tally(t) {
  const K = CATALOG, m = metres(t.chest || LIMITS.usual, t.cut),
    r = {
      metres: m, cloth: t.cloth ? Math.round(K.cloth[t.cloth].price * m) : 0, cut: t.cut ? K.cut[t.cut].price : 0,
      lapel: t.lapel ? K.lapel[t.lapel].price : 0, pocketSquare: t.lapel ? POCKET_SQUARE : 0, buttons: t.buttons ? K.buttons[t.buttons].price * BUTTON_QUANTITY : 0
    };
  r.total = r.cloth + r.cut + r.lapel + r.pocketSquare + r.buttons;
  return r;
}
// chest size field: { amount } or { error }
export function check(text, lang) {
  const s = String(text).trim().replace(',', '.'), en = lang === 'en', { min, max } = LIMITS;
  if (!s) return { error: en ? 'Enter the chest measurement in centimetres.' : 'Ko‘krak aylanasini santimetrda yozing.' };
  if (!/^\d+(\.\d+)?$/.test(s)) return { error: en ? 'Digits only, for example 100.' : 'Faqat raqam yozing, masalan 100.' };
  const n = Math.round(+s);
  if (n < min) return {
    error: en
      ? `${n} cm is too small. We sew from ${min} to ${max} cm.`
      : `${n} sm juda kichik. ${min} dan ${max} sm gacha tikamiz.`
  };
  if (n > max) return {
    error: en
      ? `${n} cm is too large. We sew from ${min} to ${max} cm.`
      : `${n} sm juda katta. ${min} dan ${max} sm gacha tikamiz.`
  };
  return { amount: n };
}
const UZ = {
  heading: 'Qaldirg‘ochlar atelyesi', tagline: 'Bosqichli buyurtma', phases: ['O‘lcham', 'Mato', 'Bichim', 'Yoqa', 'Tugma', 'Xulosa'], stepNumber: 'bosqich', path: 'Buyurtma bosqichlari', panel: 'Buyurtma varaqasi',
  question: [
    'Ko‘krak aylanangiz qancha?', 'Qaysi matodan tikamiz?', 'Kostyum qanday tursin?', 'Yoqa qanday buklansin?', 'Qaysi tugmani qadaymiz?',
    'Kostyumingiz tayyor'
  ],
  remark: [
    'Tasmani ko‘krakning eng keng joyidan o‘tkazing.', 'Tanlagan matongiz qaldirg‘ochlarga aylanadi.', 'Bel va uzunlik shu yerda hal bo‘ladi.',
    'Almashtirsangiz, qushlar faqat yoqani qayta buklaydi.', 'Oldida 2 ta, yenglarida 6 ta tugma.',
    'Yelkadagi qushni bosing: o‘lchov va yakuniy narx ochiladi.'
  ],
  cm: 'sm', currency: 'so‘m', chest: 'Ko‘krak aylanasi', example: '100', fewer: 'Bir santimetr kamaytirish', more: 'Bir santimetr oshirish', slider: 'Ko‘krak aylanasi surgichi', match: (r, m) => `${r}-razmer. Mato: ${m} m.`, limits: `${LIMITS.min} dan ${LIMITS.max} sm gacha tikamiz.`,
  confirm: 'O‘lchamni tasdiqlash', after: [
    '', '', '', 'Tugma tanlashga o‘tish', 'Tayyor kostyumni ko‘rish', ''
  ], goBack: 'Davom etish', toSummary: 'Xulosaga qaytish', perMetre: 'so‘m/m', item: 'so‘m/dona', sewing: 'tikish bilan', forLapel: 'so‘m', total: 'Jami', soFar: 'Hozircha', sample: 'Namunaviy narxlar', note: 'Namoyish: buyurtma hech qayerga yuborilmaydi va saqlanmaydi.',
  chart: 'Buyurtma xulosasi', line: {
    chest: 'O‘lcham', cloth: 'Mato', cut: 'Bichim', lapel: 'Yoqa', buttons: 'Tugma', pocketSquare: 'Ro‘molcha'
  }, rom: 'oq, cho‘ntakda', itemCount: 'dona', newOrder: 'Yangi buyurtma', open: 'Buyurtmani ochish', bird: 'Yelkadagi qush: buyurtma xulosasini ochish', service: 'tikish',
  hint: {
    size: 'O‘lchamni yozing yoki surgichni suring', cloth: 'Mato tanlang: g‘altakdagi ip o‘sha rangga kiradi',
    cut: 'Bichim tanlang: qushlar qo‘nishni kutyapti', lapel: 'Yoqa turini tanlang', lapel2: 'Boshqa yoqani ham sinab ko‘ring',
    buttons: 'Tugmani tanlang', buttons2: 'Boshqa tugmani ham sinab ko‘ring', bird: 'Yelkadagi qushni bosing',
    newOrder: 'Istalgan bosqichni bosib o‘zgartiring', film: 'Buyurtmani o‘zingiz bering: varaqani bosing',
    shown: 'Kostyumni aylantirish uchun suring'
  },
};
const EN = {
  heading: 'Swallows’ Atelier', tagline: 'Made to measure', phases: ['Size', 'Cloth', 'Cut', 'Lapel', 'Buttons', 'Summary'], stepNumber: 'step', path: 'Order steps', panel: 'Order docket',
  question: [
    'What is your chest size?', 'Which cloth shall we use?', 'How should it fit?', 'How should the lapel fold?', 'Which buttons shall we sew?',
    'Your suit is ready'
  ],
  remark: [
    'Run the tape around the fullest part of the chest.', 'The cloth you pick turns into swallows.', 'This sets the waist and the length.',
    'Change it and the birds refold only the lapel.', 'Two at the front, six on the cuffs.',
    'Click the bird on the shoulder to open the measurements and final price.'
  ],
  cm: 'cm', currency: 'UZS', chest: 'Chest', example: '100', fewer: 'One centimetre less', more: 'One centimetre more', slider: 'Chest slider', match: (r, m) => `Size ${r}. Cloth: ${m} m.`, limits: `We sew from ${LIMITS.min} to ${LIMITS.max} cm.`,
  confirm: 'Confirm size', after: ['', '', '', 'Go to buttons', 'See the finished suit', ''], goBack: 'Continue', toSummary: 'Back to summary', perMetre: 'UZS/m', item: 'UZS each', sewing: 'sewing included', forLapel: 'UZS', total: 'Total', soFar: 'So far', sample: 'Sample prices', note: 'Demo: the order is not sent or stored anywhere.',
  chart: 'Order summary', line: {
    chest: 'Size', cloth: 'Cloth', cut: 'Cut', lapel: 'Lapel', buttons: 'Buttons', pocketSquare: 'Pocket square'
  }, rom: 'white, in the pocket', itemCount: 'pcs', newOrder: 'New order', open: 'Open the order', bird: 'Bird on the shoulder: open the order summary', service: 'sewing',
  hint: {
    size: 'Type the size or drag the slider', cloth: 'Pick a cloth: the thread on the spool takes its colour',
    cut: 'Pick a cut: the birds are waiting to land', lapel: 'Pick a lapel', lapel2: 'Try another lapel too', buttons: 'Pick a button',
    buttons2: 'Try another button too', bird: 'Click the bird on the shoulder', newOrder: 'Click any step to change it',
    film: 'Place your own order: click the docket', shown: 'Drag to turn the suit'
  },
};
export const texts = (lang) => lang === 'en' ? EN : UZ;
export const formatNumber = (n, lang) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '\u00a0');
export const formatMetres = (m, lang) => lang === 'en' ? m.toFixed(2) : m.toFixed(2).replace('.', ',');
