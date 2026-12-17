// Bulk IBAN checksum validator: one candidate per line in, one verdict per
// line out. Spaces are stripped and letters upper-cased; a line is valid
// when it is 15..34 chars, matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the
// rearranged number (first four chars moved to the end, A-Z read as 10-35)
// is 1 mod 97. The verdict prefix is the two leading letters, or XX when
// the line does not start with two ASCII letters.
//
// One pass over the raw bytes: a table maps each byte to its numeric value
// (digit 0-9, letter 10-35 either case, -1 for anything else), the body
// (chars from position 5 on) feeds a running remainder that is only
// reduced mod 97 once it nears the exact-integer limit, and a line that
// is already decided (bad leading letters, a bad character, overlong) is
// skipped to its LF with a native memchr instead of byte-by-byte work.
// (An unrolled-head variant measured ~10% slower on the practice file,
// so this single-loop form is the one that ships.)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let buf;
let outPath = null;
try {
  const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
  buf = readFileSync(inDir + '/' + name);
  outPath = outDir + '/' + name.slice(0, -3) + '.out';
} catch {
  buf = readFileSync(0); // sample check: stdin in, stdout out
}

const VAL = new Int8Array(256).fill(-1);
const UP = new Uint8Array(256);
for (let i = 0; i < 256; i++) UP[i] = i;
for (let i = 0; i < 10; i++) VAL[48 + i] = i;
for (let i = 0; i < 26; i++) {
  VAL[65 + i] = 10 + i;
  VAL[97 + i] = 10 + i;
  UP[97 + i] = 65 + i;
}

const n = buf.length;
// Worst case every input byte is a lone LF answering "XX INVALID\n" (11).
const out = Buffer.allocUnsafe(n * 11 + 64);
let o = 0;

let pos = 0; // non-space chars seen on this line
let cc1 = 88; // 'X'
let cc2 = 88;
let d3 = 0;
let d4 = 0;
let bad = false;
let rem = 0; // running value of the body, reduced mod 97 when large
let lineStart = 0;

function emit() {
  if (pos < 2) { cc1 = 88; cc2 = 88; } // fewer than two leading letters
  out[o++] = cc1;
  out[o++] = cc2;
  out[o++] = 32;
  let ok = false;
  if (!bad && pos >= 15 && pos <= 34) {
    let r = (rem % 97) * 100 + (cc1 - 55);
    r = (r % 97) * 100 + (cc2 - 55);
    r = (r % 97) * 10 + d3;
    r = (r % 97) * 10 + d4;
    ok = r % 97 === 1;
  }
  if (ok) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10;
  pos = 0; cc1 = 88; cc2 = 88; bad = false; rem = 0;
}

for (let i = 0; i < n; i++) {
  const b = buf[i];
  if (b === 10) { emit(); lineStart = i + 1; continue; }
  if (b === 32) continue;
  const v = VAL[b];
  if (pos < 2) {
    if (v >= 10) {
      if (pos === 0) cc1 = UP[b]; else cc2 = UP[b];
      pos++;
      continue;
    }
    cc1 = 88; cc2 = 88; // decided: XX INVALID
  } else if (pos < 4) {
    if (v >= 0 && v < 10) {
      if (pos === 2) d3 = v; else d4 = v;
      pos++;
      continue;
    }
  } else if (v >= 0) {
    rem = v < 10 ? rem * 10 + v : rem * 100 + v;
    if (rem >= 1e13) rem %= 97;
    pos++;
    if (pos <= 34) continue;
    // 35+ chars: decided INVALID, prefix already known
  }
  // Decided line: emit now and jump past its LF.
  bad = true;
  if (pos < 2) pos = 2; // prefix already forced to XX above
  emit();
  const lf = buf.indexOf(10, i);
  if (lf === -1) { lineStart = n; break; }
  i = lf;
  lineStart = lf + 1;
}
if (lineStart < n) emit();

if (outPath) writeFileSync(outPath, out.subarray(0, o));
else writeFileSync(1, out.subarray(0, o));
