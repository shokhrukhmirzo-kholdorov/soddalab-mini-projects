// All texts in two languages
import { PRICE, price } from './data.js';

const ONE = price(PRICE);
export const TEXT = {
  uz: {
    name: 'Saturnga ikkita chipta', cinema: 'Halqa', theater: 'kinoteatri', path: ['Seans', 'Joy', 'Chipta'], pathTitle: 'Buyurtma bosqichlari',
    film: '«Ufq»', filmTitle: 'Ufq', description: 'Ilmiy fantastika, 2 soat 8 daqiqa, 12+', today: 'Bugungi seanslar', sample: 'Namunaviy ma’lumot',
    hallN: (n) => `${n}-zal`, head: (n) => `${n} joy bo‘sh`, showingAria: (s, n) => `«Ufq», soat ${s.id}, ${s.hall}-zal, ${n} ta joy bo‘sh`,
    screen: 'Ekran', adjacent: 'Yonma-yon', adjacentAria: 'Yonma-yon: eng yaxshi bo‘sh juftni topish', clean: 'Tozalash', toShowings: 'Seanslar', toShowingsAria: 'Boshqa seans tanlash',
    mark: ['Bo‘sh', 'Band', 'Tanlangan'], side: 'Yon sektorlar yopiq', plan: 'Zal sxemasi', openPlan: 'Zal sxemasini ochish', closePlan: 'Zal sxemasini yopish',
    seatAria: (n, h) => `${n[0]} qator, ${n.slice(1)}-joy, ${h}`, state: { head: `bo‘sh, ${ONE} so‘m`, taken: 'band', selected: `tanlangan` },
    currency: 'so‘m', total: 'Jami', unselected: 'Joy tanlanmagan', tally: (n) => `${n} × ${ONE} so‘m`, take: (n) => n ? (n === 1 ? 'Joyni olish' : n === 2 ? 'Ikkisini olish' : `${n} ta joyni olish`) : 'Joy tanlang',
    booking: 'Buyurtmangiz', seats: 'Joylar', confirm: 'Tasdiqlash', change: 'Joyni o‘zgartirish',
    ticket: 'Chipta', hall: 'Zal', time: 'Vaqt', todayS: 'Bugun', price: 'Narx', number: 'Raqam', exemplary: 'Namunaviy chipta', fresh: 'Yangi chipta', reminder: 'Namoyish: to‘lov olinmaydi, hech narsa yuborilmaydi va saqlanmaydi.',
    cue: { showing: 'Seansni bosing', seat: 'Kresloni bosing yoki «Yonma-yon»ni tanlang', takeSeats: 'Tanlangan joylarni oling', confirm: 'Tasdiqlasangiz, ekran ochiladi', fresh: 'Chiptangiz tayyor' },
    message: { taken: (n) => `${n} band, boshqa joyni tanlang`, closed: 'Yon sektor bu seansda yopiq', many: 'Bir buyurtmada ko‘pi bilan 4 ta joy', absent: 'Bu seansda yonma-yon juft qolmagan', found: (a, b) => `${a} va ${b}: markazga eng yaqin bo‘sh juft` },
  },
  en: {
    name: 'Two tickets to Saturn', cinema: 'Halqa', theater: 'cinema', path: ['Showtime', 'Seats', 'Ticket'], pathTitle: 'Booking steps',
    film: '“Horizon”', filmTitle: 'Horizon', description: 'Science fiction, 2 h 8 min, 12+', today: 'Showtimes today', sample: 'Sample data',
    hallN: (n) => `Hall ${n}`, head: (n) => `${n} seats free`, showingAria: (s, n) => `“Horizon” at ${s.id}, hall ${s.hall}, ${n} seats free`,
    screen: 'Screen', adjacent: 'Side by side', adjacentAria: 'Side by side: find the best free pair', clean: 'Clear', toShowings: 'Showtimes', toShowingsAria: 'Choose another showtime',
    mark: ['Free', 'Taken', 'Selected'], side: 'Side sections closed', plan: 'Seating plan', openPlan: 'Open the seating plan', closePlan: 'Close the seating plan',
    seatAria: (n, h) => `Row ${n[0]}, seat ${n.slice(1)}, ${h}`, state: { head: `free, ${ONE} UZS`, taken: 'taken', selected: 'selected' },
    currency: 'UZS', total: 'Total', unselected: 'No seat selected', tally: (n) => `${n} × ${ONE} UZS`, take: (n) => n ? (n === 1 ? 'Take the seat' : n === 2 ? 'Take both seats' : `Take ${n} seats`) : 'Pick a seat',
    booking: 'Your order', seats: 'Seats', confirm: 'Confirm', change: 'Change seats',
    ticket: 'Ticket', hall: 'Hall', time: 'Time', todayS: 'Today', price: 'Price', number: 'Number', exemplary: 'Sample ticket', fresh: 'New ticket', reminder: 'Demo: no payment is taken, nothing is sent or stored.',
    cue: { showing: 'Choose a showtime', seat: 'Tap a seat or press “Side by side”', takeSeats: 'Take the seats you picked', confirm: 'Confirm and the screen opens', fresh: 'Your ticket is ready' },
    message: { taken: (n) => `${n} is taken, pick another seat`, closed: 'The side section is closed for this showing', many: 'Up to 4 seats per order', absent: 'No side-by-side pair is left for this showing', found: (a, b) => `${a} and ${b}: the free pair closest to the centre` },
  },
};
