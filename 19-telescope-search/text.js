// Texts of the interface
const UZ = {
  heading: 'Teleskop ichida qidiruv', brand: 'Osmon atlasi', objectCount: (n) => `${n} ta jism`, toLang: 'English', langName: 'Inglizcha sahifaga o‘tish',
  searchBar: 'Osmon jismlarini qidirish', place: 'Jism nomini yozing', opening: 'Qidiruvni ochish', clearing: 'Matnni tozalash', suggestions: 'Qidiruv takliflari',
  found: (n) => `${n} ta jism topildi`, noMatch: (m) => `«${m}» bo‘yicha hech narsa topilmadi.`, tryIt: 'Ro‘yxatda bor:',
  flying: 'Uchish', distance: { saturn: 'Halqagacha masofa', planet: 'Sirtigacha masofa', star: 'Yulduz sirtigacha', far: 'Markazigacha' },
  near: 'Yaqinlashtirish', far: 'Uzoqlashtirish', bringToDesk: 'Natijani stolga olish', toSearch: 'Qidiruvga qaytish', observing: 'Kuzatuv',
  ring: 'Teleskop halqasini teskari burash', source: 'Qiymatlar yaxlitlangan, ko‘rinish kompyuterda chizilgan.',
  km: 'km', m: 'm', ly: 'yorug‘lik yili', million: 'mln', billion: 'mlrd', thousand: 'ming',
  phases: ['silliq halqa', 'yupqa halqachalar', 'zarralar to‘dasi', 'alohida muz bo‘laklari'],
  hints: {
    focus: ['«/» tugmasini bosing yoki maydonni tanlang', 'Qidiruv maydoniga teging'],
    write: ['Ikki harf yozing, masalan «Sa»', 'Ikki harf yozing, masalan «Sa»'],
    select: ['↓ tugmasi bilan tanlang', 'Bir teging: tanlaysiz. Yana teging: uchasiz'],
    enter: ['Parvoz uchun Enter ni bosing', 'Uchish uchun tanlangan jismga yana teging'],
    near: ['Surgichni suring yoki g‘ildirakni aylantiring', 'Surgichni suring yoki ikki barmoq bilan yaqinlashtiring'],
    desk: ['Yaqinroq boring yoki natijani stolga oling', 'Yaqinroq boring yoki natijani stolga oling'],
    turnBack: ['Qaytish uchun jez halqani soat miliga teskari sudrang', 'Qaytish uchun jez halqani soat miliga teskari sudrang'],
    noMatch: ['Boshqa nom yozib ko‘ring', 'Boshqa nom yozib ko‘ring'], flight: ['Portal ochildi', 'Portal ochildi'],
  },
};
const EN = {
  heading: 'Search inside a telescope', brand: 'Sky Atlas', objectCount: (n) => `${n} objects`, toLang: 'O‘zbekcha', langName: 'Switch to the Uzbek page',
  searchBar: 'Search objects in the sky', place: 'Type an object name', opening: 'Open search', clearing: 'Clear text', suggestions: 'Search suggestions',
  found: (n) => `${n} ${n === 1 ? 'object' : 'objects'} found`, noMatch: (m) => `Nothing matches “${m}”.`, tryIt: 'In the atlas:',
  flying: 'Fly', distance: { saturn: 'Distance to the rings', planet: 'Distance to the surface', star: 'Distance to the star', far: 'To the centre' },
  near: 'Move closer', far: 'Move away', bringToDesk: 'Bring the result to the desk', toSearch: 'Back to search', observing: 'Observing',
  ring: 'Turn the telescope ring back', source: 'Values are rounded; the view is computer drawn.',
  km: 'km', m: 'm', ly: 'light-years', million: 'million', billion: 'billion', thousand: 'thousand',
  phases: ['smooth ring', 'fine ringlets', 'swarm of particles', 'separate blocks of ice'],
  hints: {
    focus: ['Press “/” or select the field', 'Tap the search field'],
    write: ['Type two letters, for example “Sa”', 'Type two letters, for example “Sa”'],
    select: ['Choose with the ↓ key', 'Tap once to choose, tap again to fly'],
    enter: ['Press Enter to fly there', 'Tap the chosen object again to fly there'],
    near: ['Move the slider or turn the wheel', 'Move the slider or pinch to zoom'],
    desk: ['Go closer, or bring the result to the desk', 'Go closer, or bring the result to the desk'],
    turnBack: ['Drag the brass ring counter-clockwise to go back', 'Drag the brass ring counter-clockwise to go back'],
    noMatch: ['Try another name', 'Try another name'], flight: ['The portal is open', 'The portal is open'],
  },
};
export const texts = (lang) => (lang === 'en' ? EN : UZ);

// Number format: 1 234,5 in Uzbek, 1,234.5 in English
export function formatNumber(x, lang) {
  const fraction = x < 10 && Math.abs(x - Math.round(x)) > .04 ? 1 : 0, y = x >= 1000 ? Math.round(x / 10 ** (Math.floor(Math.log10(x)) - 2)) * 10 ** (Math.floor(Math.log10(x)) - 2) : x;
  const [b, k] = y.toFixed(fraction).split('.'), g = b.replace(/\B(?=(\d{3})+$)/g, lang === 'en' ? ',' : ' ');
  return k ? g + (lang === 'en' ? '.' : ',') + k : g;
}
