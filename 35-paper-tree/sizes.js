// Sizes and geometry of the pattern: every module uses these numbers
export const R = 1.35;                    // radius of the pattern circle
export const RINGS = 8, HR = R / 2 - .055, HM = R / 2 - .03, BAND = .125;   // number of rings, their radius, distance from the center, band width
export const SURFACE = .11, DEEP = .078;      // surface of the sheet and depth of the cut
export const STAR = .46, STAR_POWER = .64;         // star socket: distance to a tip and how hollow the sides are
export const SINK = .2;                    // how far the lid of the socket sinks
export const HALF = 2.12;                // half width of the sheet
export const TABLE = 5.9;                  // radius of the glass part

// star "distance": equals a on the outline
export const starDistance = (x, z) => (Math.abs(x) ** STAR_POWER + Math.abs(z) ** STAR_POWER) ** (1 / STAR_POWER);
export const starRadius = (th, a = STAR) => a / (Math.abs(Math.cos(th)) ** STAR_POWER + Math.abs(Math.sin(th)) ** STAR_POWER) ** (1 / STAR_POWER);
export const bandAngle = (k) => (k + .5) / RINGS * Math.PI * 2;
export const toothAngle = (i) => (i * 45 - 105) * Math.PI / 180;   // on which side of the key character i of the code sits
export const near = (a, b, q) => a < b ? Math.min(b, a + q) : Math.max(b, a - q);
export const ramp = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
