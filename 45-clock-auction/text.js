// Texts of the page: Uzbek and English
export const count = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const UZ = {
  heading: 'Vaqt ichidagi auksion', path1: 'Kolleksiya buyumlari', path2: 'Jonli auksion', lot: 'Eski kamera', description: (b, q) => `Boshlang‘ich narx ${b}, qadam ${q}`,
  money: (n) => `${count(n)}\u00a0so‘m`, current: 'Joriy narx', head: 'Boshlang‘ich narx', finalPrice: 'Yakuniy narx', remaining: 'Qolgan vaqt', sample: 'Namunaviy savdo', demo: 'Namoyish',
  youT: 'Sizning taklifingiz', fewer: 'Narxni 50 000 so‘m kamaytirish', many: 'Narxni 50 000 so‘m oshirish', confirm: 'Taklifni tasdiqlash', sent: 'Taklif qabul qilingan', closed: 'Savdo yopildi',
  history: 'Savdo tarixi', who: 'Qatnashchi', offer: 'Taklif', time: 'Qoldi', you: 'Siz', rival: 'Boshqa qatnashchi', head0: 'Hali taklif yo‘q', winner: 'g‘olib', noBid: 'Berilmadi', seconds: (n) => `${n} s`,
  open: 'Lotni ochish', again: 'Qayta boshlash', note: 'Namunaviy ma’lumot. Boshqa qatnashchini dastur boshqaradi. To‘lov yo‘q, hech narsa yuborilmaydi.',
  view: { lot: 'Umumiy', lens: 'Obyektiv', auction: 'Dastak' }, viewN: 'Ko‘rinish', panel: 'Savdo paneli', stage: 'Soat ichidagi eski kamera, narx dastagi va tangalar',
  h: {
    demo: 'Namoyish ketmoqda. O‘zingiz sinash uchun «Lotni ochish» ni bosing.', opened: (k) => `Dastakni yoki surgichni ${k} ga suring.`, openedV: 'Lot ochiq. Hali hech kim taklif bermadi.',
    wait: 'Taklif hali yuborilmadi. Tasdiqlash tugmasini bosing.', waitV: 'Taklif hali yuborilmadi.', leader: 'Hozir siz yetakchisiz.', outbid: (n, k) => `Boshqa qatnashchi ${n} taklif qildi. Endi kamida ${k}.`, outbidDemo: (n) => `Boshqa qatnashchi ${n} taklif qildi.`,
    low: (k) => `Yuborilmadi: eng kam taklif ${k}.`, high: (k) => `Yuborilmadi: eng yuqori taklif ${k}.`, finished: 'Yuborilmadi: vaqt tugagan.', alreadyLeading: 'Siz allaqachon yetakchisiz. Yangi taklif yuborilmadi.', badStep: 'Yuborilmadi: narx qadamga mos emas.',
    youWin: (n) => `Vaqt tugadi. G‘olib siz: ${n}.`, rivalWins: (n) => `Vaqt tugadi. G‘olib boshqa qatnashchi: ${n}.`, nobodyWins: 'Vaqt tugadi. Taklif bo‘lmadi.',
  },
};
const EN = {
  heading: 'The auction inside a clock', path1: 'Collectibles', path2: 'Live auction', lot: 'Vintage camera', description: (b, q) => `Starting price ${b}, step ${q}`,
  money: (n) => `${count(n)}\u00a0UZS`, current: 'Current price', head: 'Starting price', finalPrice: 'Final price', remaining: 'Time left', sample: 'Sample auction', demo: 'Demo',
  youT: 'Your bid', fewer: 'Lower the price by 50 000 UZS', many: 'Raise the price by 50 000 UZS', confirm: 'Confirm bid', sent: 'Bid accepted', closed: 'Auction closed',
  history: 'Bid history', who: 'Bidder', offer: 'Bid', time: 'Left', you: 'You', rival: 'Other bidder', head0: 'No bids yet', winner: 'winner', noBid: 'None', seconds: (n) => `${n} s`,
  open: 'Open the lot', again: 'Start again', note: 'Sample data. The other bidder is run by the program. No payment, nothing is sent.',
  view: { lot: 'Overview', lens: 'Lens', auction: 'Lever' }, viewN: 'View', panel: 'Auction panel', stage: 'A vintage camera inside a clock, with a price lever and coins',
  h: {
    demo: 'Demo is playing. Press “Open the lot” to try it yourself.', opened: (k) => `Move the lever or the slider to ${k}.`, openedV: 'The lot is open. No bids yet.',
    wait: 'Bid not sent yet. Press the confirm button.', waitV: 'Bid not sent yet.', leader: 'You are in the lead.', outbid: (n, k) => `The other bidder offered ${n}. You now need at least ${k}.`, outbidDemo: (n) => `The other bidder offered ${n}.`,
    low: (k) => `Not sent: the lowest bid is ${k}.`, high: (k) => `Not sent: the highest bid is ${k}.`, finished: 'Not sent: time is up.', alreadyLeading: 'You are already in the lead. No new bid was sent.', badStep: 'Not sent: the price does not match the step.',
    youWin: (n) => `Time is up. You won: ${n}.`, rivalWins: (n) => `Time is up. The other bidder won: ${n}.`, nobodyWins: 'Time is up. There were no bids.',
  },
};
export const texts = (lang) => (lang === 'en' ? EN : UZ);
