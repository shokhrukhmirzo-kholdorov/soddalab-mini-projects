// Departments, crafts and texts. The data is sample data.
import { PAINT as B } from './draw.js';

// colors: behind the relief, the twigs of the relief, the accent; then the petal paint { edge, inside, rim, metal, r }
export const DEPARTMENTS = [
  {
    id: 'wood', uz: 'Yog‘och o‘ymakorligi', en: 'Wood carving', ground: '#4a240d', door: '#5d2f12', relief: B.ivory, tone: B.golden, decoration: B.golden,
    flower: { base: '#7a3f17', dark: '#3a1a07', light: '#c98744', background: '#e2b983', rim: '#f0d5a8', metal: 0, r: .5 },
    craft: [{ id: 'smallBox', uz: 'Qutichalar', en: 'Boxes', single: ['Quticha', 'Box'], cm: 24 }, { id: 'bookStand', uz: 'Lavhlar', en: 'Book stands', single: ['Lavh', 'Book stand'], cm: 38 }],
  },
  {
    id: 'copper', uz: 'Misgarlik', en: 'Coppersmithing', ground: '#0b4048', door: '#0d4d55', relief: B.ivory, tone: B.copper, decoration: B.copper,
    flower: { base: '#a34e22', dark: '#4d1c09', light: '#ff9d63', background: '#e59a6b', rim: '#ffd2ae', metal: .4, r: .3 },
    craft: [{ id: 'ewer', uz: 'Oftobalar', en: 'Ewers', single: ['Oftoba', 'Ewer'], cm: 34 }, { id: 'tray', uz: 'Barkashlar', en: 'Trays', single: ['Barkash', 'Tray'], cm: 46 }],
  },
  {
    id: 'jewellery', uz: 'Zargarlik', en: 'Jewellery', ground: '#0d7683', door: '#0c6f7d', relief: B.ivory, tone: B.silver, decoration: B.silver,
    flower: { base: '#138f9c', dark: '#07525f', light: '#7ce4e0', background: '#dfe6ec', rim: '#ffffff', metal: .35, r: .24 },
    craft: [{ id: 'bracelet', uz: 'Bilaguzuklar', en: 'Bracelets', single: ['Bilaguzuk', 'Bracelet'], cm: 7 }, { id: 'amulet', uz: 'Tumorlar', en: 'Amulets', single: ['Tumor', 'Amulet'], cm: 11 }],
  },
  {
    id: 'pottery', uz: 'Kulolchilik', en: 'Ceramics', ground: '#14228c', door: '#1a2ba6', relief: B.ivory, tone: B.turquoise, decoration: B.ivory,
    flower: { base: '#2138c4', dark: '#0a1478', light: '#7390f8', background: '#f1e8d6', rim: '#fbf5e6', metal: 0, r: .24 },
    craft: [{ id: 'bowl', uz: 'Kosalar', en: 'Bowls', single: ['Kosa', 'Bowl'], cm: 22 }, { id: 'platter', uz: 'Laganlar', en: 'Platters', single: ['Lagan', 'Platter'], cm: 38 }, { id: 'smallJug', uz: 'Ko‘zachalar', en: 'Small jugs', single: ['Ko‘zacha', 'Small jug'], cm: 26 }],
  },
  {
    id: 'embroidery', uz: 'Kashtachilik', en: 'Embroidery', ground: '#8b1424', door: '#97182a', relief: B.ivory, tone: B.turquoise, decoration: B.ivory,
    flower: { base: '#b81e33', dark: '#5e0813', light: '#ff7f86', background: '#f2e6d0', rim: '#fff3dd', metal: 0, r: .62 },
    craft: [{ id: 'skullcap', uz: 'Do‘ppilar', en: 'Skullcaps', single: ['Do‘ppi', 'Skullcap'], cm: 17 }, { id: 'suzani', uz: 'So‘zanalar', en: 'Suzani', single: ['So‘zana', 'Suzani'], cm: 210 }],
  },
  {
    id: 'carpet', uz: 'Gilamdo‘zlik', en: 'Carpets', ground: '#5b1420', door: '#641625', relief: B.ivory, tone: B.cobalt, decoration: B.golden,
    flower: { base: '#8f1d2c', dark: '#3d0710', light: '#e8707a', background: '#1f2f78', rim: '#ecd3a0', metal: 0, r: .8 },
    craft: [{ id: 'carpet', uz: 'Gilamlar', en: 'Carpets', single: ['Gilam', 'Carpet'], cm: 260 }, { id: 'saddlebag', uz: 'Xurjunlar', en: 'Saddlebags', single: ['Xurjun', 'Saddlebag'], cm: 90 }],
  },
  {
    id: 'book', uz: 'Kitobat san’ati', en: 'Book arts', ground: '#101c55', door: '#142465', relief: B.ivory, tone: B.golden, decoration: B.golden,
    flower: { base: '#c28a2b', dark: '#6d430c', light: '#ffe39c', background: '#1b2c80', rim: '#ffe9b4', metal: .4, r: .28 },
    craft: [{ id: 'book', uz: 'Qo‘lyozmalar', en: 'Manuscripts', single: ['Qo‘lyozma', 'Manuscript'], cm: 31 }, { id: 'penCase', uz: 'Qalamdonlar', en: 'Pen cases', single: ['Qalamdon', 'Pen case'], cm: 25 }],
  },
];
export const POTTERY = 3;
export const departmentTop = (id) => DEPARTMENTS.findIndex((b) => b.id === id);

