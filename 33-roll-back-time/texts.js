import { FIELD } from './size.js';
export const TEXT = {
  uz: {
    title: 'Vaqtni gilamdek o‘rang: ta’mirdan oldin va keyin', name: 'Mansarda ta’miri', note: `Namunaviy ma’lumot, ${FIELD} m²`,
    before: 'Avval', today: 'Bugun', slider: 'Taqqoslash surgichi: eski xonani o‘rash', value: (k) => `${k}% yangi`, valueAria: (k) => `Xonaning ${k} foizi yangi holatda`,
    floor: 'Pol', floorQ: ['beton', 'beton va eman', 'eman taxta'], bright: 'Yorug‘lik', brightQ: (n) => n ? `deraza va ${n} ta chiroq` : 'faqat deraza', items: 'Jihozlar', itemsQ: (n) => n ? `${n} ta` : 'yo‘q',
    past: 'O‘tmishga qarang', time: 'Yorug‘likni tekshirish', day: 'Kunduzi', evening: 'Oqshom', panel: 'Taqqoslash', stage: 'Xona ko‘rinishi. Eski qatlamni chapga yoki o‘ngga sudrang', handle: 'Eski qatlam cheti',
    tips: { edge: 'O‘ng chetidan ushlab, eski xonani chapga torting', pull: 'Torting: beton tagida yog‘och pol tayyor', half: 'Istalgan joyda to‘xtating yoki orqaga qaytaring', drag: 'Yana suring: jihozlar birin-ketin ko‘tariladi', today: '«O‘tmishga qarang» tugmasini bosib turing', porthole: 'Qo‘yib yubormay suring: tuynuk ham siljiydi' },
  },
  en: {
    title: 'Roll back time like a rug: before and after', name: 'Attic renovation', note: `Sample data, ${FIELD} m²`,
    before: 'Before', today: 'Today', slider: 'Comparison slider: roll up the old room', value: (k) => `${k}% new`, valueAria: (k) => `${k} percent of the room is renovated`,
    floor: 'Floor', floorQ: ['concrete', 'concrete and oak', 'oak planks'], bright: 'Light', brightQ: (n) => n ? `window and ${n} lamp${n > 1 ? 's' : ''}` : 'window only', items: 'Furniture', itemsQ: (n) => n ? `${n} item${n > 1 ? 's' : ''}` : 'none',
    past: 'Look into the past', time: 'Check the light', day: 'Daytime', evening: 'Evening', panel: 'Comparison', stage: 'Room view. Drag the old layer left or right', handle: 'Edge of the old layer',
    tips: { edge: 'Grab the right edge and pull the old room to the left', pull: 'Keep pulling: a wooden floor is ready underneath', half: 'Stop anywhere, or pull it back', drag: 'Go on: the furniture stands up piece by piece', today: 'Press and hold “Look into the past”', porthole: 'Keep holding and drag: the porthole moves too' },
  },
};
