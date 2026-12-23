// Page texts: Uzbek and English
const count = (n) => ['1-', '2-', '3-', '4-', '5-', '6-', '7-', '8-'][n];
export const TEXT = {
  uz: {
    title: 'Qog‘ozdan o‘sgan daraxt', section: 'Sertifikat reyestri', heading: 'Hujjatni tekshirish', mockup: 'Bu o‘quv maketi', stageLabel: 'Marmar stol ustidagi sertifikat varag‘i. Naqshni bosing.',
    code: 'Sertifikat kodi', formatHint: 'Qolip: AAAA-000', codeLabel: 'Sertifikat kodi: 4 ta harf, chiziqcha, 3 ta raqam', format: 'Kod shakli', registry: 'Reyestrdagi yozuv',
    sh: { empty: 'Kod kutilmoqda', half: (n) => `${n}/8 belgi`, error: 'Xato bor', ok: 'To‘g‘ri' },
    re: { unchecked: 'Tekshirilmagan', search: (n, j) => `${n}/${j} ko‘rildi`, present: 'Topildi', notFound: 'Topilmadi' },
    error: (x) => `${count(x.i)}belgi: «${x.b}» ${{ letter: 'harfi', digit: 'raqami', cyrillic: 'kirill harfi', mark: 'belgisi' }[x.variety]}. Bu yerda ${{ letter: 'lotin harfi', digit: 'raqam', hyphen: 'chiziqcha' }[x.needed]} bo‘lishi kerak.`,
    fix: (x) => `${x.variety === 'cyrillic' ? '' : x.b} → ${x.suggestion}`, fixLabel: (x) => `${x.b} ni ${x.variety === 'cyrillic' ? 'lotincha ' : ''}${x.suggestion} ga almashtirish`, pasteFailed: 'Joylashtirilgan matnda 8 belgili kod topilmadi. Satr o‘zgarmadi.',
    message: { empty: 'Namuna kodini kiriting: 4 ta harf, chiziqcha, 3 ta raqam.', half: 'Kod hali to‘liq emas.', ok: 'Shakli to‘g‘ri. Yozuv borligini bilish uchun «Tekshirish»ni bosing.', search: 'Kod namuna reyestridagi yozuvlar bilan solishtirilmoqda.', found: (k) => `${k} ga mos yozuv topildi.`, absent: (k, n) => `${k} shakli to‘g‘ri, lekin namuna reyestridagi ${n} ta yozuv orasida yo‘q.`, fresh: 'Keyingi kodni kiriting.' },
    button: { closed: 'Namunani ochish', typing: 'Tekshirish', searching: 'Izlanmoqda…', found: 'Mos yozuvni ochish', absent: 'Kodni o‘zgartirish', opened: 'Yangi kod', fresh: 'Tekshirish' },
    record: 'Mos yozuv', holder: 'Egasi', course: 'Yo‘nalish', hours: 'Hajmi', hoursText: (n) => `${n} soat`, date: 'Berilgan', sample: 'Namunaviy ma’lumot', codes: 'Namuna kodlar',
    source: 'Natija namuna reyestridan olinadi.', note: 'Kod hech qayerga yuborilmaydi va saqlanmaydi.',
    m: { closed: 'Varaqdagi naqshni bosing', typing: 'Kodni yozing', error: 'Qizil belgini almashtiring', ok: '«Tekshirish»ni bosing', searching: 'Ildizlar yozuvni izlayapti', found: 'Mos yozuvni oching', absent: 'Mos yozuv yo‘q: daraxt o‘smaydi', opened: '«Yangi kod»ni bosing', fresh: 'Bo‘sh varaqni bosing yoki kod yozing' },
    dateText: (s) => s.split('-').reverse().join('.'), quoted: (s) => `«${s}»`,
  },
  en: {
    title: 'The tree that grew from paper', section: 'Certificate registry', heading: 'Verify a document', mockup: 'This is a study mock-up', stageLabel: 'A certificate sheet on a marble table. Press the pattern.',
    code: 'Certificate code', formatHint: 'Format: AAAA-000', codeLabel: 'Certificate code: 4 letters, a hyphen, 3 digits', format: 'Code format', registry: 'Registry record',
    sh: { empty: 'Waiting for a code', half: (n) => `${n}/8 characters`, error: 'Has an error', ok: 'Correct' },
    re: { unchecked: 'Not checked', search: (n, j) => `${n}/${j} compared`, present: 'Found', notFound: 'Not found' },
    error: (x) => `Character ${x.i + 1}: “${x.b}” is a ${{ letter: 'letter', digit: 'digit', cyrillic: 'Cyrillic letter', mark: 'symbol' }[x.variety]}. This place needs a ${{ letter: 'Latin letter', digit: 'digit', hyphen: 'hyphen' }[x.needed]}.`,
    fix: (x) => `${x.variety === 'cyrillic' ? '' : x.b} → ${x.suggestion}`, fixLabel: (x) => `Replace ${x.b} with ${x.variety === 'cyrillic' ? 'Latin ' : ''}${x.suggestion}`, pasteFailed: 'No 8-character code was found in the pasted text. The line was not changed.',
    message: { empty: 'Enter a sample code: 4 letters, a hyphen, 3 digits.', half: 'The code is not complete yet.', ok: 'The format is correct. Press “Verify” to see if a record exists.', search: 'Comparing the code with the records in the sample registry.', found: (k) => `A record matching ${k} was found.`, absent: (k, n) => `${k} has a correct format, but it is not among the ${n} records in the sample registry.`, fresh: 'Enter the next code.' },
    button: { closed: 'Open the sample', typing: 'Verify', searching: 'Searching…', found: 'Open the matching record', absent: 'Change the code', opened: 'New code', fresh: 'Verify' },
    record: 'Matching record', holder: 'Holder', course: 'Course', hours: 'Length', hoursText: (n) => `${n} hours`, date: 'Issued', sample: 'Sample data', codes: 'Sample codes',
    source: 'Results come from a sample registry.', note: 'The code is never sent or stored.',
    m: { closed: 'Press the pattern on the sheet', typing: 'Type the code', error: 'Replace the red character', ok: 'Press “Verify”', searching: 'The roots are looking for a record', found: 'Open the matching record', absent: 'No match: the tree will not grow', opened: 'Press “New code”', fresh: 'Press the blank sheet or type a code' },
    dateText: (s) => new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), quoted: (s) => `“${s}”`,
  },
};
