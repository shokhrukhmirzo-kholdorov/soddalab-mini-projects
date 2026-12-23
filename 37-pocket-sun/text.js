// Texts: Uzbek and English
const UZ = {
  title: 'Cho‘ntakdagi Quyosh: tom uchun quyosh hisobi', name: 'Cho‘ntakdagi Quyosh', under: 'Tom uchun quyosh hisobi', sample: 'Namunaviy ma’lumot',
  panel: 'Panellar', panelNote: 'Har biri 500 Vt, tomga 16 tagacha', fewer: 'Bitta panelni olish', many: 'Bitta panel qo‘shish', item: (n) => `${n} ta panel`, plusFour: '+4', plusFourA: 'To‘rtta panel qo‘shish', filled: 'Tom to‘ldi',
  clock: 'Ekvivalent quyosh soati', hoursB: 'soat', hoursA: 'Kunlik ekvivalent quyosh soati', result: 'Kunlik baho', kwh: 'kVt·soat', kw: 'kVt', perDay: 'kuniga',
  form: 'nominal quvvat × quyosh soati × samaradorlik', gap: (f) => (f === '0' ? '8 panel bilan bir xil' : `8 panelga nisbatan ${f} kVt·soat`),
  opening: 'Uyni ochish', close: 'Uyni yopish', sun: 'Quyosh balandligi', now: 'Hozirgi quvvat', approx: 'taxminiy', apart: ', kunlik bahoga kirmaydi', shadow: (s) => `Daraxt soyasi: panellarning ${s}%`, shadowOff: 'Panellarda daraxt soyasi yo‘q', hasSet: 'Quyosh botgan', behindRoof: 'Quyosh tom ortida', noon: 'Tush', dusk: 'Botirish', dragA: 'Quyoshning yoydagi o‘rni', stage: 'Mitti sayyora: uy, daraxt va quyosh panellari. Quyoshni sudrash mumkin.', head: 'Boshidan',
  inv: 'Inverter', house: 'Uy',
  M: { film: 'Quyoshni ushlab, yoy bo‘ylab torting', sun: 'Quyoshni yoy bo‘ylab torting, soya siljiydi', panel: 'Tomga yana to‘rtta panel qo‘shing', noon: 'Quyoshni eng baland nuqtaga olib chiqing', house: 'Energiya yo‘lini ko‘rish uchun uyni oching', sundown: 'Endi quyoshni ufqqa botiring', end: 'Natija tayyor. Panel va soatni o‘zgartirib ko‘ring' },
};
const EN = {
  title: 'Pocket Sun: rooftop solar estimate', name: 'Pocket Sun', under: 'Rooftop solar estimate', sample: 'Sample data',
  panel: 'Panels', panelNote: '500 W each, up to 16 on this roof', fewer: 'Remove one panel', many: 'Add one panel', item: (n) => `${n} panels`, plusFour: '+4', plusFourA: 'Add four panels', filled: 'Roof is full',
  clock: 'Equivalent sun hours', hoursB: 'h', hoursA: 'Equivalent sun hours per day', result: 'Daily estimate', kwh: 'kWh', kw: 'kW', perDay: 'per day',
  form: 'nominal power × sun hours × efficiency', gap: (f) => (f === '0' ? 'Same as 8 panels' : `${f} kWh compared with 8 panels`),
  opening: 'Open the house', close: 'Close the house', sun: 'Sun height', now: 'Power right now', approx: 'approximate', apart: ', not in the daily total', shadow: (s) => `Tree shade: ${s}% of the panels`, shadowOff: 'No tree shade on the panels', hasSet: 'The sun has set', behindRoof: 'The sun is behind the roof', noon: 'Noon', dusk: 'Sunset', dragA: 'Position of the sun on its arc', stage: 'Tiny planet with a house, a tree and solar panels. The sun can be dragged.', head: 'Start over',
  inv: 'Inverter', house: 'Home',
  M: { film: 'Grab the sun and drag it along the arc', sun: 'Drag the sun along its arc and watch the shade move', panel: 'Add four more panels to the roof', noon: 'Bring the sun to its highest point', house: 'Open the house to see the energy path', sundown: 'Now let the sun set', end: 'Your estimate is ready. Try other panels and hours' },
};
export const text = (lang) => (lang === 'en' ? EN : UZ);
export const numberText = (lang) => (x, badge = false) => { const s = String(Math.abs(Math.round(x * 100) / 100)).replace('.', lang === 'en' ? '.' : ','); return x < 0 ? '−' + s : badge && x > 0 ? '+' + s : s; };
