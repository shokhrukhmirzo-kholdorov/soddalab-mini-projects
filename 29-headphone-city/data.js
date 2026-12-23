// Order data (sample), the sum and the texts
export const PRICE = 420000, COURIER_FEE = 20000;
// lockers: column c, row r (the screen is at [1,1] in the middle); taken: cannot be chosen
export const LOCKER = [[0, 0, 1], [1, 0, 0], [2, 0, 1], [0, 1, 0], [2, 1, 1], [0, 2, 1], [1, 2, 0], [2, 2, 0], [0, 3, 0], [1, 3, 1], [2, 3, 0]]
  .map(([c, r, taken], i) => ({ n: i + 1, c, r, taken: !!taken }));
export const SAMPLE_LOCKER = 8;

export const fee = (h) => h.deliveryBy === 'courier' ? COURIER_FEE : 0;
export const total = (h) => PRICE + fee(h);
export const price = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
// the order number is computed from the choices: the same choices give the same number
export const orderNumber = (h) => {
  const place = h.deliveryBy === 'pickup' ? LOCKER[h.locker]?.n ?? 0 : 20 + (h.timeSlot ?? 0);
  return `${h.deliveryBy === 'pickup' ? 'P' : 'K'}-${2700 + place * 37 + (h.payment === 'payNow' ? 500 : 0)}`;
};

const UZ = {
  title: 'Quloqchin simidagi shahar', heading: 'Buyurtmani rasmiylashtirish', sampleNote: 'Namunaviy ma’lumot', currency: 'so‘m', station: 'GULBOG‘',
  stepNow: ['Savat', 'Yetkazish', 'Joy', 'To‘lov', 'Tasdiq'], steps: 'Rasmiylashtirish bosqichlari',
  product: 'Simli quloqchin', description: 'To‘q sariq charm, 2 m to‘qima sim', item: '1 dona', basketClosed: 'Savatingizda 1 ta mahsulot bor', basketOpen: 'Savatdagi mahsulot',
  delivery: 'Yetkazish', methodTitle: 'Qanday olasiz?', courier: 'Kuryer', courierNote: 'Uyingiz eshigigacha', pickup: 'Olib ketish', pickupNote: 'Gulbog‘ metro bekati', freeOfCharge: 'Bepul',
  lockerTitle: 'Bo‘sh katakni tanlang', lockerNote: 'Gulbog‘ metro bekati, 2-chiqish', locker: (n) => `${n}-katak`, taken: 'band', vacant: 'bo‘sh', picked: 'sizniki', screen: 'Ekran',
  timeTitle: 'Kuryer qachon kelsin?', timeSlot: ['Bugun, 18:00–20:00', 'Ertaga, 10:00–12:00'], timeNote: ['Eshik fonarlari yoniq bo‘ladi', 'Kunduzi, fonarlar o‘chiq'], house: 'Gulbog‘ ko‘chasi, 12-uy',
  paymentTitle: 'Qachon to‘laysiz?', payLater: 'Olganda to‘lash', payLaterNote: 'Tanga sizda qoladi, joyida to‘laysiz', payNow: 'Hozir to‘lash', payNowNote: 'Namoyish: karta ma’lumoti so‘ralmaydi',
  check: 'Hammasi to‘g‘rimi?', q: { place: 'Olish joyi', address: 'Manzil', locker: 'Katak', timeSlot: 'Vaqt', payment: 'To‘lov', state: 'Holat', orderNumber: 'Buyurtma raqami' },
  notSent: 'Hali yuborilmagan', states: { onTheWay: 'Yo‘lda', pickup: 'Katakda kutmoqda', courier: 'Eshik oldida' },
  ready: 'Buyurtma tasdiqlandi', readyPickup: (n) => `Quti ${n}-katakda kutmoqda`, readyCourier: 'Quti eshigingiz oldida', onWayPickup: (n) => `Quti yo‘lda, ${n}-katakka ketmoqda`, onWayCourier: 'Quti yo‘lda, uyingizga ketmoqda', toPay: 'Olganda to‘lanadi', paid: 'To‘landi (namunaviy)',
  total: 'Jami', unselected: 'tanlanmagan', reminder: 'Namoyish: hech narsa yuborilmaydi va saqlanmaydi',
  cta: { open: 'Savatni ochish', checkout: 'Rasmiylashtirish', continue: 'Davom etish', confirm: 'Buyurtmani tasdiqlash', fresh: 'Yangi buyurtma' },
  hints: { open: 'Savatni bosing', checkout: 'Rasmiylashtirishga o‘ting', deliveryBy: 'Yo‘lni tanlang: kuryer yoki olib ketish', other: 'Boshqa yo‘lni ham sinab ko‘ring', locker: 'Qiya ochiq eshikni bosing', lockerDone: 'Katak ochildi, davom eting', timeSlot: 'Kelish vaqtini tanlang', timeDone: 'Vaqt belgilandi, davom eting', payment: 'To‘lov usulini tanlang', paymentDone: 'Quti o‘ralmoqda, davom eting', confirm: 'Tekshirib, tasdiqlang', ready: 'Quti joyiga yetdi', onTheWay: 'Quti yo‘lga chiqdi' },
};

