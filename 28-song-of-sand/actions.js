// Player actions: buttons, keyboard and presses on the record all end up here
import { DURATION } from './song.js';
import { timeText } from './texts.js';
export const SHORTEST = .5;

export function buildActions(H, sound, M, say, close) {
  const setLoop = () => sound.setLoop(H.looped, H.A, H.B), rounded = (t) => Math.round(Math.min(DURATION, Math.max(0, t)) * 10) / 10;
  const Z = {
    playback() {
      H.takeOver(); if (H.playback) { sound.pauseSong(); H.p = sound.state.p; H.playback = false; return; }
      H.begun = H.playback = true; Object.assign(sound.state, { looped: H.looped, A: H.A ?? 0, B: H.B ?? 0 }); sound.setVolume(H.loudness); sound.playFrom(H.albumName, H.p); H.p = sound.state.p; H.startPassage(H.p);
    },
    seek(p) { H.takeOver(); p = rounded(p); sound.state.albumName = H.albumName; sound.seek(p); H.p = H.playback ? sound.state.p : p; H.startPassage(H.p); },
    album(albumName) {
      H.takeOver(); H.picked = true; if (albumName === H.albumName) return; close(); const c = H.playback; if (c) sound.pauseSong(); H.albumName = albumName;
      Object.assign(H, { A: null, B: null, looped: false, wasOpened: false, p: 0, playback: false }); setLoop(); H.startPassage(0); sound.prepare(albumName); if (c) Z.playback();
    },
    A(t = H.p) {
      H.takeOver(); t = rounded(t); if (H.B !== null && t > H.B - SHORTEST) { say(M.aTooLate(timeText(H.B, true), timeText(t, true))); return false; }
      t = Math.min(t, DURATION - SHORTEST); if (H.X.a < .02) H.tA = t; H.A = t; close(); if (!H.looped) H.wasOpened = false; setLoop(); return true;
    },
    B(t = H.p) {
      H.takeOver(); t = rounded(t); if (H.A === null) { say(M.aFirst); return false; } if (t < H.A + SHORTEST) { say(M.bTooEarly(timeText(H.A, true), timeText(t, true))); return false; }
      if (H.X.b < .02) H.tB = t; H.B = t; close(); if (!H.looped) H.wasOpened = false; setLoop(); return true;
    },
    looped() {
      H.takeOver(); if (H.A === null || H.B === null) { say(M.bothFirst); return false; }
      close(); H.looped = !H.looped; H.wasOpened = !H.looped; const p = H.p; setLoop(); if (H.looped && (p >= H.B || p < H.A)) Z.seek(H.A); return true;
    },
    clearMarks() { H.takeOver(); close(); Object.assign(H, { A: null, B: null, looped: false, wasOpened: false }); setLoop(); },
    loudness(v) { H.takeOver(); H.loudness = v; sound.setVolume(v); },
  };
  return Z;
}
