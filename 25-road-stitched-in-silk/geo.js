// Real latitudes and longitudes, the map projection and distances. Every position comes from here.
const LON0 = 65.2, LAT0 = 41.4, K = .74, KX = K * Math.cos(LAT0 * Math.PI / 180);
export const xz = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * K];

// size of the cloth: center (0,0), x points east, z points south
export const CLOTH = { x: 6.3, z: 4.1, weaveX: 6.02, weaveZ: 3.86 };
const tipShape = (x, k) => Math.pow(Math.max(0, 1 - Math.abs(x) / k), 1.55);
export const edgeZ = (x) => CLOTH.z + .42 * tipShape(x, 1.7);            // outer edge: a pointed medallion in the middle
export const innerZ = (x) => 3.22 - .5 * tipShape(x, 1.9) + .16 * tipShape(Math.abs(x) - 5.3, 1.1);
export const innerX = 5.38;

// k: enlargement of the model; r: the circle the thread goes around; anchor: where the thread is pinned (offset from the center)
export const PLACES = [
  { id: 'khiva', kind: 'history', lon: 60.364, lat: 41.378, day: 1, k: 1.5, r: 1.5, anchor: [-.66, 1.62], uz: 'Xiva', en: 'Khiva', noteUz: 'Ichan-Qal’a, Kalta Minor', noteEn: 'Itchan Kala, Kalta Minor' },
  { id: 'bukhara', kind: 'history', lon: 64.421, lat: 39.775, day: 2, k: 1.35, r: .48, anchor: [.08, .63], uz: 'Buxoro', en: 'Bukhara', noteUz: 'Minorai Kalon', noteEn: 'Kalon Minaret' },
  { id: 'samarkand', kind: 'history', lon: 66.976, lat: 39.655, day: 2, k: 1.3, r: .6, anchor: [.13, .72], uz: 'Samarqand', en: 'Samarkand', noteUz: 'Registon maydoni', noteEn: 'Registan Square' },
  { id: 'charvak', kind: 'nature', lon: 70.03, lat: 41.63, day: 2, k: 1.3, r: 1.3, anchor: [-.65, 1.36], uz: 'Chorvoq', en: 'Charvak', noteUz: 'Tog‘lar orasidagi suv ombori', noteEn: 'Reservoir among the mountains' },
  { id: 'aydarkul', kind: 'nature', lon: 66.9, lat: 41.0, day: 1, k: 1.1, r: .42, anchor: [-.33, .44], uz: 'Aydarko‘l', en: 'Aydarkul', noteUz: 'Cho‘ldagi ko‘l va o‘tovlar', noteEn: 'Desert lake and yurts' },
  { id: 'ustyurt', kind: 'nature', lon: 57.6, lat: 43.8, day: 2, k: 1.2, r: .58, anchor: [.1, .62], uz: 'Ustyurt', en: 'Ustyurt', noteUz: 'Oq jarliklar platosi', noteEn: 'Plateau of white cliffs' },
];
for (const j of PLACES) { [j.x, j.z] = xz(j.lon, j.lat); j.lx = j.x + j.anchor[0]; j.lz = j.z + j.anchor[1]; }
export const PLACE = Object.fromEntries(PLACES.map((j) => [j.id, j]));
// the circle the camera has to fit: at Charvak the mountains are in the north, so the center is shifted
export const REACH = Object.fromEntries(PLACES.map((j) => [j.id, j.id === 'charvak' ? [j.x + .3, j.z - .75, 2.15] : [j.x, j.z, j.r * 1.05]]));

export function distanceKm(a, b) {   // straight line over the surface of the earth
  const r = Math.PI / 180, dF = (b.lat - a.lat) * r, dL = (b.lon - a.lon) * r, q = Math.sin(dF / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dL / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(q));
}

// outline of Uzbekistan: simplified (approximate) points, longitude and latitude
export const BORDER = [[55.97, 41.31], [55.93, 45], [58.5, 45.59], [58.69, 45.5], [60.24, 44.78], [61.06, 44.41], [62.01, 43.5], [63.19, 43.65], [64.9, 43.73], [66.1, 43], [66.02, 41.99], [66.51, 41.99], [66.71, 41.17], [67.99, 41.14], [68.26, 40.66], [68.63, 40.67], [69.07, 41.38], [70.39, 42.08], [70.96, 42.27], [71.26, 42.17], [70.42, 41.52], [71.16, 41.14], [71.87, 41.39], [73.06, 40.87], [71.77, 40.15], [71.01, 40.24], [70.6, 40.22], [70.46, 40.5], [70.67, 40.96], [69.33, 40.73], [69.01, 40.09], [68.54, 39.53], [67.7, 39.58], [67.44, 39.14], [68.18, 38.9], [68.39, 38.16], [67.83, 37.14], [67.08, 37.36], [66.52, 37.36], [66.55, 37.97], [65.22, 38.4], [64.17, 38.89], [63.52, 39.36], [62.37, 40.05], [61.88, 41.08], [61.55, 41.27], [60.47, 41.22], [60.08, 41.43], [59.98, 42.22], [58.63, 42.75], [57.79, 42.17], [56.93, 41.83], [57.1, 41.32]].map((p) => xz(...p));
export const AMUDARYA = [[67.8, 37.1], [66.6, 37.2], [65.7, 37.7], [64.7, 38.6], [63.5, 39.2], [62.3, 39.9], [61.7, 40.9], [60.9, 41.55], [60.2, 42.0], [59.5, 42.5], [59.1, 43.2], [58.9, 43.9]].map((p) => xz(...p));