const EN = {
  title: 'The City on a Headphone Wire', heading: 'Checkout', sampleNote: 'Sample data', currency: 'UZS', station: 'GULBOG‘',
  stepNow: ['Basket', 'Delivery', 'Place', 'Payment', 'Confirm'], steps: 'Checkout steps',
  product: 'Wired headphones', description: 'Orange leather, 2 m braided wire', item: '1 item', basketClosed: 'There is 1 item in your basket', basketOpen: 'In your basket',
  delivery: 'Delivery', methodTitle: 'How will you get it?', courier: 'Courier', courierNote: 'Right to your door', pickup: 'Pickup', pickupNote: 'Gulbog‘ metro station', freeOfCharge: 'Free',
  lockerTitle: 'Choose a free locker', lockerNote: 'Gulbog‘ metro station, exit 2', locker: (n) => `Locker ${n}`, taken: 'taken', vacant: 'free', picked: 'yours', screen: 'Screen',
  timeTitle: 'When should the courier come?', timeSlot: ['Today, 18:00–20:00', 'Tomorrow, 10:00–12:00'], timeNote: ['The door lanterns will be lit', 'Daytime, lanterns off'], house: '12 Gulbog‘ Street',
  paymentTitle: 'When will you pay?', payLater: 'Pay on collection', payLaterNote: 'Keep your coin, pay on the spot', payNow: 'Pay now', payNowNote: 'Demo: no card details are asked for',
  check: 'Is everything right?', q: { place: 'Pickup point', address: 'Address', locker: 'Locker', timeSlot: 'Time', payment: 'Payment', state: 'Status', orderNumber: 'Order number' },
  notSent: 'Not sent yet', states: { onTheWay: 'On its way', pickup: 'Waiting in the locker', courier: 'At the door' },
  ready: 'Order confirmed', readyPickup: (n) => `Your box is waiting in locker ${n}`, readyCourier: 'Your box is at the door', onWayPickup: (n) => `Your box is on its way to locker ${n}`, onWayCourier: 'Your box is on its way to your door', toPay: 'To pay on collection', paid: 'Paid (sample)',
  total: 'Total', unselected: 'not chosen', reminder: 'Demo: nothing is sent or stored',
  cta: { open: 'Open the basket', checkout: 'Check out', continue: 'Continue', confirm: 'Confirm order', fresh: 'New order' },
  hints: { open: 'Tap the basket', checkout: 'Go to checkout', deliveryBy: 'Choose a road: courier or pickup', other: 'Try the other road too', locker: 'Tap a door that is ajar', lockerDone: 'The locker is open, continue', timeSlot: 'Choose a time', timeDone: 'Time is set, continue', payment: 'Choose how to pay', paymentDone: 'The box is being wrapped, continue', confirm: 'Check and confirm', ready: 'The box has arrived', onTheWay: 'The box is on its way' },
};
// the order status comes from one place: both the line under the panel title and the "Status" row
export const stateTextOf = (T, h, arrived) => {
  if (!h.sent) return { sentence: `${T.q.state}: ${T.notSent}`, line: T.notSent };
  const P = h.deliveryBy === 'pickup', n = P ? LOCKER[h.locker].n : '';
  if (!arrived) return { sentence: P ? T.onWayPickup(n) : T.onWayCourier, line: T.states.onTheWay };
  return { sentence: P ? T.readyPickup(n) : T.readyCourier, line: T.states[h.deliveryBy] };
};
export const text = (lang) => lang === 'en' ? EN : UZ;
