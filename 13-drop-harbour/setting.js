// Times, sizes, berths and cargo lists. All totals are computed from these rows.
export const TOTAL = 37;
export const T = { ship: 4, cargo: 9.2, contents: 15, track: 21, gate: 28.2, passed: 29.25 };
export const GATE = ['ship', 'cargo', 'contents', 'track', 'gate'].map((itemName) => ({ itemName, t: T[itemName] }));

// World of the port: water level y=0, center of the ball (0, MY, 0), radius RP. On the desk the same ball has radius R.
export const RP = 100, MY = 25, R = 1.7, K = RP / R, CENTER = [0, 2.14, 0];
export const CONTAINER = { l: 12, h: 5, w: 4.8 }, GROUND = 3;            // height of the container and of the berth
export const CRANE = { sea: -2.5, land: -20.5, z: 7.5, crossbeam: 41 }, SLOT_X = -11.5, HANG_SPOT = { x: 7, y: 28 };
export const YB = .42;                                         // the usual turn of the drop: a ship is seen at three quarters
export const TRUCK_Z = 39;
export const BASE_COUNT = 126;

const COLOR = { yellow: 0xe2661a, blue: 0x1f5f8f, green: 0x2f7a5b, grayish: 0x7d8a90, red: 0xa8352b, white: 0xc9ccc6, teal: 0x2b8a94 };
const cargo = (id, color, itemName, contents) => ({
  id, color: COLOR[color], itemName, contents: contents.map(([n, quantity, unit]) => ({ itemName: n, quantity, unit, weight: quantity * unit })),
  crate: contents.reduce((a, q) => a + q[1], 0), weight: contents.reduce((a, q) => a + q[1] * q[2], 0),
});
// place: position of the berth in the port; heading: the local +x axis of the berth points to the sea
export const BERTH = [
  { number: '01', ship: 'Chirchiq', place: [-60, -44], heading: -Math.PI / 2, long: 32, breadth: 11, casing: 0x3a4a44, slots: [-8, -2, 4], craneZ: -2, cargoes: [
    cargo('SL-007', 'teal', ['Sopol koshinlar', 'Ceramic tiles'], [[['Koshin taxlami', 'Tile stacks'], 6, 420], [['Yelim qoplari', 'Adhesive bags'], 4, 150]]),
    cargo('SL-011', 'white', ['Bog‘ asboblari', 'Garden tools'], [[['Sug‘orish to‘plami', 'Irrigation kits'], 5, 64], [['Nihol qutisi', 'Seedling boxes'], 6, 38]]),
    cargo('SL-015', 'red', ['Velosipedlar', 'Bicycles'], [[['Rama va g‘ildirak', 'Frames and wheels'], 8, 72], [['Ehtiyot qismlar', 'Spare parts'], 3, 45]])] },
  { number: '02', ship: 'Sirdaryo', place: [-48, 20], heading: Math.PI, long: 66, breadth: 14, casing: 0x5b2320, slots: [-2, 5, 12, 19], craneZ: 9, cargoes: [
    cargo('SL-023', 'blue', ['Paxta matolari', 'Cotton fabrics'], [[['Oq mato', 'White cloth'], 7, 115], [['Bo‘yalgan mato', 'Dyed cloth'], 4, 130]]),
    cargo('SL-026', 'green', ['Quritilgan mevalar', 'Dried fruit'], [[['O‘rik', 'Apricots'], 6, 90], [['Mayiz', 'Raisins'], 5, 84], [['Yong‘oq', 'Walnuts'], 2, 110]]),
    cargo('SL-031', 'grayish', ['Oshxona jihozlari', 'Kitchen equipment'], [[['Pech', 'Ovens'], 3, 210], [['Idishlar', 'Cookware'], 6, 55]]),
    cargo('SL-036', 'red', ['O‘quv jihozlari', 'School supplies'], [[['Mikroskoplar', 'Microscopes'], 4, 48], [['Kitoblar', 'Books'], 8, 66]])] },
  { number: '03', ship: 'Zarafshon', place: [-4, 0], heading: 0, long: 88, breadth: 18, casing: 0x15294c, slots: [26, 19, 12, 5, -2], craneZ: 14, cargoes: [
    cargo('SL-042', 'yellow', ['Suv nasoslari', 'Water pumps'], [[['Nasos dvigateli', 'Pump motors'], 4, 310], [['Filtr bloki', 'Filter units'], 3, 180], [['Boshqaruv jamlanmasi', 'Control kits'], 3, 95]]),
    cargo('SL-017', 'blue', ['Quyosh panellari', 'Solar panels'], [[['Panel to‘plami', 'Panel packs'], 6, 240], [['Invertor', 'Inverters'], 3, 85]]),
    cargo('SL-029', 'green', ['Dori va buyumlar', 'Medical supplies'], [[['Dori qutisi', 'Medicine boxes'], 7, 60], [['Bog‘lov vositalari', 'Bandages'], 5, 35]]),
    cargo('SL-058', 'grayish', ['Mebel', 'Furniture'], [[['Stol qismlari', 'Table parts'], 5, 140], [['Stullar', 'Chairs'], 6, 75]]),
    cargo('SL-063', 'red', ['Elektr kabellari', 'Electric cables'], [[['Mis kabel', 'Copper cable'], 4, 380], [['Ulagichlar', 'Connectors'], 4, 52]])] },
  { number: '04', ship: 'Amudaryo', place: [56, -44], heading: -Math.PI / 2, long: 52, breadth: 13, casing: 0x1f4a4f, slots: [-3, 4, 11, 18], craneZ: 8, cargoes: [
    cargo('SL-071', 'green', ['Choy va ziravorlar', 'Tea and spices'], [[['Ko‘k choy', 'Green tea'], 8, 42], [['Ziravorlar', 'Spices'], 4, 36]]),
    cargo('SL-074', 'white', ['Maishiy texnika', 'Home appliances'], [[['Muzlatkich', 'Fridges'], 4, 96], [['Kir yuvgich', 'Washing machines'], 5, 78]]),
    cargo('SL-080', 'blue', ['Musiqa cholg‘ulari', 'Musical instruments'], [[['Pianino', 'Pianos'], 2, 230], [['Doira va dutor', 'Drums and lutes'], 7, 24]]),
    cargo('SL-088', 'teal', ['Dastgoh qismlari', 'Machine parts'], [[['Po‘lat vallar', 'Steel shafts'], 5, 290], [['Podshipniklar', 'Bearings'], 6, 88]])] },
];
export const DEFAULT = { berth: 2, cargo: 0 };
export const berthWeightOf = (p) => p.cargoes.reduce((a, y) => a + y.weight, 0);
export const berthCrate = (p) => p.cargoes.reduce((a, y) => a + y.crate, 0);
// local (berth) -> port coordinates
export function place(p, x, y, z, out) {
  const c = Math.cos(p.heading), s = Math.sin(p.heading);
  return out.set(p.place[0] + x * c + z * s, y, p.place[1] - x * s + z * c);
}
