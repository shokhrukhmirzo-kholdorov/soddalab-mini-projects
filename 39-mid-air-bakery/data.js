// Texts, the price and the size of the box
export const TOTAL = 38, PRICE = 12000, SEAT = 6, LENGTH = 70;
// oscillation frequency: a whole number of waves in 38 s, so the loop has no seam
export const FAST = (n) => 2 * Math.PI * n / TOTAL;
export const FLAVOR = ['raspberry', 'pistachio', 'chocolate'];
// each flavor takes its favorite slots first: with 2+2+2 the back row is raspberry, the front row pistachio, the right column chocolate
export const PLACE_ORDER_OF = [[0, 1, 2, 3, 4, 5], [3, 4, 5, 0, 1, 2], [2, 5, 1, 4, 0, 3]];
export const SEATS = [[-1.1, -.54], [0, -.54], [1.1, -.54], [-1.1, .56], [0, .56], [1.1, .56]];
export const BOX = { w: 3.56, d: 2.6, h: .58, lid: .47, depth: .4, r: .5 };
export const COLOR = {
  shell: [0xcb627a, 0xa3ad6c, 0x684538], cream: [0xd9698a, 0x9f9d52, 0x3a1d15],
};
// splits a text into visible characters, so an emoji never falls apart
const separate = new Intl.Segmenter('uz', { granularity: 'grapheme' });
export const marks = (m) => Array.from(separate.segment(m), (x) => x.segment);
export const trim = (m, n) => { let q = ''; for (const b of marks(m)) { if (q.length + b.length > n) break; q += b; } return q.replace(/[\u200d\ud800-\udbff]+$/, ''); };
const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const price = (n, en) => en ? `${count(n)} UZS` : `${count(n)} so‘m`;

export const TEXT = {
  uz: {
    title: 'Havoda pishgan shirinlik', path: ['Qandolatchilik', 'Sovg‘a qutisi'],
    stepTab: ['Shirinliklar', 'Tabrik', 'Tasma'], steps: 'Buyurtma bosqichlari',
    flavor: ['Malina', 'Pista', 'Shokolad'], ingredients: ['malina, bodom uni, krem', 'pista mag‘zi, mayin krem', 'quyuq shokolad, kakao'],
    add: (n) => `${n}: bitta qo‘shish`, fewer: (n) => `${n}: bittasini olib tashlash`, select: (n) => `${n} ta’mini ko‘rish`,
    seat: (i, n) => n ? `${i}-o‘rin: ${n}. Olib tashlash` : `${i}-o‘rin bo‘sh`, seats: 'Qutidagi o‘rinlar',
    busy: (n) => `${n} / 6 o‘rin band`, total: 'Jami', single: 'Bitta shirinlik',
    open: 'Qutini ochish', arrange: 'Qutiga joylash', tie: 'Tasmani bog‘lash', untie: 'Yechib tahrirlash', fresh: 'Yangi quti', backTo: 'Shirinliklarga qaytish',
    greeting: 'Tabrik matni', greetingNote: 'Kartochkaga nima yozamiz?', charsLeft: (n) => `${n} belgi qoldi`,
    ready: 'Sovg‘a qutingiz tayyor', greetingCard: 'Kartochka', noText: 'tabriksiz',
    note: 'Namunaviy ma’lumot. Buyurtma hech qayerga yuborilmaydi.',
    full: 'Quti to‘ldi. Avval bittasini olib tashlang.', head: 'Kamida bitta shirinlik qo‘shing.',
    removed: (n) => `${n} masalliqlarga ajraldi, joy bo‘shadi.`,
    cue: { open: 'Qutiga teging, tasma yechiladi', raspberry: 'Malinaga teging', pistachio: 'Spiralni yon tomonga suring', chocolate: 'Bosib turing, shokolad quyiladi', full: 'Quti to‘ldi, endi joylang', greeting: 'Kartochkaga tabrik yozing', tie: 'Tasmaga teging, u bog‘lanadi', untie: 'Tasmaga tegsangiz, yechiladi' },
    stage: 'Sovg‘a qutisi sahnasi. ', buttons: { open: 'Enter: qutini ochish', raspberry: 'Enter: malinali shirinlik qo‘shish', pistachio: 'Chap va o‘ng tugmalar: spiralni aylantirish', chocolate: 'Bo‘sh joy tugmasini bosib turing: shokolad quyish', full: 'Enter: qutiga joylash', greeting: 'Enter: tasmani bog‘lash', tie: 'Enter: tasmani bog‘lash', untie: 'Enter: tasmani yechish' },
    sample: 'Tug‘ilgan kuningiz muborak! Kuningiz shirin o‘tsin.',
  },
  en: {
    title: 'Baked in Mid-Air', path: ['Patisserie', 'Gift box'],
    stepTab: ['Sweets', 'Message', 'Ribbon'], steps: 'Order steps',
    flavor: ['Raspberry', 'Pistachio', 'Chocolate'], ingredients: ['raspberry, almond flour, cream', 'pistachio, silky cream', 'dark chocolate, cocoa'],
    add: (n) => `${n}: add one`, fewer: (n) => `${n}: remove one`, select: (n) => `Show ${n}`,
    seat: (i, n) => n ? `Slot ${i}: ${n}. Remove` : `Slot ${i} is empty`, seats: 'Slots in the box',
    busy: (n) => `${n} / 6 slots filled`, total: 'Total', single: 'One sweet',
    open: 'Open the box', arrange: 'Place in the box', tie: 'Tie the ribbon', untie: 'Untie and edit', fresh: 'New box', backTo: 'Back to sweets',
    greeting: 'Your message', greetingNote: 'What should the card say?', charsLeft: (n) => `${n} characters left`,
    ready: 'Your gift box is ready', greetingCard: 'Card', noText: 'no message',
    note: 'Sample data. The order is not sent or stored anywhere.',
    full: 'The box is full. Remove one sweet first.', head: 'Add at least one sweet.',
    removed: (n) => `${n} came apart into ingredients, the slot is free.`,
    cue: { open: 'Tap the box to undo the ribbon', raspberry: 'Tap a raspberry', pistachio: 'Drag the spiral sideways', chocolate: 'Press and hold to pour', full: 'The box is full, place them now', greeting: 'Write a message on the card', tie: 'Tap the ribbon to tie it', untie: 'Tap the ribbon to untie it' },
    stage: 'Gift box scene. ', buttons: { open: 'Enter: open the box', raspberry: 'Enter: add a raspberry sweet', pistachio: 'Left and right arrows: spin the spiral', chocolate: 'Hold Space: pour chocolate', full: 'Enter: place in the box', greeting: 'Enter: tie the ribbon', tie: 'Enter: tie the ribbon', untie: 'Enter: untie the ribbon' },
    sample: 'Happy birthday! May your day be as sweet as you are.',
  },
};
