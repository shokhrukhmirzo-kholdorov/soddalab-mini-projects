// Copying: first the clipboard permission, otherwise through selected text, and if that fails too, false (the text stays selected)
export async function copyFrom(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
  const e = document.createElement('textarea'), f = document.activeElement;
  e.value = text; e.readOnly = true; e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
  document.body.append(e); e.select(); e.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
  e.remove(); f?.focus?.({ preventScroll: true }); return ok;
}
export function markOut(el) { const r = document.createRange(), s = getSelection(); r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r); }
