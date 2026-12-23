// Page texts: Uzbek and English
export const TEXT = {
  uz: {
    title: 'Ipakka tikilgan yo‘l', section: 'Sayohat xaritasi', history: 'Tarix', nature: 'Tabiat', filter: 'Xarita filtri', plan: 'Sayohat rejasi', sample: 'Namunaviy reja', stops: 'Manzillar',
    unrollButton: 'Xaritani yozish', book: 'Kitobga buklash', map: 'Xaritaga qaytish', reverse: 'Teskari tortish', restart: 'Boshidan',
    disclaimer: 'Ip manzillar tartibini bildiradi, haqiqiy yo‘l emas.', dayList: 'Kunlar ro‘yxati', noStops: 'Hali manzil tanlanmagan', empty: 'Hali manzil yo‘q. Xaritadan yoki ro‘yxatdan tanlang.', mapLabel: 'O‘zbekistonning ipakka tikilgan xaritasi',
    day: (n) => `${n} kun`, days: (a, b) => a === b ? `${a}-kun` : `${a}–${b}-kun`, total: (n, k) => `${n} manzil, ${k} kun`, km: (k) => `to‘g‘ri chiziqda ${k} km`,
    up: (n) => `${n}: oldinroqqa surish`, down: (n) => `${n}: keyinroqqa surish`, remove: (n) => `${n}: rejadan olib tashlash`, add: (n) => `${n}: rejaga qo‘shish`, dayLabel: (n, k) => `${n}: ${k} kun. Kunlar sonini o‘zgartirish`,
    m: {
      unroll: 'Ipakni bosing: xarita yoziladi', filter: 'Tarix yoki Tabiat filtrini yoqing', first: 'Manzilni bosing: igna o‘sha yerga qadaladi',
      next: 'Ignani keyingi manzilga torting yoki manzilni bosing', reverse: 'Ip uchini birinchi manzilga torting: tartib almashadi', book: 'Xaritaga qaytish uchun sahifani bosing',
    },
    x: {
      mapUnrolled: 'Xarita yozildi', 'f-history': 'Tarixiy shaharlar ko‘tarildi', 'f-nature': 'Tabiat manzillari ko‘tarildi', 'f-none': 'Filtr o‘chirildi', order: 'Tartib almashdi',
      book: 'Reja kitobga buklandi', map: 'Xarita ochildi', foldedAway: 'Xarita taxlandi', '+': (n) => `${n} rejaga qo‘shildi`, '-': (n) => `${n} rejadan olindi`,
    },
  },
  en: {
    title: 'A Road Stitched in Silk', section: 'Travel map', history: 'History', nature: 'Nature', filter: 'Map filter', plan: 'Your itinerary', sample: 'Sample plan', stops: 'Places',
    unrollButton: 'Unroll the map', book: 'Fold into a book', map: 'Back to the map', reverse: 'Reverse order', restart: 'Start over',
    disclaimer: 'The thread shows the order of stops, not a real road.', dayList: 'Day-by-day list', noStops: 'No stops chosen yet', empty: 'No stops yet. Pick one on the map or in the list.', mapLabel: 'Map of Uzbekistan embroidered on silk',
    day: (n) => n === 1 ? '1 day' : `${n} days`, days: (a, b) => a === b ? `Day ${a}` : `Days ${a}–${b}`, total: (n, k) => `${n} ${n === 1 ? 'stop' : 'stops'}, ${k} ${k === 1 ? 'day' : 'days'}`, km: (k) => `${k} km in a straight line`,
    up: (n) => `${n}: move earlier`, down: (n) => `${n}: move later`, remove: (n) => `${n}: remove from the plan`, add: (n) => `${n}: add to the plan`, dayLabel: (n, k) => `${n}: ${k} ${k === 1 ? 'day' : 'days'}. Change the number of days`,
    m: {
      unroll: 'Tap the silk to unroll the map', filter: 'Turn on the History or Nature filter', first: 'Tap a place to pin the needle there',
      next: 'Drag the needle to the next place, or tap it', reverse: 'Drag the thread’s end to the first stop to reverse the order', book: 'Tap the page to return to the map',
    },
    x: {
      mapUnrolled: 'The map is unrolled', 'f-history': 'Historic cities have risen', 'f-nature': 'Nature places have risen', 'f-none': 'Filter is off', order: 'The order has changed',
      book: 'The plan is folded into a book', map: 'The map is open', foldedAway: 'The map is folded away', '+': (n) => `${n} added to the plan`, '-': (n) => `${n} removed from the plan`,
    },
  },
};
