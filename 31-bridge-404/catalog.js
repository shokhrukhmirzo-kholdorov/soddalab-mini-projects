// List of lessons and the search. The search is real: every part of the query has to match the start of a word in the title or the keywords
export const LESSON = [
  {
    id: 'chain',
    minute: 8,
    uz: [
      'Elektr zanjiri',
      'Tok faqat yopiq halqada oqadi.',
      ['Batareyaning + qutbini chiroqqa ulang.', 'Chiroqning ikkinchi uchini − qutbga qaytaring.', 'Bitta simni uzing: halqa ochiladi, chiroq o‘chadi.'],
      'tok batareya lampa',
    ],
    en: [
      'Electric circuit',
      'Current flows only in a closed loop.',
      [
        'Connect the + terminal of the battery to the lamp.',
        'Return the other end of the lamp to the − terminal.',
        'Pull one wire out: the loop opens and the lamp goes off.',
      ],
      'current battery lamp',
    ],
  },
  {
    id: 'led',
    minute: 10,
    uz: [
      'LEDni yoqish',
      'Yorug‘lik diodi tokni bir tomonga o‘tkazadi.',
      ['Uzun oyoqcha + tomonga, kaltasi GND ga ulanadi.', '220 Ω rezistorni LED bilan ketma-ket qo‘ying.', '13-pinga HIGH bering: LED yonadi.'],
      'svetodiod diod chiroq',
    ],
    en: [
      'Lighting an LED',
      'A light-emitting diode passes current one way.',
      ['The long leg goes to +, the short one to GND.', 'Put a 220 Ω resistor in line with the LED.', 'Set pin 13 HIGH: the LED lights up.'],
      'diode lamp',
    ],
  },
  {
    id: 'resistor',
    minute: 9,
    uz: [
      'Rezistor tanlash',
      'Qarshilikni Om qonuni bo‘yicha hisoblaymiz.',
      ['Kuchlanish farqi: 5 V − 2 V = 3 V.', 'Kerakli tok: 15 mA. R = 3 / 0,015 = 200 Ω.', 'Eng yaqin standart qiymat: 220 Ω.'],
      'qarshilik om',
    ],
    en: [
      'Choosing a resistor',
      'We calculate resistance with Ohm’s law.',
      ['Voltage drop: 5 V − 2 V = 3 V.', 'Wanted current: 15 mA. R = 3 / 0.015 = 200 Ω.', 'Nearest standard value: 220 Ω.'],
      'ohm resistance',
    ],
  },
  {
    id: 'knob',
    minute: 11,
    uz: [
      'Tugma va signal',
      'Tugma bosilganini dastur qanday biladi?',
      ['Tugmaning bir uchini 2-pinga, ikkinchisini GND ga ulang.', 'pinMode(2, INPUT_PULLUP) deb yozing.', 'Bosilganda digitalRead(2) nol qaytaradi.'],
      'knopka kirish',
    ],
    en: [
      'Button and signal',
      'How does a program know a button is pressed?',
      ['Connect one side of the button to pin 2, the other to GND.', 'Write pinMode(2, INPUT_PULLUP).', 'While it is pressed, digitalRead(2) returns zero.'],
      'input switch',
    ],
  },
  {
    id: 'servo',
    minute: 12,
    uz: ['Servoni ulash', 'Servo berilgan burchakka buriladi va shu holatda turadi.', [], 'motor burchak dvigatel'],
    en: ['Connecting a servo', 'A servo turns to the angle you ask for and holds it.', [], 'motor angle'],
  },
  {
    id: 'spool',
    minute: 10,
    uz: [
      'Sero‘ram g‘altak',
      'O‘ramlar ko‘paysa, magnit maydon kuchayadi.',
      ['Mis simni halqa o‘zakka zich o‘rang.', 'O‘ramlar sonini ikki baravar oshiring.', 'Induktivlik to‘rt baravar ortadi: L ~ N².'],
      'induktivlik magnit sim',
    ],
    en: [
      'Series coil',
      'More turns make a stronger magnetic field.',
      ['Wind copper wire tightly around a ring core.', 'Double the number of turns.', 'Inductance grows four times: L ~ N².'],
      'inductance magnet wire',
    ],
  },
  {
    id: 'distance',
    minute: 14,
    uz: [
      'Masofa datchigi',
      'Tovush borib qaytgan vaqtdan masofa topiladi.',
      ['Trig oyoqchasiga 10 µs impuls bering.', 'Echo qaytargan vaqtni o‘lchang: masalan, 1000 µs.', 'Masofa = 1000 × 0,0343 / 2 = 17,2 sm.'],
      'sensor ultratovush sonar',
    ],
    en: [
      'Distance sensor',
      'We find distance from the travel time of sound.',
      ['Send a 10 µs pulse to the Trig pin.', 'Measure the Echo time: for example, 1000 µs.', 'Distance = 1000 × 0.0343 / 2 = 17.2 cm.'],
      'ultrasonic sonar',
    ],
  },
  {
    id: 'wheelRobot',
    minute: 16,
    uz: [
      'G‘ildirakli robot',
      'Ikki motor tezligi farq qilsa, robot buriladi.',
      ['Chap va o‘ng motorni drayverga ulang.', 'Tezliklar teng bo‘lsa, robot to‘g‘ri yuradi.', 'Chapini sekinlating: robot chapga buriladi.'],
      'mashina drayver shassi',
    ],
    en: [
      'Wheeled robot',
      'When two motors run at different speeds, the robot turns.',
      ['Connect the left and right motors to the driver.', 'With equal speeds the robot drives straight.', 'Slow the left one down: the robot turns left.'],
      'car driver chassis',
    ],
  },
];
export const TOTAL_MINUTE = LESSON.reduce((a, d) => a + d.minute, 0);
const ENTER = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 's',
  ч: 'ch',
  ш: 'sh',
  ъ: '',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o',
  қ: 'q',
  ғ: 'g',
  ҳ: 'h',
};
export const simplify = (s) =>
  s
    .toLowerCase()
    .replace(/[‘’'`ʻʼ]/g, '')
    .replace(/[а-яёўқғҳ]/g, (c) => ENTER[c] ?? c)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const INDEX = { uz: LESSON.map((d) => simplify(d.uz[0] + ' ' + d.uz[3]).split(' ')), en: LESSON.map((d) => simplify(d.en[0] + ' ' + d.en[3]).split(' ')) };
export function search(query, lang) {
  const q = simplify(query).split(' ').filter(Boolean);
  if (!q.length) return [];
  return LESSON.filter((_, i) => q.every((b) => INDEX[lang][i].some((w) => w.startsWith(b)))).map((d) => d.id);
}
// typos: the lessons closest to a word with a missing, extra or swapped letter
function distance(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) D[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      const f = a[i - 1] === b[j - 1] ? 0 : 1;
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + f);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
    }
  return D[a.length][b.length];
}
export function near(query, lang) {
  const q = simplify(query)
    .split(' ')
    .filter((b) => b.length > 2);
  if (!q.length) return [];
  const rating = (b, w) => {
    let e = 9;
    for (let n = b.length - 1; n <= b.length + 1; n++) if (n <= w.length) e = Math.min(e, distance(b, w.slice(0, n)));
    return e <= (b.length < 5 ? 1 : 2) ? e : 9;
  };
  const B = LESSON.map((d, i) => ({ id: d.id, e: Math.min(...q.flatMap((b) => INDEX[lang][i].map((w) => rating(b, w)))) })).filter((x) => x.e < 9);
  const most = Math.min(...B.map((x) => x.e));
  return B.filter((x) => x.e === most)
    .slice(0, 2)
    .map((x) => x.id);
}
export const lessonOf = (id) => LESSON.find((d) => d.id === id);
export const number = (id) => LESSON.findIndex((d) => d.id === id) + 1;
// the usual pulse range of the Arduino Servo library: 544..2400 microseconds
export const impulse = (b) => Math.round(544 + (b * (2400 - 544)) / 180);