// places in the hall: 3 shelves, 8 on each side
export const LEVELS = 3, PER_SIDE = 8, PLACES = LEVELS * PER_SIDE * 2;
export const PATTERNS = [['Nilufar', 'Lotus'], ['Atirgul', 'Rose'], ['Bodom', 'Almond']];
export const VARIETY = 3;                       // kinds of pattern in one craft
export const patternOf = (i) => (i * 7 + Math.floor(i / 5)) % VARIETY;
export const sizeOf = (i) => 1 + ((i * 37) % 9 - 4) * .018;       // the pieces differ a little in size

export function texts(lang) {
  const en = lang === 'en';
  return en ? {
    heading: 'The museum inside a vase', title: 'Vase Museum', museum: 'Museum', departments: 'Departments', menu: 'Departments menu', where: 'You are here',
    sample: 'Sample data', closing: 'Close menu',
    path: { head: 'Open “Departments” or tap the vase', menu: 'Choose a department: list, arrow keys or the arches', door: 'The door is opening', hall: 'Tap a piece on the shelves', table: 'The piece is on its way to the table', flower: 'Slide, scroll or tap the pattern to open it', goBack: 'Stepping back into the courtyard', petal: 'A petal from your visit is on the pedestal' },
    exhibit: 'Exhibit', ofWord: 'of', previous: 'Previous exhibit', next: 'Next exhibit', toTable: 'Bring to the table', pattern: 'Pattern', size: 'Size', place: 'Shelf', left: 'left', right: 'right', cm: 'cm',
    enlarge: 'Enlarge the pattern', times: '×', backToYard: 'Return to the courtyard', other: 'Choose another', rotateIt: 'Drag to turn the piece', quantity: (n) => `${n} exhibits`,
  } : {
    heading: 'Ko‘za ichidagi muzey', title: 'Ko‘za muzeyi', museum: 'Muzey', departments: 'Bo‘limlar', menu: 'Bo‘limlar menyusi', where: 'Siz shu yerdasiz',
    sample: 'Namunaviy ma’lumot', closing: 'Menyuni yopish',
    path: { head: '«Bo‘limlar»ni oching yoki ko‘zaga teging', menu: 'Bo‘limni tanlang: ro‘yxat, strelkalar yoki peshtoqlar', door: 'Eshik ochilmoqda', hall: 'Tokchadagi eksponatga teging', table: 'Eksponat stolga kelmoqda', flower: 'Naqshni ochish uchun suring yoki unga teging', goBack: 'Hovliga qaytyapmiz', petal: 'Tokchada sayohatdan qolgan gulbarg yotibdi' },
    exhibit: 'Eksponat', ofWord: '/', previous: 'Oldingi eksponat', next: 'Keyingi eksponat', toTable: 'Stolga qo‘yish', pattern: 'Naqshi', size: 'O‘lchami', place: 'Tokcha', left: 'chap', right: 'o‘ng', cm: 'sm',
    enlarge: 'Naqshni kattalashtirish', times: '×', backToYard: 'Hovliga qaytish', other: 'Boshqasini tanlash', rotateIt: 'Aylantirish uchun suring', quantity: (n) => `${n} ta eksponat`,
  };
}
