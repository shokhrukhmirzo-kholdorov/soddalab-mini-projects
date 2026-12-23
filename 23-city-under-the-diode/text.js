// All texts of the page in Uzbek and English
export const TEXT = {
  uz: {
    heading: 'Diod ostidagi shahar', subject: 'Elektronika, 7-dars', lesson: 'Diod nega yonadi?',
    chapters: 'Bo‘limlar', bookmarks: 'Xatcho‘plar',
    chapter: [['Plata', 'Stol ustidagi plata va detallar'], ['Ulash', 'Mis yo‘laklar diodga olib boradi'], ['Tekshirish', 'Diodga boshqa ko‘chadan qaraymiz'], ['Natija', 'Haqiqiy diod stolda yonib turibdi']],
    playing: 'Ijro etish', pause: 'Pauza', previous: 'Oldingi bo‘lim', next: 'Keyingi bo‘lim', speed: 'Ijro tezligi', musicOn: 'Musiqani yoqish', musicOff: 'Musiqani o‘chirish', fullscreen: 'To‘liq ekran', fullscreenOff: 'To‘liq ekrandan chiqish',
    time: 'Dars vaqti', ofTotal: (a, b) => `${a}, jami ${b}`, put: 'Xatcho‘p qo‘yish', addShort: 'Xatcho‘p', noteFor: (t) => `${t} uchun eslatma`, example: 'Masalan: LED yondi',
    save: 'Saqlash', cancel: 'Bekor qilish', back: 'Bir soniya orqaga', forward: 'Bir soniya oldinga', erase: (m) => `«${m}» xatcho‘pini o‘chirish`, returnLabel: (t, m) => `${t}, «${m}» xatcho‘piga qaytish`,
    empty: 'Eslatma matnini yozing.', tooMany: 'Ko‘pi bilan 6 ta xatcho‘p sig‘adi. Bittasini o‘chiring.', noMarks: 'Hali xatcho‘p yo‘q. Kerakli soniyada to‘xtating va eslatma yozing.',
    sample: 'Namunaviy dars. Xatcho‘plar shu sahifada turadi, hech qayerga yuborilmaydi.', sampleShort: 'Namunaviy dars',
    say: { added: (t) => `${t} ga xatcho‘p qo‘yildi`, updated: (t) => `${t} xatcho‘pi yangilandi`, mark: (t) => `Dars ${t} vaqtiga qaytdi` },
    LED: 'LED yondi',
    hint: { begin: 'Darsni boshlang: ijro tugmasini bosing', connecting: '«Ulash» bo‘limini tanlang', pause: '01:36 da diod yonadi. O‘sha payt pauza qiling', bookmark: 'Shu soniyaga xatcho‘p qo‘ying', write: 'Eslatma yozib, saqlang', next: 'Endi keyingi bo‘limga o‘ting', ribbon: 'Qizil tasmaga teging: dars o‘sha soniyaga qaytadi', resume: 'Ijroni bossangiz, dars shu soniyadan davom etadi' },
  },
  en: {
    heading: 'The City Under the Diode', subject: 'Electronics, lesson 7', lesson: 'Why does a diode light up?',
    chapters: 'Chapters', bookmarks: 'Bookmarks',
    chapter: [['Board', 'The board and its parts on the desk'], ['Connect', 'Copper traces lead to the diode'], ['Test', 'The diode seen from another street'], ['Result', 'The real diode is lit on the desk']],
    playing: 'Play', pause: 'Pause', previous: 'Previous chapter', next: 'Next chapter', speed: 'Playback speed', musicOn: 'Turn music on', musicOff: 'Turn music off', fullscreen: 'Full screen', fullscreenOff: 'Exit full screen',
    time: 'Lesson time', ofTotal: (a, b) => `${a} of ${b}`, put: 'Add bookmark', addShort: 'Bookmark', noteFor: (t) => `Note for ${t}`, example: 'For example: LED is on',
    save: 'Save', cancel: 'Cancel', back: 'Back one second', forward: 'Forward one second', erase: (m) => `Delete bookmark “${m}”`, returnLabel: (t, m) => `Return to ${t}, “${m}”`,
    empty: 'Write a note first.', tooMany: 'Up to 6 bookmarks fit. Delete one first.', noMarks: 'No bookmarks yet. Pause at the second you need and write a note.',
    sample: 'Sample lesson. Bookmarks stay on this page and are not sent anywhere.', sampleShort: 'Sample lesson',
    say: { added: (t) => `Bookmark added at ${t}`, updated: (t) => `Bookmark at ${t} updated`, mark: (t) => `Lesson returned to ${t}` },
    LED: 'LED is on',
    hint: { begin: 'Start the lesson: press play', connecting: 'Choose the “Connect” chapter', pause: 'The diode lights up at 01:36. Pause right there', bookmark: 'Bookmark this second', write: 'Write a note and save it', next: 'Now go to the next chapter', ribbon: 'Touch the red ribbon: the lesson returns to that second', resume: 'Press play to continue from this second' },
  },
};
