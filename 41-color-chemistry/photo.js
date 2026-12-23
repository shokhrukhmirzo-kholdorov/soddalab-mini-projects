// The visitor's photo: opened in this browser only, never sent anywhere
export const LIMIT = { mb: 25, mp: 60, analysis: 220, show: 1024 };
const KIND = /^image\/(png|jpeg|webp|gif|avif|bmp)$/;

export function pixels(source, w, h) {   // a small copy for the analysis
  const k = Math.min(1, LIMIT.analysis / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(source, 0, 0, c.width, c.height);
  return x.getImageData(0, 0, c.width, c.height);
}

// on failure { error: 'kind' | 'volume' | 'size' | 'corrupt' }
export async function openPhoto(file) {
  if (!file || !KIND.test(file.type)) return { error: 'kind' };
  if (file.size > LIMIT.mb * 1048576) return { error: 'volume' };
  const url = URL.createObjectURL(file), img = new Image();
  try {
    await new Promise((ok, absent) => { img.onload = ok; img.onerror = absent; img.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return { error: 'corrupt' };
    if (w * h > LIMIT.mp * 1e6) return { error: 'size' };
    const px = pixels(img, w, h), k = Math.min(1, LIMIT.show / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return { canvas: c, pixel: px, title: file.name };
  } catch { return { error: 'corrupt' }; } finally { URL.revokeObjectURL(url); }
}
