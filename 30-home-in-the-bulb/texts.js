// All texts: Uzbek and English
const UZ = {
  heading: 'Chiroq ichidagi uy: aqlli uy sozlamalari', panel: 'Aqlli uy sozlamalari', path: 'Aqlli uy', head: 'Sozlamalar', sample: 'Namunaviy ma’lumot', roomsLabel: 'Xonani tanlash', rooms: ['Mehmonxona', 'Yotoqxona', 'Ish xonasi'],
  tab: { light: 'Chiroq', bright: 'Yorug‘lik', climate: 'Harorat', schedule: 'Jadval', preset: 'Rejim' }, tabsLabel: 'Sozlama bo‘limlari',
  lit: (w) => `Yoniq, ${w} W`, off: 'O‘chiq', lightLabel: 'Chiroqni yoqish yoki o‘chirish', brightnessLabel: 'Yorug‘lik, foizda', now: (t) => `Xonada hozir ${t}°`, lowerLabel: 'Haroratni bir daraja tushirish', raise: 'Haroratni bir daraja ko‘tarish',
  scheduleNote: 'Rejim shu vaqtda yonadi', earlier: 'Yarim soat oldinga surish', later: 'Yarim soat keyinga surish', save: 'Rejimni saqlash', saveEvening: 'Kechki rejimni saqlash', saved: 'Saqlandi', presets: 'Rejimlar', wakeUp: 'Uyg‘onish', note: 'Saqlanganlar sahifa yopilguncha turadi', startOver: 'Boshidan',
  title: (h) => h >= 17 || h < 5 ? 'Kechki rejim' : h < 11 ? 'Tonggi rejim' : 'Kunduzgi rejim', ring: 'Vaqt halqasi',
  item: (n) => `${n} ta`, hint: { entry: 'Shisha ichiga kiramiz', room: 'Lampochkadagi xonani tanlang', light: 'Chiroqni yoqing yoki lampochkaga bosing', bright: 'Yorug‘likni 35 foizga suring', climate: 'Haroratni 22 darajaga tushiring', watchAir: 'Haroratni o‘zgartiring: havo oqimini kuzating', saveOther: 'Rejimni saqlang', schedule: 'Oltin halqani 20:00 ga burang', save: 'Kechki rejimni saqlang', preset: 'Saqlangan rejimni bosing: ikki xona birga o‘zgaradi', finish: 'Sozlamalarni sinab ko‘ring: ikki xona birga o‘zgaradi' }, presetLabel: (n, v) => `${n}, soat ${v}: qo‘llash`,
};
const EN = {
  heading: 'The home inside the lamp: smart home settings', panel: 'Smart home settings', path: 'Smart home', head: 'Settings', sample: 'Sample data', roomsLabel: 'Choose a room', rooms: ['Living room', 'Bedroom', 'Study'],
  tab: { light: 'Light', bright: 'Brightness', climate: 'Climate', schedule: 'Schedule', preset: 'Scenes' }, tabsLabel: 'Setting groups',
  lit: (w) => `On, ${w} W`, off: 'Off', lightLabel: 'Turn the light on or off', brightnessLabel: 'Brightness in percent', now: (t) => `Room is now ${t}°`, lowerLabel: 'Lower the temperature by one degree', raise: 'Raise the temperature by one degree',
  scheduleNote: 'Scene starts at this time', earlier: 'Half an hour earlier', later: 'Half an hour later', save: 'Save scene', saveEvening: 'Save evening scene', saved: 'Saved', presets: 'Scenes', wakeUp: 'Wake up', note: 'Kept only until this page is closed', startOver: 'Start over',
  title: (h) => h >= 17 || h < 5 ? 'Evening scene' : h < 11 ? 'Morning scene' : 'Daytime scene', ring: 'Time ring',
  item: (n) => `${n} saved`, hint: { entry: 'Moving in through the glass', room: 'Choose the room inside the bulb', light: 'Turn on the light or tap the bulb', bright: 'Slide the brightness to 35 percent', climate: 'Lower the temperature to 22 degrees', watchAir: 'Change the temperature and watch the air move', saveOther: 'Save the scene', schedule: 'Turn the golden ring to 20:00', save: 'Save the evening scene', preset: 'Tap the saved scene: both rooms change together', finish: 'Try any setting: both rooms change together' }, presetLabel: (n, v) => `${n} at ${v}: apply`,
};
export const texts = (lang) => lang === 'en' ? EN : UZ;
export const hourText = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 2) * 30 % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
