// All texts: Uzbek and English
const M = {
  uz: {
    heading: 'Grafik ustida poyga', question: 'Tezlik grafigi yo‘lning o‘ziga aylansa, ikki haydovchi orasidagi farqni ko‘ra olamizmi?', sample: 'Namunaviy ma’lumot', restart: 'Boshidan', lap: 'Aylana',
    note: 'Yo‘lning balandligi tezlikni bildiradi, trassaning qiyaligi emas.', driver: (n) => `${n} haydovchi`, choosing: 'Tanlash', chosen: 'Yo‘lda', adding: 'Qo‘shish', removal: 'Olib tashlash', awaits: 'Kutmoqda',
    speed: 'Tezlik, km/soat', brake: 'Tormoz, bar', distance: 'Masofa', km: 'km/soat', bar: 'bar', s: 's', gap: 'Farq', timeGap: (n, t) => `Shu nuqtagacha ${n} ${t} s oldinda`, equal: 'Shu nuqtagacha vaqt teng', cursor: 'Masofa kursori', pressure: 'Tormoz bosimi',
    visitorActions: { select: (a) => `${a} ni tanlash`, speed: () => 'Tezlikni ochish', brake: () => 'Tormozni bosish', add: (a, b) => `${b} ni qo‘shish`, measure: () => '700 metrda to‘xtatish', finish: () => 'Finishga o‘tish', more: () => 'Yana bir aylana' },
    hint: { select: 'Qaysi haydovchidan boshlaymiz? Jadvaldan A yoki B ni tanlang.', speed: 'Chiziqning har bir nuqtasi trassadagi masofa. Endi tezlikni oching.', brake: 'Burilish keldi. Tormozni bosing, yo‘l shu joyda pastlaydi.', add: 'Bosimni surib ko‘ring, keyin ikkinchi haydovchini qo‘shing.', measure: 'Kursorni grafikda yoki yo‘lda 700 metrga suring.', finish: 'Istalgan masofani o‘lchang yoki marraga o‘ting.', more: 'Bosimni o‘zgartirsangiz, natija qayta hisoblanadi.' },
    event: { speed: 'Tezlik oshgan joyda yo‘l balandlaydi, sekinlashgan joyda pastlaydi.', brake: 'Tormoz bosildi: burilishda tezlik tushdi, yo‘l ham pastladi.', add: (b) => `${b} uchun parallel yo‘l ochildi. Iplar bir xil masofadagi nuqtalarni bog‘laydi.`, finish: 'Ikkisi bir lahzada startdan chiqqan. Marraga kim birinchi yetadi?' },
    measure: ({ m, fast, dv, front, dt }) => (fast ? `${m} metrda ${fast} ${dv} km/soat tezroq` : `${m} metrda tezlik teng`) + (front ? `${fast && fast !== front ? ', lekin shu yergacha' : '. Shu yergacha'} ${front}\u00a0${dt}\u00a0s oldinda.` : '. Shu yergacha vaqt ham teng.'),
    result: (n) => `Butun aylanada ${n} oldinda`, resultLevel: 'Vaqt teng', changed: (n, p) => `${n} tormozi ${p} bar bilan hisoblandi`, original: 'Namunadagi bosim bilan hisoblandi', graph: 'Tezlik va tormoz grafigi',
  },
  en: {
    heading: 'Racing on the graph', question: 'If the speed graph became the road itself, could we see the gap between two drivers?', sample: 'Sample data', restart: 'Restart', lap: 'Lap',
    note: 'Road height shows speed, not the real slope of the track.', driver: (n) => `Driver ${n}`, choosing: 'Select', chosen: 'On the road', adding: 'Add', removal: 'Remove', awaits: 'Waiting',
    speed: 'Speed, km/h', brake: 'Brake, bar', distance: 'Distance', km: 'km/h', bar: 'bar', s: 's', gap: 'Gap', timeGap: (n, t) => `Up to here ${n} is ${t} s ahead`, equal: 'Level on time up to here', cursor: 'Distance cursor', pressure: 'Brake pressure',
    visitorActions: { select: (a) => `Select ${a}`, speed: () => 'Reveal speed', brake: () => 'Press the brake', add: (a, b) => `Add ${b}`, measure: () => 'Stop at 700 metres', finish: () => 'Go to the finish', more: () => 'One more lap' },
    hint: { select: 'Which driver goes first? Pick A or B from the table.', speed: 'Every point on the line is a distance on the track. Now reveal speed.', brake: 'Here comes the corner. Press the brake and the road drops there.', add: 'Try the pressure slider, then add the second driver.', measure: 'Drag the cursor to 700 metres, on the graph or on the road.', finish: 'Measure any distance, or go to the finish.', more: 'Change the pressure and the result is recalculated.' },
    event: { speed: 'The road climbs where the car speeds up and drops where it slows.', brake: 'Braking: speed falls in the corner, so the road drops too.', add: (b) => `A parallel road opens for ${b}. The threads join points at the same distance.`, finish: 'Both left the start at the same moment. Who reaches the finish first?' },
    measure: ({ m, fast, dv, front, dt }) => (fast ? `At ${m} metres ${fast} is ${dv} km/h faster` : `At ${m} metres speeds are equal`) + (front ? `${fast && fast !== front ? ', but up to here' : '. Up to here'} ${front} is ${dt}\u00a0s ahead.` : '. Level on time up to here.'),
    result: (n) => `${n} is ahead over the full lap`, resultLevel: 'Level on time', changed: (n, p) => `Calculated with ${n} braking at ${p} bar`, original: 'Calculated with the sample pressure', graph: 'Speed and brake graph',
  },
};
export const text = (lang) => M[lang] || M.uz;
export const formatNumber = (x, k, lang) => x.toFixed(k).replace('.', lang === 'en' ? '.' : ',');
