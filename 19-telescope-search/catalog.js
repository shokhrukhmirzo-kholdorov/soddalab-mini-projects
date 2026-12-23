// List of sky objects and the search. Values are rounded (after NASA/JPL and SIMBAD reference data).
// shape: which 3D look; km: radius (planet, star), ly: size in light-years
const Q = 696000;   // radius of the Sun, km

const S = (uz, en) => ({ uz, en });
const KIND = {
  planet: S('Sayyora', 'Planet'), satellite: S('Yo‘ldosh', 'Moon'), star: S('Yulduz', 'Star'),
  galaxy: S('Galaktika', 'Galaxy'), nebula: S('Tumanlik', 'Nebula'), cluster: S('Yulduzlar to‘dasi', 'Star cluster'),
};
const N = {
  diameter: S('Diametri (ekvator)', 'Equatorial diameter'), mass: S('Massasi', 'Mass'), sun: S('Quyoshgacha', 'From the Sun'),
  earth: S('Yergacha', 'From Earth'), saturn: S('Saturngacha', 'From Saturn'), day: S('O‘q atrofida', 'Rotation'), year: S('Aylanish davri', 'Orbital period'),
  moon: S('Ma’lum yo‘ldoshlari', 'Known moons'), temperature: S('Harorati', 'Temperature'), spectralClass: S('Spektral sinfi', 'Spectral class'),
  constellation: S('Yulduz turkumi', 'Constellation'), radius: S('Radiusi', 'Radius'), magnitude: S('Ko‘rinma kattaligi', 'Apparent magnitude'),
  span: S('Ko‘lami', 'Extent'), objectCount: S('Yulduzlari', 'Stars'), age: S('Yoshi', 'Age'), pressure: S('Sirtidagi bosim', 'Surface pressure'),
};
const planet = (id, uz, en, km, note, d, fact, add = {}) => ({ id, title: S(uz, en), kind: 'planet', shape: 'planet', km, note, d, fact, ...add });
const star = (id, uz, en, K, r, note, d, fact, add = {}) => ({ id, title: S(uz, en), kind: 'star', shape: 'star', K, km: r * Q, note, d, fact, ...add });

