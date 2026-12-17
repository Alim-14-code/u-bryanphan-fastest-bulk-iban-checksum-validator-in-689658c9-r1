# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Alim-14-code/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-r1/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Alim-14-code/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9-r1/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard)

Entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator in
Node": validate each input line as an IBAN (ISO 13616 mod-97), one verdict
per line, least CPU wins.

`main.ts` (plain JavaScript, Node 22, standard library only) reads the one
`.in` file under `MAKEFUN_INPUT_DIR` (fallback `/input`) and writes the
matching `.out` under `MAKEFUN_OUTPUT_DIR` (fallback `/output`); with no
input directory it falls back to stdin/stdout for the brief's sample check.

How it stays fast:

- One pass over the raw bytes of a single bulk read; no string splitting,
  no regex, no per-line allocation.
- A 256-entry table maps each byte to its numeric value (digit 0-9,
  letter 10-35 in either case, -1 otherwise), so space stripping,
  upper-casing, pattern checks, and the checksum share one lookup.
- The body feeds a running remainder reduced mod 97 only when it nears
  the exact-integer limit, instead of a modulo per character or BigInt.
- A line that is already decided (bad leading letters, a bad character,
  over 34 chars) is skipped to its LF with a native `Buffer.indexOf`
  memchr.
- Verdicts are written byte-by-byte into one preallocated buffer and
  flushed with a single write.

Verified exact against the kit's three public examples (including the
~95k-line practice file) and a 60k-line fuzz set checked against an
independent BigInt reference.
