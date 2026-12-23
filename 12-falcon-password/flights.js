// Sample flights: distance, duration and arrival time are computed from coordinates and time zones
export const tashkentCity = { code: 'TAS', uz: 'Toshkent', en: 'Tashkent', lon: 69.28, lat: 41.26, utc: 5 };
const rad = Math.PI / 180;
export function distance(a, b) {
  const s = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}
const time = (m) => {
  const k = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(k / 60)).padStart(2, '0') + ':' + String(k % 60).padStart(2, '0');
};
export const FLIGHT = [
  { code: 'ICN', uz: 'Seul', en: 'Seoul', lon: 126.45, lat: 37.46, utc: 9, flight: 'LN 518', departs: 9 * 60 + 40, place: '14A', exit: 'B6' },
  { code: 'IST', uz: 'Istanbul', en: 'Istanbul', lon: 28.74, lat: 41.26, utc: 3, flight: 'LN 273', departs: 13 * 60 + 15, place: '7C', exit: 'A2' },
  { code: 'DXB', uz: 'Dubay', en: 'Dubai', lon: 55.36, lat: 25.25, utc: 4, flight: 'LN 336', departs: 18 * 60 + 5, place: '21F', exit: 'C1' },
].map((r) => {
  const km = Math.round(distance(tashkentCity, r) / 10) * 10,
    minute = Math.round(((km / 850) * 60 + 30) / 5) * 5,
    land = r.departs + minute + (r.utc - tashkentCity.utc) * 60;
  return { ...r, km, minute, flying: time(r.departs), landing: time(land), nextDay: Math.floor(land / 1440), east: r.lon > tashkentCity.lon };
});
// a point on the great circle (longitude, latitude)
export function arc(a, b, t) {
  const v = (p) => [Math.cos(p.lat * rad) * Math.cos(p.lon * rad), Math.cos(p.lat * rad) * Math.sin(p.lon * rad), Math.sin(p.lat * rad)],
    A = v(a),
    B = v(b),
    w = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]),
    s = Math.sin(w),
    x = Math.sin((1 - t) * w) / s,
    y = Math.sin(t * w) / s,
    c = A.map((q, i) => q * x + B[i] * y);
  return [Math.atan2(c[1], c[0]) / rad, Math.asin(c[2]) / rad];
}