export const CATALOG = [
  planet('saturn', 'Saturn', 'Saturn', 60268, S('Quyoshdan oltinchi sayyora', 'Sixth planet from the Sun'), [
    [N.diameter, S('120 536 km', '120,536 km')], [N.mass, S('95,2 Yer massasi', '95.2 Earth masses')], [N.sun, S('9,58 a.b.', '9.58 AU')],
    [N.day, S('10 soat 33 daqiqa', '10 h 33 min')], [N.year, S('29,5 Yer yili', '29.5 Earth years')], [N.moon, S('274 ta (2025)', '274 (2025)')], [N.temperature, S('−139 °C (1 bar)', '−139 °C (at 1 bar)')]],
  S('Asosiy halqalari 270 000 km dan keng, qalinligi esa ko‘p joyda atigi o‘nlab metr. Ular asosan suv muzidan iborat.',
    'The main rings span more than 270,000 km yet are mostly just tens of metres thick. They are made largely of water ice.')),
  star('sadalmelik', 'Sadalmelik', 'Sadalmelik', 5400, 54, S('Dalv alfasi, sariq o‘ta gigant', 'Alpha Aquarii, a yellow supergiant'), [
    [N.constellation, S('Dalv', 'Aquarius')], [N.earth, S('≈ 520 yorug‘lik yili', '≈ 520 light-years')], [N.spectralClass, S('G2 Ib', 'G2 Ib')],
    [N.temperature, S('≈ 5 400 K', '≈ 5,400 K')], [N.radius, S('≈ 54 Quyosh radiusi', '≈ 54 solar radii')], [N.magnitude, S('2,94', '2.94')]],
  S('Nomi arabcha «sa’d al-malik» iborasidan: «podshohning omadi».', 'Its name comes from the Arabic “saʿd al-malik”, “luck of the king”.'), { other: ['alpha aquarii', 'dalv alfasi'] }),
  planet('jupiter', 'Yupiter', 'Jupiter', 71492, S('Quyoshdan beshinchi sayyora', 'Fifth planet from the Sun'), [
    [N.diameter, S('142 984 km', '142,984 km')], [N.mass, S('317,8 Yer massasi', '317.8 Earth masses')], [N.sun, S('5,20 a.b.', '5.20 AU')],
    [N.day, S('9 soat 56 daqiqa', '9 h 56 min')], [N.year, S('11,9 Yer yili', '11.9 Earth years')], [N.moon, S('97 ta (2025)', '97 (2025)')], [N.temperature, S('−108 °C (1 bar)', '−108 °C (at 1 bar)')]],
  S('Katta Qizil Dog‘ — Yerdan ham keng bo‘ron. U kamida 190 yildan beri kuzatiladi.', 'The Great Red Spot is a storm wider than Earth, observed for at least 190 years.')),
  planet('mars', 'Mars', 'Mars', 3396, S('Quyoshdan to‘rtinchi sayyora', 'Fourth planet from the Sun'), [
    [N.diameter, S('6 792 km', '6,792 km')], [N.mass, S('0,107 Yer massasi', '0.107 Earth masses')], [N.sun, S('1,52 a.b.', '1.52 AU')],
    [N.day, S('24 soat 37 daqiqa', '24 h 37 min')], [N.year, S('687 Yer kuni', '687 Earth days')], [N.moon, S('2 ta', '2')], [N.temperature, S('o‘rtacha −63 °C', 'mean −63 °C')]],
  S('Olimp vulqoni atrofidan 20 km dan ortiq ko‘tarilgan: Quyosh tizimidagi eng baland vulqon.', 'Olympus Mons rises over 20 km above its surroundings: the tallest volcano in the Solar System.')),
  planet('venus', 'Venera', 'Venus', 6052, S('Quyoshdan ikkinchi sayyora', 'Second planet from the Sun'), [
    [N.diameter, S('12 104 km', '12,104 km')], [N.mass, S('0,815 Yer massasi', '0.815 Earth masses')], [N.sun, S('0,72 a.b.', '0.72 AU')],
    [N.day, S('243 kun, teskari', '243 days, retrograde')], [N.year, S('224,7 Yer kuni', '224.7 Earth days')], [N.moon, S('yo‘q', 'none')], [N.temperature, S('≈ 464 °C', '≈ 464 °C')]],
  S('Quyosh tizimidagi eng issiq sayyora: zich karbonat angidrid havosi issiqlikni ushlab qoladi.', 'The hottest planet: its dense carbon dioxide air traps heat.'), { other: ['zuhra'] }),
  planet('mercury', 'Merkuriy', 'Mercury', 2440, S('Quyoshga eng yaqin sayyora', 'Closest planet to the Sun'), [
    [N.diameter, S('4 879 km', '4,879 km')], [N.mass, S('0,055 Yer massasi', '0.055 Earth masses')], [N.sun, S('0,39 a.b.', '0.39 AU')],
    [N.day, S('58,6 Yer kuni', '58.6 Earth days')], [N.year, S('88 Yer kuni', '88 Earth days')], [N.moon, S('yo‘q', 'none')], [N.temperature, S('−180 … +430 °C', '−180 … +430 °C')]],
  S('Quyosh atrofida ikki marta aylanguncha o‘z o‘qi atrofida roppa-rosa uch marta buriladi.', 'It rotates exactly three times for every two orbits of the Sun.'), { other: ['utorid'] }),
  planet('uranus', 'Uran', 'Uranus', 25559, S('Quyoshdan yettinchi sayyora', 'Seventh planet from the Sun'), [
    [N.diameter, S('51 118 km', '51,118 km')], [N.mass, S('14,5 Yer massasi', '14.5 Earth masses')], [N.sun, S('19,2 a.b.', '19.2 AU')],
    [N.day, S('17 soat 14 daqiqa', '17 h 14 min')], [N.year, S('84 Yer yili', '84 Earth years')], [N.moon, S('29 ta (2025)', '29 (2025)')], [N.temperature, S('−197 °C (1 bar)', '−197 °C (at 1 bar)')]],
  S('O‘qi 98° og‘gan: sayyora orbita bo‘ylab go‘yo yonboshlab dumalaydi.', 'Its axis is tilted by 98°, so it rolls along its orbit on its side.')),
  planet('neptune', 'Neptun', 'Neptune', 24764, S('Quyoshdan sakkizinchi sayyora', 'Eighth planet from the Sun'), [
    [N.diameter, S('49 528 km', '49,528 km')], [N.mass, S('17,1 Yer massasi', '17.1 Earth masses')], [N.sun, S('30,1 a.b.', '30.1 AU')],
    [N.day, S('16 soat 7 daqiqa', '16 h 7 min')], [N.year, S('165 Yer yili', '165 Earth years')], [N.moon, S('16 ta', '16')], [N.temperature, S('−201 °C (1 bar)', '−201 °C (at 1 bar)')]],
  S('Shamollari soatiga 2 000 km ga yetadi. U avval hisob-kitobda, keyin teleskopda topilgan.', 'Winds reach about 2,000 km/h. It was found by calculation first, then by telescope.')),
  planet('moon', 'Oy', 'Moon', 1737, S('Yerning tabiiy yo‘ldoshi', 'Earth’s natural satellite'), [
    [N.diameter, S('3 475 km', '3,475 km')], [N.mass, S('0,0123 Yer massasi', '0.0123 Earth masses')], [N.earth, S('o‘rtacha 384 400 km', 'mean 384,400 km')],
    [N.day, S('27,3 Yer kuni', '27.3 Earth days')], [N.year, S('27,3 Yer kuni', '27.3 Earth days')], [N.temperature, S('−173 … +127 °C', '−173 … +127 °C')]],
  S('Ikkala davri teng bo‘lgani uchun Oy Yerga doim bir tomoni bilan qarab turadi.', 'Both periods match, so the Moon always shows Earth the same face.'), { kind: 'satellite', other: ['moon', 'luna'] }),
  planet('titan', 'Titan', 'Titan', 2575, S('Saturnning eng katta yo‘ldoshi', 'Saturn’s largest moon'), [
    [N.diameter, S('5 150 km', '5,150 km')], [N.mass, S('0,0225 Yer massasi', '0.0225 Earth masses')], [N.saturn, S('1 221 900 km', '1,221,900 km')],
    [N.year, S('15,9 Yer kuni', '15.9 Earth days')], [N.pressure, S('≈ 1,45 bar', '≈ 1.45 bar')], [N.temperature, S('−179 °C', '−179 °C')]],
  S('Zich atmosferali yagona yo‘ldosh. Sirtida suyuq metan va etan ko‘llari bor.', 'The only moon with a dense atmosphere. It has lakes of liquid methane and ethane.'), { kind: 'satellite' }),
  star('sirius', 'Sirius', 'Sirius', 9900, 1.71, S('Tungi osmonning eng yorqin yulduzi', 'The brightest star in the night sky'), [
    [N.constellation, S('Katta It', 'Canis Major')], [N.earth, S('8,6 yorug‘lik yili', '8.6 light-years')], [N.spectralClass, S('A1 V', 'A1 V')],
    [N.temperature, S('≈ 9 900 K', '≈ 9,900 K')], [N.radius, S('1,71 Quyosh radiusi', '1.71 solar radii')], [N.magnitude, S('−1,46', '−1.46')]],
  S('Bu qo‘shaloq yulduz: yonida Yer kattaligidagi oq mitti, Sirius B aylanadi.', 'It is a double star: a white dwarf about the size of Earth, Sirius B, orbits it.')),
  star('vega', 'Vega', 'Vega', 9600, 2.5, S('Lira turkumining bosh yulduzi', 'The leading star of Lyra'), [
    [N.constellation, S('Lira', 'Lyra')], [N.earth, S('25 yorug‘lik yili', '25 light-years')], [N.spectralClass, S('A0 V', 'A0 V')],
    [N.temperature, S('≈ 9 600 K', '≈ 9,600 K')], [N.radius, S('≈ 2,5 Quyosh radiusi', '≈ 2.5 solar radii')], [N.magnitude, S('0,03', '0.03')]],
  S('Taxminan 12 000 yildan keyin shimoliy qutb yulduzi vazifasini Vega bajaradi.', 'In about 12,000 years Vega will serve as the northern pole star.')),
  star('altair', 'Altair', 'Altair', 7700, 1.8, S('Burgut turkumining bosh yulduzi', 'The leading star of Aquila'), [
    [N.constellation, S('Burgut', 'Aquila')], [N.earth, S('16,7 yorug‘lik yili', '16.7 light-years')], [N.spectralClass, S('A7 V', 'A7 V')],
    [N.temperature, S('≈ 7 700 K', '≈ 7,700 K')], [N.radius, S('≈ 1,8 Quyosh radiusi', '≈ 1.8 solar radii')], [N.magnitude, S('0,76', '0.76')]],
  S('Shunchalik tez aylanadiki, qutblaridan sezilarli yassilangan.', 'It spins so fast that it is visibly flattened at the poles.')),
  star('betelgeuse', 'Betelgeyze', 'Betelgeuse', 3600, 760, S('Orion yelkasidagi qizil o‘ta gigant', 'The red supergiant on Orion’s shoulder'), [
    [N.constellation, S('Orion', 'Orion')], [N.earth, S('≈ 500–700 yorug‘lik yili', '≈ 500–700 light-years')], [N.spectralClass, S('M1–M2 Ia', 'M1–M2 Ia')],
    [N.temperature, S('≈ 3 600 K', '≈ 3,600 K')], [N.radius, S('≈ 760 Quyosh radiusi', '≈ 760 solar radii')], [N.magnitude, S('≈ 0,5, o‘zgaruvchan', '≈ 0.5, variable')]],
  S('Quyosh o‘rnida bo‘lganida Marsning orbitasini ham yutgan bo‘lardi.', 'In the Sun’s place it would swallow the orbit of Mars.')),
  star('rigel', 'Rigel', 'Rigel', 12100, 75, S('Orion oyog‘idagi ko‘k o‘ta gigant', 'The blue supergiant at Orion’s foot'), [
    [N.constellation, S('Orion', 'Orion')], [N.earth, S('≈ 860 yorug‘lik yili', '≈ 860 light-years')], [N.spectralClass, S('B8 Ia', 'B8 Ia')],
    [N.temperature, S('≈ 12 100 K', '≈ 12,100 K')], [N.radius, S('≈ 75 Quyosh radiusi', '≈ 75 solar radii')], [N.magnitude, S('0,13', '0.13')]],
  S('Nomi arabcha «rijl», ya’ni «oyoq» so‘zidan olingan.', 'Its name comes from the Arabic “rijl”, meaning “foot”.')),
  star('polaris', 'Qutb yulduzi', 'Polaris', 6000, 46, S('Shimoliy qutb ustidagi yulduz', 'The star above the north pole'), [
    [N.constellation, S('Kichik Ayiq', 'Ursa Minor')], [N.earth, S('≈ 430 yorug‘lik yili', '≈ 430 light-years')], [N.spectralClass, S('F7 Ib', 'F7 Ib')],
    [N.temperature, S('≈ 6 000 K', '≈ 6,000 K')], [N.radius, S('≈ 46 Quyosh radiusi', '≈ 46 solar radii')], [N.magnitude, S('1,98', '1.98')]],
  S('Osmon qutbiga juda yaqin: qolgan yulduzlar uning atrofida aylanayotgandek ko‘rinadi.', 'It sits so close to the celestial pole that other stars seem to circle it.'), { other: ['polyar yulduz', 'temir qoziq'] }),
  { id: 'andromeda', title: S('Andromeda galaktikasi', 'Andromeda Galaxy'), kind: 'galaxy', shape: 'galaxy', ly: 76000, note: S('M31, spiral galaktika', 'M31, a spiral galaxy'), other: ['m31'],
    d: [[N.constellation, S('Andromeda', 'Andromeda')], [N.earth, S('≈ 2,5 mln yorug‘lik yili', '≈ 2.5 million light-years')], [N.span, S('≈ 152 000 yorug‘lik yili', '≈ 152,000 light-years')],
      [N.objectCount, S('≈ 1 trillion', '≈ 1 trillion')], [N.magnitude, S('3,4', '3.4')]],
    fact: S('Oddiy ko‘z bilan ko‘rinadigan eng uzoq jismlardan biri.', 'One of the most distant objects visible to the naked eye.') },
  { id: 'orion', title: S('Orion tumanligi', 'Orion Nebula'), kind: 'nebula', shape: 'nebula', ly: 12, note: S('M42, yulduzlar tug‘ilayotgan bulut', 'M42, a cloud where stars are born'), other: ['m42'],
    d: [[N.constellation, S('Orion', 'Orion')], [N.earth, S('≈ 1 340 yorug‘lik yili', '≈ 1,340 light-years')], [N.span, S('≈ 24 yorug‘lik yili', '≈ 24 light-years')], [N.magnitude, S('4,0', '4.0')]],
    fact: S('Markazidagi yosh Trapetsiya yulduzlari gazni yoritib, uni nurlantiradi.', 'The young Trapezium stars at its heart make the gas glow.') },
  { id: 'pleiades', title: S('Hulkar', 'Pleiades'), kind: 'cluster', shape: 'cluster', ly: 9, note: S('M45, ochiq yulduzlar to‘dasi', 'M45, an open star cluster'), other: ['m45', 'pleyada', 'surayyo'],
    d: [[N.constellation, S('Savr', 'Taurus')], [N.earth, S('≈ 444 yorug‘lik yili', '≈ 444 light-years')], [N.objectCount, S('1 000 dan ortiq', 'more than 1,000')], [N.age, S('≈ 100 mln yil', '≈ 100 million years')], [N.magnitude, S('1,6', '1.6')]],
    fact: S('Oddiy ko‘zga odatda oltitacha yulduzi ko‘rinadi.', 'About six of its stars are usually visible to the naked eye.') },
];
export const kindName = (o, lang) => KIND[o.kind][lang];
export const topId = (id) => CATALOG.find((o) => o.id === id);

const normalize = (s) => s.toLowerCase().normalize('NFKD').replace(/[‘’'`ʻʼ«»"“”]/g, '').replace(/\s+/g, ' ').trim();
const SEARCH_INDEX = CATALOG.map((o) => ({ o, title: [o.title.uz, o.title.en, ...(o.other || [])].map(normalize), kind: [KIND[o.kind].uz, KIND[o.kind].en].map(normalize) }));

// Names that start with the letters come first, then a word inside a name, from 3 letters any part of a name, from 4 letters the kind
export function search(text) {
  const q = normalize(text); if (!q) return [];
  const score = ({ title, kind }) => {
    if (title.slice(0, 2).some((n) => n.startsWith(q))) return 0;   // the name on the page comes before an extra name
    if (title.some((n) => n.startsWith(q) || n.split(' ').some((x) => x.startsWith(q)))) return 1;
    if (q.length > 2 && title.some((n) => n.includes(q))) return 2;
    return q.length > 3 && kind.some((n) => n.startsWith(q)) ? 3 : 9;
  };
  return SEARCH_INDEX.map((x, i) => [score(x), i, x.o]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
