// All texts: Uzbek and English
export const TEXT = {
  uz: {
    heading: 'Qumdan yasalgan qo‘shiq', player: 'Audio pleyer', albums: 'Albomni tanlang', sample: 'Namunaviy albom, kuy shu sahifada sintez qilinadi',
    album: { desert: ['Sahro', 'Qumdan yasalgan qo‘shiq'], valley: ['Vodiy', 'Soy bo‘yida kechqurun'], night: ['Tun', 'Yulduzli karvon'] },
    playback: 'Ijro', pause: 'Pauza', time: 'Qo‘shiqdagi joy', sound: 'Ovoz balandligi', aNote: 'boshi', bNote: 'oxiri', setA: 'A ni shu joyga belgilash', setB: 'B ni shu joyga belgilash', pointA: 'A nuqta', pointB: 'B nuqta',
    looped: 'Takrorlash', openRing: 'Halqani ochish', clearMarks: 'Belgilarni olib tashlash', ready: (f) => `Kuy tayyorlanmoqda: ${f}%`,
    hints: { film: 'Namoyish. Tinglash uchun ijroni bosing', begin: 'Albomni tanlang va ijroni bosing', a: 'Parcha boshlanadigan joyda A ni bosing', b: 'B ni parcha oxiriga qo‘ying', looped: 'Takrorlashni bosing: egat halqaga bukiladi', openRing: 'Halqani oching: qo‘shiq B dan keyin davom etadi', end: 'Qo‘shiq davom etmoqda. A va B ni surib, yangi parcha tanlang', pause: 'Pauza. Davom ettirish uchun ijroni bosing' },
    aFirst: 'Avval A ni belgilang: B parchaning oxiri', bothFirst: 'Avval A va B ni belgilang', bTooEarly: (a, t) => `B nuqta A dan keyin turishi kerak. A ${a} da, siz ${t} ni tanladingiz`, aTooLate: (b, t) => `A nuqta B dan oldin turishi kerak. B ${b} da, siz ${t} ni tanladingiz`, error: 'Kuyni tayyorlab bo‘lmadi. Ijroni yana bir marta bosing', ended: 'Qo‘shiq tugadi',
    shortcuts: 'Bo‘sh joy: ijro   A, B: belgi   L: takror   ← →: 5 soniya',
  },
  en: {
    heading: 'A Song Made of Sand', player: 'Audio player', albums: 'Choose an album', sample: 'Sample album, the music is synthesised on this page',
    album: { desert: ['Desert', 'A Song Made of Sand'], valley: ['Valley', 'Evening by the Stream'], night: ['Night', 'Starlit Caravan'] },
    playback: 'Play', pause: 'Pause', time: 'Position in the song', sound: 'Volume', aNote: 'start', bNote: 'end', setA: 'Set A here', setB: 'Set B here', pointA: 'Point A', pointB: 'Point B',
    looped: 'Loop', openRing: 'Open the loop', clearMarks: 'Remove the marks', ready: (f) => `Preparing the music: ${f}%`,
    hints: { film: 'Demo. Press play to listen', begin: 'Choose an album and press play', a: 'Press A where the passage begins', b: 'Put B at the end of the passage', looped: 'Press Loop: the groove bends into a ring', openRing: 'Open the loop: the song goes on past B', end: 'The song goes on. Drag A and B to pick a new passage', pause: 'Paused. Press play to continue' },
    aFirst: 'Set A first: B is the end of the passage', bothFirst: 'Set A and B first', bTooEarly: (a, t) => `Point B must come after A. A is at ${a}, you chose ${t}`, aTooLate: (b, t) => `Point A must come before B. B is at ${b}, you chose ${t}`, error: 'The music could not be prepared. Press play again', ended: 'The song has ended',
    shortcuts: 'Space: play   A, B: marks   L: loop   ← →: 5 seconds',
  },
};
export const timeText = (t, tenths = false) => { t = Math.max(0, tenths ? Math.round(t * 10) / 10 : Math.floor(t + 1e-6)); const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + (tenths ? s.toFixed(1).padStart(4, '0') : String(Math.floor(s)).padStart(2, '0')); };
