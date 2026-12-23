// Texts of the page. A function where a time is shown
export const TEXT = {
  uz: {
    page: 'Uch shahar sig‘gan soat', nameOf: 'Uch shahar soati', lang: 'EN', langHeading: 'Switch to English', panel: 'Uchrashuv rejalashtirgichi',
    day: 'Uchrashuv kuni', add: '+ Shahar', addHeading: 'Yana shahar qo‘shish', filled: 'Ro‘yxat to‘ldi',
    time: 'Toshkent vaqti bilan', absent: 'Vaqt tanlanmagan', slider: 'Uchrashuv boshlanishi, Toshkent vaqti',
    row: { tashkent: 'Toshkentni belgilash', tokyo: 'Tokioni qo‘shish', dubai: 'Dubayni qo‘shish' }, cue: { tashkent: 'Toshkent', tokyo: '+ Tokio', dubai: '+ Dubay' },
    remove: (n) => `${n}ni olib tashlash`, base: 'asosiy', nextDay: 'ertaga', dayBefore: 'kecha',
    fit: 'mos', early: 'ish boshlanmagan', late: 'ish vaqti tugagan', tooShort: 'bir soat sig‘maydi', dayOff: 'dam olish kuni',
    all: (n) => (n > 1 ? `${n} shaharga ham mos` : 'Ish vaqtiga mos'), partly: (n, k) => `${n} shahardan ${k} tasiga mos`, none: 'Hech biriga mos emas',
    rule: 'Uchrashuv 1 soat. Ish vaqti har shaharda 09:00–18:00.',
    shared: (a, b) => `Umumiy ish vaqti ${a}–${b}`, start: (a, b) => (a === b ? `Uchrashuv faqat ${a} da boshlansa sig‘adi.` : `Uchrashuvni ${a} dan ${b} gacha boshlash mumkin.`),
    sharedNone: 'Umumiy ish vaqti yo‘q', noneHint: (k) => (k ? `Bir shaharni olib tashlang yoki ${k} kunini tanlang.` : 'Bir shaharni olib tashlang.'), dayOffHint: 'Tanlangan kun dam olish kuni. Ish kunini tanlang.',
    button: { mark: 'Toshkentni belgilash', isOpen: 'Umumiy vaqtni ochish', approval: (t) => `${t} ni tasdiqlash`, mismatch: (t) => `Baribir ${t} ni tasdiqlash`, save: 'Taqvim faylini olish', fresh: 'Yangi uchrashuv' },
    reminder: 'Fayl shu qurilmada tayyorlanadi, hech narsa yuborilmaydi.', loaded: (n) => `${n} yuklandi.`,
    hint: {
      mark: 'Toshkentni belgilang, uchrashuv 15:00 ga qo‘yiladi', tokyo: 'Tokioni qo‘shing', dubai: 'Dubayni qo‘shing', isOpen: 'Umumiy vaqtni oching',
      time: (t) => `Soat halqasini suring va ${t} ni tanlang`, timeNone: 'Umumiy vaqt yo‘q: shaharni yoki kunni almashtiring', approval: (t) => `${t} ni tasdiqlang yoki halqani yana suring`, mismatch: (t, y) => (y ? `${t} hammaga mos emas, ${y} mos` : `${t} hammaga mos emas`), save: 'Oltin konvertni bosing', fresh: 'Fayl tayyor, taqvimingizda oching',
      move: 'Soat halqasini suring', film: 'Boshlash uchun Toshkentni belgilang',
    },
    say: (t, s) => `${t}. ${s}`,
  },
  en: {
    page: 'The clock that holds three cities', nameOf: 'Three-city clock', lang: 'UZ', langHeading: 'O‘zbekchaga o‘tish', panel: 'Meeting planner',
    day: 'Meeting date', add: '+ City', addHeading: 'Add another city', filled: 'List is full',
    time: 'Tashkent time', absent: 'No time chosen', slider: 'Meeting start, Tashkent time',
    row: { tashkent: 'Mark Tashkent', tokyo: 'Add Tokyo', dubai: 'Add Dubai' }, cue: { tashkent: 'Tashkent', tokyo: '+ Tokyo', dubai: '+ Dubai' },
    remove: (n) => `Remove ${n}`, base: 'home city', nextDay: 'next day', dayBefore: 'day before',
    fit: 'works', early: 'before work hours', late: 'after work hours', tooShort: 'one hour does not fit', dayOff: 'weekend',
    all: (n) => (n > 1 ? `Works for all ${n} cities` : 'Within work hours'), partly: (n, k) => `Works for ${k} of ${n} cities`, none: 'Works for no city',
    rule: 'The meeting lasts 1 hour. Work hours are 09:00–18:00 in every city.',
    shared: (a, b) => `Shared work hours ${a}–${b}`, start: (a, b) => (a === b ? `The meeting only fits if it starts at ${a}.` : `The meeting can start from ${a} to ${b}.`),
    sharedNone: 'No shared work hours', noneHint: (k) => (k ? `Remove a city or choose ${k}.` : 'Remove a city.'), dayOffHint: 'The chosen date is a weekend. Choose a workday.',
    button: { mark: 'Mark Tashkent', isOpen: 'Show shared hours', approval: (t) => `Confirm ${t}`, mismatch: (t) => `Confirm ${t} anyway`, save: 'Get the calendar file', fresh: 'New meeting' },
    reminder: 'The file is made on this device. Nothing is sent.', loaded: (n) => `${n} downloaded.`,
    hint: {
      mark: 'Mark Tashkent to set the meeting at 15:00', tokyo: 'Add Tokyo', dubai: 'Add Dubai', isOpen: 'Show the shared hours',
      time: (t) => `Turn the clock ring and choose ${t}`, timeNone: 'No shared time: change a city or the date', approval: (t) => `Confirm ${t} or keep turning the ring`, mismatch: (t, y) => (y ? `${t} does not suit everyone, ${y} does` : `${t} does not suit everyone`), save: 'Tap the golden envelope', fresh: 'The file is ready to open in your calendar',
      move: 'Turn the clock ring', film: 'Mark Tashkent to start',
    },
    say: (t, s) => `${t}. ${s}`,
  },
};
const MONTHS = { uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
export const writeDate = (s, lang) => {
  const [y, m, d] = s.split('-').map(Number);
  return lang === 'en' ? `${d} ${MONTHS.en[m - 1]} ${y}` : `${d}-${MONTHS.uz[m - 1]}, ${y}`;
};
