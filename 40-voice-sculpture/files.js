// Opening a file (in this browser only) and turning the clip into an MP3
import { H, touched, setRecording, error } from './state.js';
import { prepareSignal } from './signal.js';
import { LANG } from '../shared/engine.js';

export const LIMITS = { minute: 10, mb: 80, fewer: 1 };

// the length is read in a cheap way first, so a very long file does not fill the memory
const length = (f) => new Promise((ok) => {
  const e = new Audio(), u = URL.createObjectURL(f), finish = (x) => { clearTimeout(q); e.onloadedmetadata = e.onerror = null; e.removeAttribute('src'); URL.revokeObjectURL(u); ok(x); }, q = setTimeout(() => finish(null), 4000);
  e.preload = 'metadata'; e.onloadedmetadata = () => finish(Number.isFinite(e.duration) ? e.duration : null); e.onerror = () => finish(null); e.src = u;
});

export async function openFile(f) {
  if (!f || H.busy) return; touched(); H.message = null; H.busy = 'opening';
  try {
    if (!f.size) return error('head'); if (f.size > LIMITS.mb * 1048576) return error('large');
    if (/^(image|text|application\/(pdf|zip|json))/.test(f.type)) return error('kind');
    const d = await length(f); if (d > LIMITS.minute * 60 + .5) return error('long');
    let b; try { b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await f.arrayBuffer()); } catch { return error('kind'); }
    if (b.duration > LIMITS.minute * 60 + .5) return error('long'); if (b.duration < LIMITS.fewer) return error('short');
    const z = prepareSignal({ specimen: false, title: f.name, hz: b.sampleRate, channels: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)) });
    if (z.peak < .002) return error('muted');
    setRecording(z);
  } finally { H.busy = false; touched(); }
}

const encode = (channels, frequency) => new Promise((ok, absent) => {
  const w = new Worker(new URL('./mp3-worker.js', import.meta.url), { type: 'module' }), finish = () => w.terminate();
  w.onmessage = ({ data }) => { if (data.f !== undefined) { H.percent = data.f; return; } finish(); data.error ? absent(new Error(data.error)) : ok(data.b); };
  w.onerror = (e) => { finish(); absent(new Error(e.message)); }; w.postMessage({ channels, frequency }, channels.map((k) => k.buffer));
});

export async function takeMp3() {
  if (H.busy) return; touched(); H.busy = 'encoder'; H.percent = 0; H.message = null;
  try {
    const { z, a, b } = H, i0 = Math.round(a * z.hz), i1 = Math.min(z.channels[0].length, Math.round(b * z.hz));
    const mp3 = await encode(z.channels.map((k) => k.slice(i0, i1)), z.hz);         // a copy: the original recording does not change
    const main = z.title ? z.title.replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60) || (LANG === 'en' ? 'recording' : 'yozuv') : LANG === 'en' ? 'conversation-sample' : 'suhbat-namuna', title = `${main}_${a.toFixed(1)}-${b.toFixed(1)}.mp3`;
    const u = URL.createObjectURL(new Blob([mp3], { type: 'audio/mpeg' })), l = Object.assign(document.createElement('a'), { href: u, download: title }); document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    H.file = { title, bytes: mp3.length, uz: (i1 - i0) / z.hz };
  } catch { error('code'); } finally { H.busy = false; touched(); }
}
