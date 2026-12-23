// Event times and gates
export const TOTAL = 37.5;
export const T = { yearly: 4.2, months: 9.2, compare: 15.2, select: 21.4, save: 28.2, open: 31.6, close: 35 };
export const GATES = Object.entries(T).map(([name, t]) => ({ t, gateName: name }));
export const PANEL_BACK = T.close + 1.2;   // the moment the plans panel is back
export const stageAt = (v) => { let b = 0; for (const { t } of GATES) if (v > t + .002) b++; return b; };   // 0..7
// season time: 0 spring .. 3 winter
export const SEASON_0 = T.yearly + .9, SEASON_D = .98;
export const seasonAt = (v) => Math.min(3, Math.max(0, Math.floor((v - SEASON_0) / SEASON_D)));
