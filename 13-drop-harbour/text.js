// Texts of the panel: Uzbek and English
export const TEXT = {
  uz: {
    port: 'Tomchi port', section: 'Dispetcherlik', sample: 'Namunaviy ma’lumot', shipped: 'Jo‘natilgan konteynerlar',
    berths: 'Prichallar', berthDescription: 'Yuk ro‘yxatini ochish uchun kemani tanlang',
    berth: (n) => `${n}-prichal`, container: (n) => `${n} konteyner`, crate: (n) => `${n} quti`, kg: 'kg', each: (n) => `har biri ${n} kg`,
    list: 'yuk ro‘yxati', total: 'Jami', weight: 'Umumiy vazn', contentsView: 'Tarkibini ko‘rish',
    backPr: 'Prichallarga qaytish', backRo: 'Yuk ro‘yxatiga qaytish', track: 'Kuzatish', gone: 'Jo‘natildi',
    onTheWay: 'Kuzatuv yoqilgan', stepNames: ['Mashinaga ortildi', 'Suv yo‘lida', 'Darvoza oldida', 'Darvozadan o‘tdi'],
    open: 'Darvozani ochish', next: 'Keyingi yukni tanlash',
    left: 'Tomchini chapga aylantirish', right: 'Tomchini o‘ngga aylantirish',
    stage: 'Suv tomchisi ichidagi port. Chap va o‘ng o‘q tugmalari bilan aylantiring.',
    hint: {
      spin: 'Tomchini sudrab aylantiring, so‘ng prichalni tanlang', cargo: 'Ro‘yxatdan konteyner tanlang', crane: 'Kran yukni ko‘taryapti',
      contents: 'Tarkibini ko‘rish uchun konteynerni bosing', layer: 'Qatorni bosing: o‘sha qutilar oldinga chiqadi',
      road: 'Mashina suv yo‘lidan darvozaga ketyapti', gate: 'Suv pardasini ochish uchun darvozani bosing', over: 'Yuk stolga quruq chiqdi',
    },
    message: (id, n) => `${id} darvozadan o‘tdi. Jo‘natilgan konteynerlar: ${n}`,
  },
  en: {
    port: 'Drop Port', section: 'Dispatch', sample: 'Sample data', shipped: 'Containers shipped',
    berths: 'Berths', berthDescription: 'Pick a ship to open its cargo list',
    berth: (n) => `Berth ${n}`, container: (n) => `${n} containers`, crate: (n) => `${n} crates`, kg: 'kg', each: (n) => `${n} kg each`,
    list: 'cargo list', total: 'Total', weight: 'Total weight', contentsView: 'View contents',
    backPr: 'Back to berths', backRo: 'Back to the cargo list', track: 'Track', gone: 'Shipped',
    onTheWay: 'Tracking is on', stepNames: ['Loaded on the truck', 'On the water road', 'At the gate', 'Through the gate'],
    open: 'Open the gate', next: 'Choose the next cargo',
    left: 'Turn the drop left', right: 'Turn the drop right',
    stage: 'A port inside a water drop. Turn it with the left and right arrow keys.',
    hint: {
      spin: 'Drag the drop to turn it, then pick a berth', cargo: 'Pick a container from the list', crane: 'The crane is lifting your cargo',
      contents: 'Tap the container to see what is inside', layer: 'Tap a row to bring those crates forward',
      road: 'The truck is on the water road to the gate', gate: 'Tap the gate to open the film of water', over: 'The cargo reached the table dry',
    },
    message: (id, n) => `${id} passed the gate. Containers shipped: ${n}`,
  },
};
export const count = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
export const weightText = (M, n) => `${count(n)} ${M.kg}`;
