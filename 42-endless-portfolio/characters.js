// Cleans up the title text: line breaks and control characters become spaces, the length is limited
export const MOST_MARK = 160;
const MOST_CODE = MOST_MARK * 8; // text with hundreds of accents stuck to one letter must not slow the page down either

// visible characters: an emoji, a flag and an accented letter never fall apart
const divider = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('uz', { granularity: 'grapheme' }) : null;
export const graphemes = (m) => (divider ? Array.from(divider.segment(m), (x) => x.segment) : Array.from(m));

const flat = (m) => m.replace(/[\s\p{Cc}]+/gu, ' ');
// surplus input is cut where the cursor stands, not at the end of the text
export function adapting(text, cursor = text.length) {
  let before = flat(text.slice(0, cursor)),
    after = flat(text.slice(cursor));
  if (before.endsWith(' ') && after.startsWith(' ')) after = after.slice(1);
  const A = graphemes(before),
    B = graphemes(after),
    total = A.length + B.length;
  if (B.length > MOST_MARK) B.length = MOST_MARK;
  while (B.length && B.join('').length > MOST_CODE) B.pop();
  after = B.join('');
  while (A.length && (A.length + B.length > MOST_MARK || A.join('').length + after.length > MOST_CODE)) A.pop();
  before = A.join('');
  return { m: before + after, cursor: before.length, cutOff: A.length + B.length < total };
}
