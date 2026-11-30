// Entry program for make.fun news-image-20261129 — Sunday 29 November 2026, the world in one day.
// Copies the bundled entry.png into the output directory after verifying it is a
// whole PNG of at most 1024x1024 pixels and at most 1 MiB. Node 22, standard library only.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = join(import.meta.dirname, "entry.png");
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUT = join(OUT_DIR, "entry.png");

// The competition sandbox is offline, so the whole deliverable travels with the repo.

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_BYTES = 1048576; // 1 MiB
const MAX_DIM = 1024;

function checkPngHeader(buf: Buffer): void {
  if (buf.length < 24) {
    throw new Error("entry.png is too short to be a whole PNG");
  }
  for (let i = 0; i < PNG_SIG.length; i++) {
    if (buf[i] !== PNG_SIG[i]) throw new Error("entry.png does not start with the PNG signature");
  }
  // The first chunk must be IHDR (bytes 12-15), otherwise the width/height
  // fields read at bytes 16-23 would not be IHDR data at all.
  if (buf.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("entry.png does not begin with an IHDR chunk, so its dimensions cannot be trusted");
  }
}

function checkDimensions(buf: Buffer): void {
  // IHDR: bytes 16-19 width, 20-23 height, big endian
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width > MAX_DIM || height > MAX_DIM) {
    throw new Error(`entry.png is ${width}x${height}, over the ${MAX_DIM}px cap`);
  }
  if (width <= 0 || height <= 0) {
    throw new Error(`entry.png has invalid dimensions ${width}x${height}`);
  }
}

function check(buf: Buffer): void {
  if (buf.length > MAX_BYTES) {
    throw new Error(`entry.png is ${buf.length} bytes, over the ${MAX_BYTES}-byte cap`);
  }
  checkPngHeader(buf);
  checkDimensions(buf);
}

function main(): void {
  const buf = readFileSync(SRC);
  check(buf);
  mkdirSync(OUT_DIR, { recursive: true });
  copyFileSync(SRC, OUT);
  const written = statSync(OUT).size;
  if (written !== buf.length) throw new Error(`wrote ${written} of ${buf.length} bytes`);
  const reread = readFileSync(OUT);
  if (!reread.equals(buf)) throw new Error("written output does not match bundled entry.png byte for byte");
  console.log(`entry.png written: ${written} bytes, ${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`);
}

main();
