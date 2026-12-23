// Sizes, cards, people and the times of the demo
export const TOTAL = 38;

// sizes of strips and cards (scene units)
export const TW = 1.08,
  TH = 3.0,
  SLOT = 0.84,
  CH = 0.82,
  PW = 0.8,
  PH = 0.6;
export const slotY = (s) => (1 - s) * SLOT; // 0 at the top, 2 at the bottom
export const CAPACITY = 3; // number of frames on one strip
export const SPLICE_TIME = 5.9; // length of a splice, seconds

// projector gate and lens
export const GATE = { x: 5.82, y: 0.1, z: 0.62, yaw: 0.36, sc: 0.86 };
export const LENS = { x: 7.22, y: 0.1, z: 0.12 };

export const PEOPLE = [
  { title: 'Dilnoza', color: 0xd8160f, css: '#e0352c' },
  { title: 'Jasur', color: 0x2a78f0, css: '#4b8bf0' },
  { title: 'Malika', color: 0x14a566, css: '#2fae78' },
  { title: 'Sardor', color: 0xf0a010, css: '#f0b02f' },
];

// kind: the sea view inside
export const CARD = [
  { number: '07', kind: 'lighthouse', second: 14 },
  { number: '12', kind: 'ice', second: 9 },
  { number: '05', kind: 'sail', second: 21 },
  { number: '02', kind: 'island', second: 12 },
];

// lane: 0 Planned, 1 In progress, 2 Done
export const initialState = () => ({
  k: [
    { lane: 0, slot: 1, editor: -1, sound: false, edit: false },
    { lane: 0, slot: 2, editor: -1, sound: false, edit: false },
    { lane: 1, slot: 2, editor: 1, sound: true, edit: false },
    { lane: 2, slot: 2, editor: 2, sound: true, edit: true },
  ],
  choice: 0,
  projection: -1,
});
export const copy = (L) => ({ k: L.k.map((c) => ({ ...c })), choice: L.choice, projection: L.projection });

// demo: moments of the actions
export const VQ = {
  take: 4.3,
  lay: 8.0,
  editor: 9.9,
  sound: 15.5,
  edit: 21.2,
  joined: 21.2 + SPLICE_TIME,
  ol2: 28.0,
  put2: 29.9,
  projection: 30.0,
  erase: 34.7,
  goBack: 36.6,
  atHome: 37.5,
};
