// Page texts
const UZ = {
  title: 'Tepaga tushgan quti', hall: 'Muallaq ombor', part: 'Yuklarni joylash', sample: 'Namunaviy ma’lumot',
  free: 'bo‘sh', taken: 'band', closed: 'yopiq', load: 'Sariq quti', kg: '12,4 kg', map: 'Kataklar', log: 'Jurnal', face: 'yuzi',
  low: 'tortish shu tomonda', turnLeft: 'Omborni chapga chorak aylantirish', turnRight: 'Omborni o‘ngga chorak aylantirish', turn: 'Burish', cube: 'Kubga yig‘ish', opening: 'Omborni ochish',
  gravity: (y) => `Tortish: ${y}`, gravityAria: (y, top) => `Tortish ${y} yuziga qaragan, u hozir ${top ? 'shiftda' : 'polda'}`, atTop: 'shiftda', onFloor: 'polda',
  pickUp: 'Qutini olish', putBack: 'Joyiga qaytarish', undone: 'Bekor qilish', undoneB: 'bekor qilindi', logEmpty: 'Hali ko‘chirish yo‘q. Birinchi ko‘chirish shu yerga yoziladi.',
  old: 'Eski manzil', fresh: 'Yangi manzil', now: 'Hozirgi manzil', none: 'Bu quti hali ko‘chirilmagan', noneB: 'Oxirgi ko‘chirish bekor qilingan', card: 'Ko‘chirish tarixi', closing: 'Yopish', mapNote: 'Bo‘sh katakni bosing, quti o‘sha yoqqa boradi.',
  h: { shelf: 'Tokchada', air: 'Havoda, eski joyi saqlanmoqda', fall: 'Tushmoqda', placed: 'Joylandi' },
  k: { yellow: 'sariq quti', taken: 'band', closed: 'yopiq', free: 'bo‘sh', old: 'qutining eski joyi' },
  chip: { yellow: 'Sariq quti shu yerda', taken: 'Band', closed: 'Yopiq bo‘lim', ok: 'Bo‘sh, qo‘yib yuboring', fall: 'Quti shu yerga tushadi', gravity: 'Bo‘sh, lekin tortish boshqa tomonda', fresh: 'Yangi manzil', old: 'Eski manzil', destination: 'Shu yerga olib boring' },
  m: { grabIt: 'Sariq qutini bosib ushlang va torting', tryIt: 'Qutini C-02 katagiga olib boring', taken: 'Katak band. Endi omborni chorak aylantiring', takenY: 'Katak band. Qutini yashil katakka olib boring', inAir: 'Bu tomonda bo‘sh katak yo‘q. Omborni yana burang', inCube: 'Katak tanlash uchun avval omborni oching', closed: 'Bu bo‘lim yopiq. Bo‘sh katakni tanlang', gravity: 'Quti faqat tortish tomonga tushadi. Omborni burang', turningNow: 'Pol almashyapti: endi C yuzi tortadi', turned: 'Tortish yo‘nalishi o‘zgardi', letGo: 'Qutini yashil katak ustida qo‘yib yuboring', falling: 'Quti tushmoqda', placed: 'Joylandi, eski katak bo‘shadi. Omborni kubga yig‘ing', assembled: 'Sariq katakni bosing: eski va yangi manzil ochiladi', history: 'Ko‘chirishni bekor qilish mumkin', undone: 'Bekor qilindi: quti eski manziliga qaytdi', returned: 'Quti joyiga qaytdi' },
};
const EN = {
  title: 'The box that fell up', hall: 'Floating warehouse', part: 'Placing loads', sample: 'Sample data',
  free: 'free', taken: 'taken', closed: 'closed', load: 'Yellow box', kg: '12.4 kg', map: 'Cells', log: 'Log', face: 'side',
  low: 'gravity points here', turnLeft: 'Turn the warehouse a quarter to the left', turnRight: 'Turn the warehouse a quarter to the right', turn: 'Turn', cube: 'Fold to cube', opening: 'Unfold',
  gravity: (y) => `Gravity: ${y}`, gravityAria: (y, top) => `Gravity pulls towards side ${y}, now the ${top ? 'ceiling' : 'floor'}`, atTop: 'on the ceiling', onFloor: 'on the floor',
  pickUp: 'Pick up the box', putBack: 'Put it back', undone: 'Undo', undoneB: 'undone', logEmpty: 'No moves yet. The first one will be written here.',
  old: 'Old address', fresh: 'New address', now: 'Current address', none: 'This box has not been moved yet', noneB: 'The last move was undone', card: 'Move history', closing: 'Close', mapNote: 'Press a free cell and the box goes there.',
  h: { shelf: 'On the shelf', air: 'In the air, old cell is kept', fall: 'Falling', placed: 'Placed' },
  k: { yellow: 'yellow box', taken: 'taken', closed: 'closed', free: 'free', old: 'old place of the box' },
  chip: { yellow: 'The yellow box is here', taken: 'Taken', closed: 'Closed bay', ok: 'Free, let go', fall: 'The box lands here', gravity: 'Free, but gravity points elsewhere', fresh: 'New address', old: 'Old address', destination: 'Bring it here' },
  m: { grabIt: 'Press and hold the yellow box, then drag', tryIt: 'Take the box to cell C-02', taken: 'Cell taken. Now turn the warehouse a quarter', takenY: 'Cell taken. Take the box to the green cell', inAir: 'No free cell on this side. Turn the warehouse again', inCube: 'Unfold the warehouse before choosing a cell', closed: 'This bay is closed. Choose a free cell', gravity: 'The box only falls where gravity points. Turn the warehouse', turningNow: 'The floor is changing: side C now pulls', turned: 'Gravity has a new direction', letGo: 'Let the box go over the green cell', falling: 'The box is falling', placed: 'Placed, the old cell is free. Fold the warehouse', assembled: 'Press the yellow cell to see old and new address', history: 'You can undo this move', undone: 'Undone: the box is back at its old address', returned: 'The box is back in its place' },
};
export const text = (lang) => (lang === 'en' ? EN : UZ);
